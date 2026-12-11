import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navegacion } from './components/navegacion/navegacion';
import { LateralAutoridad } from './components/lateral-autoridad/lateral-autoridad';
import { Confirmar } from './components/confirmar/confirmar';
import { Compartir } from './components/compartir/compartir';
import { Mensajes } from './components/mensajes/mensajes';
import { ComunidadService } from './services/comunidad.service';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navegacion, LateralAutoridad, Confirmar, Compartir, Mensajes],
  template: `
    <a href="#contenido" class="saltar">Saltar al contenido</a>
    @if (!auth.listo()) {
      <div class="arranque" role="status"><img src="/img/logo-infopampa.png" alt="" height="64" /><p>Cargando InfoPampa…</p></div>
    }
    <app-navegacion />
    @if (lateral()) { <app-lateral-autoridad /> }
    <main id="contenido" tabindex="-1" [class.main--lateral]="lateral()"><router-outlet /></main>
    <app-confirmar />
    <app-compartir />
    <app-mensajes />`,
  styles: [`
    .arranque{position:fixed;inset:0;z-index:90;background:#f3f5f8;display:grid;place-content:center;justify-items:center;gap:8px;color:#4a5567;font-weight:600}
    main:focus{outline:none}
    @media (min-width:900px){main.main--lateral{margin-left:248px}}
  `],
})
export class App {
  protected auth = inject(AuthService);
  /** Menú lateral verde para la autoridad (en pantallas anchas). */
  protected lateral = computed(() => !!this.auth.usuario() && !!this.auth.perfil() && this.auth.activo() && ['autoridad', 'administrador', 'superadministrador'].includes(this.auth.rol() ?? ''));
  constructor() {
    inject(ComunidadService).iniciar();
  }
}
