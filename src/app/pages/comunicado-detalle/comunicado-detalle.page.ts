import { Component, OnDestroy, inject, input, signal, effect } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Encabezado } from '../../components/encabezado/encabezado';
import { Icono } from '../../components/icono/icono';
import { TarjetaComunicado } from '../../components/tarjeta-comunicado/tarjeta-comunicado';
import { ComunicadosService } from '../../services/comunicados.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { AuthService } from '../../services/auth.service';
import { MensajesService } from '../../services/mensajes.service';
import { Comunicado } from '../../models/comunicado.model';
import { mensajeError } from '../../utils/errores';

@Component({
  selector: 'app-comunicado-detalle',
  imports: [Encabezado, Icono, TarjetaComunicado, RouterLink],
  template: `
    <app-encabezado titulo="Comunicado" [compacto]="true" atras="/comunicados" />
    <div class="contenedor pagina" style="max-width:720px">
      @if (c() === undefined) { <p class="cargando">Cargando…</p> }
      @else if (c() === null) {
        <div class="vacio"><app-icono nombre="info" [tam]="40" /><p>Este comunicado ya no está disponible: fue retirado.</p>
          <a class="btn btn-primario" routerLink="/comunicados">Ver comunicados</a></div>
      } @else {
        <app-tarjeta-comunicado [c]="c()!" [enlace]="false">
          <button type="button" class="btn btn-whatsapp" (click)="compartir()"><app-icono nombre="whatsapp" /> Compartir por WhatsApp</button>
          <a class="btn btn-secundario" routerLink="/calendario" [queryParams]="{ dia: c()!.fecha }"><app-icono nombre="calendario" /> Ver en el calendario</a>
          @if (esMio()) {
            <a class="btn btn-secundario" [routerLink]="['/gestion/comunicado', c()!.id, 'editar']"><app-icono nombre="editar" /> Editar</a>
          }
          @if (esMio() || auth.esSuper()) {
            <button type="button" class="btn btn-borde-peligro" (click)="retirar()"><app-icono nombre="eliminar" /> Eliminar</button>
          }
        </app-tarjeta-comunicado>
      }
    </div>`,
})
export class ComunicadoDetallePage implements OnDestroy {
  readonly id = input.required<string>();
  protected auth = inject(AuthService);
  private svc = inject(ComunicadosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private mensajes = inject(MensajesService);
  private router = inject(Router);
  protected c = signal<Comunicado | null | undefined>(undefined);
  private sub: Unsubscribe | null = null;

  constructor() {
    effect(() => {
      this.sub?.();
      this.sub = this.svc.escucharUno(this.id(), (c) => this.c.set(c), () => this.c.set(null));
    });
  }

  esMio() {
    return this.c()?.autorUid === this.auth.usuario()?.uid && this.auth.puedePublicar();
  }

  compartir() {
    this.dialogos.abrirCompartir(this.cartilla.desdeComunicado(this.c()!));
  }

  async retirar() {
    const c = this.c()!;
    if (!(await this.dialogos.confirmarEliminarComunicado(c))) return;
    try {
      await this.svc.retirar(c.id);
      this.mensajes.mostrar('Comunicado eliminado.');
      this.router.navigateByUrl('/comunicados');
    } catch (e) {
      this.mensajes.mostrar(mensajeError(e), 'error');
    }
  }

  ngOnDestroy() { this.sub?.(); }
}
