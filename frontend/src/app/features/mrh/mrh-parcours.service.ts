import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Transporte les données du parcours MRH Legacy entre la page Client
 * (clientMrh.xhtml) et le wizard Adhesion (mrh.xhtml, 5 étapes), et
 * préserve ces données lors d'un rafraîchissement F5 (miroir sessionStorage,
 * comme les modèles AV / Incendie).
 *
 * Aucune valeur fictive n'est injectée : seuls les champs saisis par
 * l'utilisateur ou fournis par la session réelle sont conservés.
 * Les référentiels absents du backend (professions, gouvernorats…) restent
 * des listes vides côté composants — jamais de données inventées.
 * S'assure que l'état persistant inclut toutes les propriétés MrhWizardData
 * définies dans l'interface, y compris celles ajoutées dans LOT 14.4.
 */
interface MrhParcoursState {
  client: MrhClientData | null;
  wizard: MrhWizardData | null;
}

@Injectable({ providedIn: 'root' })
export class MrhParcoursService {
  private readonly STORAGE_KEY = 'mrh_parcours';

  private state: MrhParcoursState = {
    client: null,
    wizard: null,
  };

  private state$ = new BehaviorSubject<MrhParcoursState>({ client: null, wizard: null });

  constructor() {
    this.hydrate();
  }

  /** État réactif du parcours (lecture depuis les composants). */
  get stateObservable(): Observable<MrhParcoursState> {
    return this.state$.asObservable();
  }

  /** Données client de l'écran clientMrh.xhtml. */
  get client(): MrhClientData | null {
    return this.state.client;
  }

  /** Données du wizard mrh.xhtml. */
  get wizard(): MrhWizardData | null {
    return this.state.wizard;
  }

  // ========== ÉCRAN CLIENT ==========

  setClient(data: MrhClientData): void {
    this.state.client = data;
    this.persist();
  }

  // ========== WIZARD ==========

  setWizard(data: MrhWizardData): void {
    this.state.wizard = data;
    this.persist();
  }

  /** Remise à zéro complète du parcours (Réinitialiser global). */
  reset(): void {
    this.state = { client: null, wizard: null };
    this.persist();
  }

  /** Supprime l'étape courante et les suivantes (navigation Retour). */
  resetFrom(step: 'client' | 'wizard'): void {
    if (step === 'client') {
      this.state = { client: null, wizard: null };
    } else {
      this.state.wizard = null;
    }
    // S'assure qu'il n'y a pas de données résiduelles qui pourraient persister incorrectement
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

/** Données saisies sur l'écran clientMrh.xhtml (formClient). */
export interface MrhClientData {
  typeDoc: 'CIN' | 'Passport' | 'CarteSejour';
  identifiant: string;
  ncompte: string; // 20 chiffres, obligatoire (regex legacy [0-9]{20,20})
  nom: string;
  prenom: string;
  dateNaissance: string; // dd/MM/yyyy côté legacy, ISO yyyy-MM-dd côté Angular
  profession?: string;
  numAdr?: string;
  typeVoie?: string;
  adresse: string;
  gouver?: string;
  codePostal?: string;
  localite?: string;
  tel: string; // 8 chiffres
  mail?: string;
}

/** Un enfant assuré — écran « Liste des enfants assurés » de mrh.xhtml. */
export interface MrhEnfantData {
  nom: string;
  prenom: string;
  dateNaissance: string; // dd/MM/yyyy legacy — ISO côté Angular
  niveauScolaire?: string;
}

/** Données des 5 étapes du wizard mrh.xhtml, persistées F5-safe. */
export interface MrhWizardData {
  // Étape 1 CONTRAT
  police?: string;
  identifiantClient?: string; // désactivé, copié depuis l'écran Client
  typeContrat: 'R' | 'F'; // Renouvelable / Ferme (ordre legacy : Renouvelable d'abord)
  duree?: string; // Annuelle / Prorata (désactivé si Renouvelable)
  dateEffet?: string;
  fractionnement?: string; // 1 seul item dans le XHTML (itemValue "1")
  echeanceDate?: string; // lecture seule, si non Ferme
  extinction?: string; // lecture seule, si Ferme
  lastEcheanceDate?: string;
  // Étape 2 RISQUE
  idQualite?: string;
  idNatureRisque?: string;
  nbrPieceLess?: number; // <= 25 m²
  valeurMobilier?: number;
  nbrPieceMore?: number; // >= 25 m²
  superficieGarage?: number;
  adrRisque?: string;
  gouverRisque?: string;
  codePostalRisque?: string;
  localiteRisque?: string;
  residence?: string; // labels legacy inversés : PRINCIPALE/Principale, SECONDAIRE/Secondaire
  redemption?: boolean; // Rachat d'inhabitation
  // Étape 3 GARANTIES
  idPack?: number; // 3 = Pack, 4 = Sécurité, 5 = Sécurité+ (conditions legacy)
  assh?: boolean; // Assistance Habitation (packId != 3/4/5)
  sv?: boolean; // Sejours et Voyages (packId == 3)
  rcg?: boolean; // R.C.Gens de Maison (packId == 3)
  jp?: boolean; // Jardin et Piscine (packId == 3 || 5)
  scolaire?: boolean; // Assurance Scolaire (packId == 3) — AS dans le bean legacy
  nbrChild?: number;
  objM?: boolean; // Objets Multimédias (packId == 3 || 4)
  valmultim?: number;
  pansol?: boolean; // Panneaux Solaires (packId != 4)
  valPansol?: number;
  // Étape 4 ENFANTS ASSURÉS (visible si AS && packId == 3)
  enfants: MrhEnfantData[];
  // Étape 5 TARIF — résultat backend uniquement (jamais calculé localement)
  devisId?: number;
  numeroDevis?: string;
  numeroPolice?: string;
  primeNette?: number;
  fraisContrat?: number; // fraisDossier backend
  taxe?: number; // taxes backend
  primeGlobale?: number; // primeTtc backend
  tarifCalcule: boolean; // false tant qu'aucune réponse backend réelle n'existe
  statut?: string; // statut du contrat apres souscription (ContratResponseDto.statut)
  tarifMessage?: string;
}
