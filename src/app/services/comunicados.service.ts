import { Injectable, inject } from '@angular/core';
import {
  collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, where, writeBatch, Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';
import { Comunicado, TipoComunicado } from '../models/comunicado.model';
import { ETIQUETA_ROL } from '../models/usuario.model';

export interface DatosComunicado {
  tipo: TipoComunicado;
  titulo: string;
  fecha: string;
  hora: string;
  lugar: string;
  descripcion: string;
}

function mapear(id: string, d: Record<string, unknown>): Comunicado {
  return { id, ...(d as Omit<Comunicado, 'id'>) };
}

@Injectable({ providedIn: 'root' })
export class ComunicadosService {
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private col = collection(db, 'comunicados');

  nuevoId(): string {
    return doc(this.col).id;
  }

  /** Publica el comunicado y su notificación comunal en una sola escritura.
   *  El id se genera una vez por formulario: un reintento no duplica ni el
   *  comunicado ni la notificación (una por comunicado y destinatario). */
  async publicar(id: string, d: DatosComunicado): Promise<void> {
    const u = this.auth.usuario()!;
    const rol = this.auth.rol()!;
    const ref = doc(this.col, id);
    const batch = writeBatch(db);
    batch.set(ref, {
      ...d,
      autorUid: u.uid,
      autorNombre: this.auth.perfil()?.nombreCompleto ?? u.displayName ?? '',
      autorCargo: ETIQUETA_ROL[rol],
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
    });
    batch.set(doc(db, 'notificaciones', id), {
      comunicadoId: id,
      titulo: d.titulo,
      tipo: d.tipo,
      fecha: d.fecha,
      hora: d.hora,
      autorUid: u.uid,
      creadoEn: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (e) {
      // ¿El intento anterior ya se guardó? Entonces no es un error.
      const previo = await getDoc(doc(db, 'notificaciones', id)).catch(() => null);
      if (!previo?.exists()) throw e;
    }
    this.api.llamar('pushComunicado', { comunicadoId: id }).catch((err) => console.warn('Push no enviado', err));
  }

  async editar(id: string, d: DatosComunicado): Promise<void> {
    const batch = writeBatch(db);
    batch.update(doc(this.col, id), { ...d, actualizadoEn: serverTimestamp() });
    batch.update(doc(db, 'notificaciones', id), { titulo: d.titulo, tipo: d.tipo, fecha: d.fecha, hora: d.hora });
    await batch.commit();
  }

  /** Retira el comunicado de listas, agenda y notificaciones. */
  async retirar(id: string): Promise<void> {
    const batch = writeBatch(db);
    batch.delete(doc(this.col, id));
    batch.delete(doc(db, 'notificaciones', id));
    await batch.commit();
  }

  escucharTodos(cb: (c: Comunicado[]) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(query(this.col, orderBy('fecha', 'desc'), orderBy('hora', 'asc')),
      (s) => cb(s.docs.map((x) => mapear(x.id, x.data()))), err);
  }

  /** Actividades entre dos fechas AAAA-MM-DD (inclusive), para el calendario. */
  escucharRango(desde: string, hasta: string, cb: (c: Comunicado[]) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(query(this.col, where('fecha', '>=', desde), where('fecha', '<=', hasta), orderBy('fecha'), orderBy('hora')),
      (s) => cb(s.docs.map((x) => mapear(x.id, x.data()))), err);
  }

  escucharMios(cb: (c: Comunicado[]) => void, err?: (e: Error) => void): Unsubscribe {
    const uid = this.auth.usuario()!.uid;
    return onSnapshot(query(this.col, where('autorUid', '==', uid), orderBy('fecha', 'desc')),
      (s) => cb(s.docs.map((x) => mapear(x.id, x.data()))), err);
  }

  escucharUno(id: string, cb: (c: Comunicado | null) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(doc(this.col, id), (x) => cb(x.exists() ? mapear(x.id, x.data()) : null), err);
  }
}
