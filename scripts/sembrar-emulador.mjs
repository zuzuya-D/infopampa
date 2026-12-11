// Crea cuentas y datos de prueba SOLO en los emuladores locales (no toca la base real).
// 1) npm run emuladores      2) npm run sembrar      3) abrir http://localhost:4200/?emulador=1
const PROYECTO = 'infopampa-d8e18';
const AUTH = 'http://127.0.0.1:9099';
const FS = `http://127.0.0.1:8080/v1/projects/${PROYECTO}/databases/(default)/documents`;
const CLAVE = 'Pampa2026';

const CUENTAS = [
  // Superadministrador: su rol guardado es «administrador»; lo distingue config/sistema.superadminUid.
  { correo: 'super@prueba.pe', nombre: 'Martín', apellidos: 'Quispe Rojas', rol: 'administrador', super: true },
  { correo: 'admin@prueba.pe', nombre: 'Rosa', apellidos: 'Huamán Quispe', rol: 'administrador' },
  { correo: 'autoridad@prueba.pe', nombre: 'Julián', apellidos: 'Ccoyo Pérez', rol: 'autoridad' },
  { correo: 'habitante@prueba.pe', nombre: 'Yandel', apellidos: 'Flores Huarcaya', rol: 'habitante' },
];

/** Convierte un objeto JS al formato de campos de la API REST de Firestore. */
function valor(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(valor) } };
  if (typeof v === 'object') return { mapValue: { fields: campos(v) } };
  return { stringValue: String(v) };
}
const campos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)]));

async function pedir(url, opciones) {
  const r = await fetch(url, opciones);
  if (!r.ok) throw new Error(`${r.status} ${url}\n${await r.text()}`);
  return r.json();
}

/** Escribe un documento saltándose las reglas (solo posible en el emulador). */
const guardar = (ruta, datos) => pedir(`${FS}/${ruta}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: campos(datos) }),
});

async function crearCuenta(c) {
  const url = `${AUTH}/identitytoolkit.googleapis.com/v1/accounts`;
  const cuerpo = (accion) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: c.correo, password: CLAVE, returnSecureToken: true, ...(accion === 'signUp' ? { displayName: `${c.nombre} ${c.apellidos}` } : {}) }) });
  try {
    return (await pedir(`${url}:signUp?key=fake`, cuerpo('signUp'))).localId;
  } catch (e) {
    if (!String(e.message).includes('EMAIL_EXISTS')) throw e;
    return (await pedir(`${url}:signInWithPassword?key=fake`, cuerpo('signIn'))).localId;
  }
}

/** AAAA-MM-DD a n días de hoy (hora de Lima). */
function dia(n) {
  const d = new Date(Date.now() - 5 * 3600e3 + n * 86400e3);
  return d.toISOString().slice(0, 10);
}

try {
  await fetch(`${AUTH}/`);
} catch {
  console.error('No encuentro los emuladores. Primero ejecuta:  npm run emuladores');
  process.exit(1);
}

const ahora = new Date();
const uids = {};
for (const c of CUENTAS) {
  const uid = await crearCuenta(c);
  if (c.super) uids.super = uid; else uids[c.rol] = uid;
  const nombreCompleto = `${c.nombre} ${c.apellidos}`;
  await guardar(`usuarios/${uid}`, {
    nombre: c.nombre, apellidos: c.apellidos, nombreCompleto,
    nombreBusqueda: nombreCompleto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
    correo: c.correo, celular: '987654321', rol: c.rol, estado: 'activo', motivoEstado: null,
    creadoEn: ahora, actualizadoEn: ahora,
  });
}

// Marca al superadministrador (solo este campo, sin borrar otros de config/sistema).
await pedir(`${FS}/config/sistema?updateMask.fieldPaths=superadminUid`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
  body: JSON.stringify({ fields: campos({ superadminUid: uids.super }) }),
});

const auto = { autorUid: uids.autoridad, autorNombre: 'Julián Ccoyo Pérez', autorCargo: 'Autoridad', creadoEn: ahora, actualizadoEn: ahora };
const comunicados = [
  { id: 'demo-asamblea', tipo: 'asamblea', titulo: 'Asamblea general para organizar las próximas faenas de Pampamarca', fecha: dia(3), hora: '09:00', lugar: 'Local comunal',
    descripcion: 'Revisaremos las cuentas de la última faena y acordaremos qué caminos necesitan atención antes de las lluvias. Cada sector podrá presentar su propuesta.' },
  { id: 'demo-faena', tipo: 'faena', titulo: 'Limpieza de la plaza y sus jardines', fecha: dia(3), hora: '14:00', lugar: 'Plaza de Pampamarca', descripcion: 'Traer pico, pala y escoba.' },
  { id: 'demo-reunion', tipo: 'reunion', titulo: 'Reunión de padres de familia', fecha: dia(5), hora: '16:00', lugar: 'Colegio de Pampamarca', descripcion: 'Elección de la nueva directiva de la APAFA.' },
  { id: 'demo-invitacion', tipo: 'invitacion', titulo: 'Invitación de matrimonio', fecha: dia(10), hora: '15:00', lugar: 'Local comunal de Pampamarca', descripcion: 'Los esperamos para celebrar juntos.' },
  { id: 'demo-pasado', tipo: 'faena', titulo: 'Arreglo del canal de riego', fecha: dia(-4), hora: '07:00', lugar: 'Sector alto', descripcion: 'Gracias a todos los que participaron.' },
];
for (const { id, ...c } of comunicados) await guardar(`comunicados/${id}`, { ...c, ...auto });

const vecino = uids.habitante;
const aviso = (extra) => ({ descripcion: '', celular: '987654321', fotoRuta: null, hora: null, precio: null,
  autorUid: vecino, autorNombre: 'Yandel Flores Huarcaya', estado: 'aprobado', motivoRechazo: null,
  revisadoPor: uids.administrador, revisadoPorNombre: 'Rosa Huamán Quispe', revisadoEn: ahora, creadoEn: ahora, ...extra });
await guardar('avisos/demo-mochila', aviso({ tipo: 'perdido', categoria: 'objetos', titulo: 'Mochila azul', lugar: 'Plaza de Pampamarca', fecha: dia(-2), descripcion: 'Mochila azul con cuadernos del colegio.' }));
await guardar('avisos/demo-llavero', aviso({ tipo: 'encontrado', categoria: 'objetos', titulo: 'Llavero verde con dos llaves', lugar: 'Cerca del local comunal', fecha: dia(-1) }));
await guardar('avisos/demo-pendiente', aviso({ tipo: 'perdido', categoria: 'objetos', titulo: 'Sombrero de paja', lugar: 'Camino al colegio', fecha: dia(0), estado: 'pendiente', revisadoPor: null, revisadoPorNombre: null, revisadoEn: null }));
await guardar('avisos/demo-papa', aviso({ tipo: 'venta', categoria: 'anuncios', titulo: 'Papa amarilla por kilo', lugar: 'Pampamarca', fecha: null, precio: 3, descripcion: 'A S/ 3 el kilo.' }));
await guardar('avisos/demo-terreno', aviso({ tipo: 'alquiler', categoria: 'anuncios', titulo: 'Terreno agrícola en alquiler', lugar: 'Pampamarca', fecha: null, precio: 300, celular: '987654202', descripcion: 'S/ 300 al mes, 1 000 m².' }));
await guardar('avisos/demo-tractor', aviso({ tipo: 'servicio', categoria: 'anuncios', titulo: 'Arado con tractor agrícola', lugar: 'Pampamarca', fecha: null, celular: '987654303', descripcion: 'Precio por hora a tratar.' }));
await guardar('avisos/demo-rechazado', aviso({ tipo: 'servicio', categoria: 'anuncios', titulo: 'Reparación de bicicletas', lugar: '', fecha: null, estado: 'rechazado', motivoRechazo: 'falta indicar la zona donde se ofrece el servicio.' }));
await guardar('avisos/demo-trueque', aviso({ tipo: 'otro', categoria: 'anuncios', titulo: 'Trueque de semillas de haba', lugar: 'Local comunal', fecha: null }));

console.log('\nListo. Cuentas de prueba (contraseña de todas: ' + CLAVE + '):');
for (const c of CUENTAS) console.log(`  ${(c.super ? 'superadmin' : c.rol).padEnd(14)} ${c.correo}`);
console.log('\nAbre: http://localhost:4200/?emulador=1\n');
