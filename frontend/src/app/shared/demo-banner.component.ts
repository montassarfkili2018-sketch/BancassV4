import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FrontendConfigService } from '../core/services/frontend-config.service';
import { DemoStore } from '../core/data/demo-mock.store';

/**
 * Bandeau visible uniquement en mode DEMO.
 * Règles (§3 de la stratégie Frontend First) :
 *  • jamais présenté comme une donnée réelle ;
 *  • les opérations financières / réglementaires sont signalées
 *    « non disponibles en mode démo » ;
 *  • aucune prime, aucun tarif n'est affiché comme réel.
 */
@Component({
  selector: 'app-demo-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (config.isDemo()) {
      <div class="demo-banner" [attr.data-kind]="topNotice()?.kind ?? 'info'" role="status">
        <span class="demo-banner__icon" aria-hidden="true">⚠</span>
        <span class="demo-banner__text">
          MODE DÉMO — données fictives, aucun enregistrement réel.
          @if (topNotice()) { {{ topNotice()!.text }} }
        </span>
        <span class="demo-banner__hint">
          Les opérations financières, émissions de contrats et validations
          réglementaires sont <strong>non disponibles en mode démo</strong>.
        </span>
      </div>
    }
  `,
  styles: [`
    .demo-banner {
      display: flex; align-items: flex-start; gap: .6rem;
      padding: .6rem 1rem; font-size: .82rem; line-height: 1.35;
      background: #fff7e0; color: #6b5700; border-bottom: 1px solid #ead98a;
    }
    .demo-banner[data-kind="warning"] { background: #fff1d6; color: #7a5200; border-bottom-color: #e8c87a; }
    .demo-banner[data-kind="error"]   { background: #fde8e8; color: #7a1f1f; border-bottom-color: #f0b4b4; }
    .demo-banner__icon { font-size: 1rem; line-height: 1.2; }
    .demo-banner__text { font-weight: 600; }
    .demo-banner__hint { opacity: .85; }
  `],
})
export class DemoBannerComponent {
  protected readonly config = inject(FrontendConfigService);
  protected readonly topNotice = computed(() => {
    const list = DemoStore.notices();
    return list.length ? list[list.length - 1] : null;
  });
}
