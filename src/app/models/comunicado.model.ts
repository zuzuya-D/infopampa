export type TipoComunicado = 'asamblea' | 'faena' | 'reunion' | 'invitacion' | 'otro';

export interface Comunicado {
  id: string;
  tipo: TipoComunicado;
  titulo: string;
  /** AAAA-MM-DD en hora de Pampamarca (America/Lima). */
  fecha: string;
  /** HH:mm */
  hora: string;
  lugar: string;
  descripcion: string;
  autorUid: string;
  autorNombre: string;
  autorCargo: string;
  creadoEn: { toDate(): Date } | null;
  actualizadoEn: { toDate(): Date } | null;
}

export interface DefTipoComunicado {
  tipo: TipoComunicado;
  nombre: string;
  icono: string;
  color: string;
  fondo: string;
  ayudaDescripcion: string;
}

export const TIPOS_COMUNICADO: DefTipoComunicado[] = [
  { tipo: 'asamblea', nombre: 'Asamblea', icono: 'asamblea', color: '#0b4f9c', fondo: '#e8f1fc',
    ayudaDescripcion: 'Puedes escribir los puntos de agenda.' },
  { tipo: 'faena', nombre: 'Faena', icono: 'faena', color: '#9a3412', fondo: '#fdf0e6',
    ayudaDescripcion: 'Indica qué herramientas llevar (pico, pala, carretilla…).' },
  { tipo: 'reunion', nombre: 'Reunión', icono: 'reunion', color: '#0f766e', fondo: '#e6f6f4',
    ayudaDescripcion: 'Indica el tema y quiénes deben asistir.' },
  { tipo: 'invitacion', nombre: 'Invitación', icono: 'invitacion', color: '#be185d', fondo: '#fdecf4',
    ayudaDescripcion: 'Por ejemplo, una invitación de matrimonio o celebración.' },
  { tipo: 'otro', nombre: 'Otra actividad', icono: 'actividad', color: '#4338ca', fondo: '#eef0fd',
    ayudaDescripcion: 'Describe la actividad.' },
];

export function defComunicado(tipo: TipoComunicado): DefTipoComunicado {
  return TIPOS_COMUNICADO.find((t) => t.tipo === tipo) ?? TIPOS_COMUNICADO[4];
}

/** Colores de las tarjetas y puntos del calendario por tipo (diseño del habitante):
 *  franja/punto, título, fondo de la etiqueta. */
export interface EstiloComunicado { borde: string; titulo: string; chip: string; chipTxt: string; }

export const ESTILOS_COMUNICADO: Record<TipoComunicado, EstiloComunicado> = {
  asamblea: { borde: '#6aaa2a', titulo: '#3f8a12', chip: '#e3f0cf', chipTxt: '#1d2318' },
  faena: { borde: '#f5b819', titulo: '#9a4a0c', chip: '#fde9a6', chipTxt: '#1d2318' },
  reunion: { borde: '#14a39a', titulo: '#0f6b64', chip: '#d3f0ec', chipTxt: '#1d2318' },
  invitacion: { borde: '#a46ee0', titulo: '#5b2a9a', chip: '#ece0fa', chipTxt: '#3d1c6b' },
  otro: { borde: '#6d6fd8', titulo: '#3b3ca8', chip: '#e3e4fb', chipTxt: '#1d2318' },
};

export function estiloComunicado(tipo: TipoComunicado): EstiloComunicado {
  return ESTILOS_COMUNICADO[tipo] ?? ESTILOS_COMUNICADO.otro;
}
