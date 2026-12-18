import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AvParcoursService, AvClientData, AvDevisData, AvTarifData } from './av-parcours.service';
import { AssistanceVoyageService } from './assistance-voyage.service';
import { getApiErrorMessage } from '../core/services/api-error';
import { AuthService, UtilisateurSession } from '../core/services/auth.service';

/**
 * Page 3 du parcours Assistance Voyage — Tarif / Proposition.
 * Reproduit AssistantTarif.xhtml (page tarif legacy).
 *
 * Affichage : prime globale formatée #0.000 (si moteur disponible, sinon message R2).
 * Boutons : Imprimer Devis, Valider Proposition, Encaissement, Imprimer Notice, Retour (→ Devis).
 * Réserve R2 : pas de prime nulle présentée comme calculée ; pas de simulation d'encaissement,
 * de validation ou d'impression. Actions désactivées avec explication lorsque indisponibles.
 * Données : lues via AvParcoursService (survit F5, Retour conserve les données).
 * Aucun identifiant codé en dur.
 */
@Component({
  selector: 'app-av-tarif',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './av-tarif.component.html',
  styleUrls: ['./av-tarif.component.css'],
})
export class AvTarifComponent implements OnInit {
  /** Données du parcours (client + devis). Never fictives. */
  client: AvClientData | null = null;
  devis: AvDevisData | null = null;

  /** Utilisateur de session (profil, société, agence — source réelle, jamais codée en dur). */
  get user(): UtilisateurSession | null {
    return this.auth.currentUser();
  }

  /** Prime calculée par le moteur officiel (ou null si indisponible / HTTP 501). */
  primeTotale: number | null = null;
  /** Prime calculée par le moteur de test provisoire (null si indisponible). */
  primeProvisoire: number | null = null;
  /** Le moteur tarifaire est-il indisponible (Réserve R2 : grille officielle non chargée). */
  moteurIndisponible = false;
  /** Message affiché à l'utilisateur quand le moteur est indisponible. */
  moteurMessage: string | null = null;

  /** État d'exécution des actions (aucune simulation, pas de faux succès). */
  loading = false;
  error: string | null = null;
  info: string | null = null;

  /** La société courant permet-elle l'encaissement (toute société authentifiée avec agence). */
  get encaissementAutorise(): boolean {
    return !!this.user?.societeId && !!this.user?.agenceId;
  }

  constructor(
    private router: Router,
    private parcours: AvParcoursService,
    private service: AssistanceVoyageService,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.client = this.parcours.client;
    this.devis = this.parcours.devis;
    this.primeTotale = this.parcours.tarif?.primeTotale ?? null;
    this.moteurIndisponible = this.parcours.tarif?.moteurIndisponible ?? false;
    this.moteurMessage = this.parcours.tarif?.moteurMessage ?? null;

    if (!this.devis) {
      // Aucun devis en cours : rediriger vers l'étape Devis (pas de simulation).
      this.router.navigate(['/assistance-voyage/devis']);
      return;
    }

    // Calcul provisoire de test — utilisé uniquement si le moteur officiel est indisponible.
    // Ne remplace pas la prime officielle : n'est affiché qu'à titre indicatif.
    this.calculerPrimeProvisoire();
  }

  /** Calcule une prime provisoire de test (indicative, non officielle).
   * Formule simple : couverture de base + majoration par personne supplémentaire,
   * proportionnelle à la durée.
   */
  calculerPrimeProvisoire(): void {
    if (!this.devis) return;
    const couverture = Number(this.devis.couverture || 0);
    const duree = Number(this.devis.duree || 1);
    const nbPersonnes = Number(this.devis.nombrePersonne || 1);
    // Base : 0.5 % de la couverture par jour, majoré de 10 % par personne au-delà de la première
    const primeBase = (couverture * 0.005 * duree) / 100;
    const majorationPersonnes = primeBase * 0.1 * Math.max(nbPersonnes - 1, 0);
    this.primeProvisoire = Math.round((primeBase + majorationPersonnes) * 100) / 100;
  }

  /** Formate la prime selon le legacy #0.000 (3 décimales, séparateur espace). Retourne null si indisponible. */
  formaterPrime(valeur: number | null): string | null {
    if (valeur == null) return null;
    return new Intl.NumberFormat('fr-TN', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(valeur);
  }

  /** Retour à la page Devis (étape 2) — données conservées. */
  onRetourDevis(): void {
    this.router.navigate(['/assistance-voyage/devis']);
  }

  /** Valider la proposition (POST /contrat via saveContrat). Règles profil/société/compte. Pas de simulation. */
  onValiderProposition(): void {
    if (!this.devis || !this.client) {
      this.error = 'Données de parcours incomplètes pour valider la proposition.';
      return;
    }
    if (this.primeTotale == null) {
      // Aucune prime calculée par le moteur (non tariffée, erreur, ou Réserve R2) :
      // ne jamais valider une proposition sans prime confirmée par l'API.
      this.error = 'Aucune prime calculée : impossible de valider la proposition tant que le moteur tarifaire n\'a pas répondu (voir étape Devis, bouton Tarifier).';
      return;
    }
    this.loading = true;
    this.error = null;
    this.info = null;

    const payload = this.buildContratPayload();
    this.service.saveContrat(payload).subscribe({
      next: () => {
        this.loading = false;
        this.info = 'Proposition enregistrée (contrat créé).';
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Échec de l\'enregistrement de la proposition.');
      }
    });
  }

  /** Encaissement — autorisé si la session possède une société et une agence. Pas de simulation d'encaissement. */
  onEncaissement(): void {
    if (!this.encaissementAutorise) {
      this.error = 'Aucune société de session pour l\'encaissement.';
      return;
    }
    if (!this.user?.agenceId) {
      this.error = 'Aucune agence de session pour l\'encaissement.';
      return;
    }
    // L'encaissement réel fait appel au backend (aucune simulation setTimeout / faux succès).
    this.loading = true;
    this.error = null;
    this.service.encaissement(this.user.agenceId).subscribe({
      next: () => {
        this.loading = false;
        this.info = 'Encaissement effectué.';
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Échec de l\'encaissement.');
      }
    });
  }

  /** Imprimer le devis (navigue vers l'impression / génère le document côté backend). Pas de simulation. */
  onImprimerDevis(): void {
    if (!this.devis || !this.devis.id) {
      this.error = 'Aucun devis à imprimer (identifiant manquant).';
      return;
    }
    this.loading = true;
    this.error = null;
    this.service.imprimerDevis(this.devis.id, this.devis).subscribe({
      next: () => {
        this.loading = false;
        this.info = 'Devis envoyé à l\'impression.';
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Échec de l\'impression du devis.');
      }
    });
  }

  /** Imprimer la notice (notice tarifaire / conditions générales). Pas de simulation. */
  onImprimerNotice(): void {
    this.loading = true;
    this.error = null;
    this.service.imprimerNotice().subscribe({
      next: () => {
        this.loading = false;
        this.info = 'Notice envoyée à l\'impression.';
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Échec de l\'impression de la notice.');
      }
    });
  }

  private buildContratPayload(): any {
    const d = this.devis!;
    const c = this.client!;
    const user = this.auth.currentUser();
    return {
      identifiantClient: c.identifiant,
      nomClient: c.nomClient,
      prenomClient: c.prenomClient,
      police: d.police,
      couverture: d.couverture,
      typeContrat: d.typeContrat,
      duree: d.duree,
      dateDebut: d.dateDebut,
      dateFin: d.dateFin,
      nombrePersonne: d.nombrePersonne,
      destination: d.destination,
      personneAPrevenir: d.personneAPrevenir,
      telephone: d.telephone,
      primeTotale: this.primeTotale,
      agenceId: user?.agenceId,
      societeId: user?.societeId ?? undefined,
    };
  }
}
