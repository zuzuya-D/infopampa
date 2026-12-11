import { Injectable, signal } from '@angular/core';
import { DatosCartilla } from './cartilla.service';
import { Aviso, TIPO_AVISO_TXT, defTipo } from '../models/aviso.model';
import { Comunicado, defComunicado } from '../models/comunicado.model';
import { fechaCorta, horaLegible } from '../utils/fecha';
import { formatoSoles } from '../utils/texto';

/** Resumen de lo que se va a eliminar, mostrado en un recuadro dentro del diálogo. */
export interface FichaConfirmar {
  etiqueta: string;
  titulo: string;
  detalle?: string;
  icono: string;
}

export interface PeticionConfirmar {
  titulo: string;
  mensaje: string;
  /** Título concreto de lo que se va a eliminar/modificar. */
  objeto?: string;
  /** Recuadro con tipo, título y detalle (reemplaza a «objeto»). */
  ficha?: FichaConfirmar;
  /** Nota final con ícono de WhatsApp. */
  nota?: string;
  confirmar: string;
  peligro?: boolean;
  /** Si se indica, exige escribir un motivo (rechazo, suspensión, baja). */
  pedirMotivo?: string;
}

interface Activa extends PeticionConfirmar { resolver: (r: { ok: boolean; motivo: string }) => void; }

const NOTA_WHATSAPP = 'Las cartillas que los vecinos ya recibieron por WhatsApp se conservan en sus chats.';

/** «S/ 3 · Plaza de Pampamarca» o «Se perdió en Plaza de Pampamarca». */
export function resumenAviso(a: Aviso): string {
  const partes: string[] = [];
  const conPrecio = a.precio !== null && a.precio !== undefined;
  if (conPrecio) partes.push(formatoSoles(a.precio));
  if (a.lugar) {
    const et = defTipo(a.tipo).etiquetaLugar;
    partes.push(!conPrecio && /(\.\.\.|…)$/.test(et) ? `${et.replace(/(\.\.\.|…)$/, '').trim()} ${a.lugar}` : a.lugar);
  }
  return partes.join(' · ');
}

@Injectable({ providedIn: 'root' })
export class DialogosService {
  readonly confirmacion = signal<Activa | null>(null);
  readonly compartir = signal<DatosCartilla | null>(null);

  confirmar(p: PeticionConfirmar): Promise<{ ok: boolean; motivo: string }> {
    return new Promise((resolver) => this.confirmacion.set({ ...p, resolver }));
  }

  /** Confirmación para eliminar un aviso: «anuncio» en Anuncio y ofrezco, «aviso» en objetos. */
  async confirmarEliminarAviso(a: Aviso, propio = false): Promise<boolean> {
    const nombre = a.categoria === 'anuncios' ? 'anuncio' : 'aviso';
    const r = await this.confirmar({
      titulo: propio ? `¿Eliminar tu ${nombre}?` : `¿Eliminar este ${nombre}?`,
      ficha: { etiqueta: TIPO_AVISO_TXT[a.tipo], titulo: a.titulo, detalle: resumenAviso(a), icono: defTipo(a.tipo).icono },
      mensaje: propio
        ? `Al confirmar, tu ${nombre} se retirará de los avisos públicos de InfoPampa. Úsalo cuando ya vendiste, recuperaste el objeto o dejaste de ofrecer el servicio.`
        : `Al confirmar, este ${nombre} de ${a.autorNombre} se retirará de los avisos públicos de InfoPampa.`,
      nota: NOTA_WHATSAPP,
      confirmar: `Eliminar ${nombre}`,
      peligro: true,
    });
    return r.ok;
  }

  async confirmarEliminarComunicado(c: Comunicado): Promise<boolean> {
    const detalle = [fechaCorta(c.fecha), horaLegible(c.hora) || 'Todo el día', c.lugar].filter(Boolean).join(' · ');
    const r = await this.confirmar({
      titulo: '¿Eliminar este comunicado?',
      ficha: { etiqueta: defComunicado(c.tipo).nombre, titulo: c.titulo, detalle, icono: defComunicado(c.tipo).icono },
      mensaje: 'Al confirmar, este comunicado se retirará de los comunicados, de la agenda y de las notificaciones de InfoPampa.',
      nota: NOTA_WHATSAPP,
      confirmar: 'Eliminar comunicado',
      peligro: true,
    });
    return r.ok;
  }

  abrirCompartir(d: DatosCartilla) {
    this.compartir.set(d);
  }
}
