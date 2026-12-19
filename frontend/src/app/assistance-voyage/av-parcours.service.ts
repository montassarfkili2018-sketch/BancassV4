import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DevisAssistanceVoyage, ContratAssistanceVoyage } from '../types/bancassurance';

/** T10 — message unifié Réserve R2 (moteur tarifaire AV indisponible),
 * partagé par les pages Devis et Tarif : aucune prime n'est affichée ni simulée. */
export const R2_MOTEUR_MESSAGE = 'Calcul tarifaire indisponible – grille officielle en attente (Réserve R2). Aucune prime n’est affichée ni simulée.';

/**
 * Transporte les données du parcours Assistance Voyage entre les trois pages
 * (Client → Devis → Tarif) et préserve ces données lors d'un rafraîchissement F5.
 *
 * Aucune valeur fictive n'est injectée : seuls les champs saillis par l'utilisateur
 * ou fournis par la session réelle sont conservés.
 */
interface ParcoursState {
  client: AvClientData | null;
  devis: AvDevisData | null;
  tarif: AvTarifData | null;
}

@Injectable({ providedIn: 'root' })
export class AvParcoursService {
  private readonly STORAGE_KEY = 'av_parcours';

  private state: ParcoursState = {
    client: null,
    devis: null,
    tarif: null,
  };

  private state$ = new BehaviorSubject<ParcoursState>({ client: null, devis: null, tarif: null });

  constructor() {
    this.hydrate();
  }

  /** État réactif du parcours (pour lecture depuis les composants). */
  get stateObservable(): Observable<ParcoursState> {
    return this.state$.asObservable();
  }

  /** Données client de l'étape 1. */
  get client(): AvClientData | null {
    return this.state.client;
  }

  /** Données devis de l'étape 2. */
  get devis(): AvDevisData | null {
    return this.state.devis;
  }

  /** Données tarif de l'étape 3. */
  get tarif(): AvTarifData | null {
    return this.state.tarif;
  }

  // ========== ÉTAPE 1 — CLIENT ==========

  setClient(data: AvClientData): void {
    this.state.client = data;
    this.persist();
  }

  // ========== ÉTAPE 2 — DEVIS ==========

  setDevis(data: AvDevisData): void {
    this.state.devis = data;
    this.persist();
  }

  /** Complète les données devis avec les infos client (identifiant client transmis). */
  mergeClientIntoDevis(client: AvClientData): void {
    const devis = this.state.devis;
    if (!devis) return;
    this.state.devis = { ...devis, identifiantClient: client.identifiant, nomClient: client.nomClient, prenomClient: client.prenomClient };
    this.persist();
  }

  // ========== ÉTAPE 3 — TARIF ==========

  setTarif(data: AvTarifData): void {
    this.state.tarif = data;
    this.persist();
  }

  /** Remise à zéro complète du parcours (Réinitialiser global). */
  reset(): void {
    this.state = { client: null, devis: null, tarif: null };
    this.persist();
  }

  /** Supprime l'étape courante et les étapes suivantes (navigation Retour). */
  resetFrom(step: 'client' | 'devis' | 'tarif'): void {
    if (step === 'client') {
      this.state = { client: null, devis: null, tarif: null };
    } else if (step === 'devis') {
      this.state.devis = null;
      this.state.tarif = null;
    } else if (step === 'tarif') {
      this.state.tarif = null;
    }
    this.persist();
  }

  private persist(): void {
    this.state$.next({ ...this.state });
    try {
      sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // sessionStorage indisponible (privé, bloqué) : on travaille en mémoire uniquement.
    }
  }

  private hydrate(): void {
    try {
      const raw = sessionStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        this.state = JSON.parse(raw);
        this.state$.next({ ...this.state });
      }
    } catch {
      // Données corrompues : on repart à vide.
    }
  }
}

/** Données saillies sur la page Client/Adhésion (étape 1). */
export interface AvClientData {
  clientStb: boolean;
  typeDoc: 'CIN' | 'Passport' | 'CarteSejour';
  identifiant: string;
  ncompte?: string; // 20 chiffres, uniquement si Client STB coché
  nomClient: string;
  prenomClient: string;
  dateNaissance: string;
  profession?: string;
  sexe: 'F' | 'M';
  numAdr?: string;
  typeVoie?: string;
  adrClient: string;
  gouver?: string;
  codePostal?: string;
  localite?: string;
  tel: string;
  mail?: string;
}

/** Données saillies sur la page Devis/Adhésion (étape 2). */
export interface AvDevisData {
  police?: string; // selectOneMenu Police (selon référentiel backend)
  identifiantClient?: string; // désactivé, copié depuis l'étape 1
  nomClient?: string;
  prenomClient?: string;
  couverture: '30000' | '50000';
  typeContrat?: string;
  duree?: string | number;
  dateDebut: string;
  dateFin?: string; // calculée, désactivée jusqu'à sélection date début
  nombrePersonne?: number; // 2-5, désactivé si un seul assuré
  destination: string;
  personneAPrevenir: string;
  telephone: string;
  /** Identifiant unique du devis (généré par le backend) */
  id?: number;
}

/** Données de la page Tarif/Proposition (étape 3). */
export interface AvTarifData {
  primeTotale?: number; // affichée uniquement si moteur tarifaire répond
  primeCalculee: boolean; // false si HTTP 501 / indisponible
  moteurIndisponible?: boolean; // Réserve R2 : grille officielle non chargée
  moteurMessage?: string; // message affiché quand indisponible
  devisId?: number;
  numeroPolice?: string;
}

/** Données contrat (optionnel, conservé pour compatibilité avec le module existant). */
export interface AvContratData {
  dateDepart: string;
  dateRetour: string;
  dureeJours: number;
  capitalAssurance: number;
  etatSource: string;
  observation: string;
  devisSourceId?: number;
}
