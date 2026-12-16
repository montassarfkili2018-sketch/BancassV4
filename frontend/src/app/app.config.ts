import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { APP_INITIALIZER } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { routes } from './app.routes';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { FRONTEND_CONFIG } from './core/config/frontend-config.token';
import { resolveInitialMode } from './core/config/frontend-config';

// Factory function to initialize AuthService before app bootstrap
function initAuthFactory(authService: AuthService): () => Promise<void> {
  return () => authService.initialized();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    {
      provide: APP_INITIALIZER,
      useFactory: initAuthFactory,
      deps: [AuthService],
      multi: true,
    },
    {
      provide: FRONTEND_CONFIG,
      useFactory: () => ({
        mode: resolveInitialMode(),
        apiBasePath: '/api/v1',
      }),
    },
  ],
};
