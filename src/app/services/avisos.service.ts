import { Injectable, inject } from '@angular/core';
import {
  collection, deleteDoc, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp,
  setDoc, where, Unsubscribe, getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { AuthService } from './auth.service';
import { FotosService } from './fotos.service';
import { ApiService } from './api.service';
import { Aviso, EstadoAviso, TipoAviso, defTipo } from '../models/aviso.model';

export interface NuevoAviso {
  tipo: TipoAviso;
  titulo: string;
  descripcion: string;
  celular: string;
  fecha: string | null;
  hora: string | null;
  lugar: string;
  precio: number | null;
  fotoRuta: string | null;
}

export class DecisionTomadaError extends Error {
  constructor(public vigente: Aviso) {
    super(`Otro responsable ya revisó este aviso: está «${vigente.estado}».`);
  }
}

function mapear(id: string, data: Record<string, unknown>): Aviso {
  return { id, ...(data as Omit<Aviso, 'id'>) };
}

@Injectable({ providedIn: 'root' })
export class AvisosService {
  private auth = inject(AuthService);
  private fotos = inject(FotosService);
  private api = inject(ApiService);
  private col = collection(db, 'avisos');

  nuevoId(): string {
    return doc(this.col).id;
  }

  async crear(id: string, a: NuevoAviso): Promise<void> {
    const u = this.auth.usuario()!;
    const p = this.auth.perfil();
    await setDoc(doc(this.col, id), {
      ...a,
      categoria: defTipo(a.tipo).categoria,
      autorUid: u.uid,
      autorNombre: p?.nombreCompleto ?? u.displayName ?? '',
      estado: 'pendiente',
      motivoRechazo: null,
      revisadoPor: null,
      revisadoPorNombre: null,
      revisadoEn: null,
      creadoEn: serverTimestamp(),
    });
  }

  /** Avisos publicados de una sección (consulta acorde a las reglas: estado == aprobado). */
  escucharPublicados(categoria: 'objetos' | 'anuncios' | null, cb: (a: Aviso[]) => void, err?: (e: Error) => void): Unsubscribe {
    const filtros = [where('estado', '==', 'aprobado')];
    if (categoria) filtros.push(where('categoria', '==', categoria));
    return onSnapshot(query(this.col, ...filtros, orderBy('revisadoEn', 'desc')),
      (s) => cb(s.docs.map((d) => mapear(d.id, d.data()))), err);
  }

  escucharMios(cb: (a: Aviso[]) => void, err?: (e: Error) => void): Unsubscribe {
    const uid = this.auth.usuario()!.uid;
    return onSnapshot(query(this.col, where('autorUid', '==', uid), orderBy('creadoEn', 'desc')),
      (s) => cb(s.docs.map((d) => mapear(d.id, d.data()))), err);
  }

  escucharPendientes(cb: (a: Aviso[]) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(query(this.col, where('estado', '==', 'pendiente'), orderBy('creadoEn', 'asc')),
      (s) => cb(s.docs.map((d) => mapear(d.id, d.data()))), err);
  }

  /** Todos los avisos, de cualquier estado (solo revisores, según las reglas). */
  escucharTodos(cb: (a: Aviso[]) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(query(this.col, orderBy('creadoEn', 'desc')),
      (s) => cb(s.docs.map((d) => mapear(d.id, d.data()))), err);
  }

  escucharUno(id: string, cb: (a: Aviso | null) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(doc(this.col, id), (d) => cb(d.exists() ? mapear(d.id, d.data()) : null), err);
  }

  /** Aprueba o rechaza dentro de una transacción: si otro responsable decidió primero,
   *  se conserva esa decisión y se lanza DecisionTomadaError con el estado vigente. */
  async decidir(aviso: Aviso, decision: Exclude<EstadoAviso, 'pendiente'>, motivo: string | null): Promise<void> {
    const u = this.auth.usuario()!;
    const nombre = this.auth.perfil()?.nombreCompleto ?? u.displayName ?? '';
    const ref = doc(this.col, aviso.id);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('El autor retiró este aviso.');
      const actual = mapear(snap.id, snap.data());
      if (actual.estado !== 'pendiente') throw new DecisionTomadaError(actual);
      tx.update(ref, {
        estado: decision,
        motivoRechazo: decision === 'rechazado' ? motivo!.trim() : null,
        revisadoPor: u.uid,
        revisadoPorNombre: nombre,
        revisadoEn: serverTimestamp(),
      });
      // Notificación personal para el autor (id fijo: una por aviso).
      tx.set(doc(db, 'usuarios', actual.autorUid, 'bandeja', `aviso-${actual.id}`), {
        avisoId: actual.id,
        titulo: actual.titulo,
        decision,
        motivo: decision === 'rechazado' ? motivo!.trim() : null,
        leida: false,
        creadoEn: serverTimestamp(),
      });
    });
    this.api.llamar('pushDecision', { avisoId: aviso.id }).catch(() => undefined);
  }

  /** Retira un aviso (autor o administrador). Primero se borra el documento, lo que
   *  corta de inmediato el acceso a la foto; después se limpia el archivo. */
  async retirar(aviso: Aviso): Promise<void> {
    await deleteDoc(doc(this.col, aviso.id));
    if (aviso.fotoRuta) await this.fotos.limpiar(aviso.id, aviso.fotoRuta);
  }

  async obtener(id: string): Promise<Aviso | null> {
    const d = await getDoc(doc(this.col, id));
    return d.exists() ? mapear(d.id, d.data()) : null;
  }
}
