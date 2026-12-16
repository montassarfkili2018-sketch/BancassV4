import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AuthFlowService } from '../services/auth-flow.service';
import { catchError, map, switchMap } from 'rxjs/operators';
import { of, from } from 'rxjs';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const flow = inject(AuthFlowService);

  // IMPORTANT: Attendre que l'initialisation (restauration session) soit terminée
  // Cela évite la race condition où le guard s'exécute avant que APP_INITIALIZER n'ait fini
  return from(auth.initialized()).pipe(
    switchMap(() => {
      // Si on est déjà authentifié (session en mémoire), on laisse passer.
      if (auth.isAuthenticated()) {
        return of(true);
      }

      // Si on a un token mais pas encore d'utilisateur authentifié (ex: F5 avec token
      // expiré), on tente un refresh. La page demandée est mémorisée pour y revenir
      // après re-login (pas de retour systématique au Dashboard).
      if (auth.getToken()) {
        return auth.refreshToken().pipe(
          map(() => true),
          catchError(() => {
            auth.logout();
            flow.recordIntendedUrl(state.url);
            return of(router.createUrlTree(['/login']));
          })
        );
      }

      // Pas de token et pas d'utilisateur -> redirection vers login, en
      // conservant la page visée pour un retour propre après authentification.
      flow.recordIntendedUrl(state.url);
      return of(router.createUrlTree(['/login']));
    })
  );
};
