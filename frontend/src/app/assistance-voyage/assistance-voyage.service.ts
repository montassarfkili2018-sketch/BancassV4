import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DevisAssistanceVoyage, ContratAssistanceVoyage, DevisAssistanceVoyagePage, ContratAssistanceVoyagePage } from '../types/bancassurance';
import { AvDevisData } from './av-parcours.service';

@Injectable({
  providedIn: 'root'
})
export class AssistanceVoyageService {
  private apiUrl = '/api/v1/assistance-voyage';

  constructor(private http: HttpClient) { }

  // ========== MÉTHODES POUR DEVIS ==========

  saveDevis(devis: DevisAssistanceVoyage): Observable<DevisAssistanceVoyage> {
    return this.http.post<DevisAssistanceVoyage>(`${this.apiUrl}/devis`, devis);
  }

  getDevis(id: number): Observable<DevisAssistanceVoyage> {
    return this.http.get<DevisAssistanceVoyage>(`${this.apiUrl}/devis/${id}`);
  }

  getAllDevis(params?: { agenceId?: number; q?: string; formule?: string; paysDestination?: string; page?: number; pageSize?: number }): Observable<DevisAssistanceVoyagePage> {
    const queryParts: string[] = [];
    if (params?.page) queryParts.push(`page=${encodeURIComponent(params.page)}`);
    if (params?.pageSize) queryParts.push(`pageSize=${encodeURIComponent(params.pageSize)}`);
    if (params?.agenceId) queryParts.push(`agenceId=${encodeURIComponent(params.agenceId)}`);
    if (params?.q) queryParts.push(`q=${encodeURIComponent(params.q)}`);
    if (params?.formule) queryParts.push(`formule=${encodeURIComponent(params.formule)}`);
    if (params?.paysDestination) queryParts.push(`paysDestination=${encodeURIComponent(params.paysDestination)}`);
    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.http.get<DevisAssistanceVoyagePage>(`${this.apiUrl}/devis/page${queryString}`);
  }

  // ========== MÉTHODES POUR CONTRATS ==========

  saveContrat(contrat: ContratAssistanceVoyage): Observable<ContratAssistanceVoyage> {
    return this.http.post<ContratAssistanceVoyage>(`${this.apiUrl}/contrat`, contrat);
  }

  getContrat(id: number): Observable<ContratAssistanceVoyage> {
    return this.http.get<ContratAssistanceVoyage>(`${this.apiUrl}/contrat/${id}`);
  }

  getAllContrats(params?: { agenceId?: number; q?: string; etatSource?: string; page?: number; pageSize?: number }): Observable<ContratAssistanceVoyagePage> {
    const queryParts: string[] = [];
    if (params?.page) queryParts.push(`page=${encodeURIComponent(params.page)}`);
    if (params?.pageSize) queryParts.push(`pageSize=${encodeURIComponent(params.pageSize)}`);
    if (params?.agenceId) queryParts.push(`agenceId=${encodeURIComponent(params.agenceId)}`);
    if (params?.q) queryParts.push(`q=${encodeURIComponent(params.q)}`);
    if (params?.etatSource) queryParts.push(`etatSource=${encodeURIComponent(params.etatSource)}`);
    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.http.get<ContratAssistanceVoyagePage>(`${this.apiUrl}/contrat/page${queryString}`);
  }

  updateContratStatus(contratId: number, statut: 'VALIDE' | 'REJETE', commentaire?: string): Observable<{ ok: boolean }> {
    return this.http.put<{ ok: boolean }>(`${this.apiUrl}/contrat/${contratId}/status`, { statutValidation: statut, commentaire });
  }

  // Méthode helper : créer un contrat depuis un devis existant
  createContratFromDevis(devisId: number): Observable<{ message: string; devisSourceId: number; numeroPolice: string; nomClient: string; prenomClient: string; capitalAssurance: number; dureeJours: number }> {
    return this.http.post<{ message: string; devisSourceId: number; numeroPolice: string; nomClient: string; prenomClient: string; capitalAssurance: number; dureeJours: number }>(`${this.apiUrl}/contrat/from-devis/${devisId}`, {});
  }

  // ========== TARIFICATION ==========

  tarifier(devis: Partial<DevisAssistanceVoyage>): Observable<{ primeTotale: number }> {
    return this.http.post<{ primeTotale: number }>(`${this.apiUrl}/devis/tarifier`, devis);
  }

  // ========== ACTIONS TARIF / PROPOSITION ==========
  // Les 3 endpoints ci-dessous sont ABSENTS du backend Assistance Voyage
  // (vérifié dans backend/modules/assistance-voyage/routes.ts : 9 routes exactement,
  // aucune /encaissement, /devis/imprimer ni /notice/imprimer). Tant qu'ils ne sont pas
  // implémentés côté backend, ces appels échouent (HTTP 404) et l'erreur est surfacée
  // à l'utilisateur via getApiErrorMessage — aucun faux succès n'est jamais affiché.

  /** Encaissement (nécessite société + agence de session). Endpoint backend ABSENT (voir ci-dessus). */
  encaissement(agenceId: number): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`${this.apiUrl}/encaissement`, { agenceId });
  }

  /** Imprimer le devis. Endpoint backend ABSENT (voir ci-dessus). */
  imprimerDevis(devisId: number, devis: AvDevisData): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`${this.apiUrl}/devis/${devisId}/imprimer`, devis);
  }

  /** Imprimer la notice tarifaire. Endpoint backend ABSENT (voir ci-dessus). */
  imprimerNotice(): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`${this.apiUrl}/notice/imprimer`, {});
  }
}
