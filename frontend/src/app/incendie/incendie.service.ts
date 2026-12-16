import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DevisIncendie, ContratIncendie, DevisIncendiePage, ContratIncendiePage } from '../types/bancassurance';
import { TypeNatureBien } from '../types/bancassurance';

@Injectable({
  providedIn: 'root'
})
export class IncendieService {
  private apiUrl = '/api/v1/incendie';

  constructor(private http: HttpClient) { }

  // ========== MÉTHODES POUR DEVIS ==========

  saveDevis(devis: DevisIncendie): Observable<DevisIncendie> {
    return this.http.post<DevisIncendie>(`${this.apiUrl}/devis`, devis);
  }

  /**
   * Tarification Incendie (Écran 5 / Réserve R1) : POST
   * `/api/v1/incendie/devis/tarifier`. Existant dans `routes.ts` mais retourne
   * HTTP 501 tant que les grilles tarifaires officielles ne sont pas chargées
   * (tables `incendie_tarif_officiel` / `incendie_taxe_officielle` vides).
   * Le composant gère explicitement le 501 (moteur indisponible) et n'affiche
   * aucune prime fictive.
   */
  tarifier(payload: DevisIncendie): Observable<DevisIncendie> {
    return this.http.post<DevisIncendie>(`${this.apiUrl}/devis/tarifier`, payload);
  }

  getDevis(id: number): Observable<DevisIncendie> {
    return this.http.get<DevisIncendie>(`${this.apiUrl}/devis/${id}`);
  }

  getAllDevis(params?: {
    agenceId?: number;
    q?: string;
    natureBien?: string;
    etatSource?: string;
    page?: number;
    pageSize?: number;
  }): Observable<DevisIncendiePage> {
    const queryParts: string[] = [];
    if (params?.agenceId != null) queryParts.push(`agenceId=${encodeURIComponent(String(params.agenceId))}`);
    if (params?.q) queryParts.push(`q=${encodeURIComponent(params.q)}`);
    if (params?.natureBien) queryParts.push(`natureBien=${encodeURIComponent(params.natureBien)}`);
    if (params?.etatSource) queryParts.push(`etatSource=${encodeURIComponent(params.etatSource)}`);
    if (params?.page != null) queryParts.push(`page=${encodeURIComponent(String(params.page))}`);
    if (params?.pageSize != null) queryParts.push(`pageSize=${encodeURIComponent(String(params.pageSize))}`);
    const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
    return this.http.get<DevisIncendiePage>(`${this.apiUrl}/devis/page${qs}`);
  }

  // ========== MÉTHODES POUR CONTRATS ==========

  saveContrat(contrat: ContratIncendie): Observable<ContratIncendie> {
    return this.http.post<ContratIncendie>(`${this.apiUrl}/contrat`, contrat);
  }

  getContrat(id: number): Observable<ContratIncendie> {
    return this.http.get<ContratIncendie>(`${this.apiUrl}/contrat/${id}`);
  }

  getAllContrats(params?: {
    agenceId?: number;
    q?: string;
    natureBien?: string;
    etatSource?: string;
    page?: number;
    pageSize?: number;
  }): Observable<ContratIncendiePage> {
    const queryParts: string[] = [];
    if (params?.agenceId != null) queryParts.push(`agenceId=${encodeURIComponent(String(params.agenceId))}`);
    if (params?.q) queryParts.push(`q=${encodeURIComponent(params.q)}`);
    if (params?.natureBien) queryParts.push(`natureBien=${encodeURIComponent(params.natureBien)}`);
    if (params?.etatSource) queryParts.push(`etatSource=${encodeURIComponent(params.etatSource)}`);
    if (params?.page != null) queryParts.push(`page=${encodeURIComponent(String(params.page))}`);
    if (params?.pageSize != null) queryParts.push(`pageSize=${encodeURIComponent(String(params.pageSize))}`);
    const qs = queryParts.length ? `?${queryParts.join('&')}` : '';
    return this.http.get<ContratIncendiePage>(`${this.apiUrl}/contrat/page${qs}`);
  }

  updateContratStatus(contratId: number, statut: 'VALIDE' | 'REJETE', commentaire?: string): Observable<{ ok: boolean }> {
    return this.http.put<{ ok: boolean }>(`${this.apiUrl}/contrat/${contratId}/status`, { statutValidation: statut, commentaire });
  }

  /**
   * Tarification Incendie (Écran 5) : le backend V3 n’expose pas d’endpoint
   * de tarification pure — la création du devis est le point d’entrée
   * existant (`POST /api/v1/incendie/devis`). Le backend retourne le devis
   * créé (avec its numeroPolice) ; la prime éventuelle vient du payload
   * (`primeTtc ?? 0`) — aucune grille Incendie n’est calculée côté V3.
   * Voir rapport Écran 5 (gap backend documenté, backend non modifié).
   */
  calculerTarif(devis: DevisIncendie): Observable<DevisIncendie> {
    return this.http.post<DevisIncendie>(`${this.apiUrl}/devis`, devis);
  }

  // Méthode helper : créer un contrat depuis un devis existant

  createContratFromDevis(devisId: number): Observable<{ message: string; devisSourceId: number; numeroPolice: string; nomClient: string; prenomClient: string; valeurBatie: number; natureBien: TypeNatureBien; dureeContrat: number }> {
    return this.http.post<{ message: string; devisSourceId: number; numeroPolice: string; nomClient: string; prenomClient: string; valeurBatie: number; natureBien: TypeNatureBien; dureeContrat: number }>(`${this.apiUrl}/contrat/from-devis/${devisId}`, {});
  }
}