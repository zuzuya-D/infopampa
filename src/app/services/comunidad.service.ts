import { Injectable, signal } from '@angular/core';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { COMUNIDAD_POR_DEFECTO, Comunidad } from '../models/comunidad.model';

@Injectable({ providedIn: 'root' })
export class ComunidadService {
  readonly datos = signal<Comunidad>(COMUNIDAD_POR_DEFECTO);
  private iniciado = false;

  iniciar() {
    if (this.iniciado) return;
    this.iniciado = true;
    onSnapshot(doc(db, 'config', 'comunidad'), (d) => {
      if (d.exists()) this.datos.set({ ...COMUNIDAD_POR_DEFECTO, ...(d.data() as Comunidad) });
    }, () => { this.iniciado = false; });
  }

  guardar(c: Comunidad) {
    return setDoc(doc(db, 'config', 'comunidad'), {
      nombre: c.nombre.trim(), ubicacion: c.ubicacion.trim(), descripcion: c.descripcion.trim(),
      actualizadoEn: serverTimestamp(),
    });
  }
}
