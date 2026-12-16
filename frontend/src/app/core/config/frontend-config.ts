// ── Type de la source de données : mode démo (local, aucun coût réel)
//    vs mode API (endpoints réels de la Phase 2). ──
export type DataSourceMode = 'DEMO' | 'API';

// ── Interface de config injectée dans toute l'application ─────────────────
// sourcePath : URL de base du backend (utilisée en mode API).
export interface FrontendConfig {
  mode: DataSourceMode;
  apiBasePath: string;
}

const VALID_MODES: readonly DataSourceMode[] = ['DEMO', 'API'];

export function resolveInitialMode(): DataSourceMode {
  // Priorité 1 : paramètre ?mode=DEMO|API dans l'URL (recette / démonstration).
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('mode')?.toUpperCase() as DataSourceMode | null;
    if (fromUrl && VALID_MODES.includes(fromUrl)) return fromUrl;
  } catch { /* environnement sans window (SSR/tests) */ }

  // Priorité 2 : variable d'environnement build-time injectée par Angular.
  const fromNg = (globalThis as unknown as { ngFrontendMode?: unknown }).ngFrontendMode;
  if (typeof fromNg === 'string' && VALID_MODES.includes(fromNg.toUpperCase() as DataSourceMode)) {
    return fromNg.toUpperCase() as DataSourceMode;
  }

  // Priorité 3 : mode démo par défaut (PHASE 1 Frontend First).
  return 'DEMO';
}
