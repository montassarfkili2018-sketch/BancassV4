import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Accès refusé (permission manquante) : on ne renvoie jamais le user au
// Dashboard — cela masquerait le refus et cassait le deep-link. On l'envoie
// sur une page dédiée qui explique le refus. RBAC intact.
export const permissionGuard = (requiredPermission: string): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.hasPermission(requiredPermission)) {
    return true;
  }
  // On conserve la page visée (query param `depuis`) pour l'afficher au refus.
  return router.createUrlTree(['/acces-refuse'], { queryParams: { depuis: router.url } });
};

export const anyPermissionGuard = (...permissions: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (permissions.some((permission) => auth.hasPermission(permission))) {
    return true;
  }
  return router.createUrlTree(['/acces-refuse'], { queryParams: { depuis: router.url } });
};
