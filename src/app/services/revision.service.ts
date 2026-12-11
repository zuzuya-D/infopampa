import { Injectable, inject } from '@angular/core';
import { AvisosService, DecisionTomadaError } from './avisos.service';
import { DialogosService } from './dialogos.service';
import { MensajesService } from './mensajes.service';
import { Aviso, ETIQUETA_ESTADO } from '../models/aviso.model';
import { mensajeError } from '../utils/errores';

/** Aprobación y rechazo con confirmación, motivo obligatorio y aviso de
 *  decisión ya tomada por otro responsable. */
@Injectable({ providedIn: 'root' })
export class RevisionService {
  private avisos = inject(AvisosService);
  private dialogos = inject(DialogosService);
  private mensajes = inject(MensajesService);

  async aprobar(a: Aviso): Promise<boolean> {
    const r = await this.dialogos.confirmar({
      titulo: '¿Aprobar y publicar este aviso?', objeto: a.titulo, confirmar: 'Aprobar',
      mensaje: 'Quedará visible para toda la comunidad en su sección.',
    });
    if (!r.ok) return false;
    return this.ejecutar(a, 'aprobado', null);
  }

  async rechazar(a: Aviso): Promise<boolean> {
    const r = await this.dialogos.confirmar({
      titulo: '¿Rechazar este aviso?', objeto: a.titulo, confirmar: 'Rechazar', peligro: true,
      mensaje: 'El autor verá el motivo en «Mis avisos».', pedirMotivo: 'Motivo del rechazo',
    });
    if (!r.ok) return false;
    return this.ejecutar(a, 'rechazado', r.motivo);
  }

  /** Decide sin diálogo (la pantalla de revisión ya pide el motivo). */
  async ejecutar(a: Aviso, decision: 'aprobado' | 'rechazado', motivo: string | null) {
    try {
      await this.avisos.decidir(a, decision, motivo);
      this.mensajes.mostrar(decision === 'aprobado' ? 'Aviso aprobado y publicado.' : 'Aviso rechazado. El autor verá el motivo.');
      return true;
    } catch (e) {
      if (e instanceof DecisionTomadaError) {
        const v = e.vigente;
        this.mensajes.mostrar(`Otro responsable ya revisó este aviso: está «${ETIQUETA_ESTADO[v.estado]}»${v.revisadoPorNombre ? ' por ' + v.revisadoPorNombre : ''}.`, 'info', 8000);
      } else {
        this.mensajes.mostrar(mensajeError(e), 'error');
      }
      return false;
    }
  }
}
