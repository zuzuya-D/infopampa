import { Component, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

/** Recuadro verde de confirmación tras una acción (p. ej. «Aviso eliminado»). */
@Component({
  selector: 'app-exito',
  template: `
    <div class="ex" role="status" tabindex="-1">
      <span class="ex__ico" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      <span class="ex__txt">
        <strong>{{ titulo() }}</strong>
        <span>{{ texto() }}</span>
        @if (extra()) { <small>{{ extra() }}</small> }
      </span>
      <button type="button" class="ex__cerrar" (click)="cerrar.emit()" aria-label="Cerrar mensaje">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>`,
  styles: [`
    .ex { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; padding: 16px 16px 16px 14px;
      border: 1px solid #c9dfba; border-radius: 10px; background: #e8f3e0; }
    .ex:focus { outline: none; }
    .ex__ico { flex: none; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: #0b3d22; color: #fff; }
    .ex__txt { flex: 1; display: grid; gap: 4px; }
    .ex__txt strong { color: #13240f; font-size: 1.2rem; }
    .ex__txt span { color: #26301f; font-size: 0.95rem; }
    .ex__txt small { color: #3e4a3b; font-size: 0.85rem; }
    .ex__cerrar { flex: none; align-self: flex-start; width: 34px; height: 34px; display: grid; place-items: center;
      border: 0; border-radius: 6px; background: transparent; color: #3e4a3b; cursor: pointer; }
    .ex__cerrar:hover { background: rgba(255, 255, 255, 0.6); }
    .ex__cerrar:focus-visible { outline: 3px solid #f5c518; outline-offset: 2px; }
  `],
})
export class Exito {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
  readonly extra = input<string>('');
  readonly cerrar = output<void>();
  private el = inject(ElementRef<HTMLElement>);

  constructor() {
    // Lleva el foco (y la vista) al mensaje para que se note tras cerrar el diálogo.
    afterNextRender(() => {
      const caja = this.el.nativeElement.querySelector('.ex') as HTMLElement | null;
      caja?.focus({ preventScroll: true });
      caja?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }
}
