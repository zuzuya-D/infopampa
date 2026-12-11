import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Icono } from '../../components/icono/icono';
import { AuthService } from '../../services/auth.service';
import { ComunidadService } from '../../services/comunidad.service';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-recuperar',
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './recuperar.page.html',
  styleUrl: '../acceso/acceso.page.css',
})
export class RecuperarPage {
  private auth = inject(AuthService);
  protected comunidad = inject(ComunidadService).datos;
  /** "Distrito de Talavera, Andahuaylas, Apurímac, Perú" → "Talavera, Andahuaylas". */
  protected lugar = computed(() =>
    this.comunidad().ubicacion.replace(/^distrito de\s+/i, '').split(',')
      .map((p) => p.trim()).filter(Boolean).slice(0, 2).join(', '));
  correo = this.auth.usuario()?.email ?? '';
  enviando = signal(false);
  enviado = signal(false);
  intento = signal(false);
  error = signal<string | null>(null);

  async enviar() {
    this.intento.set(true);
    this.error.set(null);
    if (!this.correo.trim()) return;
    this.enviando.set(true);
    try {
      await this.auth.enviarRecuperacion(this.correo);
      this.enviado.set(true);
    } catch (e) {
      // No revelamos si el correo existe: solo errores de formato o conexión.
      const code = (e as { code?: string }).code;
      if (code === 'auth/user-not-found') this.enviado.set(true);
      else this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
