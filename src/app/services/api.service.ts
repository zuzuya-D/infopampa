import { Injectable } from '@angular/core';
import { auth } from './firebase';
import { environment } from '../../environments/environment';

/** Llama a la función de confianza (Supabase Edge Function «infopampa-api»).
 *  Envía el token de identidad de Firebase; la función lo verifica y comprueba
 *  el permiso en Firestore antes de cada operación. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  get configurada(): boolean {
    return !!environment.apiUrl;
  }

  async llamar<T>(accion: string, datos: Record<string, unknown> = {}): Promise<T> {
    if (!this.configurada) throw new Error('Falta configurar la función de confianza (apiUrl).');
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
