import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DevisIncendie, ContratIncendie } from '../types/bancassurance';

/**
 * Transporte les données du parcours Incendie entre les cinq pages Legacy
 * (Client → Devis → Tarif → Aliment → Contrat) et préserve ces données lors
 * d'un rafraîchissement F5 (miroir sessionStorage, comme le modèle AV).
 *
 * Aucune valeur fictive n'est injectée : seuls les champs saillis par
 * l'utilisateur ou fournis par la session réelle sont conservés.
 */
interface IncParcoursState {
  client: IncClientData | null;
  devis: IncDevisData | null;
  tarif: IncTarifData | null;
  aliment: IncAlimentData | null;
  contrat: IncContratData | null;
}

@Injectable({ providedIn: 'root' })
export class IncendieParcoursService {
  private readonly STORAGE_KEY = 'inc_parcours';

  private state: IncParcoursState = {
    client: null,
    devis: null,
    tarif: null,
    aliment: null,
    contrat: null,
  };

  private state$ = new BehaviorSubject<IncParcoursState>({
    client: null,
    devis: null,
    tarif: null,
    aliment: null,
    contrat: null,
  });

  constructor() {
    this.hydrate();
  }

  /** État réactif du parcours (lecture depuis les composants). */
  get stateObservable(): Observable<IncParcoursState> {
    return this.state$.asObservable();
  }

  get client(): IncClientData | null {
    return this.state.client;
  }

  get devis(): IncDevisData | null {
    return this.state.devis;
  }

  get tarif(): IncTarifData | null {
    return this.state.tarif;
  }

  get aliment(): IncAlimentData | null {
    return this.state.aliment;
  }

  get contrat(): IncContratData | null {
    return this.state.contrat;
  }

  // ========== ÉTAPE 1 — CLIENT ==========

  setClient(data: IncClientData): void {
    this.state.client = data;
    this.persist();
  }

  // ========== ÉTAPE 2 — DEVIS ==========

  setDevis(data: IncDevisData): void {
    this.state.devis = data;
    this.persist();
  }

  // ========== ÉTAPE 3 — TARIF ==========

  setTarif(data: IncTarifData): void {
    this.state.tarif = data;
    this.persist();
  }

  // ========== ÉTAPE 4 — ALIMENT ==========

  setAliment(data: IncAlimentData): void {
    this.state.aliment = data;
    this.persist();
  }

  // ========== ÉTAPE 5 — CONTRAT ==========

  setContrat(data: IncContratData): void {
    this.state.contrat = data;
    this.persist();
  }

  /** Remise à zéro complète du parcours (Réinitialiser global). */
  reset(): void {
    this.state = { client: null, devis: null, tarif: null, aliment: null, contrat: null };
    this.persist();
  }

  /** Supprime l'étape courante et les suivantes (navigation Retour). */
  resetFrom(step: 'client' | 'devis' | 'tarif' | 'aliment' | 'contrat'): void {
    if (step === 'client') {
      this.state = { client: null, devis: null, tarif: null, aliment: null, contrat: null };
    } else if (step === 'devis') {
      this.state.devis = null;
      this.state.tarif = null;
      this.state.aliment = null;
      this.state.contrat = null;
    } else if (step === 'tarif') {
      this.state.tarif = null;
      this.state.aliment = null;
      this.state.contrat = null;
    } else if (step === 'aliment') {
      this.state.aliment = null;
      this.state.contrat = null;
    } else if (step === 'contrat') {
      this.state.contrat = null;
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

/** Données saisies sur la page Client/Adhésion (étape 1) — clientInc.xhtml. */
export interface IncClientData {
  typeDoc: 'CIN' | 'PASSEPORT' | 'CARTE_SEJOUR';
  identifiant: string;
  ncompte?: string; // 20 chiffres (WS STB non intégré — saisie manuelle, R-1)
  nomClient: string;
  prenomClient: string;
  datNaissance?: string;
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

/** Données saisies sur la page Devis (étape 2) — DevisIncendie.xhtml. */
export interface IncDevisData {
  numpol?: string;
  refCredit?: string;
  typePiece?: string;
  identifiant?: string;
  nomClient?: string;
  prenomClient?: string;
  dateNaissance?: string;
  sexe?: string;
  natureBien?: string;
  localisation?: string;
  adresseRisque?: string;
  dateEffet?: string;
  nbannee?: number;
  nbmois?: number;
  montantPret?: number;
  valeurBatie?: number;
  valeurBiens?: number;
  dureeContrat?: number;
  capitalAssure?: number;
  formeContrat?: string;
  /** Identifiant du devis créé (après POST /devis) — transmis à Tarif/Contrat. */
  devisId?: number;
  numeroPolice?: string;
}

/** Données de la page Tarif/Proposition (étape 3) — TarifInc.xhtml. */
export interface IncTarifData {
  primeNette?: number;
  taxe?: number;
  primeGlobale?: number;
  primeCalculee: boolean; // false si HTTP 501 / indisponible
  moteurIndisponible?: boolean; // Réserve R1 : grille officielle non chargée
  moteurMessage?: string;
  devisId?: number;
  numeroPolice?: string;
  /** Résolution §9 du code société exact : PPM (002707PPM000) ou indétermination. */
  ppmCodeExact?: boolean;
  ppmIndetermination?: string;
}

/** Données de la page Aliment (étape 4) — incendieAliment.xhtml. */
export interface IncAlimentData {
  prodspeculation?: string;
  speculation?: string;
  speculationDetail?: string;
  situationRisque?: string;
  /** true si l'enregistrement backend est réellement dispo ; false sinon (blocage documenté). */
  sauvegardeReelle: boolean;
}

/** Données de la page Contrat (étape 5) — Contrat.xhtml. */
export interface IncContratData {
  contrat?: ContratIncendie;
  createdContratId?: number;
  numeroPolice?: string;
}
