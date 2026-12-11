import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { AvisosService } from '../../services/avisos.service';
import { AuthService } from '../../services/auth.service';
import { Aviso, TipoAviso, defTipo, TIPO_AVISO_TXT } from '../../models/aviso.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { momentoLima } from '../../utils/fecha';

const TIPO_TXT = TIPO_AVISO_TXT;

/** Avisos de los habitantes que esperan aprobación; «Revisar» abre el detalle con Aprobar/Rechazar. */
@Component({
  selector: 'app-avisos-pendientes',
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './avisos-pendientes.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './avisos-pendientes.page.css'],
})
export class AvisosPendientesPage implements OnDestroy {
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  protected lista = signal<Aviso[] | null>(null);
  protected error = signal<string | null>(null);
  protected busqueda = signal('');
  protected filtroTipo = signal<TipoAviso | ''>('');
  protected tipos = Object.entries(TIPO_TXT) as [TipoAviso, string][];
  /** Administración ve también la pestaña «Publicados». */
  protected gestion = computed(() => this.auth.rol() === 'administrador' || this.auth.rol() === 'superadministrador');
  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'autoridad']);

  protected filtrados = computed(() => {
    const q = normalizar(this.busqueda().trim());
    const t = this.filtroTipo();
    return (this.lista() ?? []).filter((a) =>
      (!t || a.tipo === t) &&
      (!q || normalizar(`${a.titulo} ${a.descripcion} ${a.autorNombre} ${a.lugar}`).includes(q)));
  });

  private sub: Unsubscribe = this.avisos.escucharPendientes(
    (l) => this.lista.set(l),
    () => { this.lista.set([]); this.error.set('No tienes permiso para revisar avisos.'); });

  tipoTxt(a: Aviso) { return TIPO_TXT[a.tipo] ?? 'Aviso'; }
  icono(a: Aviso) { return defTipo(a.tipo).icono; }
  momento(a: Aviso) { return momentoLima(a.creadoEn); }
  ngOnDestroy() { this.sub(); }
}

function normalizar(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
