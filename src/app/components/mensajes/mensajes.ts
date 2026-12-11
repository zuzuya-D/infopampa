import { Component, inject } from '@angular/core';
import { MensajesService } from '../../services/mensajes.service';
import { Icono } from '../icono/icono';

@Component({
  selector: 'app-mensajes',
  imports: [Icono],
  template: `
    <div class="mensajes" aria-live="polite" role="status">
      @for (m of svc.lista(); track m.id) {
        <div class="mensaje" [class]="'mensaje mensaje--' + m.tipo">
          <app-icono [nombre]="m.tipo === 'error' ? 'alerta' : m.tipo === 'exito' ? 'aprobado' : 'info'" />
          <span>{{ m.texto }}</span>
          <button type="button" class="mensaje__cerrar" (click)="svc.cerrar(m.id)" aria-label="Cerrar mensaje"><app-icono nombre="x" [tam]="18" /></button>
        </div>
      }
    </div>`,
  styles: [`
    .mensajes{position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:60;display:grid;gap:8px;width:min(92vw,520px)}
    .mensaje{display:flex;align-items:center;gap:10px;padding:14px 12px 14px 16px;border-radius:14px;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.2);font-weight:600}
    .mensaje span{flex:1}
    .mensaje--exito{background:#1b6e3c}.mensaje--error{background:#b4152f}.mensaje--info{background:#0b3f80}
    .mensaje__cerrar{background:transparent;border:0;color:#fff;min-width:40px;min-height:40px;border-radius:10px;cursor:pointer}
    @media (min-width:900px){.mensajes{bottom:24px}}
  `],
})
export class Mensajes {
  svc = inject(MensajesService);
}
