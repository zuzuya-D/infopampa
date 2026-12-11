import { Injectable, inject } from '@angular/core';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { AuthService } from './auth.service';
import { normalizar } from '../utils/texto';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private auth = inject(AuthService);

  /** Solo los datos personales permitidos; las reglas rechazan cambios de cargo o estado. */
  async actualizarDatos(nombre: string, apellidos: string, celular: string) {
    const uid = this.auth.usuario()!.uid;
    const nombreCompleto = `${nombre.trim()} ${apellidos.trim()}`.replace(/\s+/g, ' ');
    await updateDoc(doc(db, 'usuarios', uid), {
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      nombreCompleto,
      nombreBusqueda: normalizar(nombreCompleto),
      celular: celular.replace(/\s+/g, ''),
      actualizadoEn: serverTimestamp(),
    });
  }

  marcarNotificacionesVistas() {
    const uid = this.auth.usuario()?.uid;
    if (!uid) return Promise.resolve();
    return updateDoc(doc(db, 'usuarios', uid), { notifsVistasHasta: serverTimestamp() });
  }
}
