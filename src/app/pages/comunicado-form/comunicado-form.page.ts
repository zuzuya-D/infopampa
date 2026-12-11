import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { ComunicadosService, DatosComunicado } from '../../services/comunicados.service';
import { AuthService } from '../../services/auth.service';
import { MensajesService } from '../../services/mensajes.service';
import { Comunicado, TIPOS_COMUNICADO, TipoComunicado, defComunicado } from '../../models/comunicado.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { hoyLima } from '../../utils/fecha';
import { MAX_CARACTERES_DESCRIPCION, MAX_PALABRAS_TITULO, PALABRAS_DESCRIPCION_SUGERIDAS, contarPalabras } from '../../utils/texto';
import { mensajeError } from '../../utils/errores';

const ETIQUETA_DESC: Record<TipoComunicado, string> = {
  asamblea: 'Descripción de la asamblea · puntos de agenda',
  faena: 'Descripción de la faena · qué llevar',
  reunion: 'Descripción de la reunión · tema y asistentes',
  invitacion: 'Descripción de la invitación',
  otro: 'Descripción de la actividad',
};

@Component({
  selector: 'app-comunicado-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './comunicado-form.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './comunicado-form.page.css'],
})
export class ComunicadoFormPage implements OnInit {
  /** Presente solo al editar. */
  readonly id = input<string>();
  protected auth = inject(AuthService);
  private svc = inject(ComunicadosService);
  private mensajes = inject(MensajesService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  protected tipos = TIPOS_COMUNICADO;
  protected MAX_TIT = MAX_PALABRAS_TITULO;
  protected SUG = PALABRAS_DESCRIPCION_SUGERIDAS;
  protected MAX_DESC = MAX_CARACTERES_DESCRIPCION;
  protected editando = computed(() => !!this.id());
  protected cargando = signal(false);
  protected noPermitido = signal(false);
  protected enviando = signal(false);
  protected intento = signal(false);
  protected error = signal<string | null>(null);
  /** Id fijo por formulario: un reintento no duplica el comunicado ni su notificación. */
  private idNuevo = this.svc.nuevoId();

  d: DatosComunicado = { tipo: 'asamblea', titulo: '', fecha: hoyLima(), hora: '09:00', lugar: '', descripcion: '' };

  async ngOnInit() {
    const f = this.route.snapshot.queryParamMap.get('fecha');
    if (f && /^\d{4}-\d{2}-\d{2}$/.test(f)) this.d.fecha = f;
    if (this.id()) {
      this.cargando.set(true);
      try {
        const s = await getDoc(doc(db, 'comunicados', this.id()!));
        const c = s.data() as Comunicado | undefined;
        if (!c || c.autorUid !== this.auth.usuario()!.uid) this.noPermitido.set(true);
        else this.d = { tipo: c.tipo, titulo: c.titulo, fecha: c.fecha, hora: c.hora, lugar: c.lugar, descripcion: c.descripcion };
      } catch { this.noPermitido.set(true); }
      this.cargando.set(false);
    }
  }

  /** Texto del chip de la foto: el cargo según el rol. */
  protected cargo = computed(() => this.auth.rol() === 'autoridad' ? 'Autoridad' : ETIQUETA_ROL[this.auth.rol() ?? 'autoridad']);
  protected etiquetaDesc = () => ETIQUETA_DESC[this.d.tipo];

  def() { return defComunicado(this.d.tipo); }
  palabrasTitulo() { return contarPalabras(this.d.titulo); }
  palabrasDesc() { return contarPalabras(this.d.descripcion); }
  elegirTipo(t: TipoComunicado) { this.d = { ...this.d, tipo: t }; }

  errores() {
    return {
      titulo: !this.d.titulo.trim() ? 'Escribe un título.' : this.palabrasTitulo() > MAX_PALABRAS_TITULO ? `Usa hasta ${MAX_PALABRAS_TITULO} palabras.` : '',
      fecha: !this.d.fecha ? 'Elige la fecha.' : '',
      hora: !this.d.hora ? 'Elige la hora.' : '',
      lugar: !this.d.lugar.trim() ? 'Escribe el lugar.' : '',
      descripcion: !this.d.descripcion.trim() ? 'Escribe la descripción.' : '',
    };
  }

  async guardar() {
    this.intento.set(true);
    this.error.set(null);
    if (Object.values(this.errores()).some(Boolean)) {
      setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
      return;
    }
    const datos: DatosComunicado = { ...this.d, titulo: this.d.titulo.trim().replace(/\s+/g, ' '), lugar: this.d.lugar.trim(), descripcion: this.d.descripcion.trim() };
    this.enviando.set(true);
    try {
      if (this.editando()) {
        await this.svc.editar(this.id()!, datos);
        this.mensajes.mostrar('Comunicado actualizado. El calendario ya muestra la nueva fecha.');
        this.router.navigate(['/comunicados', this.id()]);
      } else {
        await this.svc.publicar(this.idNuevo, datos);
        this.mensajes.mostrar('Comunicado publicado en comunicados y en el calendario.');
        this.router.navigate(['/comunicados', this.idNuevo]);
      }
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
