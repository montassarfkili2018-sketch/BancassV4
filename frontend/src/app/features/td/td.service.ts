import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TdDevisCreateInput {
  // Le module backend TD n'existe pas encore en V3 : les ids de session et les valeurs
  // tarifaires restent optionnels — aucune FK ni taux fictif n'est substitué.
  agenceId?: number;
  societeId?: number;
  numPolice: string;
  tauxPrime?: number;
  capitalAssure?: number;
  dateEffet: string;
  dureeContrat: number;
  detailsJson: string;
}

@Injectable({ providedIn: 'root' })
export class TdService {
  private readonly baseUrl = '/api/v1/td';

  constructor(private http: HttpClient) {}

  creerDevis(devis: TdDevisCreateInput): Observable<any> {
    return this.http.post(`${this.baseUrl}/devis`, devis);
  }

  listerDevis(params: HttpParams): Observable<any> {
    return this.http.get(`${this.baseUrl}/devis`, { params });
  }

  getDevis(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/devis/${id}`);
  }

  transformer(id: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/devis/${id}/transformer`, {});
  }

  listerContrats(params: HttpParams): Observable<any> {
    return this.http.get(`${this.baseUrl}/contrats`, { params });
  }

  getContrat(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/contrats/${id}`);
  }
}
