import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { AvisosService } from '../../services/avisos.service';
import { AuthService } from '../../services/auth.service';
import { Aviso, ETIQUETA_ESTADO, EstadoAviso } from '../../models/aviso.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';

type Filtro = 'todos' | EstadoAviso;

/** Supervisión de todos los avisos de InfoPampa, en cualquier estado. */
@Component({
  selector: 'app-supervision',
  imports: [RouterLink],
  templateUrl: './supervision.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './supervision.page.css'],
})
export class SupervisionPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(AvisosService);
  protected etqRol = ETIQUETA_ROL;
  protected etqEstado = ETIQUETA_ESTADO;

  protected filtro = signal<Filtro>('todos');
  protected pestanas: { v: Filtro; t: string }[] = [
    { v: 'todos', t: 'Todos' }, { v: 'pendiente', t: 'Pendientes' }, { v: 'aprobado', t: 'Aprobados' }, { v: 'rechazado', t: 'Rechazados' },
  ];
  protected lista = signal<Aviso[] | null>(null);
  protected error = signal<string | null>(null);
  protected visibles = computed(() => {
    const f = this.filtro();
    return (this.lista() ?? []).filter((a) => f === 'todos' || a.estado === f);
  });
  protected vacio = computed(() => ({
    todos: 'Todavía no hay publicaciones.', pendiente: 'No hay avisos pendientes de revisión.',
    aprobado: 'No hay avisos aprobados.', rechazado: 'No hay avisos rechazados.',
  })[this.filtro()]);

  private sub: Unsubscribe = this.svc.escucharTodos((l) => this.lista.set(l),
    () => { this.lista.set([]); this.error.set('No tienes permiso para supervisar publicaciones.'); });

  /** Los pendientes se abren en la pantalla de revisión; el resto, en su detalle. */
  detalle(a: Aviso) { return a.estado === 'pendiente' ? ['/gestion/revisar', a.id] : ['/avisos', a.id]; }

  ngOnDestroy() { this.sub(); }
}
