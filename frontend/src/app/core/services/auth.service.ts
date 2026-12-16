import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, catchError, exhaustMap } from 'rxjs/operators';
import { firstValueFrom, throwError, Observable } from 'rxjs';
import { TlsParcoursService } from '../../tls/tls-parcours.service';

export interface UtilisateurSession {
  id: number;
  matricule: string;
  nomComplet: string;
  email: string;
  username: string;
  profilCode: string;
  profilLibelle: string;
  societeId: number;
  societeNom: string;
  agenceId: number;
  agenceCode: string;
  agenceLibelle: string;
  permissions: string[];
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UtilisateurSession;
}

export interface AdminBootstrapRequest {
  nomComplet: string;
  email: string;
  username: string;
  password: string;
  seedSampleAgencyOperators: boolean;
}

export interface PublicRegistrationRequest {
  nomComplet: string;
  email: string;
  username: string;
  password: string;
  passwordConfirmation: string;
}

export interface ProfileUpdateRequest {
  nomComplet: string;
  email: string;
}

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}

export interface PasswordResetRequest {
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenInMemory: string | null = null;
  readonly currentUser = signal<UtilisateurSession | null>(null);

  private readonly STORAGE_KEY = 'bancass_token';
  private initializationPromise: Promise<void> | null = null;

  constructor(private http: HttpClient, private tlsParcours: TlsParcoursService) {
    // Démarrer la restauration de session immédiatement
    this.initializationPromise = this.restoreSessionFromStorage();
  }

  // Promise qui se résout quand la restauration de session est terminée
  initialized(): Promise<void> {
    return this.initializationPromise ?? Promise.resolve();
  }

  private async restoreSessionFromStorage(): Promise<void> {
    const storedToken = localStorage.getItem(this.STORAGE_KEY);
    if (!storedToken) {
      return;
    }

    this.tokenInMemory = storedToken;
    // Valider le token via /api/v1/auth/me (qui vérifie l'expiration et l'utilisateur actif)
    try {
      const response = await firstValueFrom(
        this.http.get<UtilisateurSession>('/api/v1/auth/me')
      );
      this.currentUser.set(response);
    } catch {
      // Token expiré ou invalide : on garde le jeton en mémoire et dans localStorage
      // pour que le guard puisse le rafraîchir via /api/auth/refresh.
      // currentUser reste à null (pas encore authentifié).
    }
  }

  private persistToken(token: string): void {
    this.tokenInMemory = token;
    localStorage.setItem(this.STORAGE_KEY, token);
  }

  private clearStorage(): void {
    this.tokenInMemory = null;
    this.currentUser.set(null);
    localStorage.removeItem(this.STORAGE_KEY);
    // Sécurité (TLS-01C): purger les PII du parcours TLS (sessionStorage) à la
    // déconnexion / expiration / 401 — tous les chemins passent par ici.
    this.tlsParcours.clear();
  }

  login(username: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/v1/auth/login', { username, password })
      .pipe(tap((response) => this.acceptSession(response)));
  }

  bootstrapAdmin(details: AdminBootstrapRequest) {
    return this.http
      .post<AuthResponse>('/api/v1/auth/bootstrap-admin', details)
      .pipe(tap((response) => this.acceptSession(response)));
  }

  registerPublicAccount(details: PublicRegistrationRequest) {
    return this.http.post<{ message: string; username: string }>('/api/v1/auth/register', details);
  }

  requestAccountUnlock(identifier: string) {
    return this.http.post<{ message: string }>('/api/v1/auth/unlock/request', { identifier });
  }

  verifyAccountUnlock(identifier: string, code: string) {
    return this.http.post<{ verificationToken: string }>('/api/v1/auth/unlock/verify', { identifier, code });
  }

  resetLockedAccountPassword(verificationToken: string, password: string, passwordConfirmation: string) {
    return this.http.post<{ message: string }>('/api/v1/auth/unlock/reset', {
      verificationToken,
      password,
      passwordConfirmation,
    });
  }

  updateProfile(details: ProfileUpdateRequest) {
    return this.http.put<{ user: UtilisateurSession }>('/api/v1/auth/profile', details).pipe(
      tap((response) => {
        this.currentUser.set(response.user);
      })
    );
  }

  changePassword(details: PasswordChangeRequest) {
    return this.http.post<{ message: string }>('/api/v1/auth/password-change', details);
  }

  requestPasswordReset(details: PasswordResetRequest) {
    return this.http.post<{ message: string }>('/api/v1/auth/forgot-password', details);
  }

  private acceptSession(response: AuthResponse): void {
    this.persistToken(response.token);
    this.currentUser.set(response.user);
  }

  getToken(): string | null {
    return this.tokenInMemory;
  }

  isAuthenticated(): boolean {
    return this.tokenInMemory !== null && this.currentUser() !== null;
  }

  hasPermission(permission: string): boolean {
    return this.currentUser()?.permissions.includes(permission) ?? false;
  }

  logout(): void {
    this.clearStorage();
  }

  refreshToken(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/v1/auth/refresh', {}).pipe(
      tap((response) => this.acceptSession(response)),
      catchError((error) => {
        this.logout();
        return throwError(() => error);
      })
    );
  }

  // Tente de restaurer la session via /api/v1/auth/me (utilisé en fallback par authGuard)
  tryRestoreSession(): Observable<UtilisateurSession> {
    return this.http.get<UtilisateurSession>('/api/v1/auth/me').pipe(
      tap((response) => {
        this.currentUser.set(response);
      }),
      catchError((error) => {
        this.clearStorage();
        return throwError(() => error);
      })
    );
  }

  // Restaure la session depuis localStorage (utilisé par authGuard si token en localStorage mais pas en mémoire)
  restoreFromStorage(): Promise<void> {
    return this.restoreSessionFromStorage();
  }
}
