import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { DialogosService } from '../../services/dialogos.service';
import { MensajesService } from '../../services/mensajes.service';
import { AuthService } from '../../services/auth.service';
import { Aviso, ETIQUETA_ESTADO, EstadoAviso, TipoAviso } from '../../models/aviso.model';
import { fechaCorta } from '../../utils/fecha';
import { mensajeError } from '../../utils/errores';
import { environment } from '../../../environments/environment';

/** Etiqueta del tipo en esta lista (dice de qué sección es el aviso). */
const TIPO_TXT: Record<TipoAviso, string> = {
  perdido: 'Objeto perdido', encontrado: 'Objeto encontrado', venta: 'En venta',
  alquiler: 'En alquiler', servicio: 'Servicio', otro: 'Otro anuncio',
};

@Component({
  selector: 'app-mis-avisos',
  imports: [RouterLink, BarraHabitante],
  templateUrl: './mis-avisos.page.html',
  styleUrl: './mis-avisos.page.css',
})
export class MisAvisosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotosSvc = inject(FotosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);

  protected filtros: { texto: string; valor: EstadoAviso | null }[] = [
    { texto: 'Todos', valor: null }, { texto: 'Pendientes', valor: 'pendiente' },
    { texto: 'Aprobados', valor: 'aprobado' }, { texto: 'Rechazados', valor: 'rechazado' },
  ];
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  protected filtro = signal<EstadoAviso | null>(null);
  protected lista = signal<Aviso[] | null>(null);
  protected fotos = signal<Partial<Record<string, string>>>({});
  protected visibles = computed(() => (this.lista() ?? []).filter((a) => !this.filtro() || a.estado === this.filtro()));
  private sub: Unsubscribe = this.avisos.escucharMios(async (l) => {
    this.lista.set(l);
    const ids = l.filter((a) => a.fotoRuta && !this.fotos()[a.id]).map((a) => a.id);
    if (ids.length) try { this.fotos.set({ ...this.fotos(), ...(await this.fotosSvc.urls(ids)) }); } catch { /* sin fotos */ }
  }, () => this.lista.set([]));

  protected tipoTxt = (a: Aviso) => TIPO_TXT[a.tipo] ?? 'Aviso';
  protected estadoTxt = (a: Aviso) => ETIQUETA_ESTADO[a.estado];

  /** Fecha de envío en hora de Pampamarca: «17 nov. 2026». */
  protected enviado(a: Aviso): string {
    const d = a.creadoEn?.toDate();
    if (!d) return 'hace un momento';
    return fechaCorta(d.toLocaleDateString('en-CA', { timeZone: environment.zonaHoraria }));
  }

  cuenta(e: EstadoAviso | null) {
    return (this.lista() ?? []).filter((a) => !e || a.estado === e).length;
  }

  async eliminar(a: Aviso) {
    if (!(await this.dialogos.confirmarEliminarAviso(a, true))) return;
    try {
      await this.avisos.retirar(a);
      this.mensajes.mostrar('Aviso eliminado.');
    } catch (e) {
      this.mensajes.mostrar(mensajeError(e), 'error');
    }
  }

  ngOnDestroy() { this.sub(); }
}
