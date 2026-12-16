import { Injectable } from '@angular/core';

/**
 * Centralise la préservation de l'URL demandée lors d'une redirection
 * d'authentification (F5 session expirée, 401, re-login).
 *
 * Un guard/intercepteur redirigeant vers /login appelle `recordIntendedUrl()`
 * avec l'URL visée. Après une authentification réussie, le composant de
 * connexion appelle `redirectAfterAuth()` pour revenir à cette URL — et non
 * systématiquement au Dashboard.
 *
 * Ne stocke qu'un chemin (jamais de données sensibles) ; se nettoie après
 * usage pour ne pas ramener une page obsolète au re-login suivant.
 */
@Injectable({ providedIn: 'root' })
export class AuthFlowService {
  private readonly intendedUrlKey = 'bancass_intended_url';

  recordIntendedUrl(url: string | null): void {
    if (!url) {
      return;
    }
    const normalized = url.startsWith('/') ? url : `/${url}`;
    // Ne mémorise jamais l'écran de connexion lui-même ni les pages d'erreur.
    if (
      normalized === '/login' ||
      normalized === '/404' ||
      normalized.startsWith('/404/') ||
      normalized === '/acces-refuse'
    ) {
      return;
    }
    try {
      localStorage.setItem(this.intendedUrlKey, normalized);
    } catch {
      // Stockage indisponible (navigation privée) : préservation best-effort.
    }
  }

  /**
   * Efface l'URL mémorisée. À appeler lors d'une déconnexion volontaire
   * pour qu'un re-login ultérieur retombe sur le Dashboard, pas sur une page
   * obsolète de la session précédente.
   */
  clearIntendedUrl(): void {
    try {
      localStorage.removeItem(this.intendedUrlKey);
    } catch {
      // ignorer
    }
  }

  /**
   * URL à viser après authentification réussie. Retourne `/dashboard` quand
   * aucune URL n'a été mémorisée ou qu'elle est invalide, afin de ne jamais
   * déposer l'utilisateur sur une page cassée. La validité fine (permissions,
   * route connue) reste du ressort des guards au moment de la navigation.
   */
  redirectAfterAuth(): string {
    let intended: string | null = null;
    try {
      intended = localStorage.getItem(this.intendedUrlKey);
    } catch {
      intended = null;
    }
    try {
      localStorage.removeItem(this.intendedUrlKey);
    } catch {
      // ignorer
    }
    if (!intended) {
      return '/dashboard';
    }
    // L'URL mémorisée est toujours un chemin absolu normalisé (écrit par
    // recordIntendedUrl). On valide simplement qu'il commence par « / » pour
    // ne jamais renvoyer l'utilisateur vers un chemin relatif cassé.
    return intended.startsWith('/') ? intended : '/dashboard';
  }
}
