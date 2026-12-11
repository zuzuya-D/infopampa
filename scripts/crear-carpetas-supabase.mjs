// InfoPampa · crea (o ajusta) el bucket privado «fotos-avisos» y sus carpetas por tipo de aviso.
// Se ejecuta una vez desde la carpeta infopampa (PowerShell):
//
//   $env:SUPABASE_URL="https://xxxx.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="(Supabase > Project Settings > API > service_role / secret)"
//   npm run carpetas-supabase
//
// La clave de servicio solo se usa aquí, en tu computadora: no se guarda en ningún archivo
// ni se envía a la app. Las carpetas deben coincidir con CARPETA_TIPO de la función infopampa-api.
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';

// También lee las claves del archivo privado .env.local (no se sube a ningún lado).
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const URL = process.env.SUPABASE_URL;
const CLAVE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !CLAVE || URL.includes('PEGA-AQUI') || CLAVE.includes('PEGA-AQUI')) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY: complétalos en el archivo .env.local.');
  process.exit(1);
}

const BUCKET = 'fotos-avisos';
const CARPETAS = {
  'objetos-perdidos': 'Objeto perdido',
  'objetos-encontrados': 'Objeto encontrado',
  ventas: 'Producto en venta',
  alquileres: 'Alquiler de terreno',
  servicios: 'Servicio',
  otros: 'Otro anuncio',
};
const OPCIONES = { public: false, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ['image/jpeg'] };

const sb = createClient(URL, CLAVE, { auth: { persistSession: false } });

const { data: existe } = await sb.storage.getBucket(BUCKET);
const { error: eb } = existe
  ? await sb.storage.updateBucket(BUCKET, OPCIONES)
  : await sb.storage.createBucket(BUCKET, OPCIONES);
if (eb) { console.error('No se pudo preparar el bucket:', eb.message); process.exit(1); }
console.log(`Bucket «${BUCKET}» ${existe ? 'actualizado' : 'creado'} (privado, JPG de hasta 5 MB).`);

// Supabase no tiene carpetas reales: se crean con un archivo vacío dentro, como hace su panel.
for (const [carpeta, tipo] of Object.entries(CARPETAS)) {
  const { error } = await sb.storage.from(BUCKET)
    .upload(`${carpeta}/.emptyFolderPlaceholder`, new Blob([''], { type: 'image/jpeg' }), { upsert: true });
  console.log(error ? `  ✗ ${carpeta}/ → ${error.message}` : `  ✓ ${carpeta}/  (${tipo})`);
}
console.log('Listo. Firebase solo guarda la ruta de cada foto, p. ej. ventas/<uid>/<avisoId>.jpg');
