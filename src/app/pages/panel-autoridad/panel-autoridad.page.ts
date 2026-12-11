import { Component, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { PushBanner } from '../../components/push-banner';
import { AuthService } from '../../services/auth.service';
import { ConteosService } from '../../services/conteos.service';
import { ComunidadService } from '../../services/comunidad.service';
import { ComunicadosService } from '../../services/comunicados.service';
import { Comunicado, defComunicado } from '../../models/comunicado.model';
import { fechaCorta, fechaLarga, horaLegible, hoyLima } from '../../utils/fecha';

/** Panel de la autoridad: accesos rápidos y próximas actividades. */
@Component({
  selector: 'app-panel-autoridad',
  imports: [RouterLink, Icono, PushBanner],
  templateUrl: './panel-autoridad.page.html',
  styleUrl: './panel-autoridad.page.css',
})
export class PanelAutoridadPage implements OnDestroy {
  protected auth = inject(AuthService);
  protected comunidad = inject(ComunidadService).datos;
  protected conteos = inject(ConteosService);
  private comunicados = inject(ComunicadosService);

  protected hoy = hoyLima();
  /** «Martes 8 de diciembre». */
  protected hoyTxt = (() => { const t = fechaLarga(this.hoy).replace(/ de \d{4}$/, ''); return t.charAt(0).toUpperCase() + t.slice(1); })();
  protected proximas = signal<Comunicado[] | null>(null);
  protected def = defComunicado;
  protected hora = horaLegible;
  protected fecha = fechaCorta;

  private sub: Unsubscribe = this.comunicados.escucharRango(this.hoy, '9999-12-31',
    (l) => this.proximas.set([...l].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).slice(0, 5)),
    () => this.proximas.set([]));

  ngOnDestroy() { this.sub(); }
}
