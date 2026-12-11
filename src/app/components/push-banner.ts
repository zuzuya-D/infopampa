import { Component, OnInit, inject } from '@angular/core';
import { PushService } from '../services/push.service';
import { MensajesService } from '../services/mensajes.service';
import { Icono } from './icono/icono';

/** Invita a activar las notificaciones push en equipos compatibles. */
@Component({
  selector: 'app-push-banner',
  imports: [Icono],
  template: `
    @if (push.estado() === 'pendiente') {
      <div class="aviso-caja push">
        <app-icono nombre="campana" />
        <p>Recibe en este celular un aviso cuando se publique un comunicado oficial.</p>
        <button type="button" class="btn btn-primario btn-chico" (click)="activar()">Activar notificaciones</button>
      </div>
    }`,
  styles: [`.push{flex-wrap:wrap;align-items:center;margin-top:18px}.push p{flex:1 1 220px}`],
})
export class PushBanner implements OnInit {
  protected push = inject(PushService);
  private mensajes = inject(MensajesService);

  ngOnInit() {
    this.push.evaluar().catch(() => undefined);
  }

  async activar() {
    try {
      const e = await this.push.activar();
      if (e === 'activo') this.mensajes.mostrar('Notificaciones activadas en este equipo.');
      else if (e === 'bloqueado') this.mensajes.mostrar('Las notificaciones están bloqueadas en el navegador. Puedes permitirlas desde la configuración del sitio.', 'info', 8000);
    } catch {
      this.mensajes.mostrar('No se pudieron activar las notificaciones en este equipo.', 'error');
    }
  }
}
