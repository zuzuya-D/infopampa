import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogosService } from '../../services/dialogos.service';
import { Icono } from '../icono/icono';

/** Diálogo de confirmación: cabecera con ícono, recuadro de lo afectado, mensaje, nota y botones. */
@Component({
  selector: 'app-confirmar',
  imports: [FormsModule, Icono],
  templateUrl: './confirmar.html',
  styleUrl: './confirmar.css',
})
export class Confirmar {
  svc = inject(DialogosService);
  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  motivo = '';
  intento = signal(false);

  constructor() {
    effect(() => {
      const c = this.svc.confirmacion();
      const d = this.dlg().nativeElement;
      if (c && !d.open) { this.motivo = ''; this.intento.set(false); d.showModal(); }
      if (!c && d.open) d.close();
    });
  }

  responder(ok: boolean) {
    const c = this.svc.confirmacion();
    if (!c) return;
    if (ok && c.pedirMotivo && !this.motivo.trim()) { this.intento.set(true); return; }
    c.resolver({ ok, motivo: this.motivo.trim() });
    this.svc.confirmacion.set(null);
  }
}
