import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Service dedie aux appels HTTP MRH vers le backend BancassV4.
 *
 * Endpoints branches (LOT 02, controleur MrhV1Controller) :
 *   POST /api/v1/produits/mrh/devis        -> creation de devis (DevisRequest -> DevisResponseDto)
 *   POST /api/v1/produits/mrh/devis/{id}/contrat -> souscription depuis un devis (ContratResponseDto)
 *
 * Aucune donnee inventee : les payloads sont construits exclusivement a partir
 * des champs saisis par l'utilisateur dans le wizard. Les champs non disponibles
 * cote frontend (clientId, agenceId, primeNette) sont documentes dans
 * frontend/TODO_ENDPOINTS.md et laissés a resoudre par la session/backend.
 */
@Injectable({ providedIn: 'root' })
export class MrhService {
  private readonly API_URL = '/api/v1/produits/mrh';

  constructor(private http: HttpClient) {}

  /** POST /api/v1/produits/mrh/devis — creation d'un devis MRH. */
  creerDevis(request: MrhDevisRequest): Observable<MrhDevisResponse> {
    return this.http.post<MrhDevisResponse>(`${this.API_URL}/devis`, request);
  }

  /** POST /api/v1/produits/mrh/devis/{devisId}/contrat — souscription depuis un devis. */
  souscrireDepuisDevis(devisId: number): Observable<MrhContratResponse> {
    return this.http.post<MrhContratResponse>(`${this.API_URL}/devis/${devisId}/contrat`, {});
  }
}

/** Aligne le DTO backend ProduitDtos.DevisRequest (record Java). */
export interface MrhDevisRequest {
  clientId: number;
  capitalAssure: number;
  primeNette: number;
  dateEffet: string;
  dateEcheance: string;
  ribBancaire: string;
  detailsJson?: string;
  agenceId: number;
}

/** Aligne le DTO backend ProduitDtos.DevisResponseDto (record Java). */
export interface MrhDevisResponse {
  id: number;
  numeroDevis: string;
  produitCode: string;
  clientId: number;
  clientNom: string;
  capitalAssure: number;
  primeNette: number;
  taxes: number;
  fraisDossier: number;
  primeTtc: number;
  statut: string;
  agenceId: number;
}

/** Aligne le DTO backend ProduitDtos.ContratResponseDto (record Java). */
export interface MrhContratResponse {
  id: number;
  nPolice: number;
  numeroPolice: string;
  produitCode: string;
  devisId: number;
  clientId: number;
  souscripteurNom: string;
  souscripteurCin: string;
  ribBancaire: string;
  dateEffet: string;
  dateEcheance: string;
  capitalAssure: number;
  primeTtc: number;
  montantEncaisse: number;
  statut: string;
  agenceId: number;
}
