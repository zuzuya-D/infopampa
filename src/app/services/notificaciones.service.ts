import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, updateDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import { AuthService } from './auth.service';
import { NotificacionComunal, NotificacionPersonal } from '../models/notificacion.model';

/** Notificaciones dentro de la app: comunicados oficiales (una por comunicado)
 *  y decisiones sobre los avisos propios. Quedan guardadas para consultarlas al volver. */
@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private auth = inject(AuthService);
  readonly comunales = signal<NotificacionComunal[]>([]);
  readonly personales = signal<NotificacionPersonal[]>([]);
  private subs: Unsubscribe[] = [];

  readonly sinLeer = computed(() => {
    const visto = (this.auth.perfil()?.notifsVistasHasta as { toMillis?(): number } | undefined)?.toMillis?.() ?? 0;
    const c = this.comunales().filter((n) => (n.creadoEn?.toDate().getTime() ?? Date.now()) > visto).length;
    const p = this.personales().filter((n) => !n.leida).length;
    return c + p;
  });

  constructor() {
    effect(() => {
      const u = this.auth.usuario();
      const activo = this.auth.listo() && this.auth.activo();
      this.subs.forEach((s) => s());
      this.subs = [];
      this.comunales.set([]);
      this.personales.set([]);
      if (!u || !activo) return;
      this.subs.push(onSnapshot(query(collection(db, 'notificaciones'), orderBy('creadoEn', 'desc'), limit(40)),
        (s) => this.comunales.set(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificacionComunal, 'id'>) }))),
        () => undefined));
      this.subs.push(onSnapshot(query(collection(db, 'usuarios', u.uid, 'bandeja'), orderBy('creadoEn', 'desc'), limit(40)),
        (s) => this.personales.set(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificacionPersonal, 'id'>) }))),
        () => undefined));
    });
  }

  marcarLeida(n: NotificacionPersonal) {
    return updateDoc(doc(db, 'usuarios', this.auth.usuario()!.uid, 'bandeja', n.id), { leida: true });
  }

  borrar(n: NotificacionPersonal) {
    return deleteDoc(doc(db, 'usuarios', this.auth.usuario()!.uid, 'bandeja', n.id));
  }
}
