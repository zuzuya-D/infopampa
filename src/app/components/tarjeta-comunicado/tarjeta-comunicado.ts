import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Comunicado, defComunicado } from '../../models/comunicado.model';
import { fechaLarga, horaLegible } from '../../utils/fecha';
import { Icono } from '../icono/icono';

/** Tarjeta vertical tipo volante: encabezado de color con ícono propio,
 *  fecha, hora, lugar y la descripción completa. */
@Component({
  selector: 'app-tarjeta-comunicado',
  imports: [Icono, RouterLink],
  template: `
    <article class="volante" [style.--c]="def().color" [style.--f]="def().fondo" [attr.aria-labelledby]="'vt-' + c().id">
      <header class="volante__cab">
        <span class="volante__icono"><app-icono [nombre]="def().icono" [tam]="30" /></span>
        <div>
          <p class="volante__tipo">{{ def().nombre }}</p>
          <h3 class="volante__titulo" [id]="'vt-' + c().id">
            @if (enlace()) { <a [routerLink]="['/comunicados', c().id]">{{ c().titulo }}</a> } @else { {{ c().titulo }} }
          </h3>
        </div>
      </header>
      <dl class="volante__datos">
        <div><dt><app-icono nombre="calendario" [tam]="20" /> Fecha</dt><dd>{{ fecha() }}</dd></div>
        <div><dt><app-icono nombre="reloj" [tam]="20" /> Hora</dt><dd>{{ hora() }}</dd></div>
        <div><dt><app-icono nombre="ubicacion" [tam]="20" /> Lugar</dt><dd>{{ c().lugar }}</dd></div>
      </dl>
      @if (c().descripcion) {
        <div class="volante__desc">
          <p class="volante__desc-et">{{ etiquetaDesc() }}</p>
          <p class="volante__desc-txt">{{ c().descripcion }}</p>
        </div>
      }
      <p class="volante__pie">{{ c().autorNombre }} · {{ c().autorCargo }}</p>
      <div class="volante__acciones"><ng-content /></div>
    </article>`,
  styleUrl: './tarjeta-comunicado.css',
})
export class TarjetaComunicado {
  readonly c = input.required<Comunicado>();
  readonly enlace = input(true);
  protected def = computed(() => defComunicado(this.c().tipo));
  protected fecha = computed(() => fechaLarga(this.c().fecha));
  protected hora = computed(() => horaLegible(this.c().hora));
  protected etiquetaDesc = computed(() => ({
    asamblea: 'Agenda', faena: 'Herramientas e indicaciones', reunion: 'Detalle', invitacion: 'Mensaje', otro: 'Detalle',
  } as Record<string, string>)[this.c().tipo] ?? 'Detalle');
}
