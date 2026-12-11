import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { BarraHabitante } from '../../components/barra-habitante/barra-habitante';
import { FiltroAviso } from '../../components/seccion-avisos/seccion-avisos';
import { AuthService } from '../../services/auth.service';
import { AvisosService } from '../../services/avisos.service';
import { FotosService } from '../../services/fotos.service';
import { Aviso, ETIQUETA_TIPO_CORTA } from '../../models/aviso.model';
import { fechaCorta } from '../../utils/fecha';
import { normalizar } from '../../utils/texto';

/** Objetos perdidos y encontrados: buscador, pestañas y tarjetas con foto. */
@Component({
  selector: 'app-objetos',
  imports: [FormsModule, RouterLink, BarraHabitante],
  templateUrl: './objetos.page.html',
  styleUrl: './objetos.page.css',
})
export class ObjetosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotosSvc = inject(FotosService);

  protected filtros: FiltroAviso[] = [
    { texto: 'Todos', tipos: null },
    { texto: 'Perdidos', tipos: ['perdido'] },
    { texto: 'Encontrados', tipos: ['encontrado'] },
  ];
  protected esHabitante = computed(() => this.auth.rol() === 'habitante');
  protected texto = signal('');
  protected activo = signal(0);
  protected lista = signal<Aviso[] | null>(null);
  protected fotos = signal<Partial<Record<string, string>>>({});
  protected error = signal<string | null>(null);

  protected visibles = computed(() => {
    const f = this.filtros[this.activo()];
    const q = normalizar(this.texto());
    return (this.lista() ?? []).filter((a) =>
      (!f.tipos || f.tipos.includes(a.tipo)) &&
      (!q || normalizar(`${a.titulo} ${a.descripcion} ${a.lugar}`).includes(q)));
  });

  protected etiqueta = (a: Aviso) => ETIQUETA_TIPO_CORTA[a.tipo];
  protected fecha = fechaCorta;

  private sub: Unsubscribe = this.avisos.escucharPublicados('objetos', async (l) => {
    this.lista.set(l);
    const ids = l.filter((a) => a.fotoRuta).map((a) => a.id);
    if (ids.length) {
      try { this.fotos.set({ ...this.fotos(), ...(await this.fotosSvc.urls(ids)) }); } catch { /* sin fotos */ }
    }
  }, () => { this.lista.set([]); this.error.set('No se pudieron cargar los objetos.'); });

  ngOnDestroy() { this.sub(); }
}
