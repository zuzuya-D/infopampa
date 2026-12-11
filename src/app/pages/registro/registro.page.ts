import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icono } from '../../components/icono/icono';
import { AuthService } from '../../services/auth.service';
import { ComunidadService } from '../../services/comunidad.service';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './registro.page.html',
  styleUrl: '../acceso/acceso.page.css',
})
export class RegistroPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected comunidad = inject(ComunidadService).datos;
  /** "Distrito de Talavera, Andahuaylas, Apurímac, Perú" → "Talavera, Andahuaylas". */
  protected lugar = computed(() =>
    this.comunidad().ubicacion.replace(/^distrito de\s+/i, '').split(',')
      .map((p) => p.trim()).filter(Boolean).slice(0, 2).join(', '));

  /** Lo que escribe la persona en «Nombre y apellidos»; se separa al enviar. */
  nombreCompleto = '';
  d = { correo: '', contrasena: '', confirmacion: '' };
  verClave = signal(false);
  verClave2 = signal(false);
  enviando = signal(false);
  intento = signal(false);
  error = signal<string | null>(null);
  /** La cuenta existe pero falta el perfil: el botón pasa a «Reintentar». */
  reintentar = signal(false);
  exito = signal(false);

  /** "Juan Pérez Flores" → Juan / Pérez Flores; con 4 o más palabras, los dos
   *  primeros son nombres: "Juan Carlos Pérez Flores" → Juan Carlos / Pérez Flores. */
  private separarNombre() {
    const p = this.nombreCompleto.trim().split(/\s+/).filter(Boolean);
    const n = p.length >= 4 ? 2 : 1;
    return { nombre: p.slice(0, n).join(' '), apellidos: p.slice(n).join(' ') };
  }

  errores() {
    const d = this.d;
    const { nombre, apellidos } = this.separarNombre();
    return {
      nombre: !nombre ? 'Escribe tu nombre y apellidos.' : !apellidos ? 'Escribe también tus apellidos.' : '',
      correo: !d.correo.trim() ? 'Escribe tu correo.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo.trim()) ? 'El correo no es válido.' : '',
      contrasena: d.contrasena.length < 8 ? 'Usa al menos 8 caracteres.' : '',
      confirmacion: d.confirmacion !== d.contrasena ? 'Las contraseñas no coinciden.' : !d.confirmacion ? 'Repite la contraseña.' : '',
    };
  }

  valido() {
    return Object.values(this.errores()).every((e) => !e);
  }

  async registrar() {
    this.intento.set(true);
    this.error.set(null);
    if (!this.valido()) {
      setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
      return;
    }
    this.enviando.set(true);
    try {
      await this.auth.registrar({ ...this.separarNombre(), ...this.d });
      this.exito.set(true);
      this.reintentar.set(false);
      await this.auth.esperarListo();
      setTimeout(() => this.router.navigateByUrl(this.auth.rutaPanel()), 1200);
    } catch (e) {
      this.reintentar.set(!!(e as { perfil?: boolean }).perfil);
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
