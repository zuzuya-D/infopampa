import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { PushBanner } from '../../components/push-banner';
import { AuthService } from '../../services/auth.service';
import { PerfilService } from '../../services/perfil.service';
import { PushService } from '../../services/push.service';
import { MensajesService } from '../../services/mensajes.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { celularValido } from '../../utils/texto';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule, RouterLink, BarraHabitante, PushBanner],
  templateUrl: './perfil.page.html',
  styleUrl: './perfil.page.css',
})
export class PerfilPage {
  protected auth = inject(AuthService);
  private perfilSvc = inject(PerfilService);
  private push = inject(PushService);
  private mensajes = inject(MensajesService);
  private router = inject(Router);
  protected etiquetaRol = ETIQUETA_ROL;
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  /** «Quilla Pérez» → «QP». */
  protected iniciales = computed(() => {
    const p = this.auth.perfil();
    return ((p?.nombre?.trim()[0] ?? '') + (p?.apellidos?.trim()[0] ?? '')).toUpperCase();
  });
  /** «987654321» → «987 654 321». */
  protected celular = (c: string) => c.replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3') || c;

  editando = signal(false);
  guardando = signal(false);
  intento = signal(false);
  enviandoClave = signal(false);
  d = { nombre: '', apellidos: '', celular: '' };

  editar() {
    const p = this.auth.perfil()!;
    this.d = { nombre: p.nombre, apellidos: p.apellidos, celular: p.celular ?? '' };
    this.intento.set(false);
    this.editando.set(true);
  }

  celularMal() { return !!this.d.celular.trim() && !celularValido(this.d.celular); }

  async guardar() {
    this.intento.set(true);
    if (!this.d.nombre.trim() || !this.d.apellidos.trim() || this.celularMal()) return;
    this.guardando.set(true);
    try {
      await this.perfilSvc.actualizarDatos(this.d.nombre, this.d.apellidos, this.d.celular);
      this.mensajes.mostrar('Datos guardados.');
      this.editando.set(false);
    } catch (e) {
      this.mensajes.mostrar(mensajeError(e), 'error');
    } finally {
      this.guardando.set(false);
    }
  }

  async restablecer() {
    this.enviandoClave.set(true);
    try {
      await this.auth.enviarRecuperacion(this.auth.usuario()!.email!);
      this.mensajes.mostrar(`Enviamos el enlace para cambiar tu contraseña a ${this.auth.usuario()!.email}.`, 'exito', 8000);
    } catch (e) {
      this.mensajes.mostrar(mensajeError(e), 'error');
    } finally {
      this.enviandoClave.set(false);
    }
  }

  async salir() {
    await this.push.olvidarDispositivo();
    await this.auth.cerrarSesion();
    this.router.navigateByUrl('/acceso');
  }
}
