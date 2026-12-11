import { Route, Routes } from '@angular/router';
import { cuentaInactivaGuard, invitadoGuard, perfilFaltanteGuard, raizGuard, rolGuard, sesionGuard } from './guards/auth.guard';

const REVISORES = ['autoridad', 'administrador', 'superadministrador'];
const GESTION = ['administrador', 'superadministrador'];
const SUPER = ['superadministrador'];

const rutas: Routes = [
  { path: '', pathMatch: 'full', canActivate: [raizGuard], children: [] },

  // Acceso
  { path: 'acceso', canActivate: [invitadoGuard], loadComponent: () => import('./pages/acceso/acceso.page').then((m) => m.AccesoPage), title: 'Ingresar · InfoPampa' },
  { path: 'registro', canActivate: [invitadoGuard], loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage), title: 'Crear cuenta · InfoPampa' },
  { path: 'recuperar', loadComponent: () => import('./pages/recuperar/recuperar.page').then((m) => m.RecuperarPage), title: 'Recuperar contraseña · InfoPampa' },
  { path: 'completar-perfil', canActivate: [perfilFaltanteGuard], loadComponent: () => import('./pages/completar-perfil/completar-perfil.page').then((m) => m.CompletarPerfilPage), title: 'Completar perfil · InfoPampa' },
  { path: 'cuenta-inactiva', canActivate: [cuentaInactivaGuard], loadComponent: () => import('./pages/cuenta-inactiva/cuenta-inactiva.page').then((m) => m.CuentaInactivaPage), title: 'Cuenta inactiva · InfoPampa' },

  // Comunidad (todos los cargos)
  {
    path: '', canActivate: [sesionGuard], canActivateChild: [sesionGuard], children: [
      { path: 'inicio', loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage), title: 'Inicio · InfoPampa' },
      { path: 'comunicados', loadComponent: () => import('./pages/comunicados/comunicados.page').then((m) => m.ComunicadosPage), title: 'Comunicados · InfoPampa' },
      { path: 'comunicados/:id', loadComponent: () => import('./pages/comunicado-detalle/comunicado-detalle.page').then((m) => m.ComunicadoDetallePage), title: 'Comunicado · InfoPampa' },
      { path: 'calendario', loadComponent: () => import('./pages/calendario/calendario.page').then((m) => m.CalendarioPage), title: 'Calendario comunal · InfoPampa' },
      { path: 'objetos', loadComponent: () => import('./pages/objetos/objetos.page').then((m) => m.ObjetosPage), title: 'Objetos perdidos y encontrados · InfoPampa' },
      { path: 'anuncios', loadComponent: () => import('./pages/anuncios/anuncios.page').then((m) => m.AnunciosPage), title: 'Anuncio y ofrezco · InfoPampa' },
      { path: 'avisos/:id', loadComponent: () => import('./pages/aviso-detalle/aviso-detalle.page').then((m) => m.AvisoDetallePage), title: 'Aviso · InfoPampa' },
      { path: 'crear-aviso', loadComponent: () => import('./pages/crear-aviso/crear-aviso.page').then((m) => m.CrearAvisoPage), title: 'Crear aviso · InfoPampa' },
      { path: 'crear-aviso/:tipo', loadComponent: () => import('./pages/aviso-form/aviso-form.page').then((m) => m.AvisoFormPage), title: 'Crear aviso · InfoPampa' },
      { path: 'mis-avisos', loadComponent: () => import('./pages/mis-avisos/mis-avisos.page').then((m) => m.MisAvisosPage), title: 'Mis avisos · InfoPampa' },
      { path: 'perfil', loadComponent: () => import('./pages/perfil/perfil.page').then((m) => m.PerfilPage), title: 'Mi perfil · InfoPampa' },
      { path: 'notificaciones', loadComponent: () => import('./pages/notificaciones/notificaciones.page').then((m) => m.NotificacionesPage), title: 'Notificaciones · InfoPampa' },

      // Autoridad, administrador y superadministrador
      { path: 'autoridad', canActivate: [rolGuard], data: { roles: ['autoridad'] }, loadComponent: () => import('./pages/panel-autoridad/panel-autoridad.page').then((m) => m.PanelAutoridadPage), title: 'Panel de autoridad · InfoPampa' },
      { path: 'gestion/revisar/:id', canActivate: [rolGuard], data: { roles: REVISORES }, loadComponent: () => import('./pages/revisar-aviso/revisar-aviso.page').then((m) => m.RevisarAvisoPage), title: 'Revisar aviso · InfoPampa' },
      { path: 'gestion/pendientes', canActivate: [rolGuard], data: { roles: REVISORES }, loadComponent: () => import('./pages/avisos-pendientes/avisos-pendientes.page').then((m) => m.AvisosPendientesPage), title: 'Avisos pendientes · InfoPampa' },
      { path: 'gestion/comunicado/nuevo', canActivate: [rolGuard], data: { roles: REVISORES }, loadComponent: () => import('./pages/comunicado-form/comunicado-form.page').then((m) => m.ComunicadoFormPage), title: 'Nuevo comunicado · InfoPampa' },
      { path: 'gestion/comunicado/:id/editar', canActivate: [rolGuard], data: { roles: REVISORES }, loadComponent: () => import('./pages/comunicado-form/comunicado-form.page').then((m) => m.ComunicadoFormPage), title: 'Editar comunicado · InfoPampa' },
      { path: 'gestion/mis-comunicados', canActivate: [rolGuard], data: { roles: REVISORES }, loadComponent: () => import('./pages/mis-comunicados/mis-comunicados.page').then((m) => m.MisComunicadosPage), title: 'Mis comunicados · InfoPampa' },

      // Administrador y superadministrador
      { path: 'admin', canActivate: [rolGuard], data: { roles: ['administrador'] }, loadComponent: () => import('./pages/panel-admin/panel-admin.page').then((m) => m.PanelAdminPage), title: 'Panel de administración · InfoPampa' },
      { path: 'gestion/publicados', canActivate: [rolGuard], data: { roles: GESTION }, loadComponent: () => import('./pages/avisos-publicados/avisos-publicados.page').then((m) => m.AvisosPublicadosPage), title: 'Avisos publicados · InfoPampa' },
      { path: 'gestion/autoridades', canActivate: [rolGuard], data: { roles: GESTION }, loadComponent: () => import('./pages/autoridades/autoridades.page').then((m) => m.AutoridadesPage), title: 'Gestionar autoridades · InfoPampa' },
      { path: 'gestion/cuentas', canActivate: [rolGuard], data: { roles: GESTION }, loadComponent: () => import('./pages/cuentas/cuentas.page').then((m) => m.CuentasPage), title: 'Cuentas · InfoPampa' },
      { path: 'gestion/cuentas/:uid', canActivate: [rolGuard], data: { roles: GESTION }, loadComponent: () => import('./pages/cuenta-ficha/cuenta-ficha.page').then((m) => m.CuentaFichaPage), title: 'Ficha de cuenta · InfoPampa' },

      // Superadministrador
      { path: 'super', canActivate: [rolGuard], data: { roles: SUPER }, loadComponent: () => import('./pages/panel-super/panel-super.page').then((m) => m.PanelSuperPage), title: 'Control general · InfoPampa' },
      { path: 'super/administradores', canActivate: [rolGuard], data: { roles: SUPER }, loadComponent: () => import('./pages/administradores/administradores.page').then((m) => m.AdministradoresPage), title: 'Administradores · InfoPampa' },
      { path: 'super/supervision', canActivate: [rolGuard], data: { roles: SUPER }, loadComponent: () => import('./pages/supervision/supervision.page').then((m) => m.SupervisionPage), title: 'Supervisión · InfoPampa' },
      { path: 'super/comunidad', canActivate: [rolGuard], data: { roles: SUPER }, loadComponent: () => import('./pages/comunidad/comunidad.page').then((m) => m.ComunidadPage), title: 'Datos de la comunidad · InfoPampa' },
    ],
  },
  { path: '**', redirectTo: '' },
];

/** Las rutas con guard se vuelven a validar cuando la app recarga la URL actual
 *  (lo hace App al cambiar la sesión, el cargo o el estado de la cuenta). */
function revalidar(lista: Routes): Routes {
  return lista.map((r): Route => ({
    ...r,
    ...(r.canActivate || r.canActivateChild ? { runGuardsAndResolvers: 'always' as const } : {}),
    ...(r.children ? { children: revalidar(r.children) } : {}),
  }));
}

export const routes: Routes = revalidar(rutas);
