import { Component, signal, computed, effect, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { AuthService, UtilisateurSession } from '../../core/services/auth.service';

interface AgenceVerificationResponse {
  verifiee: boolean;
  message?: string;
  utilisateur?: UtilisateurSession;
}

@Component({
  selector: 'app-attente-agence',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './attente-agence.component.html',
  styleUrls: ['./attente-agence.component.scss']
})
export class AttenteAgenceComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  public router = inject(Router);
  private authService = inject(AuthService);

  // Signals for state management
  utilisateur = signal<UtilisateurSession | null>(null);
  verificationEnCours = signal(false);
  verifiee = signal(false);
  message = signal<string>('');
  erreur = signal<string>('');
  dernierEssai = signal<Date | null>(null);
  compteurEssais = signal(0);
  maxEssais = 30; // 30 essais = 10 minutes à 20s d'intervalle

  // Polling interval
  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private readonly POLLING_INTERVAL_MS = 20000; // 20 secondes

  // Minuterie de redirection (3 s) pour laisser le temps de lire le message
  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  // Computed
  tempsRestant = computed(() => {
    const essaisRestants = this.maxEssais - this.compteurEssais();
    return Math.max(0, essaisRestants * 20);
  });

  progressionPourcent = computed(() => {
    return Math.min(100, (this.compteurEssais() / this.maxEssais) * 100);
  });

  peutReessayer = computed(() => {
    return !this.verificationEnCours() && !this.verifiee() && this.compteurEssais() < this.maxEssais;
  });

  ngOnInit(): void {
    this.chargerUtilisateur();
    this.demarrerVerification();
  }

  ngOnDestroy(): void {
    this.arreterPolling();
    // Neutraliser la minuterie de redirection : éviter toute navigation
    // post-détruction et un double traitement si le composant est recréé.
    if (this.redirectTimer !== null) {
      clearTimeout(this.redirectTimer);
      this.redirectTimer = null;
    }
  }

  programmerRedirection(chemin: string[]): void {
    // Un seul timer actif : la redirection est programmée, pas doublée.
    if (this.redirectTimer !== null) {
      clearTimeout(this.redirectTimer);
    }
    this.redirectTimer = setTimeout(() => {
      this.redirectTimer = null;
      this.router.navigate(chemin);
    }, 3000);
  }

  chargerUtilisateur(): void {
    // Récupérer l'utilisateur depuis le service d'authentification (signal)
    const user = this.authService.currentUser();
    if (user) {
      this.utilisateur.set(user);
    } else {
      // Fallback: charger via API (v1 renvoie l'objet nu UserSessionDto, G2)
      this.http.get<UtilisateurSession>('/api/v1/auth/me').subscribe({
        next: (response) => {
          this.utilisateur.set(response);
        },
        error: (err) => {
          console.error('Erreur chargement utilisateur:', err);
          this.erreur.set('Impossible de charger les informations utilisateur');
        }
      });
    }
  }

  demarrerVerification(): void {
    this.verificationEnCours.set(true);
    this.effectuerVerification();

    // Démarrer le polling
    this.pollingInterval = setInterval(() => {
      if (!this.verifiee() && this.compteurEssais() < this.maxEssais) {
        this.effectuerVerification();
      } else {
        this.arreterPolling();
      }
    }, this.POLLING_INTERVAL_MS);
  }

  arreterPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.verificationEnCours.set(false);
  }

  effectuerVerification(): void {
    this.compteurEssais.update(n => n + 1);
    this.dernierEssai.set(new Date());
    this.erreur.set('');

    this.http.post<AgenceVerificationResponse>('/api/auth/reessayer-agence', {}).subscribe({
      next: (response) => {
        if (response.verifiee) {
          this.verifiee.set(true);
          this.message.set(response.message || 'Agence vérifiée avec succès. Redirection...');
          this.arreterPolling();

          // Mettre à jour l'utilisateur si fourni
          if (response.utilisateur) {
            this.utilisateur.set(response.utilisateur);
            // Note: AuthService doesn't have setCurrentUser, user is set via refreshToken/tryRestoreSession
          }

          // Rediriger vers le tableau de bord après 3 secondes
          this.programmerRedirection(['/dashboard']);
        } else {
          this.message.set(response.message || `Vérification en cours... (essai ${this.compteurEssais()}/${this.maxEssais})`);
        }
      },
      error: (err) => {
        console.error('Erreur vérification agence:', err);
        if (err.status === 401) {
          this.erreur.set('Session expirée. Veuillez vous reconnecter.');
          this.arreterPolling();
          this.programmerRedirection(['/login']);
        } else if (err.status === 403) {
          this.erreur.set('Accès refusé. Votre agence n\'est pas encore validée.');
        } else {
          this.erreur.set('Erreur de communication avec le serveur. Nouvelle tentative dans 20 secondes...');
        }
      }
    });
  }

  reessayerManuellement(): void {
    if (this.verificationEnCours()) return;

    this.arreterPolling();
    this.demarrerVerification();
  }

  annulerEtDeconnecter(): void {
    this.arreterPolling();
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  formaterTemps(secondes: number): string {
    const mins = Math.floor(secondes / 60);
    const secs = secondes % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  formaterHeure(date: Date): string {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  getInitials(nomComplet: string): string {
    return nomComplet
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
}