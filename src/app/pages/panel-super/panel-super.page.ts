import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PushBanner } from '../../components/push-banner';
import { AuthService } from '../../services/auth.service';
import { ConteosService } from '../../services/conteos.service';
import { ETIQUETA_ROL } from '../../models/usuario.model';

/** Control general del superadministrador: accesos a administradores, supervisión y datos de la comunidad. */
@Component({
  selector: 'app-panel-super',
  imports: [RouterLink, PushBanner],
  templateUrl: './panel-super.page.html',
  styleUrls: ['../panel-autoridad/panel-autoridad.page.css', '../panel-admin/panel-admin.page.css', './panel-super.page.css'],
})
export class PanelSuperPage {
  protected auth = inject(AuthService);
  protected conteos = inject(ConteosService);
  protected cargo = computed(() => ETIQUETA_ROL[this.auth.rol() ?? 'superadministrador']);
}
