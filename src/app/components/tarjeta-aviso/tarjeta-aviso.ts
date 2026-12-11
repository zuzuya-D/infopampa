import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Aviso, ETIQUETA_ESTADO, ETIQUETA_TIPO_CORTA, defTipo } from '../../models/aviso.model';
import { fechaCorta, horaLegible } from '../../utils/fecha';
import { formatoSoles } from '../../utils/texto';
import { Icono } from '../icono/icono';

@Component({
  selector: 'app-tarjeta-aviso',
  imports: [Icono, RouterLink],
  templateUrl: './tarjeta-aviso.html',
  styleUrl: './tarjeta-aviso.css',
})
export class TarjetaAviso {
  readonly a = input.required<Aviso>();
  readonly fotoUrl = input<string | null>(null);
  readonly mostrarEstado = input(false);
  readonly verDetalle = input(true);

  protected def = computed(() => defTipo(this.a().tipo));
  protected etiqueta = computed(() => ETIQUETA_TIPO_CORTA[this.a().tipo]);
  protected estado = computed(() => ETIQUETA_ESTADO[this.a().estado]);
  protected fecha = computed(() => fechaCorta(this.a().fecha));
  protected hora = computed(() => horaLegible(this.a().hora));
  protected precio = computed(() => formatoSoles(this.a().precio));
}
