import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { StandardPage } from '../../core/services/client.service';

export interface HayyaDevisRow {
  id: number;
  numeroDevis: string;
  clientId: number;
  capitalAssure: number;
  dateEffet: string;
  dateEcheance: string;
  ribBancaire: string;
  primeNette: number;
  taxes: number;
  fraisDossier: number;
  primeTtc: number;
  statut: string;
  agenceId: number;
  societeId: number;
  detailsJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface HayyaContratRow {
  id: number;
  nPolice: string;
  numeroPolice: string;
  produitCode: string;
  devisId: number | null;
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
  detailsJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface HayyaDevisCreateInput {
  clientId: number;
  capitalAssure: number;
  primeNette: number;
  dateEffet: string;
  dateEcheance: string;
  ribBancaire: string;
  details?: Record<string, unknown>;
  agenceId?: number;
}

@Injectable({
  providedIn: 'root'
})
export class HayyaService {
  private http = inject(HttpClient);
  private baseUrl = '/api/v1/produits/hayya';

  /** LOT 02 (Type 1) : POST /api/v1/produits/hayya/devis — réponse G2 : DevisResponseDto nu, 201. */
  creerDevis(input: HayyaDevisCreateInput): Observable<HayyaDevisRow> {
    return this.http.post<HayyaDevisRow>(`${this.baseUrl}/devis`, input);
  }

  /** LOT 02 (G1) : GET /api/v1/produits/hayya/devis — pagination 1-based (page/size), StandardPage. */
  listerDevis(options: {
    page?: number;
    size?: number;
    agenceId?: number;
    q?: string;
    statut?: string;
  } = {}): Observable<StandardPage<HayyaDevisRow>> {
    let params = new HttpParams();
    if (options.page !== undefined) params = params.set('page', options.page.toString());
    if (options.size !== undefined) params = params.set('size', Math.min(options.size, 100).toString());
    if (options.agenceId !== undefined) params = params.set('agenceId', options.agenceId.toString());
    if (options.q) params = params.set('q', options.q);
    if (options.statut) params = params.set('statut', options.statut);

    return this.http.get<StandardPage<HayyaDevisRow>>(`${this.baseUrl}/devis`, { params });
  }

  getDevis(id: number): Observable<HayyaDevisRow> {
    return this.http.get<HayyaDevisRow>(`${this.baseUrl}/devis/${id}`);
  }

  /** LOT 02 (Type 1) : POST /api/v1/produits/hayya/devis/{id}/contrat — réponse G2 : ContratResponseDto nu, 201. */
  transformerDevis(id: number): Observable<HayyaContratRow> {
    return this.http.post<HayyaContratRow>(`${this.baseUrl}/devis/${id}/contrat`, {});
  }

  /** LOT 02 (G1) : GET /api/v1/produits/hayya/contrats — pagination 1-based (page/size), StandardPage. */
  listerContrats(options: {
    page?: number;
    size?: number;
    agenceId?: number;
    q?: string;
  } = {}): Observable<StandardPage<HayyaContratRow>> {
    let params = new HttpParams();
    if (options.page !== undefined) params = params.set('page', options.page.toString());
    if (options.size !== undefined) params = params.set('size', Math.min(options.size, 100).toString());
    if (options.agenceId !== undefined) params = params.set('agenceId', options.agenceId.toString());
    if (options.q) params = params.set('q', options.q);

    return this.http.get<StandardPage<HayyaContratRow>>(`${this.baseUrl}/contrats`, { params });
  }

  getContrat(id: number): Observable<HayyaContratRow> {
    return this.http.get<HayyaContratRow>(`${this.baseUrl}/contrats/${id}`);
  }
}
