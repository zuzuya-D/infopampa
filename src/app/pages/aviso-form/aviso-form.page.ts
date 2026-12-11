import { Component, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { AuthService } from '../../services/auth.service';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { TIPOS_AVISO, TipoAviso, defTipo } from '../../models/aviso.model';
import { hoyLima } from '../../utils/fecha';
import { MAX_CARACTERES_DESCRIPCION, MAX_PALABRAS_TITULO, PALABRAS_DESCRIPCION_SUGERIDAS, celularValido, contarPalabras } from '../../utils/texto';
import { mensajeError } from '../../utils/errores';

type Paso = 'form' | 'enviando' | 'fallo-foto' | 'listo';

/** Título de la página y etiqueta de la foto según el tipo de aviso. */
const TEXTOS: Record<TipoAviso, { titulo: string; foto: string }> = {
  perdido: { titulo: 'Perdí un objeto', foto: 'Foto del objeto' },
  encontrado: { titulo: 'Encontré un objeto', foto: 'Foto del objeto' },
  venta: { titulo: 'Anunciar un producto en venta', foto: 'Foto del producto' },
  alquiler: { titulo: 'Anunciar un terreno en alquiler', foto: 'Foto del terreno' },
  servicio: { titulo: 'Anunciar un servicio', foto: 'Foto del servicio' },
  otro: { titulo: 'Crear otro anuncio', foto: 'Foto del anuncio' },
};

@Component({
  selector: 'app-aviso-form',
  imports: [FormsModule, RouterLink, BarraHabitante],
  templateUrl: './aviso-form.page.html',
  styleUrl: './aviso-form.page.css',
})
export class AvisoFormPage implements OnDestroy {
  readonly tipo = input.required<TipoAviso>();
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotos = inject(FotosService);

  protected valido = computed(() => TIPOS_AVISO.some((t) => t.tipo === this.tipo()));
  protected def = computed(() => defTipo(this.tipo()));
  protected titulo = computed(() => TEXTOS[this.tipo()]?.titulo ?? this.def().nombre);
  protected etiquetaFoto = computed(() => TEXTOS[this.tipo()]?.foto ?? 'Foto');
  /** En el alquiler, el precio va al lado de la ubicación y el celular ocupa toda la fila. */
  protected precioEnFila = computed(() => this.tipo() === 'alquiler');
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  protected hoy = hoyLima();
  protected MAX_TIT = MAX_PALABRAS_TITULO;
  protected SUG = PALABRAS_DESCRIPCION_SUGERIDAS;
  protected MAX_DESC = MAX_CARACTERES_DESCRIPCION;

  d = {
    titulo: '', descripcion: '', celular: this.auth.perfil()?.celular ?? '',
    fecha: hoyLima(), hora: '', lugar: '', precio: null as number | null,
  };
  protected intento = signal(false);
  protected paso = signal<Paso>('form');
  protected estadoTxt = signal('');
  protected error = signal<string | null>(null);
  protected foto = signal<Blob | null>(null);
  protected previa = signal<string | null>(null);
  protected procesandoFoto = signal(false);
  /** Id generado una sola vez: los reintentos reutilizan la foto y el documento. */
  private id = this.avisos.nuevoId();
  private fotoRuta: string | null = null;

  palabrasTitulo() { return contarPalabras(this.d.titulo); }
  palabrasDesc() { return contarPalabras(this.d.descripcion); }

  errores() {
    const d = this.d, def = this.def();
    return {
      titulo: !d.titulo.trim() ? 'Escribe un título.' : this.palabrasTitulo() > MAX_PALABRAS_TITULO ? `Usa hasta ${MAX_PALABRAS_TITULO} palabras.` : '',
      descripcion: !d.descripcion.trim() ? 'Escribe una descripción.' : '',
      celular: !celularValido(d.celular) ? 'Escribe un celular de 9 dígitos que empiece con 9.' : '',
      fecha: def.pideFecha && !d.fecha ? 'Indica la fecha.' : def.pideFecha && d.fecha > this.hoy ? 'La fecha no puede ser futura.' : '',
      lugar: !d.lugar.trim() ? 'Completa este campo.' : '',
      precio: def.pidePrecio && (d.precio === null || d.precio === undefined || isNaN(+d.precio) || +d.precio < 0) ? 'Indica el precio en soles.' : '',
    };
  }

  async elegirFoto(ev: Event) {
    const archivo = (ev.target as HTMLInputElement).files?.[0];
    (ev.target as HTMLInputElement).value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) { this.error.set('Elige un archivo de imagen.'); return; }
    this.procesandoFoto.set(true);
    this.error.set(null);
    try {
      const blob = await this.fotos.comprimir(archivo);
      this.quitarFoto();
      this.foto.set(blob);
      this.previa.set(URL.createObjectURL(blob));
    } catch {
      this.error.set('No se pudo leer esa foto. Prueba con otra.');
    } finally {
      this.procesandoFoto.set(false);
    }
  }

  quitarFoto() {
    if (this.previa()) URL.revokeObjectURL(this.previa()!);
    this.previa.set(null);
    this.foto.set(null);
    this.fotoRuta = null;
  }

  async enviar(sinFoto = false) {
    this.intento.set(true);
    this.error.set(null);
    if (Object.values(this.errores()).some(Boolean)) {
      setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
      return;
    }
    if (sinFoto) this.quitarFoto();
    this.paso.set('enviando');
    if (this.foto() && !this.fotoRuta) {
      this.estadoTxt.set('Subiendo la foto…');
      try {
        this.fotoRuta = await this.fotos.subir(this.id, this.tipo(), this.foto()!);
      } catch (e) {
        this.error.set(mensajeError(e));
        this.paso.set('fallo-foto');
        return;
      }
    }
    this.estadoTxt.set('Enviando tu aviso a revisión…');
    try {
      const def = this.def();
      await this.avisos.crear(this.id, {
        tipo: this.tipo(),
        titulo: this.d.titulo.trim().replace(/\s+/g, ' '),
        descripcion: this.d.descripcion.trim(),
        celular: this.d.celular.replace(/\s+/g, ''),
        fecha: def.pideFecha ? this.d.fecha : null,
        hora: def.pideFecha && this.d.hora ? this.d.hora : null,
        lugar: this.d.lugar.trim(),
        precio: def.pidePrecio ? Math.round(+this.d.precio! * 100) / 100 : null,
        fotoRuta: this.fotoRuta,
      });
      this.paso.set('listo');
      window.scrollTo({ top: 0 });
    } catch (e) {
      this.error.set(mensajeError(e));
      this.paso.set('form');
    }
  }

  ngOnDestroy() {
    if (this.previa()) URL.revokeObjectURL(this.previa()!);
  }
}
