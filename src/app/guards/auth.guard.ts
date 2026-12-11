import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Rol } from '../models/usuario.model';

/** Requiere sesión, perfil completo y cuenta activa. */
export const sesionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  if (!auth.usuario()) return router.parseUrl('/acceso');
  if (auth.perfilFaltante()) return router.parseUrl('/completar-perfil');
  if (!auth.activo()) return router.parseUrl('/cuenta-inactiva');
  return true;
};

/** Requiere uno de los cargos indicados en route.data.roles. Si no lo tiene,
 *  vuelve a su propio panel (una URL directa no abre áreas de gestión). */
export const rolGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  const roles = (route.data['roles'] ?? []) as Rol[];
  const rol = auth.rol();
  if (auth.usuario() && auth.activo() && rol && roles.includes(rol)) return true;
  return router.parseUrl(auth.rutaPanel());
};

/** Para acceso y registro: si ya hay sesión, abre el panel que corresponde. */
export const invitadoGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  if (auth.usuario() && !auth.perfilFaltante()) return router.parseUrl(auth.rutaPanel());
  return true;
};

/** Sesión iniciada sin perfil (registro interrumpido). */
export const perfilFaltanteGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  if (!auth.usuario()) return router.parseUrl('/acceso');
  if (!auth.perfilFaltante()) return router.parseUrl(auth.rutaPanel());
  return true;
};

/** Vuelve al panel cuando se entra a la raíz. */
export const raizGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  return router.parseUrl(auth.rutaPanel());
};
