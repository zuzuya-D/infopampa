import { Injectable } from '@angular/core';
import { auth, modoEmulador } from './firebase';
import { environment } from '../../environments/environment';

/** Llama a la función de confianza (Supabase Edge Function «infopampa-api»).
 *  Envía el token de identidad de Firebase; la función lo verifica y comprueba
 *  el permiso en Firestore antes de cada operación. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  /** Con emuladores la función real no sirve (valida sesiones y datos de Firebase real):
   *  en ese modo se considera no configurada y la app usa sus alternativas locales. */
  get configurada(): boolean {
    return !!environment.apiUrl && !modoEmulador;
  }

  async llamar<T>(accion: string, datos: Record<string, unknown> = {}): Promise<T> {
    if (!this.configurada) throw new Error(modoEmulador ? 'Modo prueba: la función de Supabase no se usa con emuladores.' : 'Falta configurar la función de confianza (apiUrl).');
    const u = auth.currentUser;
    if (!u) throw new Error('Inicia sesión para continuar.');
    const token = await u.getIdToken();
    const resp = await fetch(environment.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-firebase-token': token,
        apikey: environment.supabase.publishableKey,
      },
      body: JSON.stringify({ accion, ...datos }),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(json.error ?? `Error del servidor (${resp.status}).`);
    return json as T;
  }
}
