import { environment } from '../../environments/environment';

const TZ = environment.zonaHoraria; // America/Lima

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const NOMBRES_MES = MESES;
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function partesLima(d: Date): { y: number; m: number; d: number } {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const [y, m, dd] = f.format(d).split('-').map(Number);
  return { y, m, d: dd };
}

/** Fecha de hoy en Pampamarca como AAAA-MM-DD. */
export function hoyLima(): string {
  const p = partesLima(new Date());
  return claveFecha(p.y, p.m, p.d);
}

export function claveFecha(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseClave(clave: string): { y: number; m: number; d: number } {
  const [y, m, d] = clave.split('-').map(Number);
  return { y, m, d };
}

/** Día de la semana (0=domingo) de una fecha civil, independiente de la zona del navegador. */
export function diaSemana(y: number, m: number, d: number): number {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function diasDelMes(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** «sábado 12 de diciembre de 2026» */
export function fechaLarga(clave: string | null | undefined): string {
  if (!clave) return '';
  const { y, m, d } = parseClave(clave);
  return `${DIAS[diaSemana(y, m, d)]} ${d} de ${MESES[m - 1]} de ${y}`;
}

/** «12 dic. 2026» */
export function fechaCorta(clave: string | null | undefined): string {
  if (!clave) return '';
  const { y, m, d } = parseClave(clave);
  return `${d} ${MESES[m - 1].slice(0, 3)}. ${y}`;
}

/** «9:00 a. m.» desde «09:00» */
export function horaLegible(hora: string | null | undefined): string {
  if (!hora) return '';
  const [h, mi] = hora.split(':').map(Number);
  const sufijo = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mi).padStart(2, '0')} ${sufijo}`;
}

/** Fecha y hora de un Timestamp de Firestore mostrada en hora de Pampamarca. */
export function momentoLima(ts: { toDate(): Date } | null | undefined): string {
  if (!ts) return '';
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(ts.toDate());
}

export function nombreMes(y: number, m: number): string {
  const n = MESES[m - 1];
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} ${y}`;
}
