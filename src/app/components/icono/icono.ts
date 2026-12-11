import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICONOS } from '../../utils/iconos';

@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="tam()" [attr.height]="tam()" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" [attr.stroke-width]="grosor()" stroke-linecap="round" stroke-linejoin="round">
      @for (d of trazos(); track $index) { <path [attr.d]="d" /> }
    </svg>`,
  styles: [':host{display:inline-flex;flex:none;line-height:0}'],
})
export class Icono {
  readonly nombre = input.required<string>();
  readonly tam = input<number | string>(22);
  readonly grosor = input(2);
  protected trazos = computed(() => ICONOS[this.nombre()] ?? ICONOS['info']);
}
