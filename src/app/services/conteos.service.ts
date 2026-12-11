import { Injectable, inject, signal, effect } from '@angular/core';
import { Unsubscribe } from 'firebase/firestore';
import { AvisosService } from './avisos.service';
import { AuthService } from './auth.service';

/** Número de avisos pendientes para los paneles de revisión. */
@Injectable({ providedIn: 'root' })
export class ConteosService {
  readonly pendientes = signal<number | null>(null);
  private sub: Unsubscribe | null = null;

  constructor() {
    const auth = inject(AuthService);
    const avisos = inject(AvisosService);
    effect(() => {
      const puede = auth.listo() && auth.activo() && auth.puedeRevisar();
      this.sub?.();
      this.sub = null;
      if (puede) this.sub = avisos.escucharPendientes((l) => this.pendientes.set(l.length), () => this.pendientes.set(null));
      else this.pendientes.set(null);
    });
  }
}
