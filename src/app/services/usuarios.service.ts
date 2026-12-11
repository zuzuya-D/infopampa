import { Injectable, inject } from '@angular/core';
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import { AuthService } from './auth.service';
import { EstadoCuenta, Usuario } from '../models/usuario.model';

/** Gestión de cuentas. Cada cambio queda limitado por las reglas de Firestore:
 *  el administrador solo designa o retira autoridades y no toca al superadministrador
 *  ni a otros administradores; solo el superadministrador maneja administradores. */
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private auth = inject(AuthService);

  escucharTodos(cb: (u: Usuario[]) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(query(collection(db, 'usuarios'), orderBy('nombreBusqueda')),
      (s) => cb(s.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Usuario, 'uid'>) }))), err);
  }

  escucharUno(uid: string, cb: (u: Usuario | null) => void, err?: (e: Error) => void): Unsubscribe {
    return onSnapshot(doc(db, 'usuarios', uid), (d) => cb(d.exists() ? { uid: d.id, ...(d.data() as Omit<Usuario, 'uid'>) } : null), err);
  }

  cambiarRol(uid: string, rol: Usuario['rol']) {
    return updateDoc(doc(db, 'usuarios', uid), {
      rol,
      rolAsignadoPor: this.auth.usuario()!.uid,
      rolAsignadoEn: serverTimestamp(),
    });
  }

  cambiarEstado(uid: string, estado: EstadoCuenta, motivo: string) {
    return updateDoc(doc(db, 'usuarios', uid), {
      estado,
      motivoEstado: estado === 'activo' ? null : motivo.trim(),
      estadoCambiadoPor: this.auth.usuario()!.uid,
      estadoCambiadoEn: serverTimestamp(),
    });
  }

  /** ¿Puede el usuario actual administrar esta cuenta? (la interfaz refleja las reglas). */
  puedeAdministrar(objetivo: Usuario): boolean {
    const yo = this.auth.usuario()?.uid;
    if (!yo || objetivo.uid === yo || objetivo.uid === this.auth.superUid()) return false;
    if (this.auth.esSuper()) return true;
    return this.auth.rol() === 'administrador' && objetivo.rol !== 'administrador';
  }
}
