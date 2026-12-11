import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConteosService } from '../../services/conteos.service';
import { PushService } from '../../services/push.service';

/** Menú lateral verde de la autoridad (solo en pantallas anchas; en el celular
 *  se usa la barra inferior de app-navegacion). */
interface ItemLateral {
  ruta: string; texto: string; trazos: string[];
  exacto?: boolean; tambien?: string[]; query?: Record<string, string>; sinFiltro?: boolean; num?: boolean;
}

@Component({
  selector: 'app-lateral-autoridad',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="lat" [attr.aria-label]="esAdmin() ? 'Menú de administración' : 'Menú de la autoridad'">
      <a [routerLink]="auth.rutaPanel()" class="lat__logo" aria-label="InfoPampa, inicio">
        <svg viewBox="0 0 200 110" aria-hidden="true">
          <g stroke="#f5c518" stroke-width="4" stroke-linecap="round">
            <path d="M118 12l-3-9M132 18l6-7M140 32l9-2M104 18l-6-7" />
          </g>
          <circle cx="120" cy="40" r="15" fill="#f5c518" />
          <path d="M28 66l38-32 20 16 18-13 46 29" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" />
          <text x="100" y="102" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="40" font-weight="700" letter-spacing="-1">
            <tspan fill="#fff">Info</tspan><tspan fill="#f5c518">Pampa</tspan>
          </text>
        </svg>
        @if (esAdmin()) { <span class="lat__lema">Plataforma comunal<br />de Pampamarca, Perú</span> }
      </a>

      <nav class="lat__menu">
        @for (i of items(); track i.texto) {
          <a [routerLink]="i.ruta" [queryParams]="i.query ?? null" [class.lat__item--activo]="activo(i)" [attr.aria-current]="activo(i) ? 'page' : null" class="lat__item">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              @for (d of i.trazos; track $index) { <path [attr.d]="d" /> }
            </svg>
            <span>{{ i.texto }}</span>
            @if (i.num && (conteos.pendientes() ?? 0) > 0) {
              <span class="lat__num" [attr.aria-label]="conteos.pendientes() + ' por revisar'">{{ conteos.pendientes() }}</span>
            }
          </a>
        }
      </nav>

      <hr class="lat__sep" />

      <a routerLink="/perfil" routerLinkActive="lat__item--activo" class="lat__item">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5v-1A5 5 0 0 1 9.5 14.5h5a5 5 0 0 1 5 5v1" /></svg>
        <span>Mi perfil</span>
      </a>
      <button type="button" class="lat__item" (click)="salir()">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M14 8l4 4-4 4M18 12H9" /></svg>
        <span>Cerrar sesión</span>
      </button>
    </aside>`,
  styles: [`
    :host { display: none; }
    @media (min-width: 900px) { :host { display: block; } }
    .lat {
      position: fixed; inset: 0 auto 0 0; z-index: 40; width: 248px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 6px; padding: 22px 12px;
      background: #0b3d22; color: #fff; box-sizing: border-box;
    }
    .lat__logo { display: block; margin: 0 auto 22px; width: 180px; }
    .lat__lema { display: block; margin-top: 6px; text-align: center; color: #fff; font-size: 0.92rem; font-weight: 600; line-height: 1.3; }
    .lat__logo { text-decoration: none; }
    .lat__logo svg { display: block; width: 100%; height: auto; }
    .lat__menu { display: grid; gap: 6px; }
    .lat__item {
      display: flex; align-items: center; gap: 14px; min-height: 48px; padding: 0 16px;
      border: 0; border-radius: 10px; background: transparent; color: #fff;
      font: inherit; font-size: 1.08rem; font-weight: 600; text-align: left; text-decoration: none; cursor: pointer;
    }
    .lat__item:hover { background: rgba(255, 255, 255, 0.10); }
    .lat__item:focus-visible { outline: 3px solid #f5c518; outline-offset: 2px; }
    .lat__item--activo { background: #f5c518; color: #13240f; font-weight: 800; }
    .lat__item--activo:hover { background: #f5c518; }
    .lat__num {
      margin-left: auto; min-width: 26px; height: 26px; padding: 0 7px; border-radius: 13px;
      display: grid; place-items: center; background: #f5c518; color: #13240f; font-size: 0.85rem; font-weight: 800; box-sizing: border-box;
    }
    .lat__item--activo .lat__num { background: #0b3d22; color: #fff; }
    .lat__sep { width: calc(100% - 20px); margin: 18px auto; border: 0; border-top: 1px solid rgba(255, 255, 255, 0.35); }
  `],
})
export class LateralAutoridad {
  protected conteos = inject(ConteosService);
  protected auth = inject(AuthService);
  private push = inject(PushService);
  private router = inject(Router);

  protected esSuper = computed(() => this.auth.rol() === 'superadministrador');
  /** Administración y superadministración muestran el lema bajo el logo. */
  protected esAdmin = computed(() => this.auth.rol() === 'administrador' || this.esSuper());

  private static TRAZOS = {
    inicio: ['M3.5 11L12 4l8.5 7', 'M5.5 9.5V20h13V9.5', 'M10 20v-5h4v5'],
    comunicados: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 12h6M9 16h6'],
    agenda: ['M4 6h16v14H4z', 'M4 10h16M8 3v4M16 3v4', 'M8 14h2M11 14h2M14 14h2M8 17h2M11 17h2'],
    campana: ['M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'],
    usuarios: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1', 'M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 3.5 5v1'],
    escudo: ['M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z', 'M8.8 12l2.2 2.2 4.3-4.4'],
    nube: ['M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5', 'M12 12v8M9 15l3-3 3 3'],
    persona: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 21v-1a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v1'],
    engranaje: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  };

  protected items = computed<ItemLateral[]>(() => {
    const t = LateralAutoridad.TRAZOS;
    if (this.esSuper()) return [
      { ruta: '/super', texto: 'Inicio', exacto: true, trazos: t.inicio },
      { ruta: '/super/administradores', texto: 'Administradores', trazos: t.usuarios },
      { ruta: '/gestion/autoridades', texto: 'Autoridades', trazos: t.escudo },
      { ruta: '/gestion/cuentas', texto: 'Usuarios', tambien: ['/gestion/cuentas/'], trazos: t.persona },
      { ruta: '/super/supervision', texto: 'Publicaciones', tambien: ['/gestion/pendientes', '/gestion/publicados', '/gestion/revisar', '/gestion/mis-comunicados', '/gestion/comunicado', '/avisos', '/comunicados'], trazos: t.comunicados, num: true },
      { ruta: '/subir-archivo', texto: 'Archivos', trazos: t.nube },
      { ruta: '/super/comunidad', texto: 'Configuración', trazos: t.engranaje },
    ];
    if (this.esAdmin()) return [
      { ruta: '/admin', texto: 'Inicio', exacto: true, trazos: t.inicio },
      { ruta: '/gestion/pendientes', texto: 'Avisos', tambien: ['/gestion/publicados', '/gestion/revisar', '/avisos'], trazos: t.campana, num: true },
      { ruta: '/gestion/cuentas', texto: 'Usuarios', sinFiltro: true, trazos: t.usuarios },
      { ruta: '/gestion/autoridades', texto: 'Autoridades', trazos: t.escudo },
      { ruta: '/gestion/mis-comunicados', texto: 'Comunicados', tambien: ['/gestion/comunicado', '/comunicados'], trazos: t.comunicados },
      { ruta: '/calendario', texto: 'Agenda', trazos: t.agenda },
      { ruta: '/subir-archivo', texto: 'Archivos', trazos: t.nube },
    ];
    return [
      { ruta: '/autoridad', texto: 'Inicio', exacto: true, trazos: t.inicio },
      { ruta: '/gestion/mis-comunicados', texto: 'Comunicados', tambien: ['/gestion/comunicado', '/comunicados'], trazos: t.comunicados },
      { ruta: '/calendario', texto: 'Agenda', trazos: t.agenda },
      { ruta: '/gestion/pendientes', texto: 'Avisos pendientes', tambien: ['/gestion/revisar'], trazos: t.campana, num: true },
    ];
  });

  private urlCompleta = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url });
  private url = computed(() => this.urlCompleta().split(/[?#]/)[0]);

  protected activo(i: ItemLateral) {
    const u = this.url();
    const conFiltro = /[?&]filtro=autoridad/.test(this.urlCompleta());
    const dentro = (r: string) => u === r || u.startsWith(r + '/');
    if (i.exacto) return u === i.ruta;
    if (i.query) return dentro(i.ruta) && conFiltro;
    if (i.sinFiltro) return dentro(i.ruta) && !conFiltro;
    return dentro(i.ruta) || (i.tambien ?? []).some(dentro);
  }

  async salir() {
    await this.push.olvidarDispositivo();
    await this.auth.cerrarSesion();
    this.router.navigateByUrl('/acceso');
  }
}
