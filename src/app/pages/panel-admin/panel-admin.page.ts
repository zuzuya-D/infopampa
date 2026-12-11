import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { PushBanner } from '../../components/push-banner';
import { AuthService } from '../../services/auth.service';
import { ConteosService } from '../../services/conteos.service';
import { ComunicadosService } from '../../services/comunicados.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { MensajesService } from '../../services/mensajes.service';
import { Comunicado, defComunicado } from '../../models/comunicado.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { fechaCorta, horaLegible, hoyLima } from '../../utils/fecha';
import { mensajeError } from '../../utils/errores';

/** Panel del administrador: accesos a avisos, autoridades y usuarios, y sus comunicados. */
@Component({
  selector: 'app-panel-admin',
  imports: [RouterLink, Icono, PushBanner],
  templateUrl: './panel-admin.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './panel-admin.page.css'],
})
export class PanelAdminPage implements OnDestroy {
  protected auth = inject(AuthService);
  protected conteos = inject(ConteosService);
  private svc = inject(ComunicadosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private mensajes = inject(MensajesService);

  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);
  protected hoy = hoyLima();
  protected def = defComunicado;
  protected fecha = fechaCorta;
  protected hora = horaLegible;
  private mios = signal<Comunicado[] | null>(null);
  /** Próximos primero (del más cercano), luego los pasados recientes; hasta 4. */
  protected lista = computed(() => {
    const l = this.mios();
    if (!l) return null;
    const prox = l.filter((c) => c.fecha >= this.hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    const pas = l.filter((c) => c.fecha < this.hoy).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
    return [...prox, ...pas].slice(0, 4);
  });
  protected total = computed(() => this.mios()?.length ?? 0);

  private sub: Unsubscribe = this.svc.escucharMios((l) => this.mios.set(l), () => this.mios.set([]));

  compartir(c: Comunicado) { this.dialogos.abrirCompartir(this.cartilla.desdeComunicado(c)); }

  async eliminar(c: Comunicado) {
    if (!(await this.dialogos.confirmarEliminarComunicado(c))) return;
    try { await this.svc.retirar(c.id); this.mensajes.mostrar('Comunicado eliminado.'); }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); }
  }

  ngOnDestroy() { this.sub(); }
}
