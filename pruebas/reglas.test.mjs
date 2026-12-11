// Pruebas de las reglas de Firestore con el emulador.
// Ejecutar desde la carpeta del proyecto:  npm run test:reglas
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, collection, query, where, getDocs, runTransaction } from 'firebase/firestore';

let env;
const SUPER = 'super1', ADMIN = 'admin1', AUTORIDAD = 'auto1', VECINA = 'vecina1', VECINO = 'vecino2', SUSP = 'susp1';

function perfil(uid, rol = 'habitante', estado = 'activo') {
  return { nombre: uid, apellidos: 'Prueba', nombreCompleto: `${uid} Prueba`, nombreBusqueda: `${uid} prueba`,
    correo: `${uid}@ejemplo.pe`, celular: '', rol, estado, motivoEstado: null, creadoEn: new Date(), actualizadoEn: new Date() };
}
const db = (uid) => env.authenticatedContext(uid, { email: `${uid}@ejemplo.pe` }).firestore();

function aviso(uid, id, extra = {}) {
  return { tipo: 'perdido', categoria: 'objetos', titulo: 'Perdí mochila azul con cuadernos', descripcion: 'Mochila azul marca Totto.',
    celular: '987654321', fotoRuta: `avisos/${uid}/${id}/foto.jpg`, fecha: '2026-12-01', hora: null, lugar: 'Camino al colegio', precio: null,
    autorUid: uid, autorNombre: 'Vecina', estado: 'pendiente', motivoRechazo: null, revisadoPor: null, revisadoPorNombre: null,
    revisadoEn: null, creadoEn: serverTimestamp(), ...extra };
}
function comunicado(uid, titulo, lugar) {
  return { tipo: 'faena', titulo, fecha: '2026-12-12', hora: '09:00', lugar, descripcion: 'Llevar pico y pala.',
    autorUid: uid, autorNombre: 'Autoridad', autorCargo: 'Autoridad', creadoEn: serverTimestamp(), actualizadoEn: serverTimestamp() };
}
async function publicar(uid, id, titulo, lugar) {
  const f = db(uid);
  const b = writeBatch(f);
  b.set(doc(f, 'comunicados', id), comunicado(uid, titulo, lugar));
  b.set(doc(f, 'notificaciones', id), { comunicadoId: id, titulo, tipo: 'faena', fecha: '2026-12-12', hora: '09:00', autorUid: uid, creadoEn: serverTimestamp() });
  return b.commit();
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-infopampa',
    firestore: { rules: readFileSync(new URL('../firebase/firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const f = c.firestore();
    await setDoc(doc(f, 'config/sistema'), { superadminUid: SUPER });
    await setDoc(doc(f, 'usuarios', SUPER), perfil(SUPER));
    await setDoc(doc(f, 'usuarios', ADMIN), perfil(ADMIN, 'administrador'));
    await setDoc(doc(f, 'usuarios', AUTORIDAD), perfil(AUTORIDAD, 'autoridad'));
    await setDoc(doc(f, 'usuarios', VECINO), perfil(VECINO));
    await setDoc(doc(f, 'usuarios', SUSP), perfil(SUSP, 'habitante', 'suspendido'));
  });
});
after(async () => { await env?.cleanup(); });

test('1. Registro: crea perfil de habitante y no puede elegir cargo', async () => {
  const p = { ...perfil(VECINA), creadoEn: serverTimestamp(), actualizadoEn: serverTimestamp() };
  await assertFails(setDoc(doc(db(VECINA), 'usuarios', VECINA), { ...p, rol: 'autoridad' }));
  await assertFails(setDoc(doc(db(VECINA), 'usuarios', VECINA), { ...p, correo: 'otra@ejemplo.pe' }));
  await assertFails(setDoc(doc(db(VECINA), 'usuarios', VECINO), p));
  await assertSucceeds(setDoc(doc(db(VECINA), 'usuarios', VECINA), p));
  // Un segundo perfil (sobrescritura) queda bloqueado
  await assertFails(setDoc(doc(db(VECINA), 'usuarios', VECINA), p));
  await assertFails(updateDoc(doc(db(VECINA), 'usuarios', VECINA), { rol: 'administrador' }));
  await assertFails(updateDoc(doc(db(SUSP), 'usuarios', SUSP), { estado: 'activo', motivoEstado: null }));
  await assertFails(updateDoc(doc(db(VECINA), 'usuarios', VECINA), { estado: 'suspendido' }));
  await assertSucceeds(updateDoc(doc(db(VECINA), 'usuarios', VECINA), { celular: '912345678', actualizadoEn: serverTimestamp() }));
  await assertFails(getDoc(doc(db(VECINA), 'usuarios', VECINO)));
});

test('2. Aviso con foto: pendiente invisible para otros, autoridad aprueba, autora retira', async () => {
  const id = 'mochila01';
  await assertFails(setDoc(doc(db(VECINA), 'avisos', id), aviso(VECINA, id, { estado: 'aprobado' })));
  await assertFails(setDoc(doc(db(VECINA), 'avisos', id), aviso(VECINA, id, { fotoRuta: `avisos/${VECINO}/${id}/foto.jpg` })));
  await assertFails(setDoc(doc(db(VECINA), 'avisos', id), aviso(VECINA, id, { titulo: 'uno dos tres cuatro cinco seis siete ocho nueve diez' })));
  await assertFails(setDoc(doc(db(VECINA), 'avisos', id), aviso(VECINO, id)));
  await assertSucceeds(setDoc(doc(db(VECINA), 'avisos', id), aviso(VECINA, id)));
  await assertSucceeds(getDoc(doc(db(VECINA), 'avisos', id)));
  await assertFails(getDoc(doc(db(VECINO), 'avisos', id)));
  await assertFails(getDocs(query(collection(db(VECINO), 'avisos'), where('estado', '==', 'pendiente'))));
  await assertSucceeds(getDocs(query(collection(db(AUTORIDAD), 'avisos'), where('estado', '==', 'pendiente'))));
  // Un habitante no puede aprobar
  await assertFails(updateDoc(doc(db(VECINO), 'avisos', id), { estado: 'aprobado', revisadoPor: VECINO, revisadoPorNombre: 'x', revisadoEn: serverTimestamp(), motivoRechazo: null }));
  await assertFails(updateDoc(doc(db(VECINA), 'avisos', id), { estado: 'aprobado', revisadoPor: VECINA, revisadoPorNombre: 'x', revisadoEn: serverTimestamp(), motivoRechazo: null }));
  // La autoridad aprueba y deja la notificación personal en la misma transacción
  const fa = db(AUTORIDAD);
  await assertSucceeds(runTransaction(fa, async (tx) => {
    const s = await tx.get(doc(fa, 'avisos', id));
    if (s.data().estado !== 'pendiente') throw new Error('ya decidido');
    tx.update(doc(fa, 'avisos', id), { estado: 'aprobado', revisadoPor: AUTORIDAD, revisadoPorNombre: 'Autoridad', revisadoEn: serverTimestamp(), motivoRechazo: null });
    tx.set(doc(fa, 'usuarios', VECINA, 'bandeja', `aviso-${id}`), { avisoId: id, titulo: 't', decision: 'aprobado', motivo: null, leida: false, creadoEn: serverTimestamp() });
  }));
  // Segunda decisión (otro revisor) rechazada por las reglas
  await assertFails(updateDoc(doc(db(ADMIN), 'avisos', id), { estado: 'rechazado', motivoRechazo: 'x', revisadoPor: ADMIN, revisadoPorNombre: 'x', revisadoEn: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(db(VECINO), 'avisos', id)));
  await assertSucceeds(getDoc(doc(db(VECINA), 'usuarios', VECINA, 'bandeja', `aviso-${id}`)));
  // Otro habitante no puede retirarlo; la autora sí
  await assertFails(deleteDoc(doc(db(VECINO), 'avisos', id)));
  await assertSucceeds(deleteDoc(doc(db(VECINA), 'avisos', id)));
});

test('3. Servicio sin tarifa ni foto; rechazo exige motivo; campos por tipo', async () => {
  const id = 'tractor01';
  const serv = aviso(VECINO, id, { tipo: 'servicio', categoria: 'anuncios', titulo: 'Arado con tractor agrícola', fecha: null, fotoRuta: null, lugar: 'Pampamarca y anexos' });
  await assertFails(setDoc(doc(db(VECINO), 'avisos', id), { ...serv, categoria: 'objetos' }));
  await assertSucceeds(setDoc(doc(db(VECINO), 'avisos', id), serv));
  await assertFails(updateDoc(doc(db(AUTORIDAD), 'avisos', id), { estado: 'rechazado', motivoRechazo: '', revisadoPor: AUTORIDAD, revisadoPorNombre: 'A', revisadoEn: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db(AUTORIDAD), 'avisos', id), { estado: 'rechazado', motivoRechazo: 'Falta indicar horario', revisadoPor: AUTORIDAD, revisadoPorNombre: 'A', revisadoEn: serverTimestamp() }));
  const s = await getDoc(doc(db(VECINO), 'avisos', id));
  if (s.data().motivoRechazo !== 'Falta indicar horario') throw new Error('motivo no visible');
  await assertFails(getDoc(doc(db(VECINA), 'avisos', id)));
  // Venta requiere precio; alquiler también; hallazgo requiere fecha
  const base = { fecha: null, fotoRuta: null };
  await assertFails(setDoc(doc(db(VECINO), 'avisos', 'v1'), aviso(VECINO, 'v1', { ...base, tipo: 'venta', categoria: 'anuncios' })));
  await assertSucceeds(setDoc(doc(db(VECINO), 'avisos', 'v1'), aviso(VECINO, 'v1', { ...base, tipo: 'venta', categoria: 'anuncios', precio: 2.5 })));
  await assertSucceeds(setDoc(doc(db(VECINO), 'avisos', 'a1'), aviso(VECINO, 'a1', { ...base, tipo: 'alquiler', categoria: 'anuncios', precio: 300 })));
  await assertFails(setDoc(doc(db(VECINO), 'avisos', 'e1'), aviso(VECINO, 'e1', { ...base, tipo: 'encontrado' })));
  await assertSucceeds(setDoc(doc(db(VECINO), 'avisos', 'e1'), aviso(VECINO, 'e1', { ...base, tipo: 'encontrado', fecha: '2026-12-02', hora: '16:30' })));
  await assertSucceeds(setDoc(doc(db(VECINO), 'avisos', 'o1'), aviso(VECINO, 'o1', { ...base, tipo: 'otro', categoria: 'anuncios' })));
  // Cuenta suspendida no envía avisos
  await assertFails(setDoc(doc(db(SUSP), 'avisos', 's1'), aviso(SUSP, 's1', { fotoRuta: null })));
});

test('4. Tres actividades a la misma hora; se retira solo una', async () => {
  await assertFails(publicar(VECINO, 'c0', 'Faena vecinal', 'Plaza'));
  await assertSucceeds(publicar(AUTORIDAD, 'c1', 'Faena de limpieza de canal', 'Plaza principal'));
  await assertSucceeds(publicar(AUTORIDAD, 'c2', 'Asamblea general', 'Local comunal'));
  await assertSucceeds(publicar(ADMIN, 'c3', 'Reunión de padres', 'Sala del colegio'));
  // Reintento con el mismo id: no crea otra notificación
  await assertFails(publicar(AUTORIDAD, 'c1', 'Faena de limpieza de canal', 'Plaza principal'));
  const dia = await getDocs(query(collection(db(VECINA), 'comunicados'), where('fecha', '==', '2026-12-12')));
  if (dia.size !== 3) throw new Error(`esperaba 3, hay ${dia.size}`);
  // Otro publicador no edita ni borra lo ajeno; el autor sí
  await assertFails(updateDoc(doc(db(ADMIN), 'comunicados', 'c1'), { titulo: 'x', actualizadoEn: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db(AUTORIDAD), 'comunicados', 'c2'), { fecha: '2026-12-13', actualizadoEn: serverTimestamp() }));
  const fa = db(AUTORIDAD);
  const b = writeBatch(fa);
  b.delete(doc(fa, 'comunicados', 'c1'));
  b.delete(doc(fa, 'notificaciones', 'c1'));
  await assertSucceeds(b.commit());
  const resto = await getDocs(query(collection(db(VECINA), 'comunicados'), where('fecha', '>=', '2026-12-12'), where('fecha', '<=', '2026-12-13')));
  if (resto.size !== 2) throw new Error(`esperaba 2, hay ${resto.size}`);
  await assertFails(getDoc(doc(db(SUSP), 'comunicados', 'c2')));
});

test('5. Cargos: super→administrador, administrador→autoridad, retiros y límites', async () => {
  const rol = (r, quien) => ({ rol: r, rolAsignadoPor: quien, rolAsignadoEn: serverTimestamp() });
  // Habitante no se asigna cargos ni asigna a otros
  await assertFails(updateDoc(doc(db(VECINO), 'usuarios', VECINA), rol('autoridad', VECINO)));
  // Administrador no crea administradores ni se cambia a sí mismo ni toca al super
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', VECINO), rol('administrador', ADMIN)));
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', ADMIN), rol('habitante', ADMIN)));
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', SUPER), rol('autoridad', ADMIN)));
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', SUPER), { estado: 'suspendido', motivoEstado: 'x', estadoCambiadoPor: ADMIN, estadoCambiadoEn: serverTimestamp() }));
  // Super designa a VECINO como administrador; él designa a VECINA como autoridad
  await assertSucceeds(updateDoc(doc(db(SUPER), 'usuarios', VECINO), rol('administrador', SUPER)));
  await assertSucceeds(updateDoc(doc(db(VECINO), 'usuarios', VECINA), rol('autoridad', VECINO)));
  await assertSucceeds(getDocs(query(collection(db(VECINA), 'avisos'), where('estado', '==', 'pendiente'))));
  // Administrador no puede degradar a otro administrador
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', VECINO), rol('habitante', ADMIN)));
  // Retiro de cargos
  await assertSucceeds(updateDoc(doc(db(VECINO), 'usuarios', VECINA), rol('habitante', VECINO)));
  await assertFails(getDocs(query(collection(db(VECINA), 'avisos'), where('estado', '==', 'pendiente'))));
  await assertSucceeds(updateDoc(doc(db(SUPER), 'usuarios', VECINO), rol('habitante', SUPER)));
  await assertFails(getDocs(query(collection(db(VECINO), 'usuarios'))));
  // Suspensión con motivo obligatorio
  const est = (e, m) => ({ estado: e, motivoEstado: m, estadoCambiadoPor: ADMIN, estadoCambiadoEn: serverTimestamp() });
  await assertFails(updateDoc(doc(db(ADMIN), 'usuarios', VECINO), est('suspendido', '')));
  await assertSucceeds(updateDoc(doc(db(ADMIN), 'usuarios', VECINO), est('suspendido', 'Avisos falsos reiterados')));
  await assertSucceeds(updateDoc(doc(db(ADMIN), 'usuarios', VECINO), est('activo', null)));
  // Configuración protegida
  await assertFails(setDoc(doc(db(ADMIN), 'config/sistema'), { superadminUid: ADMIN }));
  await assertFails(setDoc(doc(db(ADMIN), 'config/comunidad'), { nombre: 'X', ubicacion: 'Y', descripcion: '', actualizadoEn: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db(SUPER), 'config/comunidad'), { nombre: 'Pampamarca', ubicacion: 'Talavera, Andahuaylas', descripcion: '', actualizadoEn: serverTimestamp() }));
});

test('6. Tokens push: cada quien registra el suyo y nadie los lee', async () => {
  await assertSucceeds(setDoc(doc(db(VECINA), 'dispositivos', 'tok1'), { uid: VECINA, actualizadoEn: serverTimestamp() }));
  await assertFails(setDoc(doc(db(VECINA), 'dispositivos', 'tok2'), { uid: VECINO, actualizadoEn: serverTimestamp() }));
  await assertFails(getDoc(doc(db(VECINA), 'dispositivos', 'tok1')));
});
