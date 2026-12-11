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
import { formatoSoles, normalizar } from '../../utils/texto';

/** Anuncio y ofrezco: buscador, pestañas por tipo y tarjetas con foto, precio y celular. */
@Component({
  selector: 'app-anuncios',
  imports: [FormsModule, RouterLink, BarraHabitante],
  templateUrl: './anuncios.page.html',
  // Reutiliza el diseño de Objetos perdidos y añade lo propio de los anuncios.
  styleUrls: ['../objetos/objetos.page.css', './anuncios.page.css'],
})
export class AnunciosPage implements OnDestroy {
  protected auth = inject(AuthService);
  private avisos = inject(AvisosService);
  private fotosSvc = inject(FotosService);

  protected filtros: FiltroAviso[] = [
    { texto: 'Todos', tipos: null },
    { texto: 'En venta', tipos: ['venta'] },
    { texto: 'En alquiler', tipos: ['alquiler'] },
    { texto: 'Servicios', tipos: ['servicio'] },
    { texto: 'Otros anuncios', tipos: ['otro'] },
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
  protected precio = (a: Aviso) => formatoSoles(a.precio) || 'Precio a tratar';
  /** «987654321» → «987 654 321». */
  protected celular = (c: string) => c.replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3') || c;

  private sub: Unsubscribe = this.avisos.escucharPublicados('anuncios', async (l) => {
    this.lista.set(l);
    const ids = l.filter((a) => a.fotoRuta).map((a) => a.id);
    if (ids.length) {
      try { this.fotos.set({ ...this.fotos(), ...(await this.fotosSvc.urls(ids)) }); } catch { /* sin fotos */ }
    }
  }, () => { this.lista.set([]); this.error.set('No se pudieron cargar los anuncios.'); });

  ngOnDestroy() { this.sub(); }
}
