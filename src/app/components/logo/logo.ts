import { Component, input } from '@angular/core';

/** Logotipo oficial de InfoPampa (montaña, sol y chacras). La imagen tiene fondo
 *  blanco: sobre las fotos del encabezado se muestra en una placa blanca. */
@Component({
  selector: 'app-logo',
  template: `<span class="logo" [class.logo--placa]="placa()"><img src="/img/logo-infopampa.png" alt="InfoPampa" [style.height.px]="alto()" /></span>`,
  styles: [`
    .logo { display: inline-flex; align-items: center; line-height: 0; }
    .logo img { width: auto; display: block; }
    .logo--placa { background: #fff; border-radius: 12px; padding: 6px 10px; box-shadow: 0 2px 10px rgba(0, 0, 0, .25); }
  `],
})
export class Logo {
  /** Alto de la imagen en píxeles. */
  readonly alto = input(34);
  readonly placa = input(false);
}
