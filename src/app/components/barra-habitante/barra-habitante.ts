import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Barra superior del habitante: logo, «Inicio», «Mis avisos» y «Mi perfil».
 *  La usan las pantallas del habitante que no muestran la navegación general
 *  (ver RUTAS_CON_BARRA_PROPIA en navegacion.ts). */
@Component({
  selector: 'app-barra-habitante',
  imports: [RouterLink],
  template: `
    <header class="barra">
      <div class="barra__in">
        <a routerLink="/inicio" class="barra__logo" aria-label="InfoPampa, inicio">
          <img src="/img/logo-infopampa.png" alt="InfoPampa" />
        </a>
        <nav class="barra__tabs" aria-label="Navegación principal">
          <a routerLink="/inicio" class="barra__tab" [class.barra__tab--activa]="activa() === 'inicio'"
             [attr.aria-current]="activa() === 'inicio' ? 'page' : null">Inicio</a>
          <a routerLink="/mis-avisos" class="barra__tab" [class.barra__tab--activa]="activa() === 'mis-avisos'"
             [attr.aria-current]="activa() === 'mis-avisos' ? 'page' : null">Mis avisos</a>
        </nav>
        <a routerLink="/perfil" class="barra__perfil" [class.barra__perfil--activa]="activa() === 'perfil'"
           [attr.aria-current]="activa() === 'perfil' ? 'page' : null">
          <span class="barra__avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="12" cy="8" r="4.2" /><path d="M3.8 20.2c.9-4 4.2-6.2 8.2-6.2s7.3 2.2 8.2 6.2z" /></svg>
          </span>
          <span class="barra__perfil-txt">Mi perfil</span>
        </a>
      </div>
    </header>`,
  styles: [`
    :host { display: block; position: sticky; top: 0; z-index: 30; }
    .barra { background: #fff; box-shadow: 0 2px 14px rgba(40, 50, 20, 0.08); }
    .barra__in { max-width: 1100px; margin: 0 auto; padding: 8px 16px; display: flex; align-items: center; gap: 12px; }
    .barra__logo img { display: block; height: 36px; width: auto; }
    .barra__tabs { flex: 1; display: flex; justify-content: center; gap: 4px; }
    .barra__tab {
      position: relative; display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px;
      border-radius: 10px; color: #1d2318; font-weight: 600; text-decoration: none;
    }
    .barra__tab:hover { background: #f3f0e3; }
    .barra__tab--activa { background: #e8edcf; color: #0f4d1c; font-weight: 700; }
    .barra__tab--activa::after {
      content: ""; position: absolute; left: 10px; right: 10px; bottom: -3px; height: 3px; border-radius: 3px; background: #f5b819;
    }
    .barra__perfil { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; color: #1d2318; font-weight: 600; text-decoration: none; }
    .barra__perfil { position: relative; padding: 0 12px 0 6px; border-radius: 10px; }
    .barra__perfil--activa { background: #e8edcf; color: #0f4d1c; font-weight: 700; }
    .barra__perfil--activa::after { content: ""; position: absolute; left: 8px; right: 8px; bottom: -3px; height: 3px; border-radius: 3px; background: #f5b819; }
    .barra__avatar { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: #0f4d1c; color: #fff; }
    @media (max-width: 520px) {
      .barra__logo img { height: 28px; }
      .barra__tab { padding: 0 10px; font-size: 0.92rem; }
      .barra__perfil-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    }
  `],
})
export class BarraHabitante {
  readonly activa = input<'inicio' | 'mis-avisos' | 'perfil' | null>(null);
}
