// Types partagés pour l'application bancassurance

// Types de base
export type TypePieceDocument = 'CIN' | 'PASSEPORT';
export type TypeCouvertureAssistance = 'ESPACE_SCHENGEN_MONDE' | 'MONDE_ENTIER' | 'EUROPE_SEULE';
export type TypeNatureBien = 'ENTREPOT_COMMERCIAL' | 'HABITATION' | 'LOCAL_COMMERCIAL' | 'TERRAIN';
export type EtatSource = 'BROUILLON' | 'VALIDE' | 'REJETE';
export type StatutValidation = 'VALIDE' | 'REJETE';
export type FormeContrat = 'PREMIERE' | 'CONFORT' | 'ECONOMIE';
export type Sexe = 'M' | 'F';

// ============================================================
// ASSISTANCE VOYAGE
// ============================================================

export interface DevisAssistanceVoyage {
  id?: number;
  typePiece: TypePieceDocument;
  identifiant: string;
  nomClient: string;
  prenomClient: string;
  passeport?: string;
  dateNaissance?: string;
  sexe: Sexe;
  profil?: string;
  paysDestination: string;
  formule: FormeContrat;
  dateDepart: string;
  dateRetour: string;
  dureeJours: number;
  capitalAssurance: number;
  primeTotale: number;
  etatSource: EtatSource;
  observation?: string;
  // Clés étrangères legacy : le backend AV n'impose aucun référentiel (DTO toutes optionnelles).
  // Le frontend transmet uniquement les ids réels de la session utilisateur (agenceId, societeId) ;
  // les autres restent volontairement absentes du payload — jamais remplacées par 1.
  agenceId?: number;
  sourceAgenceId?: number;
  sourceSocieteId?: number;
  societeId?: number;
  sourceProduitId?: number;
  sourceProduitLibelle: string;
  produitCode: 'ASSISTANCE_VOYAGE';
  sourceClientId?: number;
  clientId?: number;
  numeroPolice?: string;
  // Nouveaux champs pour correspondre à l'ancien projet
  nombrePersonnes?: number;
  personneAPrevenir?: string;
  telephone?: string;
}

export interface ContratAssistanceVoyage {
  id?: number;
  numeroPolice?: string;
  devisSourceId?: number;
  numeroContrat: string;
  dateSouscription: string;
  dateDepart: string;
  dateRetour: string;
  // Exposés par LEFT JOIN devis_assistance_voyage : null si le contrat n'est pas relié à un devis (backend numOrNull).
  dureeJours: number | null;
  capitalAssurance: number | null;
  primeTotale: number;
  etatSource: EtatSource;
  observation?: string;
  // Récupéré (GET /contrat/page) : les clés étrangères sont fournies par l'API.
  // Créé (POST /contrat) : le backend AV les dérive (session/référentiel) — optionnel dans le payload.
  sourceAgenceId?: number;
  agenceId?: number;
  sourceSocieteId?: number;
  societeId?: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode?: 'ASSISTANCE_VOYAGE';
  sourceClientId?: number;
  clientId?: number;
}

export interface DevisAssistanceVoyagePage {
  devis: DevisAssistanceVoyage[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ContratAssistanceVoyagePage {
  contrats: ContratAssistanceVoyage[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================
// INCENDIE
// ============================================================

export interface DevisIncendie {
  id?: number;
  typePiece: TypePieceDocument;
  identifiant: string;
  nomClient: string;
  prenomClient: string;
  passeport?: string;
  dateNaissance?: string;
  sexe: Sexe;
  profil?: string;
  natureBien: TypeNatureBien;
  localisation: string;
  valeurBatie: number;
  valeurBiens: number;
  dureeContrat: number;
  capitalAssure: number;
  // Champs tarifaires : calculés par le backend (POST /devis/tarifier) ; 501 tant que la
  // grille officielle n'est pas fournie (réserve R1) → absents du payload frontend.
  // Jamais remplacés par 0 côté frontend (cf. LOT 14.5 P7, règle AV).
  primeNette?: number;
  taxe?: number;
  fraisDossier?: number;
  primeTtc: number;
  etatSource: EtatSource;
  observation?: string;
  // ==== Colonnes historiques legacy (UI seulement) ====
  // NON persistées dans le payload POST /devis (incDevisCreateSchema ne les déclare pas).
  // Elles sont affichées à l'écran mais jamais envoyées au backend — jamais inventées,
  // jamais remplacées par une valeur par défaut.
  numpol?: string;              // Police (numpol / listnumplc)
  refCredit?: string;           // Référence crédit STB (recherche WS GetCreditInfobyContractCode)
  identifiantClient?: string;   // Identifiant client (readonly + navigation page client)
  adresseRisque?: string;       // Adresse du risque
  gouvernerat?: string;         // Gouvernorat du risque (cascade vers code postal)
  codePostalRisque?: string;    // Code postal du risque (cascade depuis gouvernorat)
  localiteRisque?: string;      // Ville du risque (auto-remplie depuis code postal, readonly)
  dateEffet?: string;           // Date d'effet (obligatoire legacy)
  nbannee?: number;             // Durée - Année(s) (readonly si PPM)
  nbmois?: number;              // Durée - Mois (readonly si PPM)
  dateExpiration?: string;      // Date d'expiration (calculée: dateEffet + années + mois - 1 jour, readonly)
  montantPret?: number;         // Montant du prêt (readonly si PPM)
  // ====================================================
  // FK legacy : le frontend transmet uniquement les ids réels de la session utilisateur
  // (agenceId, societeId) ; les autres restent volontairement absentes du payload —
  // jamais remplacées par 1. Le backend (incDevisCreateSchema) les déclare optionnelles.
  sourceAgenceId?: number;
  agenceId: number;
  sourceSocieteId?: number;
  societeId?: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: 'INCENDIE';
  sourceClientId?: number;
  clientId?: number;
  numeroPolice?: string;
}

export interface ContratIncendie {
  id?: number;
  numeroPolice: string;
  devisSourceId: number;
  numeroContrat: string;
  dateSouscription: string;
  dateEffet?: string;
  dateEcheance?: string;
  natureBien: TypeNatureBien;
  localisation: string;
  // Requises par le create schema du contrat (POST /contrat) ; non retournées par les GET contrat.
  valeurBatie?: number;
  valeurBiens?: number;
  // dureeContrat : retournée par les GET contrat (colonne c.duree_contrat) mais colonne nullable en base
  // → null possible à l'exécution (fallback « — » dans les templates).
  dureeContrat: number | null;
  capitalAssure: number;
  primeTtc: number;
  etatSource: EtatSource;
  observation?: string;
  sourceAgenceId?: number;
  agenceId?: number;
  sourceSocieteId?: number;
  societeId?: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: 'INCENDIE';
  sourceClientId?: number;
  clientId: number;
}

export interface DevisIncendiePage {
  devis: DevisIncendie[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ContratIncendiePage {
  contrats: ContratIncendie[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}