import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface GreleParcelle {
  index: number;
  numTitreFoncier: string;
  variete: string;
  // Délégation : source réelle = saisie utilisateur ; omise tant que non renseignée
  // (jamais de valeur fictive).
  iddelegation?: number;
  prixUnitaire: number;
  superficie: number;
  localite: string;
  nbrPied?: number;
}

export interface GreleDevisCreateInput {
  // Le module backend Grêle n'existe pas encore en V3 : les ids de session restent
  // optionnels — aucune valeur fictive (ex. 1) n'est substitée si la donnée est absente.
  agenceId?: number;
  societeId?: number;
  dateEffet: string;
  zone: string;
  parcelles: GreleParcelle[];
  detailsJson: string;
}

@Injectable({ providedIn: 'root' })
export class GreleService {
  private readonly baseUrl = '/api/v1/grele';

  constructor(private http: HttpClient) {}

  creerDevis(devis: GreleDevisCreateInput): Observable<any> {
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
