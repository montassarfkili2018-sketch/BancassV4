import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

/** Profil legacy autorisé à accéder aux transferts (cf. transfert.xhtml : gestionProfil.ajoutTransfer). */
const TRANSFERT_PROFILES = ['TDST', 'VST', 'VTST'] as const;
type TransfertProfile = (typeof TRANSFERT_PROFILES)[number];

/** Type de transfert déterminé par le profil. */
type TransfertType = 'TD' | 'STB' | 'TLS';

interface TransferConfig {
  type: TransfertType;
  filename: string;
  format: string;
  headers: string[];
}

/** Configurations des 3 types de transfert (fidélité legacy TransferBean.java). */
const TRANSFER_CONFIGS: Record<TransfertProfile, TransferConfig> = {
  TDST: {
    type: 'TD',
    filename: 'TD_Transfert.txt',
    // Format legacy: "%9d%-42s%-10s%-2s%4d%09d%11s%08d%010d%-10s%05d%05d%06d%8s%-10s%9s%-1s%-1s%-30s"
    // Champs: nPolice(9) nomClient(42) datNaiss(10) groupe(2) codeAgence(4) numdoss(9) ncompte(11)
    //         primclt(8) capital(10) datDebut(10) duree(5) franchise(5) tauxInter(6) identifiant(8)
    //         datCreation(10) tauxSprim(9) etat1(1) etat2(1) prenomClient(30)
    format: '',
    headers: [
      'nPolice', 'nomClient', 'datNaiss', 'groupe', 'codeAgence', 'numdoss', 'ncompte',
      'primclt', 'capital', 'datDebut', 'duree', 'franchise', 'tauxInter',
      'identifiant', 'datCreation', 'tauxSprim', 'etat1', 'etat2', 'prenomClient'
    ]
  },
  VST: {
    type: 'STB',
    filename: 'Assistance_voyage_Transfert_STB.txt',
    // Format legacy: "%-9s%-40s%-10s%-10s%-10s%-10s%-10s"
    // Champs: nAdhesion(9) nomPrenomClient(40) datNaiss(10) pack(10) datDebut(10) datFin(10) destination(10)
    format: '',
    headers: [
      'nAdhesion', 'nomPrenomClient', 'datNaiss', 'pack', 'datDebut', 'datFin', 'destination'
    ]
  },
  VTST: {
    type: 'TLS',
    filename: 'Assistance_voyage_Transfert_TLS.txt',
    // Format legacy: "%-9s%-40s%-10s%-10s%-10s%-10s%-10s"
    // Champs: nAdhesion(9) nomPrenomClient(40) datNaiss(10) pack(10) datDebut(10) datFin(10) destination(10)
    format: '',
    headers: [
      'nAdhesion', 'nomPrenomClient', 'datNaiss', 'pack', 'datDebut', 'datFin', 'destination'
    ]
  }
};

/**
 * Composant Transferts - Migration frontend-only de transfert.xhtml (JSF/PrimeFaces).
 *
 * Fidélité legacy :
 * - Formulaire période "Du" / "Au" (p:calendar pattern dd/MM/yyyy)
 * - Visibilité selon profil : TDST → transfert TD, VST → transfert STB, VTST → transfert TLS
 * - Bouton "Appliquer le transfert" avec validation de période
 * - Formats legacy documentés (TRANSFER_CONFIGS : String.format Java)
 *
 * Réserve R3 (API de transfert bancaire absente) :
 * - AUCUNE ligne de données réelles n'est disponible (pas d'API backend) ;
 * - aucune donnée simulée/mock n'est générée ni téléchargée — un fichier
 *   vide ou artificiel ne peut pas être considéré comme un transfert réussi ;
 * - l'écran affiche une information claire d'indisponibilité et conserve
 *   toutes les fonctionnalités de saisie (période, profil, validations).
 */
@Component({
  selector: 'app-transferts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Gestion financière</div>
          <h1>Transferts</h1>
          <p>Génération des fichiers de transfert bancaire par période et par produit.</p>
        </div>
      </header>

      @if (!hasTransfertPermission()) {
        <div class="notice error" role="alert">
          <strong>Accès non autorisé</strong> — Votre profil ne dispose pas de l'habilitation pour les transferts.
          Seuls les profils TDST, VST et VTST peuvent accéder à cette fonctionnalité.
        </div>
      } @else {
        @if (error()) {
          <div class="notice error" role="alert">{{ error() }}</div>
        }
        @if (info()) {
          <div class="notice success" role="status">{{ info() }}</div>
        }

        <div class="notice error" role="status">
          <strong>Transfert bancaire indisponible (réserve R3 ouverte)</strong> — aucune API réelle
          de transfert bancaire n'est exposée par le backend V3. Aucune ligne de données réelles
          ne peut donc être générée, et le téléchargement d'un fichier est indisponible : un
          fichier vide ou artificiel ne peut pas être considéré comme un transfert réussi.
          La période ci-dessous est saisie et validée conformément au legacy ; la génération
          effective attendra l'exposition de l'API backend (A3 : PAIN.002 / fichiers de transfert).
        </div>

        <section class="module-card">
          <h2>Période de transfert</h2>
          <form class="transfer-form" (ngSubmit)="generateTransfer()" #transferForm="ngForm">
            <div class="form-row">
              <label class="field">
                <span>Du</span>
                <input
                  type="date"
                  [(ngModel)]="dateFrom"
                  name="dateFrom"
                  required
                  (ngModelChange)="clearMessages()"
                  [max]="maxDate()"
                >
              </label>
              <label class="field">
                <span>Au</span>
                <input
                  type="date"
                  [(ngModel)]="dateTo"
                  name="dateTo"
                  required
                  (ngModelChange)="clearMessages()"
                  [max]="maxDate()"
                >
              </label>
            </div>

            <div class="profile-info">
              <span class="profile-badge">{{ currentProfile() }}</span>
              <span>→ Type de transfert : <strong>{{ transferLabel() }}</strong></span>
              <span class="hint">Fichier cible : {{ transferFilename() }}</span>
            </div>

            <div class="form-actions">
              <button
                class="module-button primary"
                type="submit"
                [disabled]="transferForm.invalid"
              >
                Appliquer le transfert
              </button>
            </div>
          </form>
        </section>
      }
    </section>
  `,
  styles: [`
    .transfer-form { display: grid; gap: 16px; }
    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
    .field span { font-weight: 600; color: #243528; }
    .field input { padding: 8px 10px; border: 1px solid #cfd8cf; border-radius: 6px; font: inherit; }
    .field input:focus { outline: none; border-color: #1b4338; box-shadow: 0 0 0 2px #d3e2aa; }
    .profile-info { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 14px; background: #f3f7f4; border-radius: 8px; border: 1px solid #dce6df; font-size: 13px; }
    .profile-badge { background: #1b4338; color: #fff; padding: 4px 10px; border-radius: 4px; font-weight: 700; font-size: 12px; }
    .hint { color: #6b776d; font-size: 12px; }
    .form-actions { display: flex; gap: 12px; margin-top: 8px; }
    @media (max-width: 650px) { .form-row { grid-template-columns: 1fr; } }
  `]
})
export class TransfertsComponent implements OnInit {
  readonly auth = inject(AuthService);

  // État du formulaire
  dateFrom = '';
  dateTo = '';
  error = signal('');
  info = signal('');

  // Date max = aujourd'hui (pas de date future)
  maxDate = signal(new Date().toISOString().split('T')[0]);

  /** Profil courant de l'utilisateur connecté. */
  currentProfile = signal<TransfertProfile | null>(null);

  /** Type de transfert dérivé du profil. */
  transferType = signal<TransfertType | null>(null);

  ngOnInit(): void {
    this.detectProfile();
    // Défaut : période du mois en cours
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.dateFrom = firstDay.toISOString().split('T')[0];
    this.dateTo = today.toISOString().split('T')[0];
  }

  /** Détecte le profil et détermine le type de transfert. */
  private detectProfile(): void {
    const profilCode = this.auth.currentUser()?.profilCode ?? '';
    if (TRANSFERT_PROFILES.includes(profilCode as TransfertProfile)) {
      this.currentProfile.set(profilCode as TransfertProfile);
      this.transferType.set(this.profileToTransferType(profilCode as TransfertProfile));
    }
  }

  /** Mappe le profil legacy vers le type de transfert. */
  private profileToTransferType(profile: TransfertProfile): TransfertType {
    switch (profile) {
      case 'TDST': return 'TD';
      case 'VST': return 'STB';
      case 'VTST': return 'TLS';
    }
  }

  /** Vérifie si l'utilisateur a la permission transfert. */
  hasTransfertPermission(): boolean {
    return this.currentProfile() !== null;
  }

  /** Libellé affiché pour le type de transfert. */
  transferLabel(): string {
    const type = this.transferType();
    if (!type) return '—';
    const labels: Record<TransfertType, string> = {
      TD: 'TD (Temporaire Décès)',
      STB: 'Assistance Voyage STB',
      TLS: 'Assistance Voyage TLS'
    };
    return labels[type];
  }

  /** Nom du fichier généré. */
  transferFilename(): string {
    const profile = this.currentProfile();
    if (!profile) return '—';
    return TRANSFER_CONFIGS[profile].filename;
  }

  /**
   * Valide la période saisie. Aucune génération de fichier n'est effectuée :
   * l'API réelle de transfert bancaire est absente du backend V3 (réserve R3
   * ouverte) — aucun fichier, même vide, ne peut être produit ni téléchargé
   * sans données réelles.
   */
  generateTransfer(): void {
    this.clearMessages();

    // Validation dates
    if (this.dateFrom > this.dateTo) {
      this.error.set('La date "Du" ne peut pas être postérieure à la date "Au".');
      return;
    }

    const profile = this.currentProfile();
    if (!profile) {
      this.error.set('Profil non reconnu pour les transferts.');
      return;
    }

    this.info.set(
      `Période ${this.formatDateFr(this.dateFrom)} → ${this.formatDateFr(this.dateTo)} validée — ` +
      `type de transfert ${TRANSFER_CONFIGS[profile].type} (fichier cible : ${TRANSFER_CONFIGS[profile].filename}). ` +
      "Génération du fichier indisponible : aucune API réelle de transfert bancaire n'est exposée " +
      "par le backend V3 (réserve R3 ouverte). Aucun fichier n'a été produit ni téléchargé."
    );
  }

  /** Formate une date ISO (YYYY-MM-DD) en français (JJ/MM/AAAA) pour affichage. */
  private formatDateFr(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  clearMessages(): void {
    this.error.set('');
    this.info.set('');
  }
}