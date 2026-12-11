import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { environment } from '../../environments/environment';

export const app = initializeApp(environment.firebase);
export const auth = getAuth(app);
auth.languageCode = 'es';

// Caché local: la app abre sin conexión y ahorra lecturas de la cuota gratuita.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
