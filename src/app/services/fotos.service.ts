import { Injectable, inject } from '@angular/core';
import { supabaseConfig } from '../../environments/supabase.config';
import { SupabaseService } from './supabase';
import { comprimirFoto } from '../utils/imagen';
import { TipoAviso } from '../models/aviso.model';
import { AuthService } from './auth.service';
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

/** Carpeta del bucket según el tipo de aviso (las reglas de Firestore validan lo mismo). */
export const CARPETA_TIPO: Record<TipoAviso, string> = {
  perdido: 'objetos-perdidos', encontrado: 'objetos-encontrados', venta: 'ventas',
  alquiler: 'alquileres', servicio: 'servicios', otro: 'otros',
};

const { url: SB_URL, publishableKey: SB_CLAVE, bucket: BUCKET } = supabaseConfig;

/** Fotos de avisos en Supabase Storage (bucket «almacenamiento»), en carpetas por tipo:
 *  ventas/<uid>/<avisoId>.jpg, servicios/…, objetos-perdidos/…
 *  En Firestore solo se guarda el link público de la foto (campo fotoRuta).
 *  También en modo prueba (emuladores) las fotos se suben a Supabase. */
@Injectable({ providedIn: 'root' })
export class FotosService {
  private auth = inject(AuthService);
  private sb = inject(SupabaseService);
  private cache = new Map<string, string>();

  comprimir(archivo: File) {
    return comprimirFoto(archivo);
  }

  /** Link público que tendrá la foto de un aviso. */
  linkDe(tipo: TipoAviso, avisoId: string): string {
    return this.sb.linkPublico(this.rutaDe(tipo, avisoId));
  }

  private rutaDe(tipo: TipoAviso, avisoId: string): string {
    return `${CARPETA_TIPO[tipo]}/${this.auth.usuario()!.uid}/${avisoId}.jpg`;
  }

  /** Sube la foto ya comprimida a la carpeta de su tipo y devuelve su link público,
   *  que es lo único que se guarda en Firestore. */
  async subir(avisoId: string, tipo: TipoAviso, foto: Blob): Promise<string> {
    try {
      return await this.sb.subirEn(this.rutaDe(tipo, avisoId), foto, 'image/jpeg');
    } catch {
      throw new Error('No se pudo subir la foto. Revisa tu conexión e inténtalo de nuevo.');
    }
  }

  /** Links de las fotos de los avisos indicados (se leen de Firestore; las reglas deciden qué se ve). */
  async urls(avisoIds: string[]): Promise<Record<string, string>> {
    const resultado: Record<string, string> = {};
    await Promise.all([...new Set(avisoIds)].map(async (id) => {
      const c = this.cache.get(id);
      if (c) { resultado[id] = c; return; }
      const url = await this.urlDe(id);
      if (url) { resultado[id] = url; this.cache.set(id, url); }
    }));
    return resultado;
  }

  private async urlDe(avisoId: string): Promise<string | null> {
    const d = await getDoc(doc(db, 'avisos', avisoId)).catch(() => null);
    const ruta = d?.exists() ? (d.data()['fotoRuta'] as string | null) : null;
    return ruta && /^https:\/\//.test(ruta) ? ruta : null;
  }

  olvidar(avisoId: string) {
    this.cache.delete(avisoId);
  }

  /** Intenta borrar el archivo después de retirar el aviso (si Supabase no lo permite, queda). */
  async limpiar(avisoId: string, ruta: string) {
    this.olvidar(avisoId);
    const prefijo = `${SB_URL}/storage/v1/object/public/${BUCKET}/`;
    if (!ruta.startsWith(prefijo)) return;
    await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${ruta.slice(prefijo.length)}`, {
      method: 'DELETE', headers: { apikey: SB_CLAVE },
    }).catch(() => undefined);
  }
}
