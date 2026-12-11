// InfoPampa — función de confianza (Supabase Edge Function, plan gratuito).
// Verifica el token de Firebase Authentication, comprueba el permiso en Firestore
// y realiza las operaciones privilegiadas: URLs firmadas de fotos, limpieza de
// fotos retiradas y envío de notificaciones push (FCM HTTP v1, sin plan Blaze).
//
// Secretos (supabase secrets set ...):
//   FIREBASE_PROJECT_ID        infopampa-d8e18
//   FIREBASE_SERVICE_ACCOUNT   JSON completo de la cuenta de servicio de Firebase
//   APP_URL                    URL pública de la app (para el enlace de la notificación)
//   ORIGENES_PERMITIDOS        (opcional) p. ej. http://localhost:4200,https://infopampa-d8e18.web.app
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los inyecta Supabase automáticamente.
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from 'npm:jose@5.9.6';
import { createClient } from 'npm:@supabase/supabase-js@2';

const PROJECT_ID = Deno.env.get('FIREBASE_PROJECT_ID')!;
const SA = JSON.parse(Deno.env.get('FIREBASE_SERVICE_ACCOUNT') ?? '{}');
const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');
const ORIGENES = (Deno.env.get('ORIGENES_PERMITIDOS') ?? '*').split(',').map((s) => s.trim());
const BUCKET = 'fotos-avisos';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

// ---------- Credenciales de Google (cuenta de servicio) ----------
let tokenGoogle: { valor: string; vence: number } | null = null;
async function accesoGoogle(): Promise<string> {
  if (tokenGoogle && tokenGoogle.vence > Date.now() + 60_000) return tokenGoogle.valor;
  const clave = await importPKCS8(SA.private_key, 'RS256');
  const ahora = Math.floor(Date.now() / 1000);
  const aserto = await new SignJWT({
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
  }).setProtectedHeader({ alg: 'RS256', typ: 'JWT' }).setIssuer(SA.client_email).setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(ahora).setExpirationTime(ahora + 3600).sign(clave);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: aserto }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('No se pudo obtener acceso a Google: ' + JSON.stringify(j));
  tokenGoogle = { valor: j.access_token, vence: Date.now() + j.expires_in * 1000 };
  return tokenGoogle.valor;
}

// ---------- Firestore REST ----------
type Valor = Record<string, unknown>;
function decodificar(v: Valor): unknown {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return campos((v.mapValue as { fields?: Record<string, Valor> }).fields ?? {});
  if ('arrayValue' in v) return ((v.arrayValue as { values?: Valor[] }).values ?? []).map(decodificar);
  return null;
}
function campos(f: Record<string, Valor>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decodificar(v)]));
}
interface Doc { datos: Record<string, any>; updateTime: string; nombre: string; }

async function leer(ruta: string): Promise<Doc | null> {
  const r = await fetch(`${FS}/${ruta}`, { headers: { Authorization: `Bearer ${await accesoGoogle()}` } });
  if (r.status === 404) return null;
  const j = await r.json();
  if (!r.ok) throw new Error('Firestore: ' + JSON.stringify(j));
  return { datos: campos(j.fields ?? {}), updateTime: j.updateTime, nombre: j.name };
}

/** Marca pushEnviado=true solo si el documento no cambió desde que se leyó (una sola vez). */
async function reclamarEnvio(ruta: string, d: Doc): Promise<boolean> {
  if (d.datos.pushEnviado === true) return false;
  const url = `${FS}/${ruta}?updateMask.fieldPaths=pushEnviado&currentDocument.updateTime=${encodeURIComponent(d.updateTime)}`;
  const r = await fetch(url, {
    method: 'PATCH', headers: { Authorization: `Bearer ${await accesoGoogle()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { pushEnviado: { booleanValue: true } } }),
  });
  return r.ok; // 400/409/412 = otro proceso ya lo reclamó
}

async function tokensDe(uid: string | null): Promise<string[]> {
  const consulta: Record<string, unknown> = { from: [{ collectionId: 'dispositivos' }], limit: 2000 };
  if (uid) consulta.where = { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } };
  const r = await fetch(`${FS}:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${await accesoGoogle()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: consulta }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Firestore: ' + JSON.stringify(j));
  return (j as { document?: { name: string } }[]).filter((x) => x.document).map((x) => decodeURIComponent(x.document!.name.split('/').pop()!));
}

async function borrarToken(token: string) {
  await fetch(`${FS}/dispositivos/${encodeURIComponent(token)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${await accesoGoogle()}` } });
}

async function enviarPush(tokens: string[], titulo: string, cuerpo: string, ruta: string): Promise<number> {
  let enviados = 0;
  const unicos = [...new Set(tokens)];
  for (let i = 0; i < unicos.length; i += 20) {
    await Promise.all(unicos.slice(i, i + 20).map(async (token) => {
      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`, {
        method: 'POST', headers: { Authorization: `Bearer ${await accesoGoogle()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: {
          token,
          data: { title: titulo, body: cuerpo, link: `${APP_URL}${ruta}` },
          webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcm_options: { link: `${APP_URL}${ruta}` } },
        } }),
      });
      if (r.ok) enviados++;
      else if (r.status === 404 || r.status === 400) await borrarToken(token); // token vencido
    }));
  }
  return enviados;
}

// ---------- Identidad y permisos ----------
interface Quien { uid: string; rol: string; activo: boolean; }
async function identificar(req: Request): Promise<Quien> {
  const token = req.headers.get('x-firebase-token');
  if (!token) throw new HttpError(401, 'Falta el token de sesión.');
  let uid: string;
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: `https://securetoken.google.com/${PROJECT_ID}`, audience: PROJECT_ID });
    uid = payload.sub!;
  } catch {
    throw new HttpError(401, 'Sesión no válida. Vuelve a ingresar.');
  }
  const [sis, perfil] = await Promise.all([leer('config/sistema'), leer(`usuarios/${uid}`)]);
  if (sis?.datos.superadminUid === uid) return { uid, rol: 'superadministrador', activo: true };
  if (!perfil) throw new HttpError(403, 'Tu perfil no existe.');
  return { uid, rol: perfil.datos.rol, activo: perfil.datos.estado === 'activo' };
}
const esRevisor = (q: Quien) => ['autoridad', 'administrador', 'superadministrador'].includes(q.rol);
const esGestion = (q: Quien) => ['administrador', 'superadministrador'].includes(q.rol);
const ID_VALIDO = /^[A-Za-z0-9_-]{6,64}$/;

// ---------- Acciones ----------
/** Carpeta del bucket según el tipo de aviso. Debe coincidir con scripts/crear-carpetas-supabase.mjs. */
const CARPETA_TIPO: Record<string, string> = {
  perdido: 'objetos-perdidos', encontrado: 'objetos-encontrados', venta: 'ventas',
  alquiler: 'alquileres', servicio: 'servicios', otro: 'otros',
};
const CARPETAS = Object.values(CARPETA_TIPO).join('|');
/** Ruta nueva: <carpeta>/<uid del autor>/<avisoId>.jpg · Ruta antigua: avisos/<uid>/<avisoId>/foto.jpg */
const RUTA_NUEVA = new RegExp(`^(?:${CARPETAS})/([^/]+)/([^/]+)\\.jpg$`);
const RUTA_ANTIGUA = /^avisos\/([^/]+)\/([^/]+)\/foto\.jpg$/;

async function urlSubida(q: Quien, b: { avisoId?: string; tipo?: string }) {
  if (!b.avisoId || !ID_VALIDO.test(b.avisoId)) throw new HttpError(400, 'Aviso no válido.');
  const existente = await leer(`avisos/${b.avisoId}`);
  if (existente && (existente.datos.autorUid !== q.uid || existente.datos.estado !== 'pendiente')) throw new HttpError(403, 'No puedes cambiar la foto de este aviso.');
  // Si el aviso ya existe manda su tipo guardado; si no, el que envía la app.
  const carpeta = CARPETA_TIPO[existente?.datos.tipo ?? b.tipo ?? ''];
  if (!carpeta) throw new HttpError(400, 'Tipo de aviso no válido.');
  const ruta = `${carpeta}/${q.uid}/${b.avisoId}.jpg`;
  const { data, error } = await supa.storage.from(BUCKET).createSignedUploadUrl(ruta, { upsert: true });
  if (error) throw new Error(error.message);
  return { ruta, token: data.token };
}

async function urlsLectura(q: Quien, b: { avisoIds?: string[] }) {
  const ids = (b.avisoIds ?? []).filter((x) => ID_VALIDO.test(x)).slice(0, 50);
  const urls: Record<string, { ruta: string; url: string | null }> = {};
  const permitidas: { id: string; ruta: string }[] = [];
  await Promise.all(ids.map(async (id) => {
    const a = await leer(`avisos/${id}`);
    if (!a?.datos.fotoRuta) return;
    const puede = a.datos.estado === 'aprobado' || a.datos.autorUid === q.uid || esRevisor(q);
    if (puede) permitidas.push({ id, ruta: a.datos.fotoRuta });
  }));
  if (permitidas.length) {
    const { data, error } = await supa.storage.from(BUCKET).createSignedUrls(permitidas.map((p) => p.ruta), 3600);
    if (error) throw new Error(error.message);
    data.forEach((d, i) => { urls[permitidas[i].id] = { ruta: permitidas[i].ruta, url: d.signedUrl ?? null }; });
  }
  return { urls };
}

async function limpiarFoto(q: Quien, b: { avisoId?: string; ruta?: string }) {
  const m = RUTA_NUEVA.exec(b.ruta ?? '') ?? RUTA_ANTIGUA.exec(b.ruta ?? '');
  if (!m || m[2] !== b.avisoId) throw new HttpError(400, 'Ruta no válida.');
  if (await leer(`avisos/${b.avisoId}`)) throw new HttpError(409, 'El aviso sigue publicado.');
  if (m[1] !== q.uid && !esGestion(q)) throw new HttpError(403, 'Sin permiso.');
  const { error } = await supa.storage.from(BUCKET).remove([b.ruta!]);
  if (error) throw new Error(error.message);
  return { ok: true };
}

const NOMBRE_TIPO: Record<string, string> = { asamblea: 'Asamblea', faena: 'Faena', reunion: 'Reunión', invitacion: 'Invitación', otro: 'Actividad' };

async function pushComunicado(q: Quien, b: { comunicadoId?: string }) {
  if (!esRevisor(q) || !b.comunicadoId || !ID_VALIDO.test(b.comunicadoId)) throw new HttpError(403, 'Sin permiso.');
  const c = await leer(`comunicados/${b.comunicadoId}`);
  if (!c || c.datos.autorUid !== q.uid) throw new HttpError(403, 'Sin permiso.');
  const n = await leer(`notificaciones/${b.comunicadoId}`);
  if (!n) throw new HttpError(404, 'Notificación no encontrada.');
  if (!(await reclamarEnvio(`notificaciones/${b.comunicadoId}`, n))) return { yaEnviado: true };
  const tokens = await tokensDe(null);
  const cuerpo = `${NOMBRE_TIPO[c.datos.tipo] ?? 'Comunicado'} · ${c.datos.fecha} ${c.datos.hora} · ${c.datos.lugar}`;
  return { enviados: await enviarPush(tokens, c.datos.titulo, cuerpo, `/comunicados/${b.comunicadoId}`) };
}

async function pushDecision(q: Quien, b: { avisoId?: string }) {
  if (!esRevisor(q) || !b.avisoId || !ID_VALIDO.test(b.avisoId)) throw new HttpError(403, 'Sin permiso.');
  const a = await leer(`avisos/${b.avisoId}`);
  if (!a || a.datos.revisadoPor !== q.uid) throw new HttpError(403, 'Sin permiso.');
  const ruta = `usuarios/${a.datos.autorUid}/bandeja/aviso-${b.avisoId}`;
  const n = await leer(ruta);
  if (!n || !(await reclamarEnvio(ruta, n))) return { yaEnviado: true };
  const titulo = a.datos.estado === 'aprobado' ? 'Tu aviso fue aprobado' : 'Tu aviso fue rechazado';
  const cuerpo = a.datos.estado === 'aprobado' ? a.datos.titulo : `${a.datos.titulo}. Motivo: ${a.datos.motivoRechazo}`;
  return { enviados: await enviarPush(await tokensDe(a.datos.autorUid), titulo, cuerpo, '/mis-avisos') };
}

const ACCIONES: Record<string, (q: Quien, b: any) => Promise<unknown>> = { urlSubida, urlsLectura, limpiarFoto, pushComunicado, pushDecision };

// ---------- Servidor ----------
function cors(req: Request): Record<string, string> {
  const origen = req.headers.get('origin') ?? '';
  const permitido = ORIGENES.includes('*') ? '*' : ORIGENES.includes(origen) ? origen : ORIGENES[0];
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Headers': 'content-type, x-firebase-token, apikey, authorization, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { ...h, 'Content-Type': 'application/json' } });
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido.');
    const body = await req.json().catch(() => ({}));
    const accion = ACCIONES[body.accion];
    if (!accion) throw new HttpError(400, 'Acción desconocida.');
    const q = await identificar(req);
    if (!q.activo) throw new HttpError(403, 'Tu cuenta no está activa.');
    return json(await accion(q, body));
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    return json({ error: status === 500 ? 'Error interno del servidor.' : (e as Error).message }, status);
  }
});
