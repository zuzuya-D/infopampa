import { Injectable, signal } from '@angular/core';

export interface Mensaje { id: number; texto: string; tipo: 'exito' | 'error' | 'info'; }

@Injectable({ providedIn: 'root' })
export class MensajesService {
  readonly lista = signal<Mensaje[]>([]);
  private n = 0;

  mostrar(texto: string, tipo: Mensaje['tipo'] = 'exito', ms = 5000) {
    const id = ++this.n;
    this.lista.update((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => this.cerrar(id), ms);
  }

  cerrar(id: number) {
    this.lista.update((l) => l.filter((m) => m.id !== id));
  }
}
