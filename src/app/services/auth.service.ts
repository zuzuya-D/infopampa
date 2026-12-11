import { Injectable, computed, signal } from '@angular/core';
import {
  User, createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, Unsubscribe } from 'firebase/firestore';
import { auth, db } from './firebase';
import { Rol, Usuario } from '../models/usuario.model';
import { normalizar } from '../utils/texto';

export interface DatosRegistro { nombre: string; apellidos: string; correo: string; contrasena: string; }

/** Sesión, perfil y cargo vigentes. El cargo se lee siempre de Firestore
 *  (nunca del formulario) y se escucha en vivo: si un administrador lo cambia,
 *  el panel se actualiza sin recargar. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly usuario = signal<User | null>(null);
  readonly perfil = signal<Usuario | null>(null);
  readonly superUid = signal<string | null>(null);
  /** true cuando ya se sabe si hay sesión y se intentó leer el perfil. */
  readonly listo = signal(false);
  /** Hay sesión pero el documento de perfil no existe (registro interrumpido). */
  readonly perfilFaltante = signal(false);
  readonly errorPerfil = signal<string | null>(null);

  /** Igual que esSuper() en las reglas: UID en config/sistema o cargo «superadministrador» en el perfil. */
  readonly esSuper = computed(() => !!this.usuario() && (this.usuario()!.uid === this.superUid() || this.perfil()?.rol === 'superadministrador'));
  readonly rol = computed<Rol | null>(() => {
    if (this.esSuper()) return 'superadministrador';
    return this.perfil()?.rol ?? null;
  });
  readonly activo = computed(() => this.esSuper() || this.perfil()?.estado === 'activo');
  readonly puedeRevisar = computed(() => ['autoridad', 'administrador', 'superadministrador'].includes(this.rol() ?? ''));
  readonly puedePublicar = this.puedeRevisar;
  readonly esGestion = computed(() => ['administrador', 'superadministrador'].includes(this.rol() ?? ''));

  /** ¿Esta cuenta es la del superadministrador? */
  esCuentaSuper(u: Pick<Usuario, 'uid' | 'rol'>): boolean {
    return u.uid === this.superUid() || u.rol === 'superadministrador';
  }

  private cancelarPerfil: Unsubscribe | null = null;
  /** Aumenta en cada cambio de sesión: descarta respuestas de una sesión anterior. */
  private sesionActual = 0;
  private resolverListo!: () => void;
  private resuelto = false;
  private promesaListo = new Promise<void>((r) => (this.resolverListo = r));

  constructor() {
    onAuthStateChanged(auth, (u) => this.alCambiarSesion(u));
  }

  esperarListo(): Promise<void> {
    return this.promesaListo;
  }

  /** Espera a que el perfil del usuario indicado esté cargado. */
  async esperarSesion(uid: string): Promise<void> {
    const inicio = Date.now();
    while (Date.now() - inicio < 10000) {
      if (this.usuario()?.uid === uid && this.resuelto) return;
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  private async alCambiarSesion(u: User | null) {
    const id = ++this.sesionActual;
    this.reiniciarListo();
    this.cancelarPerfil?.();
    this.cancelarPerfil = null;
    this.usuario.set(u);
    this.perfil.set(null);
    this.perfilFaltante.set(false);
    this.errorPerfil.set(null);
    if (!u) {
      this.superUid.set(null);
      this.marcarListo();
      return;
    }
    try {
      const sis = await getDoc(doc(db, 'config', 'sistema'));
      if (id !== this.sesionActual) return;
      this.superUid.set((sis.data()?.['superadminUid'] as string) ?? null);
    } catch {
      if (id !== this.sesionActual) return;
      this.superUid.set(null);
    }
    this.cancelarPerfil = onSnapshot(
      doc(db, 'usuarios', u.uid),
      (snap) => {
        if (snap.exists()) {
          this.perfil.set({ uid: snap.id, ...(snap.data() as Omit<Usuario, 'uid'>) });
          this.perfilFaltante.set(false);
        } else if (!snap.metadata.fromCache) {
          this.perfil.set(null);
          this.perfilFaltante.set(true);
        } else {
          return; // esperar la respuesta del servidor
        }
        this.marcarListo();
      },
      (err) => {
        this.errorPerfil.set(err.message);
        this.marcarListo();
      },
    );
  }

  /** Nueva espera solo si la anterior ya se resolvió (un guard puede estar esperándola). */
  private reiniciarListo() {
    this.listo.set(false);
    if (this.resuelto) {
      this.resuelto = false;
      this.promesaListo = new Promise<void>((r) => (this.resolverListo = r));
    }
  }

  private marcarListo() {
    this.listo.set(true);
    this.resuelto = true;
    this.resolverListo();
  }

  /** Ruta del panel que corresponde al cargo vigente. */
  rutaPanel(): string {
    if (!this.usuario()) return '/acceso';
    if (this.perfilFaltante()) return '/completar-perfil';
    if (!this.activo()) return '/cuenta-inactiva';
    switch (this.rol()) {
      case 'superadministrador': return '/super';
      case 'administrador': return '/admin';
      case 'autoridad': return '/autoridad';
      default: return '/inicio';
    }
  }

  async iniciarSesion(correo: string, contrasena: string) {
    const cred = await signInWithEmailAndPassword(auth, correo.trim(), contrasena);
    await this.esperarSesion(cred.user.uid);
  }

  /** Crea la cuenta en Authentication y el perfil de habitante.
   *  Si la cuenta ya existe con esa contraseña y le falta el perfil, lo completa. */
  async registrar(d: DatosRegistro): Promise<void> {
    const correo = d.correo.trim();
    let u = auth.currentUser;
    if (!u || u.email?.toLowerCase() !== correo.toLowerCase()) {
      try {
        u = (await createUserWithEmailAndPassword(auth, correo, d.contrasena)).user;
      } catch (e) {
        if ((e as { code?: string }).code !== 'auth/email-already-in-use') throw e;
        // Reintento tras un fallo al guardar el perfil: entramos y comprobamos.
        try {
          u = (await signInWithEmailAndPassword(auth, correo, d.contrasena)).user;
        } catch {
          throw e;
        }
        const existe = await getDoc(doc(db, 'usuarios', u.uid));
        if (existe.exists()) {
          const err = new Error('Ya existe una cuenta con ese correo. Ingresa con tu contraseña.');
          (err as unknown as { code: string }).code = 'auth/email-already-in-use';
          throw err;
        }
      }
    }
    await this.crearPerfil(u, d.nombre, d.apellidos);
    await this.esperarSesion(u.uid);
  }

  async crearPerfil(u: User, nombre: string, apellidos: string, celular = '') {
    const nombreCompleto = `${nombre.trim()} ${apellidos.trim()}`.replace(/\s+/g, ' ');
    try {
      await updateProfile(u, { displayName: nombreCompleto });
    } catch { /* no crítico */ }
    try {
      await setDoc(doc(db, 'usuarios', u.uid), {
        nombre: nombre.trim(),
        apellidos: apellidos.trim(),
        nombreCompleto,
        nombreBusqueda: normalizar(nombreCompleto),
        correo: (u.email ?? '').toLowerCase(),
        celular: celular.trim(),
        rol: 'habitante',
        estado: 'activo',
        motivoEstado: null,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      });
    } catch (e) {
      const err = new Error('Tu cuenta se creó, pero no se pudo guardar tu perfil. Pulsa «Reintentar» para completarlo.');
      (err as unknown as { code: string; perfil: boolean }).perfil = true;
      throw err;
    }
  }

  enviarRecuperacion(correo: string) {
    return sendPasswordResetEmail(auth, correo.trim(), { url: `${location.origin}/acceso` });
  }

  cerrarSesion() {
    return signOut(auth);
  }
}
