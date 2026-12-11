import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Encabezado } from '../../components/encabezado/encabezado';
import { Icono } from '../../components/icono/icono';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cuenta-inactiva',
  imports: [Encabezado, Icono],
  template: `
    <app-encabezado foto="colegio" [conSesion]="false" titulo="Cuenta no disponible" />
    <div class="contenedor pagina">
      <section class="tarjeta" style="max-width:600px;margin:0 auto">
        @if (auth.perfil(); as p) {
          <div class="aviso-caja aviso-caja--alerta" role="alert"><app-icono nombre="pausa" />
            <p>Tu cuenta está <strong>{{ p.estado === 'baja' ? 'dada de baja' : 'suspendida' }}</strong>.
            @if (p.motivoEstado) { Motivo: {{ p.motivoEstado }}. } Comunícate con las autoridades de la comunidad.</p>
          </div>
        } @else {
          <p>Inicia sesión para continuar.</p>
        }
        <div class="botones"><button class="btn btn-primario" type="button" (click)="salir()">Cerrar sesión</button></div>
      </section>
    </div>`,
})
export class CuentaInactivaPage {
  protected auth = inject(AuthService);
  private router = inject(Router);
  async salir() {
    await this.auth.cerrarSesion();
    this.router.navigateByUrl('/acceso');
  }
}
