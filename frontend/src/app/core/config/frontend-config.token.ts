import { InjectionToken } from '@angular/core';
import { FrontendConfig } from './frontend-config';
import { resolveInitialMode } from './frontend-config';

// ── Token d'injection de la config front (mode démo / API) ────────────────
// Fourni dans app.config.ts via useFactory : valeur par défaut DEMO,
// surcharge possible par ?mode=DEMO|API dans l'URL.
export const FRONTEND_CONFIG = new InjectionToken<FrontendConfig>('FRONTEND_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    mode: resolveInitialMode(),
    apiBasePath: '/api/v1',
  }),
});
