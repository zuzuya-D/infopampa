import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator } from 'firebase/firestore';
import { environment } from '../../environments/environment';

export const app = initializeApp(environment.firebase);
export const auth = getAuth(app);
auth.languageCode = 'es';

// Caché local: la app abre sin conexión y ahorra lecturas de la cuota gratuita.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// Por defecto la app usa Firebase real (y Supabase para las fotos), también con ng serve.
// Pruebas con emuladores y cuentas @prueba.pe: abrir con ?emulador=1 (se recuerda en la pestaña);
// ?emulador=0 vuelve a Firebase real.
function usarEmulador(): boolean {
  if (typeof location === 'undefined') return false;
  const p = new URLSearchParams(location.search).get('emulador');
  if (p !== null) sessionStorage.setItem('emulador', p === '0' ? '0' : '1');
  const guardado = sessionStorage.getItem('emulador');
  if (guardado !== null) return guardado === '1';
  return false;
}

/** true cuando la app usa los emuladores locales (pruebas). */
export const modoEmulador = usarEmulador();

if (modoEmulador) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
