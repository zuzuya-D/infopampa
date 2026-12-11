import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { TipoAviso } from '../../models/aviso.model';
import { AuthService } from '../../services/auth.service';

interface Opcion { tipo: TipoAviso; texto: string; }

/** Paso 1 de «Crear aviso»: elegir el tipo. */
@Component({
  selector: 'app-crear-aviso',
  imports: [RouterLink, BarraHabitante],
  templateUrl: './crear-aviso.page.html',
  styleUrl: './crear-aviso.page.css',
})
export class CrearAvisoPage {
  protected auth = inject(AuthService);
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  protected objetos: Opcion[] = [
    { tipo: 'perdido', texto: 'Perdí un objeto' },
    { tipo: 'encontrado', texto: 'Encontré un objeto' },
  ];
  protected anuncios: Opcion[] = [
    { tipo: 'venta', texto: 'En venta' },
    { tipo: 'alquiler', texto: 'En alquiler' },
    { tipo: 'servicio', texto: 'Servicios' },
    { tipo: 'otro', texto: 'Otros anuncios' },
  ];
}
