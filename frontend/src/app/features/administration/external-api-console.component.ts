import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type {
  ConnectorCallResult,
  ExternalConnector,
  ExternalConnectorEndpoint,
} from '@shared/external-connectors';
import { getApiErrorMessage } from '../../core/services/api-error';
import { ExternalConnectorService } from '../../core/services/external-connector.service';

@Component({
  selector: 'app-external-api-console',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="console-page">
      <header class="page-heading">
        <div>
          <div class="eyebrow">ADMINISTRATION · INTÉGRATIONS</div>
          <h1>Console API externe</h1>
          <p>Consultez ou appelez un endpoint déjà configuré dans l’environnement DEV.</p>
        </div>
        <a class="secondary-button" routerLink="/administration/connecteurs">Gérer les connexions</a>
      </header>

      <div class="safety-notice" role="note">
        <strong>Environnement DEV uniquement</strong>
        <span>Les endpoints WRITE modifient le système externe ciblé après confirmation. Cette console n’écrit pas dans les données métier locales de Bancass. Le journal technique des appels est conservé dans les tables de connecteurs.</span>
      </div>

      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }

      @if (loading) {
        <section class="panel empty">Chargement des connexions DEV…</section>
      } @else if (!connectors.length) {
        <section class="panel empty">
          Aucune connexion DEV activée n’est configurée.
          <a routerLink="/administration/connecteurs">Créer ou activer une connexion</a>
        </section>
      } @else {
        <section class="panel">
          <h2>Choisir une connexion et un endpoint</h2>
          <div class="form-grid">
            <label>Connexion DEV
              <select [(ngModel)]="selectedConnectorId" name="connector" (ngModelChange)="onConnectorChanged($event)">
                @for (connector of connectors; track connector.id) {
                  <option [ngValue]="connector.id">{{ connector.systemName }} · {{ connector.kind }}</option>
                }
              </select>
            </label>
            <label>Endpoint
              <select [(ngModel)]="selectedEndpointId" name="endpoint" (ngModelChange)="resetResult()">
                @for (endpoint of selectedConnector?.endpoints ?? []; track endpoint.id) {
                  <option [ngValue]="endpoint.id">{{ endpoint.method }} {{ endpoint.name }} · {{ endpoint.path }}</option>
                }
              </select>
            </label>
          </div>

          @if (selectedConnector && selectedEndpoint; as endpoint) {
            <div class="endpoint-summary">
              <span><small>Système externe</small><strong>{{ selectedConnector.systemName }}</strong></span>
              <span><small>Méthode</small><strong>{{ endpoint.method }}</strong></span>
              <span><small>Accès</small><strong>{{ endpoint.accessMode === 'READ' ? 'Lecture' : 'Écriture externe' }}</strong></span>
              <span><small>Format réponse</small><strong>{{ endpoint.responseFormat }}</strong></span>
            </div>

            <label class="payload-field">Paramètres supplémentaires (objet JSON)
              <textarea [(ngModel)]="parametersText" name="parameters" rows="4" spellcheck="false"
                placeholder='&#123;"numeroPolice":"DEMO-001"&#125;'></textarea>
            </label>
            @if (endpoint.method !== 'GET') {
              <label class="payload-field">Corps exact envoyé à l’API (JSON, XML ou texte selon son contrat)
                <textarea [(ngModel)]="bodyText" name="body" rows="7" spellcheck="false"
                  placeholder="Saisir uniquement les données de test attendues par l’API DEV."></textarea>
              </label>
            }

            @if (endpoint.accessMode === 'WRITE') {
              <div class="write-notice" role="note">Cet appel écrit dans le système externe. Il n’est pas enregistré dans les tables métier locales Bancass.</div>
            }

            <button class="primary-button" type="button" [disabled]="calling || !selectedEndpoint"
              (click)="callEndpoint(endpoint)">
              {{ calling ? 'Appel en cours…' : 'Exécuter l’appel DEV' }}
            </button>
          } @else {
            <div class="empty">Cette connexion ne contient aucun endpoint configuré.</div>
          }
        </section>
      }

      @if (result) {
        <section class="panel result-panel">
          <div class="result-heading">
            <div><div class="eyebrow">RÉSULTAT DE L’APPEL</div><h2>{{ result.success ? 'Réponse reçue' : 'Appel en erreur' }}</h2></div>
            <div class="result-metrics">
              <span>HTTP <strong>{{ result.statusCode ?? '—' }}</strong></span>
              <span><strong>{{ result.durationMs }}</strong> ms</span>
              @if (result.contentType) { <span>{{ result.contentType }}</span> }
            </div>
          </div>
          @if (result.error) { <div class="notice error">{{ result.error }}{{ result.errorCode ? ' (' + result.errorCode + ')' : '' }}</div> }
          @if (result.response) { <pre>{{ result.response }}</pre> }
          @if (result.truncated) { <small class="help">La réponse a été tronquée à la limite de sécurité de 64 Ko.</small> }
          @if (!result.response && !result.error) { <div class="empty">L’API n’a retourné aucun corps de réponse.</div> }
          <small class="help">Les secrets connus sont masqués dans les réponses. N’envoyez pas de données réelles ou confidentielles vers un système de test.</small>
        </section>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .console-page { display: grid; gap: 18px; }
    .page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 15px; }
    .eyebrow { color: #809176; font-size: 9px; font-weight: 800; letter-spacing: .14em; }
    h1 { margin: 7px 0 5px; color: #17332a; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(27px, 3vw, 36px); font-weight: 400; }
    .page-heading p { margin: 0; color: #849087; font-size: 12px; }
    .panel { display: grid; gap: 16px; padding: 21px; border: 1px solid #e6ece5; border-radius: 12px; background: #fff; box-shadow: 0 8px 26px rgba(24,56,39,.04); }
    .panel h2 { margin: 0; color: #203b2e; font-size: 15px; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
    label { display: grid; gap: 7px; color: #637166; font-size: 10px; font-weight: 700; }
    select, textarea { width: 100%; box-sizing: border-box; padding: 10px 11px; border: 1px solid #dfe6dc; border-radius: 8px; outline: 0; color: #23392c; background: #fff; font: inherit; font-size: 11px; }
    select { min-height: 41px; }
    textarea { resize: vertical; font: 11px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; }
    select:focus, textarea:focus { border-color: #769354; box-shadow: 0 0 0 3px rgba(135,164,92,.14); }
    .payload-field { gap: 8px; }
    .safety-notice, .write-notice { display: grid; gap: 5px; padding: 13px 15px; border: 1px solid #dce8d1; border-radius: 9px; color: #496143; background: #f3f8ee; font-size: 10px; line-height: 1.55; }
    .safety-notice strong { color: #36573b; font-size: 11px; }
    .write-notice { border-color: #f0dfb8; color: #785b23; background: #fff9e9; }
    .endpoint-summary { display: flex; flex-wrap: wrap; gap: 14px 28px; padding: 13px; border: 1px solid #edf1ec; border-radius: 8px; background: #fafbf9; }
    .endpoint-summary span { display: grid; gap: 4px; }
    .endpoint-summary small, .help { color: #89968b; font-size: 9px; }
    .endpoint-summary strong { color: #38543f; font-size: 10px; }
    .primary-button, .secondary-button { min-height: 40px; display: inline-flex; align-items: center; justify-content: center; padding: 0 14px; border: 0; border-radius: 8px; color: #fff; background: #1b4033; text-decoration: none; font-size: 10px; font-weight: 700; cursor: pointer; }
    .primary-button { justify-self: start; }
    .primary-button:hover:not(:disabled) { background: #285643; }
    .primary-button:disabled { opacity: .5; cursor: not-allowed; }
    .secondary-button { color: #526055; background: #eef2eb; white-space: nowrap; }
    .empty { padding: 20px; color: #879288; text-align: center; font-size: 11px; }
    .empty a { color: #43694c; }
    .result-panel pre { max-height: 480px; overflow: auto; margin: 0; padding: 14px; border: 1px solid #e8eee5; border-radius: 8px; color: #34493b; background: #f8faf7; white-space: pre-wrap; overflow-wrap: anywhere; font: 10px/1.55 ui-monospace, SFMono-Regular, Consolas, monospace; }
    .result-heading { display: flex; align-items: center; justify-content: space-between; gap: 15px; }
    .result-heading h2 { margin-top: 5px; }
    .result-metrics { display: flex; flex-wrap: wrap; gap: 10px 16px; color: #77847a; font-size: 9px; }
    .result-metrics strong { color: #38543f; }
    @media (max-width: 650px) {
      .page-heading { align-items: flex-start; flex-direction: column; }
      .form-grid { grid-template-columns: 1fr; }
      .result-heading { align-items: flex-start; flex-direction: column; }
      .panel { padding: 16px; }
    }
  `],
})
export class ExternalApiConsoleComponent implements OnInit {
  private readonly service = inject(ExternalConnectorService);

  connectors: ExternalConnector[] = [];
  selectedConnectorId: number | null = null;
  selectedEndpointId: number | null = null;
  parametersText = '{}';
  bodyText = '';
  loading = true;
  calling = false;
  error = '';
  result: ConnectorCallResult | null = null;

  get selectedConnector(): ExternalConnector | null {
    return this.connectors.find((connector) => connector.id === this.selectedConnectorId) ?? null;
  }

  get selectedEndpoint(): ExternalConnectorEndpoint | null {
    return this.selectedConnector?.endpoints.find((endpoint) => endpoint.id === this.selectedEndpointId) ?? null;
  }

  ngOnInit(): void {
    this.service.list('DEV', '').subscribe({
      next: ({ connecteurs }) => {
        this.connectors = connecteurs.filter((connector) => connector.enabled);
        this.selectedConnectorId = this.connectors[0]?.id ?? null;
        this.selectedEndpointId = this.selectedConnector?.endpoints[0]?.id ?? null;
        this.loading = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les connexions DEV.');
        this.loading = false;
      },
    });
  }

  onConnectorChanged(id: number | null): void {
    this.selectedConnectorId = Number(id) || null;
    this.selectedEndpointId = this.selectedConnector?.endpoints[0]?.id ?? null;
    this.resetResult();
  }

  resetResult(): void {
    this.result = null;
    this.error = '';
    this.parametersText = '{}';
    this.bodyText = '';
  }

  callEndpoint(endpoint: ExternalConnectorEndpoint): void {
    const connector = this.selectedConnector;
    if (!connector || !connector.enabled || connector.environment !== 'DEV') {
      this.error = 'Seules les connexions DEV activées peuvent être appelées depuis cette console.';
      return;
    }
    const parameters = this.parseParameters();
    if (!parameters) return;
    if (endpoint.accessMode === 'WRITE' &&
        !window.confirm(`Confirmer l’appel ${endpoint.method} « ${endpoint.name} » ? Il peut modifier les données du système externe ${connector.systemName}.`)) {
      return;
    }

    this.calling = true;
    this.error = '';
    this.result = null;
    this.service.callDevelopmentEndpoint(connector.id, endpoint.id, {
      parameters,
      body: this.bodyText,
    }).subscribe({
      next: ({ resultat }) => {
        this.result = resultat;
        this.calling = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'L’appel DEV a échoué.');
        this.calling = false;
      },
    });
  }

  private parseParameters(): Record<string, string> | null {
    try {
      const parsed: unknown = JSON.parse(this.parametersText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Les paramètres doivent être un objet JSON.');
      }
      const entries = Object.entries(parsed as Record<string, unknown>);
      if (entries.some(([, value]) => typeof value !== 'string')) {
        throw new Error('Les valeurs des paramètres doivent être du texte.');
      }
      return Object.fromEntries(entries) as Record<string, string>;
    } catch (error) {
      this.error = error instanceof Error
        ? error.message
        : 'Saisissez un objet JSON valide contenant des valeurs texte.';
      return null;
    }
  }
}
