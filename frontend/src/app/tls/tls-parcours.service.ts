import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface TlsClientData {
  typePers: 'SO' | 'PA';
  typeDoc?: 'CIN' | 'PASSEPORT' | 'CARTE_SEJOUR';
  identifiant: string;
  nomClient: string;
  prenomClient?: string;
  datNaissance?: string;
  profession?: string;
  sexe?: 'F' | 'M';
  numAdr?: string;
  typeVoie?: string;
  adrClient: string;
  gouver?: string;
  codePostal?: string;
  localite?: string;
  tel: string;
  mail?: string;
}

export interface TlsParcoursState {
  client: TlsClientData | null;
}

@Injectable({
  providedIn: 'root'
})
export class TlsParcoursService {
  private readonly STORAGE_KEY = 'tls_parcours';
  private state$ = new BehaviorSubject<TlsParcoursState>({ client: null });

  constructor() {
    this.hydrate();
  }

  getState(): Observable<TlsParcoursState> {
    return this.state$.asObservable();
  }

  getCurrentState(): TlsParcoursState {
    return this.state$.value;
  }

  setClient(client: TlsClientData): void {
    this.persist({ ...this.state$.value, client });
  }

  reset(): void {
    this.persist({ client: null });
  }

  /**
   * Purge complète des données client (PII) à la déconnexion / expiration de session.
   * Contrairement à reset(), retire la clé sessionStorage : les PII ne survivent
   * pas à la fermeture de session dans le même onglet. Aucun log de contenu.
   */
  clear(): void {
    this.state$.next({ client: null });
    try {
      sessionStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      console.error('Erreur lors de la purge du parcours TLS', e);
    }
  }

  resetFrom(step: 'client'): void {
    if (step === 'client') {
      this.reset();
    }
  }

  private hydrate(): void {
    try {
      const stored = sessionStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.state$.next(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Erreur lors de l\'hydratation du parcours TLS', e);
    }
  }

  private persist(state: TlsParcoursState): void {
    this.state$.next(state);
    try {
      sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Erreur lors de la persistance du parcours TLS', e);
    }
  }
}
