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

/** Solo el superadministrador designa o retira administradores. */
@Component({
  selector: 'app-administradores',
  imports: [RouterLink, BuscarCuenta],
  templateUrl: './administradores.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', '../cuenta-ficha/cuenta-ficha.page.css', '../autoridades/autoridades.page.css', './administradores.page.css'],
})
export class AdministradoresPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(UsuariosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);

  protected etq = ETIQUETA_ROL;
  protected lista = signal<Usuario[] | null>(null);
  protected error = signal<string | null>(null);
  protected ocupado = signal(false);
  protected elegido = '';
  protected intento = signal(false);

  private porNombre = (a: Usuario, b: Usuario) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es');
  /** Cuentas activas (habitantes o autoridades) que pueden recibir el cargo. */
  protected candidatos = computed(() => (this.lista() ?? [])
    .filter((u) => u.rol !== 'administrador' && u.estado === 'activo' && !this.auth.esCuentaSuper(u) && u.uid !== this.auth.usuario()?.uid)
    .sort(this.porNombre));
  protected admins = computed(() => (this.lista() ?? [])
    .filter((u) => u.rol === 'administrador' && !this.auth.esCuentaSuper(u)).sort(this.porNombre));

  private sub: Unsubscribe = this.svc.escucharTodos((l) => this.lista.set(l),
    () => { this.lista.set([]); this.error.set('No tienes permiso para gestionar administradores.'); });

  async asignar() {
    this.intento.set(true);
    const u = this.candidatos().find((c) => c.uid === this.elegido);
    if (!u) { setTimeout(() => document.getElementById('ad-cuenta')?.focus()); return; }
    const r = await this.dialogos.confirmar({
      titulo: '¿Designar como administrador?', objeto: u.nombreCompleto, confirmar: 'Asignar cargo',
      mensaje: 'Podrá revisar avisos, consultar cuentas y designar autoridades con la misma cuenta que ya utiliza.',
    });
    if (!r.ok) return;
    if (await this.hacer(() => this.svc.cambiarRol(u.uid, 'administrador'), `${u.nombreCompleto} ahora es administrador.`)) {
      this.elegido = '';
      this.intento.set(false);
    }
  }

  async retirar(u: Usuario) {
    const r = await this.dialogos.confirmar({
      titulo: '¿Retirar el cargo de administrador?', objeto: u.nombreCompleto, confirmar: 'Retirar cargo', peligro: true,
      mensaje: 'La cuenta volverá a ser de habitante. Lo que ya publicó o revisó se mantiene.',
    });
    if (!r.ok) return;
    await this.hacer(() => this.svc.cambiarRol(u.uid, 'habitante'), 'Cargo de administrador retirado.');
  }

  private async hacer(fn: () => Promise<unknown>, ok: string) {
    this.ocupado.set(true);
    try { await fn(); this.mensajes.mostrar(ok); return true; }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); return false; }
    finally { this.ocupado.set(false); }
  }

  ngOnDestroy() { this.sub(); }
}
