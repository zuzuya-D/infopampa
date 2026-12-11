import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icono } from '../../components/icono/icono';
import { AuthService } from '../../services/auth.service';
import { ComunidadService } from '../../services/comunidad.service';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-acceso',
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './acceso.page.html',
  styleUrl: './acceso.page.css',
})
export class AccesoPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected comunidad = inject(ComunidadService).datos;
  /** "Distrito de Talavera, Andahuaylas, Apurímac, Perú" → "Talavera, Andahuaylas". */
  protected lugar = computed(() =>
    this.comunidad().ubicacion.replace(/^distrito de\s+/i, '').split(',')
      .map((p) => p.trim()).filter(Boolean).slice(0, 2).join(', '));

  correo = '';
  contrasena = '';
  verClave = signal(false);
  enviando = signal(false);
  error = signal<string | null>(null);
  intento = signal(false);

  async ingresar() {
    this.intento.set(true);
    this.error.set(null);
    if (!this.correo.trim() || !this.contrasena) return;
    this.enviando.set(true);
    try {
      await this.auth.iniciarSesion(this.correo, this.contrasena);
      this.router.navigateByUrl(this.auth.rutaPanel());
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
