import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Encabezado } from '../../components/encabezado/encabezado';
import { Icono } from '../../components/icono/icono';
import { AuthService } from '../../services/auth.service';
import { mensajeError } from '../../utils/errores';

/** Se abre cuando la cuenta existe pero su perfil no se guardó. */
@Component({
  selector: 'app-completar-perfil',
  imports: [FormsModule, Encabezado, Icono],
  template: `
    <app-encabezado foto="colegio" [conSesion]="false" titulo="Completa tu perfil" subtitulo="Tu cuenta ya existe; falta guardar tus datos de habitante." />
    <div class="contenedor pagina">
      <section class="tarjeta" style="max-width:600px;margin:0 auto">
        <p>Cuenta: <strong>{{ auth.usuario()?.email }}</strong></p>
        <form class="form" (ngSubmit)="guardar()" novalidate>
          <div class="campo">
            <label for="nombre">Nombre</label>
            <input id="nombre" name="nombre" autocomplete="given-name" [(ngModel)]="nombre" [attr.aria-invalid]="intento() && !nombre.trim()" />
            @if (intento() && !nombre.trim()) { <p class="error">Escribe tu nombre.</p> }
          </div>
          <div class="campo">
            <label for="apellidos">Apellidos</label>
            <input id="apellidos" name="apellidos" autocomplete="family-name" [(ngModel)]="apellidos" [attr.aria-invalid]="intento() && !apellidos.trim()" />
            @if (intento() && !apellidos.trim()) { <p class="error">Escribe tus apellidos.</p> }
          </div>
          @if (error(); as e) { <div class="aviso-caja aviso-caja--error" role="alert"><app-icono nombre="alerta" /><p>{{ e }}</p></div> }
          <button class="btn btn-rojo btn-bloque" type="submit" [disabled]="enviando()">
            @if (enviando()) { Guardando… } @else { <app-icono nombre="check" /> Guardar mi perfil }
          </button>
          <button class="btn btn-secundario btn-bloque" type="button" (click)="salir()">Usar otra cuenta</button>
        </form>
      </section>
    </div>`,
})
export class CompletarPerfilPage {
  protected auth = inject(AuthService);
  private router = inject(Router);
  private partes = (this.auth.usuario()?.displayName ?? '').split(' ');
  nombre = this.partes[0] ?? '';
  apellidos = this.partes.slice(1).join(' ');
  enviando = signal(false);
  intento = signal(false);
  error = signal<string | null>(null);

  async guardar() {
    this.intento.set(true);
    this.error.set(null);
    if (!this.nombre.trim() || !this.apellidos.trim()) return;
    this.enviando.set(true);
    try {
      await this.auth.crearPerfil(this.auth.usuario()!, this.nombre, this.apellidos);
      await this.auth.esperarListo();
      const inicio = Date.now();
      while (this.auth.perfilFaltante() && Date.now() - inicio < 5000) await new Promise((r) => setTimeout(r, 150));
      this.router.navigateByUrl(this.auth.rutaPanel());
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }

  async salir() {
    await this.auth.cerrarSesion();
    this.router.navigateByUrl('/acceso');
  }
}
