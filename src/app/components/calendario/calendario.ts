import { Component, computed, input, model, output, signal } from '@angular/core';
import { Comunicado, estiloComunicado } from '../../models/comunicado.model';
import { DIAS_CORTOS, claveFecha, diaSemana, diasDelMes, fechaLarga, hoyLima, nombreMes, parseClave } from '../../utils/fecha';

interface Celda { clave: string; dia: number; actividades: Comunicado[]; }

/** Mes completo, semana de lunes a domingo, en hora de Pampamarca.
 *  Señales: hoy (verde claro + «Hoy»), con actividades (amarillo + puntos de color), seleccionado (borde verde). */
@Component({
  selector: 'app-calendario',
  imports: [],
  templateUrl: './calendario.html',
  styleUrl: './calendario.css',
})
export class Calendario {
  readonly actividades = input<Comunicado[]>([]);
  readonly seleccionado = model<string>(hoyLima());
  /** Diseño compacto de la autoridad: números en círculo, sin puntos de colores. */
  readonly simple = input(false);
  /** Variante de administración: hoy relleno y leyenda con «Fecha seleccionada». */
  readonly leyendaCompleta = input(false);
  protected letras = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  readonly mesCambiado = output<{ y: number; m: number }>();

  protected hoy = hoyLima();
  protected y = signal(parseClave(this.hoy).y);
  protected m = signal(parseClave(this.hoy).m);
  protected dias = DIAS_CORTOS;
  protected titulo = computed(() => nombreMes(this.y(), this.m()).replace(/ (\d{4})$/, ' de $1'));
  protected enMesActual = computed(() => { const h = parseClave(this.hoy); return h.y === this.y() && h.m === this.m(); });

  protected porDia = computed(() => {
    const mapa = new Map<string, Comunicado[]>();
    for (const a of this.actividades()) {
      const l = mapa.get(a.fecha) ?? [];
      l.push(a);
      mapa.set(a.fecha, l);
    }
    return mapa;
  });

  protected semanas = computed<(Celda | null)[][]>(() => {
    const y = this.y(), m = this.m();
    const desfase = (diaSemana(y, m, 1) + 6) % 7; // lunes = 0
    const celdas: (Celda | null)[] = Array(desfase).fill(null);
    for (let d = 1; d <= diasDelMes(y, m); d++) {
      const clave = claveFecha(y, m, d);
      celdas.push({ clave, dia: d, actividades: this.porDia().get(clave) ?? [] });
    }
    while (celdas.length % 7) celdas.push(null);
    const semanas: (Celda | null)[][] = [];
    for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
    return semanas;
  });

  /** Fija el mes visible (p. ej. al abrir una fecha concreta). */
  irA(clave: string) {
    const p = parseClave(clave);
    this.y.set(p.y);
    this.m.set(p.m);
    this.seleccionado.set(clave);
    this.mesCambiado.emit({ y: p.y, m: p.m });
  }

  mover(delta: number) {
    let m = this.m() + delta, y = this.y();
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    this.y.set(y);
    this.m.set(m);
    this.mesCambiado.emit({ y, m });
  }

  irHoy() {
    this.irA(this.hoy);
  }

  elegir(c: Celda) {
    this.seleccionado.set(c.clave);
  }

  /** Flechas del teclado dentro de la cuadrícula. */
  teclado(ev: KeyboardEvent, c: Celda) {
    const pasos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const paso = pasos[ev.key];
    if (!paso) return;
    ev.preventDefault();
    const p = parseClave(c.clave);
    const d = new Date(Date.UTC(p.y, p.m - 1, p.d + paso));
    const nueva = claveFecha(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (d.getUTCMonth() + 1 !== this.m() || d.getUTCFullYear() !== this.y()) this.irA(nueva);
    else this.seleccionado.set(nueva);
    setTimeout(() => (document.querySelector(`[data-dia="${nueva}"]`) as HTMLElement | null)?.focus());
  }

  protected etiquetaDia(c: Celda): string {
    let t = fechaLarga(c.clave);
    if (c.clave === this.hoy) t += ', hoy';
    if (c.actividades.length) t += `, ${c.actividades.length} ${c.actividades.length === 1 ? 'actividad' : 'actividades'}`;
    return t;
  }

  protected color(a: Comunicado) {
    return estiloComunicado(a.tipo).borde;
  }
}
