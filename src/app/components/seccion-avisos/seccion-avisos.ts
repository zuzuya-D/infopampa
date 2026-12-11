import { Component, OnDestroy, computed, inject, input, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { Icono } from '../icono/icono';
import { TarjetaAviso } from '../tarjeta-aviso/tarjeta-aviso';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { DialogosService } from '../../services/dialogos.service';
import { CartillaService } from '../../services/cartilla.service';
import { Aviso, TipoAviso } from '../../models/aviso.model';
import { normalizar } from '../../utils/texto';

export interface FiltroAviso { texto: string; tipos: TipoAviso[] | null; }

/** Lista de avisos publicados con búsqueda y filtros (objetos o anuncios). */
@Component({
  selector: 'app-seccion-avisos',
  imports: [FormsModule, RouterLink, Icono, TarjetaAviso],
  template: `
    <div class="barra">
      <div class="campo buscador">
        <label for="buscar" class="sr-only">Buscar</label>
        <app-icono nombre="buscar" />
        <input id="buscar" type="search" [placeholder]="placeholder()" [ngModel]="texto()" (ngModelChange)="texto.set($event)" />
      </div>
      <a class="btn btn-rojo" routerLink="/crear-aviso"><app-icono nombre="mas" /> Crear aviso</a>
    </div>
    <div class="filtros" role="group" aria-label="Filtrar avisos">
      @for (f of filtros(); track f.texto; let i = $index) {
        <button type="button" class="filtro" [attr.aria-pressed]="i === activo()" (click)="activo.set(i)">{{ f.texto }}</button>
      }
    </div>
    @if (lista() === null) { <p class="cargando">Cargando avisos…</p> }
    @else if (visibles().length === 0) {
      <div class="vacio"><app-icono nombre="info" [tam]="40" /><p>No hay avisos que coincidan.</p></div>
    } @else {
      <p class="ayuda" aria-live="polite">{{ visibles().length }} {{ visibles().length === 1 ? 'aviso' : 'avisos' }}</p>
      <div class="rejilla rejilla--3">
        @for (a of visibles(); track a.id) {
          <app-tarjeta-aviso [a]="a" [fotoUrl]="fotos()[a.id] ?? null">
            <button type="button" class="btn btn-whatsapp btn-chico" (click)="compartir(a)"><app-icono nombre="whatsapp" [tam]="18" /> Compartir</button>
          </app-tarjeta-aviso>
        }
      </div>
    }
    @if (error()) { <p class="aviso-caja aviso-caja--error" role="alert">{{ error() }}</p> }`,
  styles: [`.barra{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.barra .buscador{flex:1 1 260px}`],
})
export class SeccionAvisos implements OnInit, OnDestroy {
  readonly categoria = input.required<'objetos' | 'anuncios'>();
  readonly filtros = input.required<FiltroAviso[]>();
  readonly placeholder = input('Buscar…');

  private avisos = inject(AvisosService);
  private fotosSvc = inject(FotosService);
  private dialogos = inject(DialogosService);
  private cartilla = inject(CartillaService);

  protected texto = signal('');
  protected activo = signal(0);
  protected lista = signal<Aviso[] | null>(null);
  protected fotos = signal<Partial<Record<string, string>>>({});
  protected error = signal<string | null>(null);
  private sub: Unsubscribe | null = null;

  protected visibles = computed(() => {
    const f = this.filtros()[this.activo()];
    const q = normalizar(this.texto());
    return (this.lista() ?? []).filter((a) =>
      (!f.tipos || f.tipos.includes(a.tipo)) &&
      (!q || normalizar(`${a.titulo} ${a.descripcion} ${a.lugar}`).includes(q)));
  });

  ngOnInit() {
    this.sub = this.avisos.escucharPublicados(this.categoria(), async (l) => {
      this.lista.set(l);
      const ids = l.filter((a) => a.fotoRuta).map((a) => a.id);
      if (ids.length) {
        try { this.fotos.set({ ...this.fotos(), ...(await this.fotosSvc.urls(ids)) }); } catch { /* sin fotos */ }
      }
    }, () => { this.lista.set([]); this.error.set('No se pudieron cargar los avisos.'); });
  }

  compartir(a: Aviso) {
    this.dialogos.abrirCompartir(this.cartilla.desdeAviso(a, this.fotos()[a.id] ?? null));
  }

  ngOnDestroy() { this.sub?.(); }
}
