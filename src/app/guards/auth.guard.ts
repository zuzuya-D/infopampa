import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Rol } from '../models/usuario.model';

/** Espera a que se conozca la sesión y el perfil antes de decidir. */
async function contexto(): Promise<{ auth: AuthService; ir: (url: string) => UrlTree }> {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.esperarListo();
  return { auth, ir: (url) => router.parseUrl(url) };
}

/** Requiere sesión, perfil completo y cuenta activa.
 *  Se usa como canActivate y canActivateChild: se comprueba en cada navegación. */
export const sesionGuard: CanActivateFn = async () => {
  const { auth, ir } = await contexto();
  if (!auth.usuario()) return ir('/acceso');
  if (auth.perfilFaltante()) return ir('/completar-perfil');
  if (!auth.activo()) return ir('/cuenta-inactiva');
  return true;
};

/** Requiere uno de los cargos indicados en route.data.roles. Si no lo tiene,
 *  vuelve a su propio panel (una URL directa no abre áreas de gestión). */
export const rolGuard: CanActivateFn = async (route) => {
  const { auth, ir } = await contexto();
  const roles = (route.data['roles'] ?? []) as Rol[];
  const rol = auth.rol();
  if (auth.usuario() && !auth.perfilFaltante() && auth.activo() && rol && roles.includes(rol)) return true;
  return ir(auth.rutaPanel());
};

/** Para acceso y registro: si ya hay sesión, abre el panel que corresponde. */
export const invitadoGuard: CanActivateFn = async () => {
  const { auth, ir } = await contexto();
  if (auth.usuario() && !auth.perfilFaltante()) return ir(auth.rutaPanel());
  return true;
};

/** Sesión iniciada sin perfil (registro interrumpido). */
export const perfilFaltanteGuard: CanActivateFn = async () => {
  const { auth, ir } = await contexto();
  if (!auth.usuario()) return ir('/acceso');
  if (!auth.perfilFaltante()) return ir(auth.rutaPanel());
  return true;
};

/** Solo para cuentas suspendidas o dadas de baja. */
export const cuentaInactivaGuard: CanActivateFn = async () => {
  const { auth, ir } = await contexto();
  if (!auth.usuario()) return ir('/acceso');
  if (auth.perfilFaltante()) return ir('/completar-perfil');
  if (auth.activo()) return ir(auth.rutaPanel());
  return true;
};

/** Vuelve al panel cuando se entra a la raíz. */
export const raizGuard: CanActivateFn = async () => {
  const { auth, ir } = await contexto();
  return ir(auth.rutaPanel());
};
