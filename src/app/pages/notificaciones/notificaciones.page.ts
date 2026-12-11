import { Component, OnDestroy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Encabezado } from '../../components/encabezado/encabezado';
import { Icono } from '../../components/icono/icono';
import { PushBanner } from '../../components/push-banner';
import { AuthService } from '../../services/auth.service';
import { NotificacionesService } from '../../services/notificaciones.service';
import { PerfilService } from '../../services/perfil.service';
import { NotificacionPersonal } from '../../models/notificacion.model';
import { defComunicado } from '../../models/comunicado.model';
import { fechaLarga, horaLegible, momentoLima } from '../../utils/fecha';

@Component({
  selector: 'app-notificaciones',
  imports: [RouterLink, Encabezado, Icono, PushBanner],
  template: `
    <app-encabezado titulo="Notificaciones" subtitulo="Comunicados oficiales y decisiones sobre tus avisos." [atras]="auth.rutaPanel()" />
    <div class="contenedor pagina" style="max-width:820px">
      <app-push-banner />
      @if (svc.personales().length) {
        <h2 class="seccion__titulo seccion"><app-icono nombre="lista" /> Mis avisos</h2>
        <ul class="notifs">
          @for (n of svc.personales(); track n.id) {
            <li class="notif" [class.notif--nueva]="!n.leida">
              <app-icono [nombre]="n.decision" [tam]="28" [style.color]="n.decision === 'aprobado' ? '#1b6e3c' : '#b4152f'" />
              <div class="notif__txt">
                <strong>Tu aviso «{{ n.titulo }}» fue {{ n.decision === 'aprobado' ? 'aprobado y publicado' : 'rechazado' }}.</strong>
                @if (n.motivo) { <span>Motivo: {{ n.motivo }}</span> }
                <small>{{ f.momentoLima(n.creadoEn) }}</small>
              </div>
              <a class="btn btn-secundario btn-chico" routerLink="/mis-avisos" (click)="leer(n)">Ver</a>
            </li>
          }
        </ul>
      }
      <h2 class="seccion__titulo seccion"><app-icono nombre="comunicados" /> Comunicados</h2>
      @if (svc.comunales().length === 0) { <p class="vacio">Aún no hay comunicados.</p> }
      <ul class="notifs">
        @for (n of svc.comunales(); track n.id) {
          <li class="notif">
            <span class="notif__ico" [style.background]="color(n.tipo)"><app-icono [nombre]="icono(n.tipo)" [tam]="22" /></span>
            <div class="notif__txt">
              <strong>{{ n.titulo }}</strong>
              <span>{{ f.fechaLarga(n.fecha) }} · {{ f.horaLegible(n.hora) }}</span>
            </div>
            <a class="btn btn-secundario btn-chico" [routerLink]="['/comunicados', n.comunicadoId]">Ver detalle</a>
          </li>
        }
      </ul>
    </div>`,
  styles: [`
    .notifs{list-style:none;margin:0;padding:0;display:grid;gap:10px}
    .notif{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--borde);border-radius:14px;padding:12px 14px;flex-wrap:wrap}
    .notif--nueva{border-left:6px solid var(--rojo)}
    .notif__ico{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:#fff;flex:none}
    .notif__txt{flex:1 1 220px;display:grid;gap:2px}
    .notif__txt span,.notif__txt small{color:var(--texto-2)}
  `],
})
export class NotificacionesPage implements OnDestroy {
  protected auth = inject(AuthService);
  protected svc = inject(NotificacionesService);
  private perfil = inject(PerfilService);
  protected f = { fechaLarga, horaLegible, momentoLima };

  color(t: string) { return defComunicado(t as never).color; }
  icono(t: string) { return defComunicado(t as never).icono; }
  leer(n: NotificacionPersonal) { if (!n.leida) this.svc.marcarLeida(n).catch(() => undefined); }

  ngOnDestroy() {
    // Al salir de la bandeja, los comunicados quedan como vistos.
    this.perfil.marcarNotificacionesVistas().catch(() => undefined);
  }
}
