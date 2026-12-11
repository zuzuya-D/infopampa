import { Component, computed, input, model, signal } from '@angular/core';
import { Usuario } from '../../models/usuario.model';
import { normalizar } from '../../utils/texto';

const MAX_RESULTADOS = 8;

/** Buscador de cuentas por nombre y apellidos. Escribe el UID elegido en «elegido». */
@Component({
  selector: 'app-buscar-cuenta',
  template: `
    @if (seleccionada(); as u) {
      <div class="bc__elegida">
        <span class="bc__ini" aria-hidden="true">{{ iniciales(u) }}</span>
        <span class="bc__datos"><strong>{{ u.nombreCompleto }}</strong><small>{{ u.correo }}</small></span>
        <button type="button" class="bc__cambiar" (click)="cambiar()">Cambiar</button>
      </div>
    } @else {
      <div class="bc__caja">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input [id]="idCampo()" type="search" autocomplete="off" role="combobox" aria-autocomplete="list"
          [attr.aria-expanded]="texto().trim().length > 0" [attr.aria-controls]="idCampo() + '-lista'"
          [attr.aria-invalid]="invalido()" [attr.aria-describedby]="descripcion() || null"
          [disabled]="cargando()"
          [placeholder]="cargando() ? 'Cargando cuentas…' : 'Escribe el nombre o los apellidos'"
          [value]="texto()" (input)="texto.set($any($event.target).value)" (keydown.enter)="elegirPrimero($event)" />
      </div>
      @if (texto().trim()) {
        <ul class="bc__lista" [id]="idCampo() + '-lista'" role="listbox">
          @for (u of resultados(); track u.uid) {
            <li role="option" aria-selected="false">
              <button type="button" class="bc__opcion" (click)="elegir(u)">
                <span class="bc__ini" aria-hidden="true">{{ iniciales(u) }}</span>
                <span class="bc__datos"><strong>{{ u.nombreCompleto }}</strong><small>{{ u.correo }}</small></span>
              </button>
            </li>
          } @empty {
            <li class="bc__vacio">No se encontró ninguna cuenta con ese nombre.</li>
          }
          @if (total() > resultados().length) {
            <li class="bc__vacio">Hay {{ total() - resultados().length }} coincidencias más: escribe también los apellidos.</li>
          }
        </ul>
      }
    }`,
  styles: [`
    :host{display:block;position:relative}
    .bc__caja{position:relative}
    .bc__caja svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#3e4a3b;pointer-events:none}
    input{width:100%;box-sizing:border-box;min-height:46px;padding:0 12px 0 38px;border:1px solid #c9cfc3;border-radius:8px;background:#fff;color:#13240f;font:inherit;font-size:1rem}
    input:focus{outline:3px solid #f5c518;outline-offset:0;border-color:#0b3d22}
    input[aria-invalid='true']{border-color:#b42318}
    .bc__lista{list-style:none;margin:6px 0 0;padding:4px;border:1px solid #c9cfc3;border-radius:8px;background:#fff;max-height:300px;overflow:auto;box-shadow:0 6px 18px rgba(0,0,0,.08)}
    .bc__opcion{display:flex;align-items:center;gap:10px;width:100%;padding:8px;border:0;border-radius:6px;background:none;text-align:left;font:inherit;cursor:pointer}
    .bc__opcion:hover,.bc__opcion:focus-visible{background:#f1f2ef;outline:none}
    .bc__elegida{display:flex;align-items:center;gap:10px;min-height:46px;padding:6px 8px;border:1px solid #0b3d22;border-radius:8px;background:#fff;box-sizing:border-box}
    .bc__ini{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#0b3d22;color:#fff;font-size:.8rem;font-weight:700}
    .bc__datos{display:grid;min-width:0;flex:1}
    .bc__datos strong{color:#13240f;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bc__datos small{color:#3e4a3b;font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bc__cambiar{flex:none;min-height:36px;padding:0 12px;border:1px solid #c9cfc3;border-radius:6px;background:#f1f2ef;color:#13240f;font:inherit;font-weight:700;cursor:pointer}
    .bc__cambiar:focus-visible{outline:3px solid #f5c518}
    .bc__vacio{padding:8px;color:#3e4a3b;font-size:.9rem}
  `],
})
export class BuscarCuenta {
  readonly candidatos = input.required<Usuario[]>();
  readonly cargando = input(false);
  readonly invalido = input(false);
  readonly idCampo = input.required<string>();
  readonly descripcion = input('');
  /** UID de la cuenta elegida ('' si ninguna). */
  readonly elegido = model('');

  protected texto = signal('');

  protected seleccionada = computed(() => this.candidatos().find((u) => u.uid === this.elegido()) ?? null);

  /** Todas las palabras escritas deben aparecer en el nombre completo (en cualquier orden, sin tildes). */
  private coincidencias = computed(() => {
    const palabras = normalizar(this.texto()).split(/\s+/).filter(Boolean);
    if (!palabras.length) return [];
    return this.candidatos().filter((u) => {
      const nombre = u.nombreBusqueda || normalizar(u.nombreCompleto ?? '');
      return palabras.every((p) => nombre.includes(p));
    });
  });
  protected total = computed(() => this.coincidencias().length);
  protected resultados = computed(() => this.coincidencias().slice(0, MAX_RESULTADOS));

  protected iniciales(u: Usuario) {
    return (((u.nombre || '').trim().charAt(0) + (u.apellidos || '').trim().charAt(0)) || '?').toUpperCase();
  }

  protected elegir(u: Usuario) {
    this.elegido.set(u.uid);
    this.texto.set('');
  }

  protected elegirPrimero(e: Event) {
    e.preventDefault();
    if (this.coincidencias().length === 1) this.elegir(this.coincidencias()[0]);
  }

  protected cambiar() {
    this.elegido.set('');
    setTimeout(() => document.getElementById(this.idCampo())?.focus());
  }
}
