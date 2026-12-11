import { Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Encabezado } from '../../components/encabezado/encabezado';
import { Icono } from '../../components/icono/icono';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { AuthService } from '../../services/auth.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { MensajesService } from '../../services/mensajes.service';
import { RevisionService } from '../../services/revision.service';
import { Aviso, ETIQUETA_ESTADO, ETIQUETA_TIPO_CORTA, defTipo } from '../../models/aviso.model';
import { fechaLarga, horaLegible, momentoLima } from '../../utils/fecha';
import { formatoSoles } from '../../utils/texto';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-aviso-detalle',
  imports: [Encabezado, Icono, RouterLink],
  templateUrl: './aviso-detalle.page.html',
  styleUrl: './aviso-detalle.page.css',
})
export class AvisoDetallePage implements OnDestroy {
  readonly id = input.required<string>();
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotos = inject(FotosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private mensajes = inject(MensajesService);
  private revision = inject(RevisionService);
  private router = inject(Router);

  protected a = signal<Aviso | null | undefined>(undefined);
  protected foto = signal<string | null>(null);
  private sub: Unsubscribe | null = null;

  protected def = computed(() => (this.a() ? defTipo(this.a()!.tipo) : null));
  protected etiqueta = computed(() => (this.a() ? ETIQUETA_TIPO_CORTA[this.a()!.tipo] : ''));
  protected estado = computed(() => (this.a() ? ETIQUETA_ESTADO[this.a()!.estado] : ''));
  protected esAutor = computed(() => this.a()?.autorUid === this.auth.usuario()?.uid);
  protected f = { fechaLarga, horaLegible, momentoLima, formatoSoles };
  protected volver = computed(() => this.a()?.categoria === 'anuncios' ? '/anuncios' : this.a()?.categoria === 'objetos' ? '/objetos' : this.auth.rutaPanel());
  protected wa = computed(() => `https://wa.me/51${this.a()?.celular}?text=${encodeURIComponent('Hola, te escribo por tu aviso en InfoPampa: ' + (this.a()?.titulo ?? ''))}`);

  constructor() {
    effect(() => {
      this.sub?.();
      this.sub = this.avisos.escucharUno(this.id(), async (a) => {
        this.a.set(a);
        if (a?.fotoRuta) {
          try { this.foto.set((await this.fotos.urls([a.id]))[a.id] ?? null); } catch { this.foto.set(null); }
        } else this.foto.set(null);
      }, () => this.a.set(null));
    });
  }

  compartir() {
    this.dialogos.abrirCompartir(this.cartilla.desdeAviso(this.a()!, this.foto()));
  }

  async aprobar() { await this.revision.aprobar(this.a()!); }
  async rechazar() { await this.revision.rechazar(this.a()!); }

  async eliminar() {
    const a = this.a()!;
    const propio = this.esAutor();
    if (!(await this.dialogos.confirmarEliminarAviso(a, propio))) return;
    try {
      await this.avisos.retirar(a);
      this.mensajes.mostrar('Aviso eliminado.');
      this.router.navigateByUrl(propio ? '/mis-avisos' : '/gestion/publicados');
    } catch (e) {
      this.mensajes.mostrar(mensajeError(e), 'error');
    }
  }

  ngOnDestroy() { this.sub?.(); }
}
