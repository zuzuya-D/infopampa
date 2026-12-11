import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Logo } from '../logo/logo';
import { Icono } from '../icono/icono';
import { AuthService } from '../../services/auth.service';
import { NotificacionesService } from '../../services/notificaciones.service';
import { PushService } from '../../services/push.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';

export const FOTO_COLEGIO = '/img/Portada_Colegio_Pampamarca.jpg';
export const FOTO_PANORAMICA = '/img/Portada_Panoramica_Pampamarca.jpg';

/** Encabezado común con foto. En todas las pantallas del administrador y del
 *  superadministrador usa la misma panorámica (colegio y plaza a la vista). */
@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, Logo, Icono],
  templateUrl: './encabezado.html',
  styleUrl: './encabezado.css',
})
export class Encabezado {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>('');
  /** Ruta para «Volver». Si es null no se muestra. */
  readonly atras = input<string | null>(null);
  /** Forzar foto (portada de acceso). Por defecto se elige según el cargo. */
  readonly foto = input<'colegio' | 'panoramica' | null>(null);
  readonly compacto = input(false);
  readonly conSesion = input(true);

  protected auth = inject(AuthService);
  protected notifs = inject(NotificacionesService);
  private push = inject(PushService);
  private router = inject(Router);

  protected panoramica = computed(() => {
    const f = this.foto();
    if (f) return f === 'panoramica';
    return this.auth.esGestion();
  });
  protected fondo = computed(() => `url(${this.panoramica() ? FOTO_PANORAMICA : FOTO_COLEGIO})`);
  protected cargo = computed(() => {
    const r = this.auth.rol();
    return r ? ETIQUETA_ROL[r] : '';
  });
  protected inicio = computed(() => this.auth.rutaPanel());

  async salir() {
    await this.push.olvidarDispositivo();
    await this.auth.cerrarSesion();
    this.router.navigateByUrl('/acceso');
  }
}
