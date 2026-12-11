import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { Icono } from '../icono/icono';

/** Pantallas del habitante que traen su propia barra (app-barra-habitante). */
export const RUTAS_CON_BARRA_PROPIA = ['/inicio', '/comunicados', '/calendario', '/objetos', '/anuncios', '/crear-aviso', '/mis-avisos', '/perfil'];

interface Item { ruta: string; icono: string; texto: string; exacto?: boolean; }

/** Barra de navegación por cargo: abajo en el celular, arriba en el escritorio. */
@Component({
  selector: 'app-navegacion',
  imports: [RouterLink, RouterLinkActive, Icono],
  template: `
    @if (items().length) {
      <nav class="nav" [class.nav--solo-movil]="auth.rol() === 'autoridad' || auth.rol() === 'administrador' || auth.rol() === 'superadministrador'" aria-label="Navegación principal">
        <ul class="nav__lista">
          @for (i of items(); track i.ruta) {
            <li>
              <a [routerLink]="i.ruta" routerLinkActive="nav__item--activo" [routerLinkActiveOptions]="{ exact: !!i.exacto }"
                 #rla="routerLinkActive" [attr.aria-current]="rla.isActive ? 'page' : null" class="nav__item">
                <app-icono [nombre]="i.icono" [tam]="24" />
                <span>{{ i.texto }}</span>
              </a>
            </li>
          }
        </ul>
      </nav>
    }`,
  styleUrl: './navegacion.css',
})
export class Navegacion {
  protected auth = inject(AuthService);
  private router = inject(Router);
  /** Ruta actual sin query ni fragmento. */
  private ruta = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url.split(/[?#]/)[0])), { initialValue: this.router.url.split(/[?#]/)[0] });

  protected items = computed<Item[]>(() => {
    if (!this.auth.usuario() || !this.auth.perfil() || !this.auth.activo()) return [];
    if (this.auth.rol() === 'habitante' && RUTAS_CON_BARRA_PROPIA.some((r) => this.ruta() === r || this.ruta().startsWith(r + '/'))) return [];
    switch (this.auth.rol()) {
      case 'superadministrador':
        return [
          { ruta: '/super', icono: 'corona', texto: 'Control', exacto: true },
          { ruta: '/super/administradores', icono: 'escudo', texto: 'Administradores' },
          { ruta: '/gestion/cuentas', icono: 'usuarios', texto: 'Cuentas' },
          { ruta: '/super/supervision', icono: 'ojo', texto: 'Supervisión' },
          { ruta: '/calendario', icono: 'calendario', texto: 'Calendario' },
        ];
      case 'administrador':
        return [
          { ruta: '/admin', icono: 'escudo', texto: 'Panel', exacto: true },
          { ruta: '/gestion/pendientes', icono: 'pendiente', texto: 'Pendientes' },
          { ruta: '/gestion/publicados', icono: 'lista', texto: 'Publicados' },
          { ruta: '/gestion/cuentas', icono: 'usuarios', texto: 'Cuentas' },
          { ruta: '/calendario', icono: 'calendario', texto: 'Calendario' },
        ];
      case 'autoridad':
        return [
          { ruta: '/autoridad', icono: 'inicio', texto: 'Panel', exacto: true },
          { ruta: '/gestion/pendientes', icono: 'pendiente', texto: 'Pendientes' },
          { ruta: '/gestion/comunicado/nuevo', icono: 'crear', texto: 'Comunicado' },
          { ruta: '/calendario', icono: 'calendario', texto: 'Agenda' },
          { ruta: '/comunicados', icono: 'comunicados', texto: 'Comunicados' },
        ];
      default:
        return [
          { ruta: '/inicio', icono: 'inicio', texto: 'Inicio', exacto: true },
          { ruta: '/comunicados', icono: 'comunicados', texto: 'Comunicados' },
          { ruta: '/calendario', icono: 'calendario', texto: 'Calendario' },
          { ruta: '/crear-aviso', icono: 'crear', texto: 'Crear aviso' },
          { ruta: '/mis-avisos', icono: 'lista', texto: 'Mis avisos' },
        ];
    }
  });
}
