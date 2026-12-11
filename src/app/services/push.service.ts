import { Injectable, inject, signal } from '@angular/core';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, app } from './firebase';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export type EstadoPush = 'no-compatible' | 'sin-configurar' | 'pendiente' | 'activo' | 'bloqueado';

/** Notificaciones push (Firebase Cloud Messaging) para equipos compatibles
 *  cuyos usuarios den permiso. El envío lo hace la función de confianza. */
@Injectable({ providedIn: 'root' })
export class PushService {
  private auth = inject(AuthService);
  readonly estado = signal<EstadoPush>('pendiente');
  private token: string | null = null;

  async evaluar(): Promise<EstadoPush> {
    const { isSupported } = await import('firebase/messaging');
    if (!(await isSupported().catch(() => false)) || !('Notification' in window)) return this.fijar('no-compatible');
    if (!environment.vapidKey) return this.fijar('sin-configurar');
    if (Notification.permission === 'denied') return this.fijar('bloqueado');
    if (Notification.permission === 'granted') {
      await this.registrarToken().catch(() => undefined);
      return this.fijar('activo');
    }
    return this.fijar('pendiente');
  }

  async activar(): Promise<EstadoPush> {
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') return this.fijar(permiso === 'denied' ? 'bloqueado' : 'pendiente');
    await this.registrarToken();
    return this.fijar('activo');
  }

  private fijar(e: EstadoPush) {
    this.estado.set(e);
    return e;
  }

  private async registrarToken() {
    const { getMessaging, getToken } = await import('firebase/messaging');
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(app);
    const token = await getToken(messaging, { vapidKey: environment.vapidKey, serviceWorkerRegistration: reg });
    const uid = this.auth.usuario()?.uid;
    if (!token || !uid) return;
    this.token = token;
    await setDoc(doc(db, 'dispositivos', token), { uid, actualizadoEn: serverTimestamp() });
  }

  /** Al cerrar sesión, el equipo deja de recibir avisos de esta cuenta. */
  async olvidarDispositivo() {
    if (this.token) await deleteDoc(doc(db, 'dispositivos', this.token)).catch(() => undefined);
    this.token = null;
  }
}
