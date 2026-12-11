import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../../components/icono/icono';
import { Exito } from '../../components/exito/exito';
import { AvisosService } from '../../services/avisos.service';
import { DialogosService, resumenAviso } from '../../services/dialogos.service';
import { FotosService } from '../../services/fotos.service';
import { CartillaService } from '../../services/cartilla.service';
import { MensajesService } from '../../services/mensajes.service';
import { AuthService } from '../../services/auth.service';
import { Aviso, TIPO_AVISO_TXT, TipoAviso, defTipo } from '../../models/aviso.model';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { momentoLima } from '../../utils/fecha';
import { formatoSoles, normalizar } from '../../utils/texto';
import { mensajeError } from '../../utils/errores';

/** Avisos aprobados de los habitantes; administración puede retirarlos. */
@Component({
  selector: 'app-avisos-publicados',
  imports: [FormsModule, RouterLink, Icono, Exito],
  templateUrl: './avisos-publicados.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', '../avisos-pendientes/avisos-pendientes.page.css', './avisos-publicados.page.css'],
})
export class AvisosPublicadosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);
  private fotosSvc = inject(FotosService);
  private cartilla = inject(CartillaService);
  /** Mensaje tras eliminar (título del aviso eliminado). */
  protected eliminado = signal<string | null>(null);
  protected fotos = signal<Partial<Record<string, string>>>({});
  protected busqueda = signal('');
  protected filtroTipo = signal<TipoAviso | ''>('');
  protected tipos = Object.entries(TIPO_AVISO_TXT) as [TipoAviso, string][];
  protected lista = signal<Aviso[] | null>(null);
  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);

  protected filtrados = computed(() => {
    const q = normalizar(this.busqueda().trim());
    const t = this.filtroTipo();
    return (this.lista() ?? []).filter((a) => (!t || a.tipo === t) &&
      (!q || normalizar(`${a.titulo} ${a.descripcion} ${a.autorNombre} ${a.lugar}`).includes(q)));
  });

  private sub: Unsubscribe = this.avisos.escucharPublicados(null, async (l) => {
    this.lista.set(l);
    const ids = l.filter((a) => a.fotoRuta && !this.fotos()[a.id]).map((a) => a.id);
    if (ids.length) try { this.fotos.set({ ...this.fotos(), ...(await this.fotosSvc.urls(ids)) }); } catch { /* sin foto */ }
  }, () => this.lista.set([]));

  resumen(a: Aviso) { return resumenAviso(a); }

  compartir(a: Aviso) { this.dialogos.abrirCompartir(this.cartilla.desdeAviso(a, this.fotos()[a.id] ?? null)); }

  tipoTxt(a: Aviso) { return TIPO_AVISO_TXT[a.tipo] ?? 'Aviso'; }
  icono(a: Aviso) { return defTipo(a.tipo).icono; }
  momento(a: Aviso) { return momentoLima(a.revisadoEn ?? a.creadoEn); }

  async retirar(a: Aviso) {
    if (!(await this.dialogos.confirmarEliminarAviso(a))) return;
    try { await this.avisos.retirar(a); this.eliminado.set(a.titulo); }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); }
  }

  quedan() {
    const n = this.lista()?.length ?? 0;
    return n === 0 ? 'Ya no quedan avisos publicados.' : n === 1 ? 'Queda 1 aviso publicado.' : `Quedan ${n} avisos publicados.`;
  }

  ngOnDestroy() { this.sub(); }
}
