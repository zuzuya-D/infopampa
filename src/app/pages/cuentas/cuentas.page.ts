import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { UsuariosService } from '../../services/usuarios.service';
import { AuthService } from '../../services/auth.service';
import { ETIQUETA_ROL, Usuario } from '../../models/usuario.model';
import { normalizar } from '../../utils/texto';

type Filtro = 'todos' | 'habitante' | 'autoridad' | 'administrador' | 'inactivos';

@Component({
  selector: 'app-cuentas',
  imports: [FormsModule, RouterLink],
  templateUrl: './cuentas.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', './cuentas.page.css', './directorio.css'],
})
export class CuentasPage implements OnDestroy {
  protected auth = inject(AuthService);
  private svc = inject(UsuariosService);
  protected q = signal('');
  protected filtro = signal<Filtro>('todos');
  /** El menú lateral cambia ?filtro= sin recrear la página: se sigue la URL. */
  private qp = inject(ActivatedRoute).queryParamMap.pipe(takeUntilDestroyed()).subscribe((m) => this.filtro.set((m.get('filtro') as Filtro) ?? 'todos'));
  protected lista = signal<Usuario[] | null>(null);
  protected error = signal<string | null>(null);
  protected filtros: { v: Filtro; t: string }[] = [
    { v: 'todos', t: 'Todos los cargos' }, { v: 'habitante', t: 'Habitantes' }, { v: 'autoridad', t: 'Autoridades' },
    { v: 'administrador', t: 'Administradores' }, { v: 'inactivos', t: 'Cuentas suspendidas o de baja' },
  ];

  protected visibles = computed(() => {
    const q = normalizar(this.q());
    const sup = this.auth.superUid();
    return (this.lista() ?? []).filter((u) => {
      const f = this.filtro();
      const okF = f === 'todos' || (f === 'inactivos' ? u.estado !== 'activo' : u.rol === f && u.uid !== sup);
      return okF && (!q || u.nombreBusqueda?.includes(q) || u.correo?.includes(q));
    });
  });

  private sub: Unsubscribe = this.svc.escucharTodos((l) => this.lista.set(l), () => { this.lista.set([]); this.error.set('No tienes permiso para ver el directorio.'); });

  protected miCargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'administrador']);
  protected esAutoridades = computed(() => this.filtro() === 'autoridad');
  /** El superadministrador ve el «Directorio de cuentas» con pestañas. */
  protected esSuper = computed(() => this.auth.esSuper());
  protected pestanas: { v: Filtro; t: string }[] = [
    { v: 'todos', t: 'Todos' }, { v: 'habitante', t: 'Habitantes' }, { v: 'autoridad', t: 'Autoridades' },
  ];
  rolClase(u: Usuario) { return u.uid === this.auth.superUid() ? 'superadministrador' : u.rol; }

  iniciales(u: Usuario) {
    const a = (u.nombre || '').trim().charAt(0);
    const b = (u.apellidos || '').trim().charAt(0);
    return ((a + b) || '?').toUpperCase();
  }

  estadoTxt(u: Usuario) { return u.estado === 'activo' ? 'Activa' : u.estado === 'baja' ? 'De baja' : 'Suspendida'; }

  cargo(u: Usuario) { return u.uid === this.auth.superUid() ? ETIQUETA_ROL.superadministrador : ETIQUETA_ROL[u.rol]; }
  ngOnDestroy() { this.sub(); }
}
