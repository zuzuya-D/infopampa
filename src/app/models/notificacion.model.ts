export interface NotificacionComunal {
  id: string; // = id del comunicado (una por comunicado)
  comunicadoId: string;
  titulo: string;
  tipo: string;
  fecha: string;
  hora: string;
  creadoEn: { toDate(): Date } | null;
}

export interface NotificacionPersonal {
  id: string; // aviso-{avisoId}
  avisoId: string;
  titulo: string;
  decision: 'aprobado' | 'rechazado';
  motivo: string | null;
  leida: boolean;
  creadoEn: { toDate(): Date } | null;
}
