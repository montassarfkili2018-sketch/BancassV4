import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { AuthFlowService } from '../services/auth-flow.service';
import { catchError } from 'rxjs/operators';
import { of, throwError, exhaustMap } from 'rxjs';
import { Router } from '@angular/router';

// Marqueur ajouté à la requête retryée après un rafraîchissement de token,
// pour éviter une boucle infinie si le rafraîchissement réussit mais que la
// requête rejette encore un 401.
const REFRESH_RETRY_HEADER = 'X-Auth-Refresh-Retry';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const flow = inject(AuthFlowService);
  const token = auth.getToken();

  if (token) {
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
      catchError((error) => {
        // Déjà retryé après rafraîchissement → éviter la boucle infinie
        if (error.status === 401 && req.headers.has(REFRESH_RETRY_HEADER)) {
          auth.logout();
          // On conserve la page en cours pour y revenir après re-login.
          flow.recordIntendedUrl(router.url);
          router.navigate(['/login'], { replaceUrl: true });
          return of(null);
        }
        // Si on reçoit une erreur 401, tenter de rafraîchir le token
        if (error.status === 401) {
          return auth.refreshToken().pipe(
            exhaustMap(() => {
              // Rafraîchissement réussi : réessayer la requête avec le nouveau token
              const newToken = auth.getToken();
              if (newToken) {
                return next(
                  req.clone({
                    setHeaders: {
                      Authorization: `Bearer ${newToken}`,
                      [REFRESH_RETRY_HEADER]: '1',
                    },
                  })
                );
              }
              return of(error);
            }),
            catchError((_refreshError) => {
              // Échec du rafraîchissement → déconnexion
              auth.logout();
              // On mémorise la page visée, puis on remplace l'URL par /login.
              flow.recordIntendedUrl(router.url);
              router.navigate(['/login'], { replaceUrl: true });
              return of(null);
            })
          );
        }
        // Pour les autres erreurs (dont 403/500), on ne déconnecte pas :
        // l'erreur est propagée telle quelle à l'appelant.
        return throwError(() => error);
      })
    );
  }

  return next(req);
};
