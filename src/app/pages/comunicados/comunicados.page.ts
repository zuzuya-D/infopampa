import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { ComunicadosService } from '../../services/comunicados.service';
import { AuthService } from '../../services/auth.service';
import { Comunicado, TIPOS_COMUNICADO, TipoComunicado, defComunicado, estiloComunicado } from '../../models/comunicado.model';
import { fechaCorta, hoyLima, horaLegible } from '../../utils/fecha';

const ETIQUETAS: Record<TipoComunicado, string> = {
  asamblea: 'Agenda', faena: 'Herramientas e indicaciones', reunion: 'Detalle', invitacion: 'Mensaje', otro: 'Detalle',
};

@Component({
  selector: 'app-comunicados',
  imports: [Icono, RouterLink, NgTemplateOutlet, BarraHabitante],
  templateUrl: './comunicados.page.html',
  styleUrl: './comunicados.page.css',
})
export class ComunicadosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(ComunicadosService);
  protected tipos = TIPOS_COMUNICADO;
  protected filtro = signal<TipoComunicado | null>(null);
  protected lista = signal<Comunicado[] | null>(null);
  protected error = signal<string | null>(null);
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  private hoy = hoyLima();
  private filtrada = computed(() => (this.lista() ?? []).filter((c) => !this.filtro() || c.tipo === this.filtro()));
  protected proximos = computed(() => this.filtrada().filter((c) => c.fecha >= this.hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)));
  protected pasados = computed(() => this.filtrada().filter((c) => c.fecha < this.hoy));
  private sub: Unsubscribe = this.svc.escucharTodos((l) => this.lista.set(l), () => { this.lista.set([]); this.error.set('No se pudieron cargar los comunicados.'); });

  protected def = defComunicado;
  protected estilo = estiloComunicado;
  protected etiqueta = (t: TipoComunicado) => ETIQUETAS[t] ?? 'Detalle';
  protected fecha = fechaCorta;
  protected hora = horaLegible;

  ngOnDestroy() { this.sub(); }
}
