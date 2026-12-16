import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type {
  ConnectorAuthType,
  ConnectorCallHistory,
  ConnectorCallResult,
  ConnectorEnvironment,
  ConnectorHttpMethod,
  ExternalConnector,
  ExternalConnectorEndpoint,
  ExternalConnectorEndpointInput,
  ExternalConnectorInput,
} from '@shared/external-connectors';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { ExternalConnectorService } from '../../core/services/external-connector.service';

type CredentialField = { key: string; label: string };
type ConnectorForm = Omit<ExternalConnectorInput, 'credentials'> & { credentials: Record<string, string> };

@Component({
  selector: 'app-external-connectors',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="module-page connector-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Administration</div>
          <h1>Gestion des connexions externes</h1>
          <p>Configurez, testez et supervisez les API REST et Web Services SOAP.</p>
        </div>
      </header>

      <nav class="module-tabs" aria-label="Administration">
        @if (auth.hasPermission('ADMIN_UTILISATEURS')) { <a routerLink="/administration/utilisateurs">Utilisateurs</a> }
        @if (auth.hasPermission('ADMIN_PROFILS')) { <a routerLink="/administration/profils">Profils &amp; habilitations</a> }
        @if (auth.hasPermission('ADMIN_AGENCES')) { <a routerLink="/administration/agences">Agences</a> }
        @if (auth.hasPermission('ADMIN_PARAMETRAGE')) { <a routerLink="/administration/parametres">Paramétrage &amp; sources</a> }
        <a class="active" routerLink="/administration/connecteurs">Connexions externes</a>
      </nav>

      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }
      @if (feedback) { <div class="notice success" role="status">{{ feedback }}</div> }
      @if (loading) {
        <section class="module-card"><div class="empty-state">Chargement des connexions…</div></section>
      } @else {
        <section class="module-card">
          <div class="module-toolbar connector-toolbar">
            <h2>Connexions ({{ connectors.length }})</h2>
            <input [(ngModel)]="search" (ngModelChange)="loadConnectors()" placeholder="Rechercher un système" aria-label="Rechercher une connexion">
            <select [(ngModel)]="environment" (ngModelChange)="loadConnectors()" aria-label="Filtrer par environnement">
              <option value="">Tous les environnements</option>
              <option value="DEV">DEV</option><option value="PREP">PREP</option><option value="PROD">PROD</option>
            </select>
            <button class="module-button" type="button" (click)="newConnector()">Ajouter une connexion</button>
          </div>
          @if (!connectors.length) {
            <div class="empty-state">Aucune connexion. Ajoutez un système externe pour commencer.</div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Système</th><th>Type</th><th>Environnement</th><th>État</th><th>Dernier test</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (connector of connectors; track connector.id) {
                    <tr [class.selected-row]="selected?.id === connector.id" (click)="selectConnector(connector)">
                      <td><strong>{{ connector.systemName }}</strong><br><small>{{ connector.baseUrl }}</small></td>
                      <td>{{ connector.kind }}</td>
                      <td><span class="environment-tag" [class]="connector.environment.toLowerCase()">{{ connector.environment }}</span></td>
                      <td><span class="status-pill" [class.inactive]="!connector.enabled || connector.status === 'UNAVAILABLE'">{{ connectorStatus(connector) }}</span></td>
                      <td>{{ connector.lastTestedAt ? (connector.lastTestedAt | date:'short') : 'Jamais' }}</td>
                      <td class="row-actions" (click)="$event.stopPropagation()">
                        <button class="module-button secondary" type="button" (click)="selectConnector(connector)">Ouvrir</button>
                        <button class="module-button secondary" type="button" (click)="duplicateConnector(connector)">Dupliquer</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        @if (connectorFormVisible) {
          <section class="module-card">
            <div class="module-toolbar"><h2>{{ editingConnectorId ? 'Modifier la connexion' : 'Nouvelle connexion' }}</h2><button class="module-button secondary" type="button" (click)="cancelConnectorForm()">Fermer</button></div>
            <form class="connector-form" (ngSubmit)="saveConnector()" #connectorNgForm="ngForm">
              <label class="field">Nom du système<input [(ngModel)]="connectorForm.systemName" name="systemName" required maxlength="160" placeholder="Banque partenaire"></label>
              <label class="field">Type de connexion<select [(ngModel)]="connectorForm.kind" name="kind"><option value="REST">API REST</option><option value="SOAP">Web Service SOAP</option></select></label>
              <label class="field wide">URL de base<input [(ngModel)]="connectorForm.baseUrl" name="baseUrl" required type="url" placeholder="https://api.exemple.tn/v1/"></label>
              <label class="field">Environnement<select [(ngModel)]="connectorForm.environment" name="environment"><option value="DEV">DEV</option><option value="PREP">PREP</option><option value="PROD">PROD</option></select></label>
              <label class="field">Authentification<select [(ngModel)]="connectorForm.authType" name="authType"><option value="NONE">Aucune</option><option value="BEARER">Bearer token</option><option value="API_KEY">Clé API (header)</option><option value="BASIC">Basic</option><option value="OAUTH2_CLIENT_CREDENTIALS">OAuth2 client credentials</option></select></label>
              <label class="field">Délai maximum (ms)<input [(ngModel)]="connectorForm.timeoutMs" name="timeoutMs" type="number" min="500" max="30000" step="500" required></label>
              <label class="field wide">Description<textarea [(ngModel)]="connectorForm.description" name="description" rows="2" maxlength="1000"></textarea></label>
              <div class="field wide credential-grid">
                <div class="credential-heading"><strong>Identifiants</strong><small>Chiffrés côté serveur. Les valeurs existantes ne sont jamais renvoyées au navigateur.</small></div>
                @if (editingConnectorId && selected?.authConfigured) { <small class="secret-note">Des identifiants sont déjà enregistrés. Laissez les champs vides pour les conserver.</small> }
                @for (field of visibleCredentialFields; track field.key) {
                  <label class="field">{{ field.label }}
                    <input [(ngModel)]="connectorForm.credentials[field.key]" [name]="'credential-' + field.key" [type]="secretField(field.key) ? 'password' : 'text'" autocomplete="new-password">
                  </label>
                }
              </div>
              <label class="field wide">Headers HTTP personnalisés (JSON)
                <textarea [(ngModel)]="connectorHeadersText" name="connectorHeaders" rows="3" placeholder='&#123;"X-Partner-Id":"valeur"&#125;'></textarea>
                  <small class="help">Valeurs chiffrées et masquées. En modification, laissez vide pour les garder; saisissez &#123;&#125; pour les effacer.</small>
              </label>
              <label class="check-field"><input type="checkbox" [(ngModel)]="connectorForm.enabled" name="enabled"> Activer cette connexion</label>
              <label class="check-field write-option"><input type="checkbox" [(ngModel)]="connectorForm.writeEnabled" name="writeEnabled"> Autoriser explicitement les écritures (POST/PUT/PATCH/DELETE)</label>
              <div class="form-actions wide"><button class="module-button" type="submit" [disabled]="connectorNgForm.invalid || saving">{{ saving ? 'Enregistrement…' : 'Enregistrer la connexion' }}</button></div>
            </form>
          </section>
        }

        @if (selected; as connector) {
          <section class="module-card">
            <div class="module-toolbar detail-toolbar">
              <div><h2>{{ connector.systemName }}</h2><p>{{ connector.description || 'Aucune description' }} · {{ connector.environment }} · {{ connector.kind }}</p></div>
              <div class="row-actions">
                <button class="module-button secondary" type="button" [disabled]="testing" (click)="testConnection()">{{ testing ? 'Test…' : 'Tester la connexion' }}</button>
                <button class="module-button secondary" type="button" (click)="editConnector()">Modifier</button>
                <button class="module-button secondary" type="button" (click)="toggleEnabled()">{{ connector.enabled ? 'Désactiver' : 'Activer' }}</button>
                <button class="module-button danger" type="button" (click)="deleteConnector()">Supprimer</button>
              </div>
            </div>
            <div class="connector-summary">
              <span><small>État</small><strong>{{ connectorStatus(connector) }}</strong></span>
              <span><small>Authentification</small><strong>{{ authLabel(connector.authType) }}{{ connector.authConfigured ? ' · configurée' : '' }}</strong></span>
              <span><small>Délai</small><strong>{{ connector.timeoutMs }} ms</strong></span>
              <span><small>Écriture</small><strong>{{ connector.writeEnabled ? 'Autorisée (par endpoint)' : 'Désactivée' }}</strong></span>
              <span><small>Dernier test</small><strong>{{ connector.lastTestedAt ? (connector.lastTestedAt | date:'short') : 'Jamais' }}</strong></span>
            </div>
            @if (connector.lastError) { <div class="notice error connector-last-error">Dernier résultat : {{ connector.lastError }}</div> }
            @if (callResult; as result) {
              <div class="test-result" [class.failed]="!result.success">
                <strong>{{ result.success ? 'Test réussi' : 'Test échoué' }} · {{ result.durationMs }} ms{{ result.statusCode ? ' · HTTP ' + result.statusCode : '' }}</strong>
                @if (result.contentType) { <small>{{ result.contentType }}{{ result.truncated ? ' · réponse tronquée à 64 Ko' : '' }}</small> }
                @if (result.error) { <p>{{ result.error }}</p> }
                @if (result.response) { <pre>{{ result.response }}</pre> }
              </div>
            }

            <div class="module-toolbar endpoint-toolbar"><h3>Endpoints ({{ connector.endpoints.length }})</h3><button class="module-button" type="button" (click)="newEndpoint()">Ajouter un endpoint</button></div>
            @if (!connector.endpoints.length) { <div class="empty-state">Aucun endpoint configuré.</div> } @else {
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Nom</th><th>Méthode</th><th>Chemin</th><th>Droit</th><th>Headers</th><th>Actions</th></tr></thead>
                  <tbody>@for (endpoint of connector.endpoints; track endpoint.id) {
                    <tr>
                      <td><strong>{{ endpoint.name }}</strong><br><small>{{ endpoint.requestContentType }} → {{ endpoint.responseFormat }}</small></td>
                      <td>{{ endpoint.method }}</td><td><code>{{ endpoint.path }}</code></td><td>{{ endpoint.accessMode === 'READ' ? 'Lecture seule' : 'Écriture' }}</td><td>{{ endpoint.headerNames.join(', ') || '—' }}</td>
                      <td class="row-actions">
                        <button class="module-button secondary" type="button" (click)="testEndpoint(endpoint)">Tester</button>
                        <button class="module-button secondary" type="button" (click)="editEndpoint(endpoint)">Modifier</button>
                        <button class="module-button danger" type="button" (click)="deleteEndpoint(endpoint)">Supprimer</button>
                      </td>
                    </tr>
                  }</tbody>
                </table>
              </div>
            }

            @if (endpointFormVisible) {
              <form class="endpoint-form" (ngSubmit)="saveEndpoint()" #endpointNgForm="ngForm">
                <div class="module-toolbar"><h3>{{ editingEndpointId ? 'Modifier l’endpoint' : 'Nouvel endpoint' }}</h3><button class="module-button secondary" type="button" (click)="cancelEndpointForm()">Fermer</button></div>
                <div class="connector-form">
                  <label class="field">Nom<input [(ngModel)]="endpointForm.name" name="endpointName" required maxlength="160"></label>
                  <label class="field">Chemin relatif<input [(ngModel)]="endpointForm.path" name="endpointPath" required placeholder="/v1/contrats"></label>
                  <label class="field">Méthode<select [(ngModel)]="endpointForm.method" name="endpointMethod" (ngModelChange)="methodChanged($event)"><option value="GET">GET</option><option value="POST">POST</option><option value="PUT">PUT</option><option value="PATCH">PATCH</option><option value="DELETE">DELETE</option></select></label>
                  <label class="field">Droit<select [(ngModel)]="endpointForm.accessMode" name="endpointAccess"><option value="READ">Lecture</option><option value="WRITE">Écriture</option></select></label>
                  <label class="field">Type de requête<input [(ngModel)]="endpointForm.requestContentType" name="endpointContentType" required placeholder="application/json"></label>
                  <label class="field">Format de réponse<input [(ngModel)]="endpointForm.responseFormat" name="endpointResponseFormat" required placeholder="JSON, XML, texte…"></label>
                  <label class="field wide">Paramètres par défaut (JSON)<textarea [(ngModel)]="endpointParametersText" name="endpointParameters" rows="3" placeholder='&#123;"page":"1"&#125;'></textarea></label>
                  <label class="field wide">Headers endpoint (JSON)<textarea [(ngModel)]="endpointHeadersText" name="endpointHeaders" rows="3" placeholder='&#123;"SOAPAction":"..."&#125;'></textarea><small class="help">Chiffrés. En modification, laissez vide pour les garder; saisissez &#123;&#125; pour les effacer.</small></label>
                  <div class="form-actions wide"><button class="module-button" type="submit" [disabled]="endpointNgForm.invalid || saving">{{ saving ? 'Enregistrement…' : 'Enregistrer l’endpoint' }}</button></div>
                </div>
              </form>
            }

            @if (testingEndpoint; as endpoint) {
              <section class="endpoint-test">
                <div class="module-toolbar"><h3>Tester « {{ endpoint.name }} »</h3><button class="module-button secondary" type="button" (click)="testingEndpoint = null">Fermer</button></div>
                <label class="field">Paramètres supplémentaires (JSON)<textarea [(ngModel)]="testParametersText" rows="2" aria-label="Paramètres du test"></textarea></label>
                @if (endpoint.method !== 'GET') { <label class="field">Corps exact de la requête<textarea [(ngModel)]="testBody" rows="5" placeholder="JSON, XML ou texte selon le contrat distant" aria-label="Corps de la requête"></textarea></label> }
                <button class="module-button" type="button" [disabled]="testing" (click)="runEndpointTest(endpoint)">{{ testing ? 'Appel en cours…' : 'Exécuter le test' }}</button>
              </section>
            }

            <section class="history-section">
              <div class="module-toolbar"><h3>Historique des appels</h3><button class="module-button secondary" type="button" (click)="loadHistory(connector.id)">Actualiser</button></div>
              @if (!history.length) { <div class="empty-state">Aucun appel enregistré.</div> } @else {
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Date</th><th>Endpoint</th><th>Méthode</th><th>HTTP</th><th>Durée</th><th>Résultat</th></tr></thead>
                  <tbody>@for (item of history; track item.id) {
                    <tr><td>{{ item.createdAt | date:'short' }}</td><td>{{ item.endpointName }}</td><td>{{ item.method }}</td><td>{{ item.statusCode ?? '—' }}</td><td>{{ item.durationMs }} ms</td><td><span class="status-pill" [class.inactive]="item.outcome === 'ERROR'">{{ item.errorCode || 'OK' }}</span></td></tr>
                  }</tbody>
                </table></div>
              }
              <small class="help">L’historique conserve les métadonnées et codes d’erreur uniquement, jamais les headers, identifiants ou corps échangés.</small>
            </section>
          </section>
        }
      }
    </section>
  `,
  styles: [`
    .connector-page { gap: 14px; }
    .connector-toolbar h2, .detail-toolbar h2, .endpoint-toolbar h3, .endpoint-form h3, .endpoint-test h3, .history-section h3 { margin: 0; }
    .connector-toolbar { flex-wrap: wrap; }
    .connector-toolbar h2 { flex: 1 1 180px; }
    .connector-toolbar input { min-width: 180px; }
    .connector-toolbar select { min-width: 150px; }
    .selected-row { background: #f3f7ef; }
    .data-table tbody tr { cursor: pointer; }
    .data-table td small { display: inline-block; max-width: 320px; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; white-space: nowrap; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 5px; }
    .row-actions .module-button { padding: 6px 9px; }
    .environment-tag { display: inline-block; padding: 4px 7px; border-radius: 999px; background: #edf2eb; font-size: 9px; font-weight: 700; }
    .environment-tag.prod { color: #8d3931; background: #f9ece9; }
    .environment-tag.prep { color: #78602c; background: #f8f2e5; }
    .detail-toolbar { align-items: flex-start; }
    .detail-toolbar > div:first-child { min-width: 180px; flex: 1; }
    .detail-toolbar p { margin: 5px 0 0; color: #819087; font-size: 10px; }
    .connector-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 9px; margin: 12px 0; }
    .connector-summary span { display: grid; gap: 5px; padding: 10px; border: 1px solid #e8eee5; border-radius: 8px; }
    .connector-summary small, .help, .secret-note { color: #849087; font-size: 9px; }
    .connector-summary strong { color: #31523b; font-size: 10px; overflow-wrap: anywhere; }
    .connector-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .field { display: grid; gap: 5px; color: #536157; font-size: 10px; font-weight: 600; }
    .field input, .field select, .field textarea, .connector-toolbar input, .connector-toolbar select { min-width: 0; padding: 9px 10px; border: 1px solid #dfe6dc; border-radius: 7px; background: #fff; color: #34493b; font: inherit; font-size: 11px; }
    .field textarea { resize: vertical; font-family: ui-monospace, Consolas, monospace; }
    .field input:focus, .field select:focus, .field textarea:focus { outline: 2px solid #9dbba0; outline-offset: 1px; }
    .wide { grid-column: 1 / -1; }
    .credential-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; padding: 12px; border: 1px solid #e8eee5; border-radius: 8px; }
    .credential-heading { grid-column: 1 / -1; display: grid; gap: 4px; }
    .credential-heading strong { color: #31523b; font-size: 11px; }
    .credential-heading small { color: #849087; font-size: 9px; }
    .secret-note { grid-column: 1 / -1; }
    .check-field { display: flex; align-items: center; gap: 7px; color: #536157; font-size: 10px; }
    .check-field input { accent-color: #315c3f; }
    .write-option { color: #8d3931; }
    .form-actions { display: flex; justify-content: flex-end; }
    .endpoint-toolbar, .history-section .module-toolbar { margin-top: 18px; }
    .endpoint-form, .endpoint-test, .history-section { margin-top: 18px; padding-top: 14px; border-top: 1px solid #e8eee5; }
    .endpoint-form .connector-form { margin-top: 10px; }
    .endpoint-test { display: grid; gap: 10px; }
    .endpoint-test .module-toolbar { margin: 0; }
    .test-result { display: grid; gap: 6px; margin: 10px 0; padding: 12px; border: 1px solid #cfe0ca; border-radius: 8px; background: #f4f8f2; color: #31523b; font-size: 10px; }
    .test-result.failed { border-color: #edceca; background: #fff5f3; color: #8d3931; }
    .test-result p { margin: 0; }
    .test-result small { color: #7d8b80; }
    .test-result pre { max-height: 300px; margin: 4px 0 0; padding: 10px; overflow: auto; border-radius: 6px; background: #fff; color: #35473a; white-space: pre-wrap; overflow-wrap: anywhere; font: 10px/1.5 ui-monospace, Consolas, monospace; }
    .connector-last-error { margin-top: 8px; }
    .danger { border-color: #eed8d4; color: #8d3931; }
    @media (max-width: 800px) { .connector-form { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 600px) {
      .connector-form { grid-template-columns: 1fr; }
      .wide { grid-column: auto; }
      .credential-grid, .credential-heading, .secret-note { grid-column: 1; }
      .connector-toolbar input, .connector-toolbar select { flex: 1 1 100%; }
      .detail-toolbar { display: grid; }
      .row-actions { gap: 4px; }
    }
  `],
})
export class ExternalConnectorsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(ExternalConnectorService);

  connectors: ExternalConnector[] = [];
  selected: ExternalConnector | null = null;
  history: ConnectorCallHistory[] = [];
  loading = true;
  saving = false;
  testing = false;
  error = '';
  feedback = '';
  search = '';
  environment: ConnectorEnvironment | '' = '';
  connectorFormVisible = false;
  editingConnectorId: number | null = null;
  connectorHeadersText = '';
  endpointFormVisible = false;
  editingEndpointId: number | null = null;
  endpointHeadersText = '';
  endpointParametersText = '{}';
  testingEndpoint: ExternalConnectorEndpoint | null = null;
  testParametersText = '{}';
  testBody = '';
  callResult: ConnectorCallResult | null = null;

  connectorForm: ConnectorForm = this.emptyConnectorForm();
  endpointForm: ExternalConnectorEndpointInput = this.emptyEndpointForm();
  ngOnInit(): void {
    this.loadConnectors();
  }

  private emptyConnectorForm(): ConnectorForm {
    return {
      systemName: '',
      description: '',
      kind: 'REST',
      baseUrl: '',
      environment: 'DEV',
      authType: 'NONE',
      credentials: {
        token: '',
        apiKey: '',
        headerName: 'X-API-Key',
        username: '',
        password: '',
        tokenUrl: '',
        clientId: '',
        clientSecret: '',
        scope: '',
      },
      timeoutMs: 10000,
      enabled: false,
      writeEnabled: false,
    };
  }

  private emptyEndpointForm(): ExternalConnectorEndpointInput {
    return {
      name: '',
      path: '',
      method: 'GET',
      parameters: {},
      headers: undefined,
      requestContentType: 'application/json',
      responseFormat: 'JSON',
      accessMode: 'READ',
    };
  }

  get visibleCredentialFields(): CredentialField[] {
    const fields: Record<ConnectorAuthType, CredentialField[]> = {
      NONE: [],
      BEARER: [{ key: 'token', label: 'Bearer token' }],
      API_KEY: [
        { key: 'apiKey', label: 'Clé API' },
        { key: 'headerName', label: 'Nom du header' },
      ],
      BASIC: [
        { key: 'username', label: 'Identifiant' },
        { key: 'password', label: 'Mot de passe' },
      ],
      OAUTH2_CLIENT_CREDENTIALS: [
        { key: 'tokenUrl', label: 'URL du serveur de jetons' },
        { key: 'clientId', label: 'Client ID' },
        { key: 'clientSecret', label: 'Client secret' },
        { key: 'scope', label: 'Scope (facultatif)' },
      ],
    };
    return fields[this.connectorForm.authType];
  }

  loadConnectors(selectedId?: number): void {
    this.loading = this.connectors.length === 0;
    this.error = '';
    this.service.list(this.environment, this.search).subscribe({
      next: ({ connecteurs }) => {
        this.connectors = connecteurs;
        const id = selectedId ?? this.selected?.id;
        this.selected = id ? connecteurs.find((item) => item.id === id) ?? null : null;
        this.loading = false;
        if (this.selected) this.loadHistory(this.selected.id);
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les connexions externes.');
        this.loading = false;
      },
    });
  }

  loadHistory(id: number): void {
    this.service.history(id).subscribe({
      next: ({ historique }) => this.history = historique,
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'Impossible de charger l’historique.'),
    });
  }

  selectConnector(connector: ExternalConnector): void {
    this.selected = connector;
    this.callResult = null;
    this.endpointFormVisible = false;
    this.testingEndpoint = null;
    this.loadHistory(connector.id);
  }

  newConnector(): void {
    this.error = '';
    this.feedback = '';
    this.selected = null;
    this.editingConnectorId = null;
    this.connectorForm = this.emptyConnectorForm();
    this.connectorHeadersText = '';
    this.connectorFormVisible = true;
  }

  editConnector(): void {
    if (!this.selected) return;
    this.error = '';
    this.editingConnectorId = this.selected.id;
    this.connectorHeadersText = '';
    this.connectorForm = {
      systemName: this.selected.systemName,
      description: this.selected.description,
      kind: this.selected.kind,
      baseUrl: this.selected.baseUrl,
      environment: this.selected.environment,
      authType: this.selected.authType,
      credentials: this.emptyConnectorForm().credentials,
      timeoutMs: this.selected.timeoutMs,
      enabled: this.selected.enabled,
      writeEnabled: this.selected.writeEnabled,
    };
    this.connectorFormVisible = true;
  }

  cancelConnectorForm(): void {
    this.connectorFormVisible = false;
    this.editingConnectorId = null;
  }

  saveConnector(): void {
    this.error = '';
    const headers = this.parseJsonObject(this.connectorHeadersText, 'Headers de connexion');
    if (this.error) return;
    const input: ExternalConnectorInput = { ...this.connectorForm };
    if (headers !== undefined) input.headers = headers;
    this.saving = true;
    this.error = '';
    this.feedback = '';
    const request = this.editingConnectorId
      ? this.service.update(this.editingConnectorId, input)
      : this.service.create(input);
    request.subscribe({
      next: ({ connecteur }) => {
        this.saving = false;
        this.connectorFormVisible = false;
        this.editingConnectorId = null;
        this.feedback = 'La connexion a été enregistrée. Les secrets ne sont consultables qu’au moment de leur saisie.';
        this.loadConnectors(connecteur.id);
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'L’enregistrement de la connexion a échoué.');
        this.saving = false;
      },
    });
  }

  duplicateConnector(connector: ExternalConnector): void {
    this.error = '';
    this.service.duplicate(connector.id).subscribe({
      next: ({ connecteur }) => {
        this.feedback = 'Configuration dupliquée. Le nouveau connecteur est désactivé.';
        this.loadConnectors(connecteur.id);
      },
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'La duplication a échoué.'),
    });
  }

  deleteConnector(): void {
    if (!this.selected || !window.confirm(`Supprimer la connexion « ${this.selected.systemName} » et tous ses endpoints ?`)) return;
    const id = this.selected.id;
    this.service.delete(id).subscribe({
      next: () => {
        this.selected = null;
        this.history = [];
        this.feedback = 'La connexion et ses endpoints ont été supprimés.';
        this.loadConnectors();
      },
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'La suppression a échoué.'),
    });
  }

  toggleEnabled(): void {
    if (!this.selected) return;
    this.service.setEnabled(this.selected.id, !this.selected.enabled).subscribe({
      next: ({ connecteur }) => {
        this.feedback = `La connexion est maintenant ${connecteur.enabled ? 'activée' : 'désactivée'}.`;
        this.loadConnectors(connecteur.id);
      },
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'Le changement d’état a échoué.'),
    });
  }

  testConnection(): void {
    if (!this.selected) return;
    this.testing = true;
    this.callResult = null;
    this.service.testConnection(this.selected.id).subscribe({
      next: ({ resultat }) => {
        this.callResult = resultat;
        this.testing = false;
        this.loadConnectors(this.selected?.id);
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Le test de connexion a échoué.');
        this.testing = false;
      },
    });
  }

  newEndpoint(): void {
    this.error = '';
    this.editingEndpointId = null;
    this.endpointForm = this.emptyEndpointForm();
    if (this.selected?.kind === 'SOAP') this.endpointForm.requestContentType = 'text/xml; charset=utf-8';
    this.endpointHeadersText = '';
    this.endpointParametersText = '{}';
    this.endpointFormVisible = true;
  }

  editEndpoint(endpoint: ExternalConnectorEndpoint): void {
    this.error = '';
    this.editingEndpointId = endpoint.id;
    this.endpointForm = {
      name: endpoint.name,
      path: endpoint.path,
      method: endpoint.method,
      parameters: endpoint.parameters,
      requestContentType: endpoint.requestContentType,
      responseFormat: endpoint.responseFormat,
      accessMode: endpoint.accessMode,
    };
    this.endpointHeadersText = '';
    this.endpointParametersText = JSON.stringify(endpoint.parameters, null, 2);
    this.endpointFormVisible = true;
  }

  cancelEndpointForm(): void {
    this.endpointFormVisible = false;
    this.editingEndpointId = null;
  }

  methodChanged(method: ConnectorHttpMethod): void {
    this.endpointForm.accessMode = method === 'GET' ? 'READ' : 'WRITE';
  }

  saveEndpoint(): void {
    if (!this.selected) return;
    this.error = '';
    const parameters = this.parseJsonObject(this.endpointParametersText, 'Paramètres endpoint');
    const headers = this.parseJsonObject(this.endpointHeadersText, 'Headers endpoint');
    if (this.error) return;
    this.endpointForm.parameters = parameters ?? {};
    if (headers !== undefined) this.endpointForm.headers = headers;
    else delete this.endpointForm.headers;
    this.saving = true;
    this.error = '';
    const connectorId = this.selected.id;
    const request = this.editingEndpointId
      ? this.service.updateEndpoint(connectorId, this.editingEndpointId, this.endpointForm)
      : this.service.createEndpoint(connectorId, this.endpointForm);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.endpointFormVisible = false;
        this.editingEndpointId = null;
        this.feedback = 'L’endpoint a été enregistré.';
        this.loadConnectors(connectorId);
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'L’enregistrement de l’endpoint a échoué.');
        this.saving = false;
      },
    });
  }

  deleteEndpoint(endpoint: ExternalConnectorEndpoint): void {
    if (!this.selected || !window.confirm(`Supprimer l’endpoint « ${endpoint.name} » ?`)) return;
    const connectorId = this.selected.id;
    this.service.deleteEndpoint(connectorId, endpoint.id).subscribe({
      next: () => {
        this.feedback = 'L’endpoint a été supprimé.';
        this.loadConnectors(connectorId);
      },
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'La suppression de l’endpoint a échoué.'),
    });
  }

  testEndpoint(endpoint: ExternalConnectorEndpoint): void {
    this.testingEndpoint = endpoint;
    this.callResult = null;
    this.testBody = '';
    this.testParametersText = '{}';
  }

  runEndpointTest(endpoint: ExternalConnectorEndpoint): void {
    if (!this.selected) return;
    this.error = '';
    const parameters = this.parseJsonObject(this.testParametersText, 'Paramètres de test');
    if (this.error) return;
    this.testing = true;
    this.callResult = null;
    this.service.testEndpoint(this.selected.id, endpoint.id, {
      parameters: parameters ?? {},
      body: this.testBody,
    }).subscribe({
      next: ({ resultat }) => {
        this.callResult = resultat;
        this.testing = false;
        this.loadConnectors(this.selected?.id);
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'L’appel de test a échoué.');
        this.testing = false;
      },
    });
  }

  private parseJsonObject(text: string, label: string): Record<string, string> | undefined {
    if (!text.trim()) return undefined;
    try {
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
      const entries = Object.entries(parsed as Record<string, unknown>);
      if (entries.some(([, value]) => typeof value !== 'string')) throw new Error();
      return Object.fromEntries(entries) as Record<string, string>;
    } catch {
      this.error = `${label} : saisissez un objet JSON valide contenant des valeurs texte.`;
      return undefined;
    }
  }

  secretField(key: string): boolean {
    return ['token', 'apiKey', 'password', 'clientSecret'].includes(key);
  }

  connectorStatus(connector: ExternalConnector): string {
    if (!connector.enabled) return 'Désactivée';
    if (connector.status === 'AVAILABLE') return 'Disponible';
    if (connector.status === 'UNAVAILABLE') return 'Indisponible';
    return 'À tester';
  }

  authLabel(authType: ConnectorAuthType): string {
    const labels: Record<ConnectorAuthType, string> = {
      NONE: 'Aucune',
      BEARER: 'Bearer',
      API_KEY: 'Clé API',
      BASIC: 'Basic',
      OAUTH2_CLIENT_CREDENTIALS: 'OAuth2',
    };
    return labels[authType];
  }
}
