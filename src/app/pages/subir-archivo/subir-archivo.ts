import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, Timestamp, Unsubscribe } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { SupabaseService } from '../../services/supabase';
import { AuthService } from '../../services/auth.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';

interface ArchivoGuardado {
  id: string;
  url: string;
  nombre: string;
  tipo: string;
  tamano: number;
  creadoEn: Timestamp | null;
}

const MAX = 5 * 1024 * 1024;

/** Sube un archivo a Supabase Storage (carpeta «archivos») y guarda su link en Firestore (colección «archivos»). */
@Component({
  selector: 'app-subir-archivo',
  imports: [RouterLink],
  templateUrl: './subir-archivo.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './subir-archivo.css'],
})
export class SubirArchivo implements OnDestroy {
  private supabase = inject(SupabaseService);
  protected auth = inject(AuthService);

  protected url = signal('');
  protected mensaje = signal('');
  protected error = signal(false);
  protected cargando = signal(false);
  protected esImagen = signal(false);
  protected lista = signal<ArchivoGuardado[] | null>(null);
  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);

  private sub: Unsubscribe = onSnapshot(
    query(collection(db, 'archivos'), orderBy('creadoEn', 'desc'), limit(20)),
    (s) => this.lista.set(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArchivoGuardado, 'id'>) }))),
    () => this.lista.set([]),
  );

  async subir(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;
    this.url.set('');
    this.error.set(false);
    if (archivo.size > MAX) {
      this.mensaje.set('El archivo no debe superar los 5 MB.');
      this.error.set(true);
      input.value = '';
      return;
    }
    this.cargando.set(true);
    this.mensaje.set('Subiendo archivo…');
    this.esImagen.set(archivo.type.startsWith('image/'));
    try {
      const direccion = await this.supabase.subirArchivo(archivo, 'archivos');
      this.mensaje.set('Guardando el link en Firebase…');
      await addDoc(collection(db, 'archivos'), {
        url: direccion,
        nombre: archivo.name.slice(0, 200),
        tipo: (archivo.type || 'desconocido').slice(0, 100),
        tamano: archivo.size,
        subidoPor: this.auth.usuario()!.uid,
        creadoEn: serverTimestamp(),
      });
      this.url.set(direccion);
      this.mensaje.set('Archivo subido a Supabase y link guardado en Firebase.');
    } catch (e) {
      console.error(e);
      this.mensaje.set('No se pudo subir el archivo. Revisa tu conexión e inténtalo de nuevo.');
      this.error.set(true);
    } finally {
      this.cargando.set(false);
      input.value = '';
    }
  }

  tamano(b: number) {
    return b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  }

  fecha(t: Timestamp | null) {
    return t ? t.toDate().toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'Guardando…';
  }

  ngOnDestroy() { this.sub(); }
}
