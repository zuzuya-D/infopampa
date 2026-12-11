import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PushBanner } from '../../components/push-banner';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { AuthService } from '../../services/auth.service';
import { ComunidadService } from '../../services/comunidad.service';

export interface Acceso { ruta: string; icono: string; titulo: string; texto: string; color: string; num?: number; }

/** Accesos que usan los paneles de autoridad y administrador. */
export const ACCESOS_COMUNIDAD: Acceso[] = [
  { ruta: '/comunicados', icono: 'comunicados', titulo: 'Comunicados de asamblea y faenas', texto: 'Avisos oficiales de las autoridades', color: '#0b4f9c' },
  { ruta: '/calendario', icono: 'calendario', titulo: 'Calendario comunal', texto: 'Qué ocurre cada día', color: '#9a3412' },
  { ruta: '/objetos', icono: 'objetos', titulo: 'Objetos perdidos y encontrados', texto: 'Busca o reporta un objeto', color: '#c8102e' },
  { ruta: '/anuncios', icono: 'anuncios', titulo: 'Anuncio y ofrezco', texto: 'Ventas, alquileres y servicios', color: '#1b7f4b' },
];

interface Tarjeta { ruta: string; ilus: 'megafono' | 'calendario' | 'lupa' | 'tienda'; fondo: string; titulo: string; texto: string; }

/** Panel del habitante: barra propia, saludo con foto y las cuatro secciones. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, PushBanner, BarraHabitante],
  templateUrl: './inicio.page.html',
  styleUrl: './inicio.page.css',
})
export class InicioPage {
  protected auth = inject(AuthService);
  protected comunidad = inject(ComunidadService).datos;

  protected nombre = computed(() => this.auth.perfil()?.nombre?.split(/\s+/)[0] ?? '');
  /** "Distrito de Talavera, Andahuaylas, …" → "Talavera". */
  protected distrito = computed(() => this.comunidad().ubicacion.replace(/^distrito de\s+/i, '').split(',')[0].trim());

  protected tarjetas: Tarjeta[] = [
    { ruta: '/comunicados', ilus: 'megafono', fondo: '#fdf0c4', titulo: 'Comunicados de asamblea y faenas', texto: 'Lee las convocatorias de las autoridades.' },
    { ruta: '/calendario', ilus: 'calendario', fondo: '#fbe7b0', titulo: 'Calendario comunal', texto: 'Consulta las actividades del mes.' },
    { ruta: '/objetos', ilus: 'lupa', fondo: '#d6f0f7', titulo: 'Objetos perdidos y encontrados', texto: 'Busca un objeto o reporta un hallazgo.' },
    { ruta: '/anuncios', ilus: 'tienda', fondo: '#fde1d3', titulo: 'Anuncio y ofrezco', texto: 'Encuentra productos, alquileres y servicios.' },
  ];
}
