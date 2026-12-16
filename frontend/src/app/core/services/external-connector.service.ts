import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type {
  ConnectorCallHistory,
  ConnectorCallResult,
  ConnectorEnvironment,
  ExternalConnector,
  ExternalConnectorEndpoint,
  ExternalConnectorEndpointInput,
  ExternalConnectorInput,
} from '@shared/external-connectors';

@Injectable({ providedIn: 'root' })
export class ExternalConnectorService {
  private readonly baseUrl = '/api/v1/admin/connecteurs';

  constructor(private readonly http: HttpClient) {}

  list(environment: ConnectorEnvironment | '', search: string) {
    let params = new HttpParams();
    if (environment) params = params.set('environment', environment);
    if (search.trim()) params = params.set('q', search.trim());
    return this.http.get<{ connecteurs: ExternalConnector[] }>(this.baseUrl, { params });
  }

  create(input: ExternalConnectorInput) {
    return this.http.post<{ connecteur: ExternalConnector }>(this.baseUrl, input);
  }

  update(id: number, input: ExternalConnectorInput) {
    return this.http.put<{ connecteur: ExternalConnector }>(`${this.baseUrl}/${id}`, input);
  }

  duplicate(id: number) {
    return this.http.post<{ connecteur: ExternalConnector }>(`${this.baseUrl}/${id}/dupliquer`, {});
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  setEnabled(id: number, enabled: boolean) {
    return this.http.patch<{ connecteur: ExternalConnector }>(`${this.baseUrl}/${id}/activation`, { enabled });
  }

  createEndpoint(connectorId: number, input: ExternalConnectorEndpointInput) {
    return this.http.post<{ endpoint: ExternalConnectorEndpoint }>(`${this.baseUrl}/${connectorId}/endpoints`, input);
  }

  updateEndpoint(connectorId: number, endpointId: number, input: ExternalConnectorEndpointInput) {
    return this.http.put<{ endpoint: ExternalConnectorEndpoint }>(
      `${this.baseUrl}/${connectorId}/endpoints/${endpointId}`,
      input,
    );
  }

  deleteEndpoint(connectorId: number, endpointId: number) {
    return this.http.delete<void>(`${this.baseUrl}/${connectorId}/endpoints/${endpointId}`);
  }

  testConnection(id: number) {
    return this.http.post<{ resultat: ConnectorCallResult }>(`${this.baseUrl}/${id}/test`, {});
  }

  testEndpoint(connectorId: number, endpointId: number, input: { parameters: Record<string, string>; body: string }) {
    return this.http.post<{ resultat: ConnectorCallResult }>(
      `${this.baseUrl}/${connectorId}/endpoints/${endpointId}/test`,
      input,
    );
  }

  callDevelopmentEndpoint(
    connectorId: number,
    endpointId: number,
    input: { parameters: Record<string, string>; body: string },
  ) {
    return this.http.post<{ resultat: ConnectorCallResult }>(
      `/api/v1/admin/connecteurs-console/${connectorId}/endpoints/${endpointId}/appel`,
      input,
    );
  }

  history(id: number) {
    return this.http.get<{ historique: ConnectorCallHistory[] }>(`${this.baseUrl}/${id}/historique`);
  }
}
