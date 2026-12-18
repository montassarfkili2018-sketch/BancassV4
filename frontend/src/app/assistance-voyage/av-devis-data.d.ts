/**
 * Données saillies sur la page Devis/Adhésion (étape 2).
 * Ajout de la propriété 'id' pour permettre l'impression du devis.
 */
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
  id: number;
}