export type TipoAviso = 'encontrado' | 'venta' | 'perdido' | 'alquiler' | 'otro' | 'servicio';
export type EstadoAviso = 'pendiente' | 'aprobado' | 'rechazado';
export type CategoriaAviso = 'objetos' | 'anuncios';

export interface Aviso {
  id: string;
  tipo: TipoAviso;
  categoria: CategoriaAviso;
  titulo: string;
  descripcion: string;
  celular: string;
  fotoRuta: string | null;
  /** Fecha del hallazgo o pérdida (AAAA-MM-DD), solo objetos. */
  fecha: string | null;
  hora: string | null;
  /** Lugar del hallazgo/pérdida, de venta, ubicación del terreno o del servicio, zona de referencia. */
  lugar: string;
  /** Precio en soles para venta y alquiler. */
  precio: number | null;
  autorUid: string;
  autorNombre: string;
  estado: EstadoAviso;
  motivoRechazo: string | null;
  revisadoPor: string | null;
  revisadoPorNombre: string | null;
  revisadoEn: { toDate(): Date } | null;
  creadoEn: { toDate(): Date } | null;
}

export interface DefTipoAviso {
  tipo: TipoAviso;
  categoria: CategoriaAviso;
  nombre: string;
  icono: string;
  color: string;
  etiquetaLugar: string;
  ayudaLugar: string;
  pideFecha: boolean;
  etiquetaFecha?: string;
  pidePrecio: boolean;
  etiquetaPrecio?: string;
  ejemploTitulo: string;
}

export const TIPOS_AVISO: DefTipoAviso[] = [
  { tipo: 'encontrado', categoria: 'objetos', nombre: 'Encontré un objeto', icono: 'encontrado', color: '#1b7f4b',
    etiquetaLugar: 'Lugar donde lo encontraste', ayudaLugar: 'Ej.: camino a la plaza, frente al colegio',
    pideFecha: true, etiquetaFecha: 'Fecha del hallazgo', pidePrecio: false, ejemploTitulo: 'Encontré llaves con llavero rojo' },
  { tipo: 'venta', categoria: 'anuncios', nombre: 'Producto en venta', icono: 'venta', color: '#c2410c',
    etiquetaLugar: 'Lugar de venta o entrega', ayudaLugar: 'Ej.: mi casa, junto a la plaza',
    pideFecha: false, pidePrecio: true, etiquetaPrecio: 'Precio de venta (S/)', ejemploTitulo: 'Vendo papa nativa a S/ 2 el kilo' },
  { tipo: 'perdido', categoria: 'objetos', nombre: 'Perdí un objeto', icono: 'perdido', color: '#c8102e',
    etiquetaLugar: 'Se perdió en…', ayudaLugar: 'Ej.: el camino al colegio',
    pideFecha: true, etiquetaFecha: 'Fecha de pérdida', pidePrecio: false, ejemploTitulo: 'Perdí mochila azul con cuadernos' },
  { tipo: 'alquiler', categoria: 'anuncios', nombre: 'Terreno en alquiler', icono: 'terreno', color: '#6b4f1d',
    etiquetaLugar: 'Ubicación del terreno', ayudaLugar: 'Ej.: sector alto, junto al reservorio',
    pideFecha: false, pidePrecio: true, etiquetaPrecio: 'Precio del alquiler (S/)', ejemploTitulo: 'Alquilo terreno para sembrar maíz' },
  { tipo: 'otro', categoria: 'anuncios', nombre: 'Otro anuncio', icono: 'otro', color: '#6d28d9',
    etiquetaLugar: 'Lugar o zona de referencia', ayudaLugar: 'Ej.: local comunal',
    pideFecha: false, pidePrecio: false, ejemploTitulo: 'Trueque de semillas de haba' },
  { tipo: 'servicio', categoria: 'anuncios', nombre: 'Anunciar un servicio', icono: 'servicio', color: '#0b5cad',
    etiquetaLugar: 'Ubicación', ayudaLugar: 'Ej.: Pampamarca y anexos',
    pideFecha: false, pidePrecio: false, ejemploTitulo: 'Arado con tractor agrícola' },
];

export function defTipo(tipo: TipoAviso): DefTipoAviso {
  return TIPOS_AVISO.find((t) => t.tipo === tipo)!;
}

export const ETIQUETA_ESTADO: Record<EstadoAviso, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

/** Etiqueta corta usada en tarjetas y filtros. */
export const ETIQUETA_TIPO_CORTA: Record<TipoAviso, string> = {
  encontrado: 'Encontrado',
  perdido: 'Perdido',
  venta: 'En venta',
  alquiler: 'En alquiler',
  servicio: 'Servicio',
  otro: 'Otro anuncio',
};

/** Etiqueta del tipo en las listas de revisión (diseño de autoridad y administración). */
export const TIPO_AVISO_TXT: Record<TipoAviso, string> = {
  perdido: 'Objeto perdido', encontrado: 'Objeto encontrado', venta: 'Producto en venta',
  alquiler: 'Alquiler de terreno', servicio: 'Servicio', otro: 'Otro anuncio',
};
