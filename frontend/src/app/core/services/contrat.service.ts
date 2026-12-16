import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ClientDto, StandardPage } from './client.service';
export interface ContratDto {
  id?: number;
  nPolice: string;
  modePaiement?: 'PRELEVEMENT_COMPTE' | 'VIREMENT' | 'CHEQUE' | 'ESPECES' | string;
  numeroPolice?: string;
  numeroDocument?: string;
  numeroContrat?: string;
  numeroCompte?: string;
  produitCode: 'ASSISTANCE_VOYAGE' | 'INCENDIE' | 'UNIVERSITY_INVESTI';
  produitLibelle?: string;
  souscripteurNom: string;
  souscripteurCin?: string;
  souscripteurTel?: string;
  souscripteurEmail?: string;
  ribBancaire?: string;
  dateEffet?: string;
  dateEcheance?: string;
  capitalAssure?: number;
  capitalAssureMillimes?: number;
  primeNette: number;
  primeNetteMillimes?: number;
  taxes?: number;
  taxesMillimes?: number;
  fraisDossier?: number;
  fraisDossierMillimes?: number;
  primeTtc?: number;
  primeTtcMillimes?: number;
  montantEncaisse: number;
  montantEncaisseMillimes?: number;
  statut?: string;
  agenceId?: number;
  agenceCode?: string;
  agenceLibelle?: string;
  societeId?: number;
  societeNom?: string;
  creeParUserId?: number;
  creeParNom?: string;
  clientId?: number | null;
  statutPrecedent?: string | null;
  dateValidation?: string | null;
  dateRenouvellement?: string | null;
  contratParentId?: number | null;
  createdAt?: string;
  details?: Record<string, string | number | boolean>;
  motifAnnulation?: string | null;
  dateAnnulation?: string | null;
  // Legacy fields for screen 2
  nProposition?: number;
  police?: {
    NPolice?: string;
    codProdui?: {
      idProduit?: string;
      libelleProduit?: string;
    };
  };
  duree?: string;
  datDebut?: string;
  datFin?: string;
  capital?: number;
  mtPrime?: number;
  taxe?: number;
  cout?: number;
  fraPolice?: string;
  adresse?: string;
  codeP?: string;
  localite?: string;
  gouver?: string;
  tauxPrime?: number;
  tauxSprim?: number;
  majoration?: number;
  tauxInter?: number;
  franchise?: number;
  destination?: string;
  personnePrv?: string;
  telphone?: string;
  typeAbonnement?: {
    valTypeAbonnement?: string;
  };
  detailAvj?: {
    mtBourse?: number;
    ageServiceBourse?: number;
    dureeBourse?: number;
  };
  notifie?: boolean;
  utilisateur?: {
    agence?: {
      codeAgence?: string;
    };
  };
  client?: {
    identifiant?: string;
    nomClient?: string;
    prenomClient?: string;
  };
  etaPolice?: string;
  agelimit?: string;
  txCom?: string;
  libelle?: string;
  convention?: {
    idConvention?: string;
  };
  modePaye?: string;
  typeTx?: string;
}

/** LOT 02 (G1) : page 1-based — `StandardPage` partagé avec client.service.ts. */
export type ContratPage = StandardPage<ContratDto>;

@Injectable({ providedIn: 'root' })
export class ContratService {
  constructor(private http: HttpClient) {}

  souscrire(contrat: ContratDto): Observable<ContratDto> {
    return this.http.post<ContratDto>('/api/v1/contrats/souscription', contrat);
  }

  /**
   * Écran 3 « Gestion des Contrats » — création d'un projet (brouillon) via
   * POST /api/v1/contrats/projet (schéma Zod contratCreationSchema).
   */
  creerProjet(contrat: ContratDto): Observable<ContratDto> {
    return this.http.post<ContratDto>('/api/v1/contrats/projet', contrat);
  }

  /**
   * Écran 3 « Gestion des Contrats » — annulation via POST /:id/annulation
   * (FINANCE_ANNULATION requis côté backend ; LOT 02 G2 : réponse `{ok:true}`,
   * pas de ContratDto). Le legacy « Supprimer » ne correspond pas à une
   * suppression physique.
   */
  annuler(id: number, motif: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`/api/v1/contrats/${id}/annulation`, { motif });
  }

  /** Recherche simple (LOT 02 G1) : première page de 100 éléments. */
  rechercher(filtres: { agenceId?: number; produitCode?: string; statut?: string; q?: string }): Observable<ContratDto[]> {
    return this.rechercherPage(filtres, 1, 100).pipe(map((response) => response.items));
  }

  /**
   * Pagination 1-based (G1) : paramètres d'URL `page` / `size` (pas `limit`/`offset`),
   * réponse StandardPage (`items`, `page`, `pageSize`, `totalItems`, `totalPages`).
   */
  rechercherPage(
    filtres: { agenceId?: number; produitCode?: string; statut?: string; q?: string },
    page = 1,
    pageSize = 20,
  ): Observable<ContratPage> {
    let params = new HttpParams().set('page', page).set('size', Math.min(pageSize, 100));
    if (filtres.agenceId) params = params.set('agenceId', filtres.agenceId);
    if (filtres.produitCode) params = params.set('produitCode', filtres.produitCode);
    if (filtres.statut) params = params.set('statut', filtres.statut);
    if (filtres.q) params = params.set('q', filtres.q);
    return this.http.get<ContratPage>('/api/v1/contrats/consultation/contrats', { params });
  }

  /**
   * Recherche un client par numéro de pièce d'identité (bouton globe / base de données).
   * LOT 02 : GET /api/v1/clients renvoie StandardPage<ClientDto> (G1/G2), pas ContratDto[].
   */
  rechercherClientParDocument(q: string): Observable<StandardPage<ClientDto>> {
    return this.http.get<StandardPage<ClientDto>>('/api/v1/clients', {
      params: new HttpParams().set('q', q),
    });
  }
}
