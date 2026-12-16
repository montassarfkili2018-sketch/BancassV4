import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ClientDto {
  id?: number;
  typePieceIdentite: 'CIN' | 'PASSEPORT' | 'RC';
  numeroPieceIdentite: string;
  nomComplet: string;
  telephone: string;
  email?: string;
  professionCode?: string;
  codePostal?: string;
  ville: string;
  agenceId?: number;
}

/** StandardPage G1 (LOT 02) : page 1-based, items + totalItems + totalPages. */
export interface StandardPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class ClientService {
  constructor(private http: HttpClient) {}

  /** GET /api/v1/clients : StandardPage 1-based (G1), objets nus (G2). Paramètre d'URL `size` (pas `pageSize`). */
  rechercher(q?: string, page = 1, size = 20): Observable<StandardPage<ClientDto>> {
    let params = new HttpParams().set('page', page).set('size', Math.min(size, 100));
    if (q) params = params.set('q', q);
    return this.http.get<StandardPage<ClientDto>>('/api/v1/clients', { params });
  }

  /** POST /api/v1/clients : 201, objet nu ClientDto (G2). */
  creer(client: ClientDto): Observable<ClientDto> {
    return this.http.post<ClientDto>('/api/v1/clients', client);
  }
}
