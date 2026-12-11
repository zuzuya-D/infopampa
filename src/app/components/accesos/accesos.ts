import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../icono/icono';

export interface ItemAcceso { ruta: string; icono: string; titulo: string; texto: string; color: string; num?: number | null; query?: Record<string, string>; }

@Component({
  selector: 'app-accesos',
  imports: [RouterLink, Icono],
  template: `
    <div class="rejilla" [class.rejilla--3]="tres()">
      @for (a of items(); track a.ruta + a.titulo) {
        <a class="acceso-tarjeta" [routerLink]="a.ruta" [queryParams]="a.query" [style.--c]="a.color">
          <span class="acceso-tarjeta__icono"><app-icono [nombre]="a.icono" [tam]="30" /></span>
          <span class="acceso-tarjeta__txt"><strong>{{ a.titulo }}</strong><span>{{ a.texto }}</span></span>
          @if (a.num) { <span class="acceso-tarjeta__num" [attr.aria-label]="a.num + ' pendientes'">{{ a.num }}</span> }
        </a>
      }
    </div>`,
})
export class Accesos {
  readonly items = input.required<ItemAcceso[]>();
  readonly tres = input(true);
}
