import { Injectable, inject } from '@angular/core';
import { Comunicado, defComunicado } from '../models/comunicado.model';
import { Aviso, ETIQUETA_TIPO_CORTA, TIPO_AVISO_TXT, defTipo } from '../models/aviso.model';
import { ICONOS } from '../utils/iconos';
import { fechaLarga, horaLegible } from '../utils/fecha';
import { formatoSoles } from '../utils/texto';
import { ComunidadService } from './comunidad.service';

export interface FilaCartilla { icono: string; etiqueta: string; valor: string; }

export interface DatosCartilla {
  etiqueta: string;
  color: string;
  fondo: string;
  icono: string;
  titulo: string;
  filas: FilaCartilla[];
  descripcionEtiqueta: string;
  descripcion: string;
  fotoUrl: string | null;
  pie: string;
  comunidad: string;
  /** «COMUNICADO OFICIAL / FAENA» */
  antetitulo: string;
  /** «Cartilla de la faena» (título del diálogo). */
  nombreCartilla: string;
  /** «Comunicado publicado» / «Aviso publicado». */
  estado: string;
}

const NOMBRE_CARTILLA: Record<string, string> = {
  asamblea: 'Cartilla de la asamblea', faena: 'Cartilla de la faena', reunion: 'Cartilla de la reunión',
  invitacion: 'Cartilla de la invitación', otro: 'Cartilla de la actividad',
};
const SERIF = 'Georgia, "Times New Roman", serif';
const VERDE = '#0b3d22';
const CREMA = '#faf8ef';
const ANCHO = 1080;
const MARGEN = 72;
const FUENTE = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** Genera la cartilla vertical (imagen PNG) con los datos reales de la publicación,
 *  legible en el chat de WhatsApp sin abrir la web, y el texto equivalente. */
@Injectable({ providedIn: 'root' })
export class CartillaService {
  private comunidad = inject(ComunidadService);
  private logo: ImageBitmap | null = null;

  desdeComunicado(c: Comunicado): DatosCartilla {
    const def = defComunicado(c.tipo);
    const etiquetas: Record<string, string> = {
      asamblea: 'ASAMBLEA COMUNAL', faena: 'FAENA COMUNAL', reunion: 'REUNIÓN',
      invitacion: 'INVITACIÓN', otro: 'ACTIVIDAD COMUNAL',
    };
    const descEt: Record<string, string> = {
      asamblea: 'Agenda', faena: 'Qué llevar', reunion: 'Detalle',
      invitacion: 'Mensaje', otro: 'Detalle',
    };
    return {
      etiqueta: etiquetas[c.tipo] ?? 'COMUNICADO',
      color: def.color, fondo: def.fondo, icono: def.icono,
      titulo: c.titulo,
      filas: [
        { icono: 'calendario', etiqueta: 'Fecha', valor: fechaLarga(c.fecha) },
        { icono: 'reloj', etiqueta: 'Hora', valor: horaLegible(c.hora) },
        { icono: 'ubicacion', etiqueta: 'Lugar', valor: c.lugar },
      ],
      descripcionEtiqueta: descEt[c.tipo] ?? 'Detalle',
      descripcion: c.descripcion,
      fotoUrl: null,
      pie: `Convoca: ${c.autorNombre} (${c.autorCargo})`,
      comunidad: this.comunidad.datos().nombre,
      antetitulo: `COMUNICADO OFICIAL / ${def.nombre.toUpperCase()}`,
      nombreCartilla: NOMBRE_CARTILLA[c.tipo] ?? 'Cartilla del comunicado',
      estado: 'Comunicado publicado',
    };
  }

  desdeAviso(a: Aviso, fotoUrl: string | null): DatosCartilla {
    const def = defTipo(a.tipo);
    const filas: FilaCartilla[] = [];
    if (a.precio !== null && a.precio !== undefined) filas.push({ icono: 'precio', etiqueta: 'Precio', valor: formatoSoles(a.precio) });
    if (a.fecha) {
      filas.push({ icono: 'calendario', etiqueta: a.tipo === 'perdido' ? 'Fecha de pérdida' : 'Fecha del hallazgo', valor: fechaLarga(a.fecha) });
    }
    if (a.hora) filas.push({ icono: 'reloj', etiqueta: 'Hora aproximada', valor: horaLegible(a.hora) });
    if (a.lugar) filas.push({ icono: 'ubicacion', etiqueta: def.etiquetaLugar, valor: a.lugar });
    filas.push({ icono: 'telefono', etiqueta: 'Celular de contacto', valor: a.celular });
    return {
      etiqueta: ETIQUETA_TIPO_CORTA[a.tipo].toUpperCase(),
      color: def.color, fondo: '#ffffff', icono: def.icono,
      titulo: a.titulo,
      filas,
      descripcionEtiqueta: 'Detalles',
      descripcion: a.descripcion,
      fotoUrl,
      pie: `Aviso de ${a.autorNombre} · revisado por la comunidad`,
      comunidad: this.comunidad.datos().nombre,
      antetitulo: `AVISO VECINAL / ${TIPO_AVISO_TXT[a.tipo].toUpperCase()}`,
      nombreCartilla: `Cartilla de «${a.titulo}»`,
      estado: 'Aviso publicado',
    };
  }

  texto(d: DatosCartilla): string {
    const lineas = [`*${d.etiqueta}* · ${d.comunidad}`, `*${d.titulo}*`, ''];
    for (const f of d.filas) lineas.push(`• ${f.etiqueta}: ${f.valor}`);
    if (d.descripcion) lineas.push('', `${d.descripcionEtiqueta}:`, d.descripcion);
    lineas.push('', `_${d.pie}_`, '_InfoPampa — comunidad de Pampamarca_');
    return lineas.join('\n');
  }

  async generar(d: DatosCartilla): Promise<Blob> {
    let foto: ImageBitmap | null = null;
    if (d.fotoUrl) {
      try {
        const r = await fetch(d.fotoUrl);
        foto = await createImageBitmap(await r.blob());
      } catch { foto = null; }
    }
    this.logo ??= await fetch('/img/logo-infopampa.png').then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => null);
    const medir = document.createElement('canvas').getContext('2d')!;
    const alto = this.dibujar(medir, d, foto, false);
    const canvas = document.createElement('canvas');
    canvas.width = ANCHO;
    canvas.height = Math.max(1350, alto);
    const ctx = canvas.getContext('2d')!;
    this.dibujar(ctx, d, foto, true, canvas.height);
    foto?.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
    if (!blob) throw new Error('No se pudo generar la imagen.');
    return blob;
  }

  /** Dibuja (o solo mide) la cartilla. Devuelve la altura necesaria.
   *  Diseño: franja verde con «InfoPampa», hoja crema, antetítulo, título con serifa,
   *  recuadro de datos, descripción y pie con quien convoca. */
  private dibujar(ctx: CanvasRenderingContext2D, d: DatosCartilla, foto: ImageBitmap | null, pintar: boolean, altoTotal = 0): number {
    const anchoTexto = ANCHO - MARGEN * 2;
    ctx.textBaseline = 'top';
    if (pintar) {
      ctx.fillStyle = CREMA;
      ctx.fillRect(0, 0, ANCHO, altoTotal);
    }

    // Franja superior
    const altoEnc = 128;
    if (pintar) {
      ctx.fillStyle = VERDE;
      ctx.fillRect(0, 0, ANCHO, altoEnc);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 54px ${SERIF}`;
      ctx.fillText('InfoPampa', MARGEN, 36);
      ctx.font = `400 32px ${SERIF}`;
      const w = ctx.measureText(d.comunidad).width;
      ctx.fillText(d.comunidad, ANCHO - MARGEN - w, 50);
    }
    let y = altoEnc + 56;

    // Antetítulo con ícono
    if (pintar) {
      ctx.fillStyle = '#e1ead6';
      ctx.beginPath();
      ctx.arc(MARGEN + 30, y + 30, 30, 0, Math.PI * 2);
      ctx.fill();
      this.icono(ctx, d.icono, MARGEN + 12, y + 12, 36, VERDE, 2.2);
      ctx.fillStyle = '#26301f';
      ctx.font = `700 30px ${SERIF}`;
      this.ajustarUnaLinea(ctx, d.antetitulo, MARGEN + 80, y + 14, anchoTexto - 80, 30, 700, SERIF);
    }
    y += 92;

    // Título
    ctx.font = `700 74px ${SERIF}`;
    for (const l of this.partir(ctx, d.titulo, anchoTexto)) {
      if (pintar) { ctx.fillStyle = '#13321b'; ctx.fillText(l, MARGEN, y); }
      y += 86;
    }
    y += 28;

    // Foto (avisos)
    if (foto) {
      const maxAlto = 600;
      const escala = Math.min(anchoTexto / foto.width, maxAlto / foto.height);
      const w = foto.width * escala;
      const h = foto.height * escala;
      if (pintar) {
        ctx.fillStyle = '#eceee4';
        ctx.fillRect(MARGEN, y, anchoTexto, h);
        ctx.drawImage(foto, MARGEN + (anchoTexto - w) / 2, y, w, h);
      }
      y += h + 36;
    }

    // Recuadro de datos
    if (d.filas.length) {
      const pad = 36;
      ctx.font = `700 44px ${SERIF}`;
      const bloques = d.filas.map((f) => this.partir(ctx, f.valor || '—', anchoTexto - pad * 2));
      const altoCaja = pad * 2 + bloques.reduce((t, l) => t + 40 + l.length * 54, 0) + (bloques.length - 1) * 26;
      if (pintar) {
        ctx.fillStyle = '#eceee4';
        this.rect(ctx, MARGEN, y, anchoTexto, altoCaja, 10);
        ctx.fill();
      }
      let yy = y + pad;
      d.filas.forEach((f, i) => {
        if (pintar) {
          ctx.fillStyle = '#5a6455';
          ctx.font = `400 30px ${SERIF}`;
          ctx.fillText(f.etiqueta, MARGEN + pad, yy);
          ctx.fillStyle = '#13240f';
          ctx.font = `700 44px ${SERIF}`;
          bloques[i].forEach((l, j) => ctx.fillText(l, MARGEN + pad, yy + 40 + j * 54));
        }
        yy += 40 + bloques[i].length * 54 + 26;
      });
      y += altoCaja + 48;
    }

    // Descripción
    if (d.descripcion) {
      if (pintar) {
        ctx.fillStyle = '#13240f';
        ctx.font = `700 36px ${SERIF}`;
        ctx.fillText(d.descripcionEtiqueta, MARGEN, y);
      }
      y += 54;
      ctx.font = `400 40px ${SERIF}`;
      for (const parrafo of d.descripcion.split(/\n+/)) {
        for (const l of this.partir(ctx, parrafo, anchoTexto)) {
          if (pintar) { ctx.fillStyle = '#26301f'; ctx.fillText(l, MARGEN, y); }
          y += 56;
        }
        y += 12;
      }
    }

    // Pie
    y += 24;
    const altoPie = 150;
    if (pintar) {
      const yPie = Math.max(y, altoTotal - altoPie);
      ctx.fillStyle = '#3e4a3b';
      ctx.font = `400 30px ${SERIF}`;
      this.ajustarUnaLinea(ctx, d.pie, MARGEN, yPie, anchoTexto, 30, 400, SERIF);
      ctx.strokeStyle = '#d6d9cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(MARGEN, yPie + 62);
      ctx.lineTo(ANCHO - MARGEN, yPie + 62);
      ctx.stroke();
      ctx.fillStyle = '#5a6455';
      ctx.font = `400 26px ${SERIF}`;
      ctx.fillText(`InfoPampa · comunidad de ${d.comunidad}`, MARGEN, yPie + 84);
    }
    return y + altoPie;
  }

  private partir(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
    const lineas: string[] = [];
    let actual = '';
    for (const palabra of texto.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width <= ancho) { actual = prueba; continue; }
      if (actual) lineas.push(actual);
      // Palabra más larga que la línea: se corta por caracteres.
      let resto = palabra;
      while (ctx.measureText(resto).width > ancho) {
        let i = resto.length;
        while (i > 1 && ctx.measureText(resto.slice(0, i)).width > ancho) i--;
        lineas.push(resto.slice(0, i));
        resto = resto.slice(i);
      }
      actual = resto;
    }
    if (actual) lineas.push(actual);
    return lineas.length ? lineas : [''];
  }

  private ajustarUnaLinea(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, ancho: number, tam: number, peso: number, fuente = FUENTE) {
    let s = tam;
    ctx.font = `${peso} ${s}px ${fuente}`;
    while (s > 22 && ctx.measureText(t).width > ancho) { s -= 2; ctx.font = `${peso} ${s}px ${fuente}`; }
    ctx.textBaseline = 'top';
    ctx.fillText(t, x, y);
  }

  private icono(ctx: CanvasRenderingContext2D, nombre: string, x: number, y: number, tam: number, color: string, grosor: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(tam / 24, tam / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const p of ICONOS[nombre] ?? ICONOS['info']) ctx.stroke(new Path2D(p));
    ctx.restore();
  }

  private rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
