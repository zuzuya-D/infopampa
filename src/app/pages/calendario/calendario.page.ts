import { Component, OnDestroy, computed, inject, signal, viewChild, AfterViewInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { Calendario } from '../../components/calendario/calendario';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { ComunicadosService } from '../../services/comunicados.service';
import { AuthService } from '../../services/auth.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { Comunicado, defComunicado, estiloComunicado } from '../../models/comunicado.model';
import { claveFecha, diasDelMes, fechaLarga, horaLegible, hoyLima, parseClave } from '../../utils/fecha';

@Component({
  selector: 'app-calendario-page',
  imports: [Icono, Calendario, BarraHabitante, RouterLink],
  templateUrl: './calendario.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './calendario.page.css', './agenda-autoridad.css'],
})
export class CalendarioPage implements OnDestroy, AfterViewInit {
  protected auth = inject(AuthService);
  private svc = inject(ComunicadosService);
  private route = inject(ActivatedRoute);
  private cal = viewChild.required(Calendario);

  protected seleccionado = signal(hoyLima());
  protected actividades = signal<Comunicado[]>([]);
  protected cargando = signal(true);
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  private sub: Unsubscribe | null = null;

  protected delDia = computed(() => this.actividades().filter((a) => a.fecha === this.seleccionado())
    .sort((a, b) => a.hora.localeCompare(b.hora) || a.titulo.localeCompare(b.titulo)));
  /** «sábado 28 de noviembre» (sin el año). */
  protected tituloDia = computed(() => fechaLarga(this.seleccionado()).replace(/ de \d{4}$/, ''));

  /** «Sábado 28 de noviembre». */
  protected tituloDiaMay = computed(() => { const s = this.tituloDia(); return s.charAt(0).toUpperCase() + s.slice(1); });
  protected esGestion = computed(() => this.auth.rol() === 'administrador' || this.auth.rol() === 'superadministrador');
  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'autoridad']);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  compartir(c: Comunicado) { this.dialogos.abrirCompartir(this.cartilla.desdeComunicado(c)); }

  protected def = defComunicado;
  protected estilo = estiloComunicado;
  protected hora = horaLegible;

  constructor() {
    const p = parseClave(hoyLima());
    this.cargarMes(p.y, p.m);
  }

  ngAfterViewInit() {
    const dia = this.route.snapshot.queryParamMap.get('dia');
    if (dia && /^\d{4}-\d{2}-\d{2}$/.test(dia)) setTimeout(() => this.cal().irA(dia));
  }

  /** Carga las actividades del mes visible. */
  cargarMes(y: number, m: number) {
    this.sub?.();
    this.cargando.set(true);
    const desde = claveFecha(y, m, 1);
    const hasta = claveFecha(y, m, diasDelMes(y, m));
    this.sub = this.svc.escucharRango(desde, hasta, (l) => { this.actividades.set(l); this.cargando.set(false); }, () => this.cargando.set(false));
  }

  ngOnDestroy() { this.sub?.(); }
}

