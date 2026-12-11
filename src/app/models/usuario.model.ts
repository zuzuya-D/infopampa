export type Rol = 'habitante' | 'autoridad' | 'administrador' | 'superadministrador';
export type EstadoCuenta = 'activo' | 'suspendido' | 'baja';

/** Documento usuarios/{uid}. El rol guardado nunca es «superadministrador»:
 *  ese cargo se deriva de config/sistema.superadminUid. */
export interface Usuario {
  uid: string;
  nombre: string;
  apellidos: string;
  nombreCompleto: string;
  nombreBusqueda: string;
  correo: string;
  celular: string;
  /** «superadministrador» solo se asigna desde la consola de Firebase. */
  rol: Rol;
  estado: EstadoCuenta;
  motivoEstado?: string | null;
  rolAsignadoPor?: string | null;
  rolAsignadoEn?: unknown;
  estadoCambiadoPor?: string | null;
  notifsVistasHasta?: unknown;
  creadoEn?: unknown;
  actualizadoEn?: unknown;
}

export const ETIQUETA_ROL: Record<Rol, string> = {
  habitante: 'Habitante',
  autoridad: 'Autoridad',
  administrador: 'Administrador',
  superadministrador: 'Superadministrador',
};
