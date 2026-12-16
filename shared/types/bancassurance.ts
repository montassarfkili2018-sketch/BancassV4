export type ProduitCode = 'ASSISTANCE_VOYAGE' | 'INCENDIE' | 'UNIVERSITY_INVESTI';

export type StatutContrat =
  | 'PROJET'
  | 'EN_VALIDATION'
  | 'VALIDE'
  | 'ACTIF'
  | 'EN_ATTENTE_PAIEMENT'
  | 'ECHU'
  | 'ANNULE'
  | 'RENOUVELE';

export type TypeOperationFinanciere =
  | 'ENCAISSEMENT_TERME'
  | 'VERSEMENT_LIBRE'
  | 'REMBOURSEMENT_ANNULATION';

export type ModePaiement = 'PRELEVEMENT_COMPTE' | 'ESPECES' | 'CHEQUE' | 'VIREMENT';

export type TypePieceDocument =
  | 'CIN'
  | 'PASSEPORT'
  | 'BULLETIN_ADHESION'
  | 'TITRE_PROPRIETE'
  | 'RIB'
  | 'ATTESTATION_SCOLARITE';

export type StatutDocument = 'RECU' | 'VALIDE' | 'REJETE';

export type PermissionCode =
  | 'DASHBOARD_VIEW'
  | 'SOUSCRIPTION_CREATE'
  | 'DOCUMENTS_UPLOAD'
  | 'DOCUMENTS_VALIDATE'
  | 'FINANCE_ENCAISSEMENT'
  | 'FINANCE_VERSEMENT_LIBRE'
  | 'FINANCE_ANNULATION'
  | 'COTISATIONS_GERER'
  | 'CONSULTATION_CONTRATS'
  | 'CONTRATS_VALIDER'
  | 'CONSULTATION_REGLEMENTS'
  | 'CONSULTATION_HISTORIQUE'
  | 'ADMIN_UTILISATEURS'
  | 'ADMIN_PROFILS'
  | 'ADMIN_AGENCES'
  | 'ADMIN_PARAMETRAGE'
  | 'SCOPE_ALL_AGENCIES'
  | 'ADMIN_CREATE_USER'
  | 'ADMIN_UPDATE_USER'
  | 'ADMIN_DELETE_USER'
  | 'ASSISTANCE_LIST'
  | 'ASSISTANCE_CREATE'
  | 'ASSISTANCE_READ'
  | 'ASSISTANCE_UPDATE'
  | 'ASSISTANCE_DELETE'
  | 'CONNECTEURS_LIST'
  | 'CONNECTEURS_CREATE'
  | 'CONNECTEURS_READ'
  | 'CONNECTEURS_UPDATE'
  | 'CONNECTEURS_DELETE'
  | 'INCENDIE_LIST'
  | 'INCENDIE_CREATE'
  | 'INCENDIE_READ'
  | 'INCENDIE_UPDATE'
  | 'INCENDIE_DELETE'
  | 'HEALTH_CHECK'
  | 'HEALTH_DETAILED'
  | 'HEALTH_SEED';

export interface Societe {
  id: number;
  code: string;
  raisonSociale: string;
  typeEtablissement: 'BANQUE' | 'COMPAGNIE_ASSURANCE';
  actif: boolean;
}

export interface Agence {
  id: number;
  societeId: number;
  societeNom?: string;
  codeAgence: string;
  libelle: string;
  ville: string;
  adresse: string;
  telephone: string;
  actif: boolean;
}

export interface Profil {
  id: number;
  code: string;
  libelle: string;
  description: string;
  niveauAcces: number;
  permissions: PermissionCode[];
}

export interface Utilisateur {
  id: number;
  matricule: string;
  nomComplet: string;
  email: string;
  username: string;
  profilId: number;
  profilCode: string;
  profilLibelle: string;
  societeId: number;
  societeNom: string;
  agenceId: number;
  agenceCode: string;
  agenceLibelle: string;
  actif: boolean;
  permissions: PermissionCode[];
  createdAt: string;
}

export interface Produit {
  id: number;
  code: ProduitCode;
  libelle: string;
  categorie: string;
  tauxTaxe: number;
  fraisDossier: number;
  fraisDossierMillimes: number;
  capitalMin: number;
  capitalMinMillimes: number;
  capitalMax: number;
  capitalMaxMillimes: number;
  actif: boolean;
}

export interface ClientRecord {
  id: number;
  typePieceIdentite: 'CIN' | 'PASSEPORT' | 'RC';
  numeroPieceIdentite: string;
  nomComplet: string;
  telephone: string;
  email: string;
  professionCode: string;
  typeRueCode: string;
  adresseLigne: string;
  codePostal: string;
  ville: string;
  agenceId: number;
  agenceLibelle?: string;
  societeId: number;
  createdAt: string;
  // Champs legacy (consultation)
  datNaiss?: string;
  ncompte?: string;
  datCreation?: string;
  numAdr?: string;
  typeVoie?: RefTypeRue;
  adrClient?: string;
  codeP?: string;
  localite?: string;
  gouver?: string;
  typeDoc?: string;
  identifiant?: string;
  nomClient?: string;
  prenomClient?: string;
  tel?: string;
  mail?: string;
  profession?: { libelleProfession?: string };
}

export interface RefProfession {
  code: string;
  libelle: string;
}

export interface RefTypeRue {
  code: string;
  libelle: string;
}

export interface RefLocalite {
  id: number;
  codePostal: string;
  ville: string;
  region: string;
}

export interface Contrat {
  id: number;
  numeroPolice: string;
  produitCode: ProduitCode;
  produitLibelle?: string;
  souscripteurNom: string;
  souscripteurCin: string;
  souscripteurTel: string;
  souscripteurEmail: string;
  ribBancaire: string;
  dateEffet: string;
  dateEcheance: string;
  capitalAssure: number;
  capitalAssureMillimes: number;
  primeNette: number;
  primeNetteMillimes: number;
  taxes: number;
  taxesMillimes: number;
  fraisDossier: number;
  fraisDossierMillimes: number;
  primeTtc: number;
  primeTtcMillimes: number;
  montantEncaisse: number;
  montantEncaisseMillimes: number;
  statut: StatutContrat;
  details: Record<string, string | number | boolean>;
  agenceId: number;
  agenceCode?: string;
  agenceLibelle?: string;
  societeId: number;
  societeNom?: string;
  creeParUserId: number;
  creeParNom?: string;
  motifAnnulation?: string | null;
  dateAnnulation?: string | null;
  // LOT 3 — cycle de vie
  clientId?: number | null;
  statutPrecedent?: string | null;
  dateValidation?: string | null;
  dateRenouvellement?: string | null;
  contratParentId?: number | null;
  createdAt: string;
}

// LOT 3 — journal d'une transition de statut
export interface TransitionContrat {
  id: number;
  contratId: number;
  statutAvant: string;
  statutApres: string;
  motif: string | null;
  acteurId: number | null;
  createdAt: string;
}

// LOT 3 — échéance d'un échéancier
export interface Echeance {
  id: number;
  contratId: number;
  dateEcheance: string;
  montantMillimes: number;
  statut: 'EN_ATTENTE' | 'ENCAISSEE' | 'ANNULEE';
  encaissementId: number | null;
}

export interface Encaissement {
  id: number;
  numeroQuittance: string;
  contratId: string;
  numeroPolice?: string;
  souscripteurNom?: string;
  produitCode?: ProduitCode;
  typeOperation: TypeOperationFinanciere;
  modePaiement: ModePaiement;
  montant: number;
  montantMillimes: number;
  referenceBancaire: string;
  dateValeur: string;
  statut: 'VALIDE' | 'EN_ATTENTE' | 'ANNULE';
  agenceId: number;
  agenceLibelle?: string;
  operateurId: number;
  operateurNom?: string;
  createdAt: string;
}

export interface DocumentPiece {
  id: number;
  contratId: string;
  numeroPolice?: string;
  souscripteurNom?: string;
  typePiece: TypePieceDocument;
  nomFichier: string;
  mimeType: string;
  tailleOctets: number;
  statutValidation: StatutDocument;
  fichierDataUrl: string;
  commentaire: string;
  agenceId: number;
  agenceLibelle?: string;
  uploadParUserId: number;
  uploadParNom?: string;
  createdAt: string;
}

export interface HistoriqueOperation {
  id: number;
  horodatage: string;
  utilisateurId: number;
  utilisateurNom: string;
  profilCode: string;
  agenceId: number;
  agenceLibelle: string;
  module: string;
  action: string;
  entiteType: string;
  entiteRef: string;
  details: string;
}

export interface Parametre {
  cle: string;
  valeur: string;
  groupe: string;
  description: string;
  updatedAt: string;
}

export interface DashboardMetrics {
  totalContrats: number;
  contratsActifs: number;
  contratsAttente: number;
  contratsAnnules: number;
  primeTotaleTtc: number;
  totalEncaisse: number;
  resteAEncaisser: number;
  piecesEnAttente: number;
  repartitionProduits: Array<{
    produitCode: ProduitCode;
    libelle: string;
    count: number;
    montantTtc: number;
  }>;
  derniersContrats: Contrat[];
  dernieresOperations: HistoriqueOperation[];
}

export interface ArchitectureTreeNode {
  path: string;
  name: string;
  type: 'dir' | 'file';
  stack: 'spring-boot' | 'angular';
  children?: ArchitectureTreeNode[];
}

// ============================================================================
// TYPES ASSISTANCE VOYAGE
// ============================================================================

export type TypeCouvertureAssistance = 'ESPACE_SCHENGEN_MONDE' | 'MONDE_ENTIER' | 'EUROPE_SEULE';

export interface DevisAssistanceVoyage {
  id?: number;
  numeroPolice?: string;
  typePiece: TypePieceDocument;
  identifiant: string;
  nomClient: string;
  prenomClient: string;
  passeport?: string;
  dateNaissance?: string;
  sexe?: 'M' | 'F';
  profil?: string;
  paysDestination: string;
  formule: string;
  dateDepart: string;
  dateRetour: string;
  dureeJours: number;
  capitalAssistance: number;
  primeTotale: number;
  etatSource?: string;
  observation?: string;
  sourceAgenceId?: number;
  agenceId: number;
  sourceSocieteId?: number;
  sourceSocieteCode?: string;
  societeId: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: ProduitCode;
  sourceClientId?: number;
  clientId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContratAssistanceVoyage {
  id?: number;
  numeroPolice?: string;
  devisSourceId?: number;
  numeroContrat?: string;
  dateSouscription?: string;
  dateDepart: string;
  dateRetour: string;
  primeTotale: number;
  etatSource?: string;
  observation?: string;
  sourceAgenceId?: number;
  agenceId: number;
  sourceSocieteId?: number;
  sourceSocieteCode?: string;
  societeId: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: ProduitCode;
  sourceClientId?: number;
  clientId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DevisAssistanceVoyagePage {
  devis: DevisAssistanceVoyage[];
  totalItems: number;
}

export interface ContratAssistanceVoyagePage {
  contrats: ContratAssistanceVoyage[];
  totalItems: number;
}

// ============================================================================
// TYPES INCENDIE
// ============================================================================

export type TypeNatureBien = 'ENTREPOT_COMMERCIAL' | 'HABITATION' | 'LOCAL_COMMERCIAL' | 'TERRAIN';

export interface DevisIncendie {
  id?: number;
  numeroPolice?: string;
  typePiece: TypePieceDocument;
  identifiant: string;
  nomClient: string;
  prenomClient: string;
  passeport?: string;
  dateNaissance?: string;
  sexe?: 'M' | 'F';
  profil?: string;
  natureBien: TypeNatureBien;
  localisation: string;
  valeurBatie: number;
  valeurBiens: number;
  dureeContrat: number;
  capitalAssure: number;
  superficieM2?: number;
  classeRisque?: string;
  mesuresProtection?: string;
  primeNette: number;
  taxe: number;
  fraisDossier: number;
  primeTtc: number;
  etatSource?: string;
  observation?: string;
  sourceAgenceId?: number;
  agenceId: number;
  sourceSocieteId?: number;
  sourceSocieteCode?: string;
  societeId: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: ProduitCode;
  sourceClientId?: number;
  clientId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContratIncendie {
  id?: number;
  numeroPolice?: string;
  devisSourceId?: number;
  numeroContrat?: string;
  dateSouscription?: string;
  natureBien: TypeNatureBien;
  localisation: string;
  dureeContrat: number;
  capitalAssure: number;
  primeTtc: number;
  etatSource?: string;
  observation?: string;
  sourceAgenceId?: number;
  agenceId: number;
  sourceSocieteId?: number;
  sourceSocieteCode?: string;
  societeId: number;
  sourceProduitId?: number;
  sourceProduitLibelle?: string;
  produitCode: ProduitCode;
  sourceClientId?: number;
  clientId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DevisIncendiePage {
  devis: DevisIncendie[];
  totalItems: number;
}

export interface ContratIncendiePage {
  contrats: ContratIncendie[];
  totalItems: number;
}
