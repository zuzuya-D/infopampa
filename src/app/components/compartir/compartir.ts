import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService, DatosCartilla } from '../../services/cartilla.service';
import { MensajesService } from '../../services/mensajes.service';
import { Icono } from '../icono/icono';

/** Vista previa de la cartilla y opciones para compartirla por WhatsApp. */
@Component({
  selector: 'app-compartir',
  imports: [Icono],
  templateUrl: './compartir.html',
  styleUrl: './compartir.css',
})
export class Compartir {
  svc = inject(DialogosService);
  private cartilla = inject(CartillaService);
  private mensajes = inject(MensajesService);
  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  protected url = signal<string | null>(null);
  protected generando = signal(false);
  protected error = signal<string | null>(null);
  protected puedeCompartirArchivo = signal(false);
  private blob: Blob | null = null;
  private datos: DatosCartilla | null = null;

  constructor() {
    effect(() => {
      const d = this.svc.compartir();
      const el = this.dlg().nativeElement;
      if (d && !el.open) { el.showModal(); this.preparar(d); }
      if (!d && el.open) el.close();
    });
  }

  private async preparar(d: DatosCartilla) {
    this.datos = d;
    this.generando.set(true);
    this.error.set(null);
    this.liberar();
    try {
      this.blob = await this.cartilla.generar(d);
      this.url.set(URL.createObjectURL(this.blob));
      const archivo = this.archivo();
      this.puedeCompartirArchivo.set(!!navigator.canShare?.({ files: [archivo] }));
    } catch (e) {
      this.error.set('No se pudo generar la imagen. Puedes enviar solo el texto.');
    } finally {
      this.generando.set(false);
    }
  }

  private nombre(): string {
    const base = (this.datos?.titulo ?? 'cartilla').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50);
    return `infopampa-${base || 'cartilla'}.png`;
  }

  private archivo(): File {
    return new File([this.blob!], this.nombre(), { type: 'image/png' });
  }

  async compartirImagen() {
    if (!this.blob) return;
    try {
      await navigator.share({ files: [this.archivo()], title: this.datos!.titulo });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        this.mensajes.mostrar('Tu equipo no permitió compartir. Descarga la imagen y adjúntala en WhatsApp.', 'info');
      }
    }
  }

  descargar() {
    if (!this.url()) return;
    const a = document.createElement('a');
    a.href = this.url()!;
    a.download = this.nombre();
    document.body.appendChild(a);
    a.click();
    a.remove();
    this.mensajes.mostrar('Imagen descargada. En WhatsApp, pulsa el clip y adjúntala desde tu galería o archivos.', 'info', 7000);
  }

  enviarTexto() {
    if (!this.datos) return;
    const texto = this.cartilla.texto(this.datos);
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  }

  cerrar() {
    this.svc.compartir.set(null);
    this.liberar();
  }

  private liberar() {
    if (this.url()) URL.revokeObjectURL(this.url()!);
    this.url.set(null);
    this.blob = null;
  }
}
