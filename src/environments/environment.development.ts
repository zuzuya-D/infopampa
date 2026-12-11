// Configuración pública del proyecto. Ningún dato de este archivo es secreto:
// la seguridad la imponen las reglas de Firestore y la función de confianza.
export const environment = {
  production: false,
  firebase: {
    apiKey: 'AIzaSyBXbsmTy5zQhk-DAAzh-N2h64_Z1HhjB8g',
    authDomain: 'infopampa-d8e18.firebaseapp.com',
    projectId: 'infopampa-d8e18',
    storageBucket: 'infopampa-d8e18.firebasestorage.app',
    messagingSenderId: '841407654730',
    appId: '1:841407654730:web:9902aeeec5bb518ef06fb3',
    measurementId: 'G-P1W7ZNLS3W',
  },
  // Firebase Console > Configuración del proyecto > Cloud Messaging > Certificados push web (par de claves).
  vapidKey: '',
  supabase: {
    // Supabase > Project Settings > API: Project URL y Publishable key.
    url: 'https://fushipcqyunbfawjjxhj.supabase.co',
    publishableKey: 'sb_publishable_qW4sBYY5L6N8cwCtUU3EeA_XEom00JL',
    bucket: 'almacenamiento',
  },
  // URL de la Edge Function de confianza: <supabase.url>/functions/v1/infopampa-api
  apiUrl: 'https://fushipcqyunbfawjjxhj.supabase.co/functions/v1/infopampa-api',
  zonaHoraria: 'America/Lima',
};
