import { Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { Unsubscribe } from 'firebase/firestore';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UsuariosService } from '../../services/usuarios.service';
import { AuthService } from '../../services/auth.service';
import { DialogosService } from '../../services/dialogos.service';
import { MensajesService } from '../../services/mensajes.service';
import { EstadoCuenta, ETIQUETA_ROL, Usuario } from '../../models/usuario.model';
import { momentoLima } from '../../utils/fecha';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-cuenta-ficha',
  imports: [FormsModule, RouterLink],
  templateUrl: './cuenta-ficha.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './cuenta-ficha.page.css'],
})
export class CuentaFichaPage implements OnDestroy {
  readonly uid = input.required<string>();
  protected auth = inject(AuthService);
  private svc = inject(UsuariosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);
  protected u = signal<Usuario | null | undefined>(undefined);
  protected ocupado = signal(false);
  protected momento = momentoLima;
  private sub: Unsubscribe | null = null;
  protected motivo = '';
  protected intentoMedida = signal(false);
  protected miCargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);
  protected iniciales = computed(() => {
    const u = this.u();
    if (!u) return '';
    return (((u.nombre || '').trim().charAt(0) + (u.apellidos || '').trim().charAt(0)) || '?').toUpperCase();
  });
  protected estadoTxt = computed(() => { const e = this.u()?.estado; return e === 'activo' ? 'Activa' : e === 'baja' ? 'De baja' : 'Suspendida'; });

  protected esSuperObjetivo = computed(() => !!this.u() && this.auth.esCuentaSuper(this.u()!));
  protected cargo = computed(() => this.esSuperObjetivo() ? ETIQUETA_ROL.superadministrador : this.u() ? ETIQUETA_ROL[this.u()!.rol] : '');
  protected puede = computed(() => !!this.u() && this.svc.puedeAdministrar(this.u()!));
  protected puedeAdmins = computed(() => this.puede() && this.auth.esSuper());
  protected esYo = computed(() => this.u()?.uid === this.auth.usuario()?.uid);

  constructor() {
    effect(() => {
      this.sub?.();
      this.sub = this.svc.escucharUno(this.uid(), (u) => this.u.set(u), () => this.u.set(null));
    });
  }

  async enviarEnlace() {
    const u = this.u()!;
    const r = await this.dialogos.confirmar({ titulo: '¿Enviar enlace de recuperación?', objeto: u.correo, confirmar: 'Enviar',
      mensaje: 'Firebase enviará a ese correo un enlace para que su titular elija una nueva contraseña. Nadie más la verá.' });
    if (!r.ok) return;
    await this.hacer(() => this.auth.enviarRecuperacion(u.correo), `Enlace enviado a ${u.correo}.`);
  }

  async rol(nuevo: Usuario['rol']) {
    const u = this.u()!;
    const textos: Record<string, [string, string]> = {
      autoridad: ['¿Designar como autoridad?', 'Podrá publicar comunicados y aprobar o rechazar avisos.'],
      administrador: ['¿Designar como administrador?', 'Podrá revisar avisos, gestionar cuentas y designar autoridades.'],
      habitante: [u.rol === 'administrador' ? '¿Retirar el cargo de administrador?' : '¿Retirar el cargo de autoridad?', 'La cuenta volverá a ser de habitante.'],
    };
    const [titulo, mensaje] = textos[nuevo];
    const r = await this.dialogos.confirmar({ titulo, mensaje, objeto: u.nombreCompleto, confirmar: 'Confirmar', peligro: nuevo === 'habitante' });
    if (!r.ok) return;
    await this.hacer(() => this.svc.cambiarRol(u.uid, nuevo), 'Cargo actualizado.');
  }

  async estado(nuevo: EstadoCuenta) {
    const u = this.u()!;
    const motivo = this.motivo.trim();
    if (nuevo !== 'activo') {
      this.intentoMedida.set(true);
      if (!motivo) { setTimeout(() => document.getElementById('cf-motivo')?.focus()); return; }
    }
    const t: Record<EstadoCuenta, string> = { suspendido: '¿Suspender esta cuenta?', baja: '¿Dar de baja esta cuenta?', activo: '¿Reactivar esta cuenta?' };
    const r = await this.dialogos.confirmar({
      titulo: t[nuevo], objeto: u.nombreCompleto, confirmar: nuevo === 'activo' ? 'Reactivar' : 'Confirmar', peligro: nuevo !== 'activo',
      mensaje: nuevo === 'activo' ? 'Podrá volver a usar InfoPampa.' : `No podrá usar InfoPampa mientras dure esta medida. Motivo que verá el titular: «${motivo}».`,
    });
    if (!r.ok) return;
    await this.hacer(() => this.svc.cambiarEstado(u.uid, nuevo, nuevo === 'activo' ? '' : motivo),'Estado de la cuenta actualizado.');
    this.motivo = '';
    this.intentoMedida.set(false);
  }

  private async hacer(fn: () => Promise<unknown>, ok: string) {
    this.ocupado.set(true);
    try { await fn(); this.mensajes.mostrar(ok); }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); }
    finally { this.ocupado.set(false); }
  }

  ngOnDestroy() { this.sub?.(); }
}
