import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { UsuariosService } from '../../services/usuarios.service';
import { AuthService } from '../../services/auth.service';
import { DialogosService } from '../../services/dialogos.service';
import { MensajesService } from '../../services/mensajes.service';
import { ETIQUETA_ROL, Usuario } from '../../models/usuario.model';
import { mensajeError } from '../../utils/errores';
import { BuscarCuenta } from '../../components/buscar-cuenta/buscar-cuenta';

/** Designar o retirar el cargo de autoridad a habitantes registrados. */
@Component({
  selector: 'app-autoridades',
  imports: [RouterLink, BuscarCuenta],
  templateUrl: './autoridades.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', '../cuenta-ficha/cuenta-ficha.page.css', './autoridades.page.css'],
})
export class AutoridadesPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(UsuariosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);

  protected lista = signal<Usuario[] | null>(null);
  protected error = signal<string | null>(null);
  protected ocupado = signal(false);
  protected elegido = '';
  protected intento = signal(false);
  protected miCargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);

  private porNombre = (a: Usuario, b: Usuario) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es');
  /** Habitantes activos que se pueden designar. */
  protected candidatos = computed(() => (this.lista() ?? [])
    .filter((u) => u.rol === 'habitante' && u.estado === 'activo' && this.svc.puedeAdministrar(u)).sort(this.porNombre));
  protected autoridades = computed(() => (this.lista() ?? []).filter((u) => u.rol === 'autoridad').sort(this.porNombre));

  private sub: Unsubscribe = this.svc.escucharTodos((l) => this.lista.set(l),
    () => { this.lista.set([]); this.error.set('No tienes permiso para gestionar autoridades.'); });

  iniciales(u: Usuario) {
    return (((u.nombre || '').trim().charAt(0) + (u.apellidos || '').trim().charAt(0)) || '?').toUpperCase();
  }

  async asignar() {
    this.intento.set(true);
    const u = this.candidatos().find((c) => c.uid === this.elegido);
    if (!u) { setTimeout(() => document.getElementById('au-cuenta')?.focus()); return; }
    const r = await this.dialogos.confirmar({
      titulo: '¿Designar como autoridad?', objeto: u.nombreCompleto, confirmar: 'Asignar cargo',
      mensaje: 'Podrá publicar comunicados y aprobar o rechazar avisos con la misma cuenta que ya utiliza.',
    });
    if (!r.ok) return;
    if (await this.hacer(() => this.svc.cambiarRol(u.uid, 'autoridad'), `${u.nombreCompleto} ahora es autoridad.`)) {
      this.elegido = '';
      this.intento.set(false);
    }
  }

  async retirar(u: Usuario) {
    const r = await this.dialogos.confirmar({
      titulo: '¿Retirar el cargo de autoridad?', objeto: u.nombreCompleto, confirmar: 'Retirar cargo', peligro: true,
      mensaje: 'La cuenta volverá a ser de habitante. Sus comunicados ya publicados se mantienen.',
    });
    if (!r.ok) return;
    await this.hacer(() => this.svc.cambiarRol(u.uid, 'habitante'), 'Cargo de autoridad retirado.');
  }

  private async hacer(fn: () => Promise<unknown>, ok: string) {
    this.ocupado.set(true);
    try { await fn(); this.mensajes.mostrar(ok); return true; }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); return false; }
    finally { this.ocupado.set(false); }
  }

  ngOnDestroy() { this.sub(); }
}
