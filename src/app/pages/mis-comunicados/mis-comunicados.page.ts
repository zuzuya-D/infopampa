import { Component, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { Exito } from '../../components/exito/exito';
import { ComunicadosService } from '../../services/comunicados.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { MensajesService } from '../../services/mensajes.service';
import { AuthService } from '../../services/auth.service';
import { Comunicado, defComunicado } from '../../models/comunicado.model';
import { fechaCorta, horaLegible, hoyLima } from '../../utils/fecha';
import { mensajeError } from '../../utils/errores';
import { ETIQUETA_ROL } from '../../models/usuario.model';

@Component({
  selector: 'app-mis-comunicados',
  imports: [RouterLink, Icono, Exito],
  templateUrl: './mis-comunicados.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './mis-comunicados.page.css'],
})
export class MisComunicadosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(ComunicadosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private mensajes = inject(MensajesService);
  protected def = defComunicado;
  protected fecha = fechaCorta;
  protected hora = horaLegible;
  protected hoy = hoyLima();
  /** Administración usa la variante «Comunicados publicados». */
  protected esAdmin = () => this.auth.rol() === 'administrador' || this.auth.rol() === 'superadministrador';
  protected cargo = () => ETIQUETA_ROL[this.auth.rol() ?? 'autoridad'];
  protected eliminado = signal<string | null>(null);
  protected lista = signal<Comunicado[] | null>(null);
  private sub: Unsubscribe = this.svc.escucharMios((l) => this.lista.set(l), () => this.lista.set([]));

  compartir(c: Comunicado) { this.dialogos.abrirCompartir(this.cartilla.desdeComunicado(c)); }

  async retirar(c: Comunicado) {
    if (!(await this.dialogos.confirmarEliminarComunicado(c))) return;
    try { await this.svc.retirar(c.id); this.eliminado.set(c.titulo); }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); }
  }

  quedan() {
    const n = this.lista()?.length ?? 0;
    return n === 0 ? 'Ya no quedan comunicados publicados.' : n === 1 ? 'Queda 1 comunicado publicado.' : `Quedan ${n} comunicados publicados.`;
  }

  ngOnDestroy() { this.sub(); }
}
