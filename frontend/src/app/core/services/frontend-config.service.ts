import { Injectable, computed, inject, signal } from '@angular/core';
import { FRONTEND_CONFIG } from '../config/frontend-config.token';
import { resolveInitialMode } from '../config/frontend-config';

/**
 * Point d'entrée unique du mode DEMO / API.
 * Les services métier lisent `mode()` au lieu d'être injectés deux fois :
 * le même composant fonctionne en démo (données locales) et en API.
 */
@Injectable({ providedIn: 'root' })
export class FrontendConfigService {
  readonly config = inject(FRONTEND_CONFIG);
  readonly mode = signal(this.config.mode);
  readonly isDemo = computed(() => this.mode() === 'DEMO');

  constructor() {
    const urlMode = resolveInitialMode();
    if (urlMode !== this.config.mode) {
      this.mode.set(urlMode);
    }
  }
}
