import { Injectable } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseConfig } from '../../environments/supabase.config';

/** Cliente de Supabase Storage (bucket público «almacenamiento»).
 *  Devuelve siempre el link público, que es lo que se guarda en Firestore.
 *  La librería se carga solo al subir el primer archivo (no pesa en el arranque). */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private cliente: Promise<SupabaseClient> | null = null;
  private bucket = supabaseConfig.bucket;

  private supabase(): Promise<SupabaseClient> {
    this.cliente ??= import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }));
    return this.cliente;
  }

  /** Sube un archivo a la ruta indicada (carpeta/nombre) y devuelve su link público.
   *  Si ya existe (reintento de la misma subida) se reutiliza su link. */
  async subirEn(ruta: string, archivo: Blob, contentType?: string): Promise<string> {
    const { error } = await (await this.supabase()).storage.from(this.bucket)
      .upload(ruta, archivo, { contentType: contentType ?? (archivo.type || undefined), upsert: false });
    if (error && !/duplicate|already exists/i.test(error.message)) throw error;
    return this.linkPublico(ruta);
  }

  /** Sube un archivo a una carpeta con nombre único (marca de tiempo + nombre limpio). */
  async subirArchivo(archivo: File, carpeta = 'archivos'): Promise<string> {
    const limpio = archivo.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) || 'archivo';
    return this.subirEn(`${carpeta}/${Date.now()}-${limpio}`, archivo);
  }

  /** Link público del archivo (igual que getPublicUrl de Supabase). */
  linkPublico(ruta: string): string {
    return this.prefijo + ruta;
  }

  /** Prefijo común de todos los links del bucket. */
  get prefijo(): string {
    return `${supabaseConfig.url}/storage/v1/object/public/${this.bucket}/`;
  }
}
