import { Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { AuthService } from '../../services/auth.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { RevisionService } from '../../services/revision.service';
import { Aviso, ETIQUETA_ESTADO, TipoAviso, defTipo, TIPO_AVISO_TXT } from '../../models/aviso.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { fechaLarga, horaLegible, momentoLima } from '../../utils/fecha';
import { formatoSoles } from '../../utils/texto';

const TIPO_TXT = TIPO_AVISO_TXT;

/** Revisión de un aviso pendiente: datos, motivo de rechazo en la misma página y decisión. */
@Component({
  selector: 'app-revisar-aviso',
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './revisar-aviso.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './revisar-aviso.page.css'],
})
export class RevisarAvisoPage implements OnDestroy {
  readonly id = input.required<string>();
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotos = inject(FotosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private revision = inject(RevisionService);

  protected a = signal<Aviso | null | undefined>(undefined);
  protected foto = signal<string | null>(null);
  protected motivo = '';
  protected intentoRechazo = signal(false);
  protected enviando = signal(false);
  private sub: Unsubscribe | null = null;

  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'autoridad']);
  protected def = computed(() => (this.a() ? defTipo(this.a()!.tipo) : null));
  protected tipoTxt = computed(() => (this.a() ? TIPO_TXT[this.a()!.tipo] : ''));
  protected estadoTxt = computed(() => (this.a() ? ETIQUETA_ESTADO[this.a()!.estado] : ''));
  protected f = { fechaLarga, horaLegible, momentoLima, formatoSoles };

  constructor() {
    effect(() => {
      this.sub?.();
      this.sub = this.avisos.escucharUno(this.id(), async (a) => {
        this.a.set(a);
        if (a?.fotoRuta) {
          if (this.foto()) return;
          try { this.foto.set((await this.fotos.urls([a.id]))[a.id] ?? null); } catch { this.foto.set(null); }
        } else this.foto.set(null);
      }, () => this.a.set(null));
    });
  }

  /** «23 de noviembre de 2026» (sin el día de la semana). */
  fechaSinDia(f: string) { return fechaLarga(f).replace(/^\S+ /, ''); }

  celular(c: string) { return c.replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3') || c; }

  async aprobar() {
    if (this.enviando()) return;
    this.enviando.set(true);
    await this.revision.ejecutar(this.a()!, 'aprobado', null);
    this.enviando.set(false);
  }

  async rechazar() {
    this.intentoRechazo.set(true);
    if (!this.motivo.trim()) {
      setTimeout(() => document.getElementById('rv-motivo')?.focus());
      return;
    }
    if (this.enviando()) return;
    this.enviando.set(true);
    await this.revision.ejecutar(this.a()!, 'rechazado', this.motivo.trim());
    this.enviando.set(false);
  }

  compartir() { this.dialogos.abrirCompartir(this.cartilla.desdeAviso(this.a()!, this.foto())); }

  ngOnDestroy() { this.sub?.(); }
}
