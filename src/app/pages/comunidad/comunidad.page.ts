import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ComunidadService } from '../../services/comunidad.service';
import { MensajesService } from '../../services/mensajes.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';
import { mensajeError } from '../../utils/errores';

/** Nombre, ubicación y descripción que se muestran en la portada y los paneles. */
@Component({
  selector: 'app-comunidad',
  imports: [FormsModule, RouterLink],
  templateUrl: './comunidad.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './comunidad.page.css'],
})
export class ComunidadPage {
  private svc = inject(ComunidadService);
  private mensajes = inject(MensajesService);
  protected etqRol = ETIQUETA_ROL;
  d = { ...this.svc.datos() };
  intento = signal(false);
  guardando = signal(false);

  async guardar() {
    this.intento.set(true);
    if (!this.d.nombre.trim()) { document.getElementById('cn')?.focus(); return; }
    if (!this.d.ubicacion.trim()) { document.getElementById('cu')?.focus(); return; }
    this.guardando.set(true);
    try { await this.svc.guardar(this.d); this.mensajes.mostrar('Datos de la comunidad guardados.'); this.intento.set(false); }
    catch (e) { this.mensajes.mostrar(mensajeError(e), 'error'); }
    finally { this.guardando.set(false); }
  }
}
