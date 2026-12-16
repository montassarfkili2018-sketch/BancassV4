import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { ClientRecord, Encaissement, HistoriqueOperation, RefLocalite, RefProfession, RefTypeRue, Societe } from '@shared/bancassurance';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { StandardPage } from '../../core/services/client.service';
import { PaginationComponent } from '../../shared/pagination.component';

type ConsultationSection = 'clients' | 'reglements' | 'historique';

/** Profils legacy autorisés à filtrer par société (cf. ConsultationClient.xhtml). */
const SOCIETE_FILTER_PROFILES = ['IST', 'AST', 'TDST', 'VST', 'ASI', 'HST', 'HQST', 'MSTA', 'PSTA'];

@Component({
  selector: 'app-consultation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginationComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div><div class="module-kicker">Consultation &amp; suivi</div><h1>{{ heading }}</h1><p>{{ subheading }}</p></div>
      </header>
      <nav class="module-tabs" aria-label="Consultation">
        @if (auth.hasPermission('CONSULTATION_CONTRATS')) { <a routerLink="/consultation/contrats">Recherche de contrats</a> }
        @if (auth.hasPermission('CONSULTATION_REGLEMENTS')) { <a routerLink="/consultation/reglements" routerLinkActive="active">Règlements</a> }
        @if (auth.hasPermission('CONSULTATION_HISTORIQUE')) { <a routerLink="/consultation/historique" routerLinkActive="active">Historique</a> }
        @if (auth.hasPermission('CONSULTATION_CONTRATS')) { <a routerLink="/consultation/clients" routerLinkActive="active">Clients &amp; référentiels</a> }
      </nav>
      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }
      @if (feedback) { <div class="notice success" role="status">{{ feedback }}</div> }

      @if (section === 'clients' && auth.hasPermission('SOUSCRIPTION_CREATE')) {
        <section class="module-card">
          <h2>Créer une fiche client</h2>
          <form class="form-grid" (ngSubmit)="createClient()" #clientForm="ngForm">
            <label class="field">Type de pièce
              <select [(ngModel)]="client.typePieceIdentite" name="typePiece" required>
                <option value="CIN">CIN</option><option value="PASSEPORT">Passeport</option><option value="RC">Registre de commerce</option>
              </select>
            </label>
            <label class="field">N° de pièce
              <input [(ngModel)]="client.numeroPieceIdentite" name="numeroPiece" required minlength="4" maxlength="30">
            </label>
            <label class="field">Nom complet / raison sociale
              <input [(ngModel)]="client.nomComplet" name="nomComplet" required minlength="3" maxlength="150">
            </label>
            <label class="field">Téléphone
              <input [(ngModel)]="client.telephone" name="telephone" required maxlength="30">
            </label>
            <label class="field">E-mail (facultatif)
              <input [(ngModel)]="client.email" name="email" type="email">
            </label>
            <label class="field">Profession
              <select [(ngModel)]="client.professionCode" name="professionCode">
                <option value="">Non renseignée</option>
                @for (profession of professions; track profession.code) { <option [value]="profession.code">{{ profession.libelle }}</option> }
              </select>
            </label>
            <label class="field">Type de rue
              <select [(ngModel)]="client.typeRueCode" name="typeRueCode">
                <option value="">Non renseigné</option>
                @for (street of streetTypes; track street.code) { <option [value]="street.code">{{ street.libelle }}</option> }
              </select>
            </label>
            <label class="field">Adresse
              <input [(ngModel)]="client.adresseLigne" name="adresseLigne" maxlength="200">
            </label>
            <label class="field">Code postal (5 chiffres)
              <input [(ngModel)]="client.codePostal" name="codePostal" inputmode="numeric" pattern="[0-9]{5}" maxlength="5">
            </label>
            <label class="field">Ville
              <input [(ngModel)]="client.ville" name="ville" required maxlength="100" list="localites-list">
              <datalist id="localites-list">@for (locality of localites; track locality.id) { <option [value]="locality.ville">{{ locality.codePostal }} · {{ locality.region }}</option> }</datalist>
            </label>
            <div class="form-actions"><button class="module-button" type="submit" [disabled]="clientForm.invalid || saving">{{ saving ? 'Enregistrement…' : 'Créer la fiche client' }}</button></div>
          </form>
        </section>
      }

      <section class="module-card">
        @if (section === 'clients') {
          <h2>Critères de recherche</h2>
          <p class="card-hint">Les critères filtrent directement le tableau</p>
          @if (showSocieteFilter) {
            <div class="search-grid">
              <label class="field">Société
                <select [(ngModel)]="societeFilter" (ngModelChange)="onSocieteChange()" [disabled]="societesLoading">
                  <option value="">Choisir une société..</option>
                  @for (societe of societes; track societe.id) { <option [value]="societe.id">{{ societe.raisonSociale }}</option> }
                </select>
              </label>
            </div>
            @if (!societesLoading && !societes.length) {
              <p class="card-hint">La liste des sociétés n'est pas disponible pour votre profil.</p>
            }
          }
          <div class="search-grid">
            <label class="field">Identifiant
              <input [(ngModel)]="filterIdentifiant" (ngModelChange)="applyClientFilters()" placeholder="Numéro CIN">
            </label>
            <label class="field">N° compte
              <input [(ngModel)]="filterCompte" (ngModelChange)="applyClientFilters()" placeholder="Numéro de compte">
            </label>
            <label class="field">Nom
              <input [(ngModel)]="filterNom" (ngModelChange)="applyClientFilters()" placeholder="Nom">
            </label>
            <label class="field">Prénom
              <input [(ngModel)]="filterPrenom" (ngModelChange)="applyClientFilters()" placeholder="Prénom">
            </label>
            <label class="field">Date de naissance
              <input [(ngModel)]="filterDateNaiss" type="date" (ngModelChange)="applyClientFilters()">
            </label>
            <label class="field">Date de création
              <input [(ngModel)]="filterDateCreation" type="date" (ngModelChange)="applyClientFilters()">
            </label>
          </div>
        }
        <div class="module-toolbar">
          @if (section === 'clients') {
            <span class="card-hint">Filtres appliqués à la page affichée — le périmètre reste celui de votre agence.</span>
          } @else if (section === 'reglements') {
            <select [(ngModel)]="operationFilter" (ngModelChange)="page = 1"><option value="">Toutes les opérations</option><option value="ENCAISSEMENT_TERME">Encaissement terme</option><option value="VERSEMENT_LIBRE">Versement libre</option><option value="REMBOURSEMENT_ANNULATION">Remboursement annulation</option></select>
            <input [(ngModel)]="search" (ngModelChange)="page = 1" placeholder="Police, client ou référence">
          } @else {
            <input [(ngModel)]="moduleFilter" (ngModelChange)="page = 1" placeholder="Filtrer par module">
            <input [(ngModel)]="search" (ngModelChange)="page = 1" placeholder="Utilisateur, action ou détail">
          }
          <button class="module-button secondary" type="button" (click)="searchData()" [disabled]="loading">Rechercher</button>
          @if (section === 'reglements' && reglementsTotal) { <button class="module-button secondary" type="button" (click)="exportReglements()">Exporter CSV</button> }
        </div>
        @if (loading) {
          <div class="empty-state">Chargement des données…</div>
        } @else if (section === 'clients') {
          @if (!pageClients.length) { <div class="empty-state">Aucun client ne correspond à votre recherche</div> } @else {
            <div class="table-wrap"><table class="data-table">
              <thead><tr>
                <th class="toggler-col"><span class="sr-only">Détail</span></th>
                <th>Identifiant</th><th>N° compte</th><th>Date de naissance</th><th>Nom</th><th>Prénom</th><th>Date création</th>
              </tr></thead>
              <tbody>@for (item of pageClients; track item.id; let rowIndex = $index) {
                <tr (click)="selectClient(item)" class="clickable-row" [class.alt-row]="rowIndex % 2 === 1">
                  <td class="toggler-col"><button type="button" class="row-toggler" [attr.aria-expanded]="isExpanded(item)" [attr.aria-label]="isExpanded(item) ? 'Masquer le détail' : 'Afficher le détail'">{{ isExpanded(item) ? '▾' : '▸' }}</button></td>
                  <td><strong>{{ item.numeroPieceIdentite }}</strong></td>
                  <td>{{ item.ncompte || '—' }}</td>
                  <td>{{ item.datNaiss || '—' }}</td>
                  <td>{{ nomOf(item) }}</td>
                  <td>{{ prenomOf(item) }}</td>
                  <td>{{ (item.datCreation || item.createdAt) | date:'yyyy-MM-dd' }}</td>
                </tr>
                @if (isExpanded(item)) {
                  <tr class="detail-row"><td colspan="7">
                    <div class="client-detail-wrap">
                      <div class="client-detail-title">Client {{ nomOf(item) }} {{ prenomOf(item) }}</div>
                      <div class="client-detail-grid">
                        <div class="detail-box">
                          <div class="detail-box-title">Identité</div>
                          <div class="detail-kv"><span>Type document</span><b>{{ item.typePieceIdentite }}</b></div>
                          <div class="detail-kv"><span>Identifiant</span><b>{{ item.numeroPieceIdentite }}</b></div>
                          <div class="detail-kv"><span>Nom</span><b>{{ nomOf(item) }}</b></div>
                          <div class="detail-kv"><span>Prénom</span><b>{{ prenomOf(item) }}</b></div>
                          <div class="detail-kv"><span>Date de naissance</span><b>{{ item.datNaiss || '—' }}</b></div>
                          <div class="detail-kv"><span>Date de création</span><b>{{ (item.datCreation || item.createdAt) | date:'yyyy-MM-dd' }}</b></div>
                        </div>
                        <div class="detail-box">
                          <div class="detail-box-title">Coordonnées</div>
                          <div class="detail-kv"><span>N° compte</span><b>{{ item.ncompte || '—' }}</b></div>
                          <div class="detail-kv"><span>Profession</span><b>{{ professionLibelle(item) || '—' }}</b></div>
                          <div class="detail-kv"><span>Téléphone</span><b>{{ item.telephone || '—' }}</b></div>
                          <div class="detail-kv"><span>E-mail</span><b>{{ item.email || '—' }}</b></div>
                        </div>
                        <div class="detail-box">
                          <div class="detail-box-title">Adresse</div>
                          <div class="detail-kv"><span>N° adresse</span><b>{{ item.numAdr || '—' }}</b></div>
                          <div class="detail-kv"><span>Type de voie</span><b>{{ typeVoieLibelle(item) || '—' }}</b></div>
                          <div class="detail-kv"><span>Adresse</span><b>{{ item.adresseLigne || '—' }}</b></div>
                          <div class="detail-kv"><span>Code postal</span><b>{{ item.codePostal || '—' }}</b></div>
                          <div class="detail-kv"><span>Localité</span><b>{{ item.ville || '—' }}</b></div>
                          <div class="detail-kv"><span>Gouvernorat</span><b>{{ item.gouver || regionOf(item) || '—' }}</b></div>
                        </div>
                      </div>
                    </div>
                  </td></tr>
                }
              }</tbody>
            </table></div>
            <app-pagination [totalItems]="clientsTotal" [page]="page" [pageSize]="pageSize" [pageSizeOptions]="pageSizeOptions" (pageChange)="changePage($event)" (pageSizeChange)="changePageSize($event)" />
          }
        } @else if (section === 'reglements') {
          @if (!reglements.length) { <div class="empty-state">Aucun règlement trouvé.</div> } @else {
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Quittance</th><th>Police / client</th><th>Opération</th><th>Mode</th><th>Montant</th><th>Date valeur</th><th>Référence</th></tr></thead>
              <tbody>@for (item of pageReglements; track item.id) {
                <tr><td><strong>{{ item.numeroQuittance }}</strong></td><td>{{ item.numeroPolice }}<br>{{ item.souscripteurNom }}</td><td>{{ operationLabel(item.typeOperation) }}</td><td>{{ paymentLabel(item.modePaiement) }}</td><td>{{ item.montant | number:'1.3-3' }} TND</td><td>{{ item.dateValeur | date:'mediumDate' }}</td><td>{{ item.referenceBancaire }}</td></tr>
              }</tbody>
            </table></div>
            <app-pagination [totalItems]="reglementsTotal" [page]="page" [pageSize]="pageSize" (pageChange)="changePage($event)" (pageSizeChange)="changePageSize($event)" />
          }
        } @else {
          @if (!historique.length) { <div class="empty-state">Aucune opération trouvée.</div> } @else {
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Utilisateur</th><th>Module / action</th><th>Entité</th><th>Détails</th></tr></thead>
              <tbody>@for (item of pageHistorique; track item.id) {
                <tr [class]="historiqueRowClass(item)">
                  <td>{{ formatDateAction(item.horodatage) }}</td>
                  <td><strong>{{ item.utilisateurNom }}</strong><br><small>{{ item.profilCode }} · {{ item.agenceLibelle }}</small></td>
                  <td>{{ item.module }}<br><span class="status-pill">{{ actionLibelle(item.action) }}</span></td>
                  <td>{{ item.entiteType }}<br>{{ item.entiteRef }}</td>
                  <td>{{ item.details }}</td>
                </tr>
              }</tbody>
            </table></div>
            <app-pagination [totalItems]="historiqueTotal" [page]="page" [pageSize]="pageSize" (pageChange)="changePage($event)" (pageSizeChange)="changePageSize($event)" />
          }
        }
      </section>
    </section>
  `,
  styles: [`
    .module-toolbar select { width: auto; min-width: 220px; }
    .data-table small { color: #909b91; font-size: 9px; }
    @media (max-width: 650px) { .module-toolbar select { flex: 1; } }
    .card-hint { color: #6b776d; font-size: 12px; margin: 2px 0 10px; }
    .search-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 14px; }
    .search-grid .field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
    .search-grid .field input, .search-grid .field select { padding: 7px 10px; border: 1px solid #cfd8cf; border-radius: 6px; font: inherit; }
    .data-table th.toggler-col, .data-table td.toggler-col { width: 46px; text-align: center; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .clickable-row { cursor: pointer; }
    .data-table tr.alt-row td { background: #f3f7f2; }
    .row-toggler { background: none; border: none; cursor: pointer; font-size: 13px; color: #4c5a4e; padding: 2px 6px; }
    .row-toggler:hover { color: #1d5c38; }
    .detail-row td { background: #fbfcfb; padding: 14px 18px; }
    .client-detail-wrap { border: 1px solid #dfe8df; border-radius: 8px; padding: 14px 16px; background: #fff; }
    .client-detail-title { font-weight: 700; margin-bottom: 12px; color: #243528; }
    .client-detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .detail-box { border: 1px solid #e3ebe3; border-radius: 8px; padding: 12px 14px; background: #fcfdfc; }
    .detail-box-title { font-weight: 700; text-transform: uppercase; letter-spacing: .04em; font-size: 11px; color: #1d5c38; margin-bottom: 10px; }
    .detail-kv { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid #eef2ee; font-size: 13px; }
    .detail-kv span { color: #6b776d; }
    .detail-kv b { text-align: right; color: #243528; overflow-wrap: anywhere; }

    /* =========================================================
       HISTORIQUE DES DÉCISIONS — Fidélité css_ajouts_historique.css
       ========================================================= */
    .data-table tr.dc-histo-ok { border-left: 4px solid #1e7a3c; }
    .data-table tr.dc-histo-ko { border-left: 4px solid #b33a32; }
    .data-table tr.dc-histo-neutre { border-left: 4px solid #9a6400; }

    .data-table tr.dc-histo-ok td:first-child,
    .data-table tr.dc-histo-ko td:first-child,
    .data-table tr.dc-histo-neutre td:first-child { border-left: none; }

    .status-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
    .dc-histo-ok .status-pill { background: #e8f5eb; color: #146c35; }
    .dc-histo-ko .status-pill { background: #fdeaea; color: #b33a32; }
    .dc-histo-neutre .status-pill { background: #fff3e0; color: #9a6400; }
  `],
})
export class ConsultationComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);

  section: ConsultationSection = 'clients';
  clients: ClientRecord[] = [];
  reglements: Encaissement[] = [];
  historique: HistoriqueOperation[] = [];
  professions: RefProfession[] = [];
  streetTypes: RefTypeRue[] = [];
  localites: RefLocalite[] = [];
  loading = true;
  saving = false;
  error = '';
  feedback = '';
  search = '';
  operationFilter = '';
  moduleFilter = '';
  page = 1;
  pageSize = 10;
  clientsTotal = 0;
  reglementsTotal = 0;
  historiqueTotal = 0;
  client = this.emptyClient();
  selectedClient: ClientRecord | null = null;

  // --- Filtre société (legacy : profils IST/AST/TDST/VST/ASI/HST/HQST/MSTA/PSTA) ---
  societes: Societe[] = [];
  societeFilter = '';
  societesLoading = false;

  // --- Filtres par colonne (legacy : filterTable JS sur le tableau) ---
  filterIdentifiant = '';
  filterCompte = '';
  filterNom = '';
  filterPrenom = '';
  filterDateNaiss = '';
  filterDateCreation = '';

  readonly pageSizeOptions = [10, 20, 30, 40, 50];

  get pageClients(): ClientRecord[] {
    // Filtrage local par colonne (fidélité legacy JSF) sur la page servie par
    // l'API : ncompte / dates ne sont pas exposés côté serveur.
    let rows = this.clients;
    const compte = this.filterCompte.trim().toLowerCase();
    if (compte) rows = rows.filter((c) => (c.ncompte ?? '').toLowerCase().includes(compte));
    const nom = this.filterNom.trim().toLowerCase();
    if (nom && !this.search.trim()) rows = rows.filter((c) => this.nomOf(c).toLowerCase().includes(nom));
    const prenom = this.filterPrenom.trim().toLowerCase();
    if (prenom && !this.search.trim()) rows = rows.filter((c) => this.prenomOf(c).toLowerCase().includes(prenom));
    const identifiant = this.filterIdentifiant.trim().toLowerCase();
    if (identifiant && !this.search.trim()) rows = rows.filter((c) => (c.numeroPieceIdentite ?? '').toLowerCase().includes(identifiant));
    if (this.filterDateNaiss) rows = rows.filter((c) => (c.datNaiss ?? '').slice(0, 10) === this.filterDateNaiss);
    if (this.filterDateCreation) rows = rows.filter((c) => {
      const value = (c.datCreation || c.createdAt || '').slice(0, 10);
      return value === this.filterDateCreation;
    });
    return rows;
  }
  get pageReglements(): Encaissement[] { return this.reglements; }
  get pageHistorique(): HistoriqueOperation[] { return this.historique; }

  get showSocieteFilter(): boolean {
    const profilCode = this.auth.currentUser()?.profilCode ?? '';
    return SOCIETE_FILTER_PROFILES.includes(profilCode);
  }

  get heading(): string {
    if (this.section === 'reglements') return 'Situation des règlements';
    if (this.section === 'historique') return 'Historique des opérations';
    return 'Consultation des clients';
  }

  get subheading(): string {
    if (this.section === 'reglements') return 'Consultez les encaissements enregistrés et exportez la situation.';
    if (this.section === 'historique') return 'Retrouvez les opérations tracées par utilisateur et par module.';
    return 'Recherchez et consultez les fiches clients';
  }

  ngOnInit(): void {
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
      const section = data['section'];
      if (section === 'reglements' || section === 'historique' || section === 'clients') {
        this.section = section;
        this.page = 1;
        this.search = '';
        this.selectedClient = null;
        this.clearClientFilters();
        this.loadData();
        if (section === 'clients') this.loadSocietes();
      }
    });
  }

  private clearClientFilters(): void {
    this.filterIdentifiant = '';
    this.filterCompte = '';
    this.filterNom = '';
    this.filterPrenom = '';
    this.filterDateNaiss = '';
    this.filterDateCreation = '';
  }

  private loadSocietes(): void {
    if (!this.showSocieteFilter || this.societesLoading || this.societes.length) return;
    this.societesLoading = true;
    this.http.get<{ societes: Societe[] }>('/api/v1/admin/overview').subscribe({
      next: (response) => {
        this.societes = response.societes ?? [];
        this.societesLoading = false;
      },
      error: () => {
        // Endpoint réservé aux profils ADMIN (403 pour IST etc.) : la liste reste
        // vide et le sélecteur affiche un message — aucun blocage de la recherche.
        this.societes = [];
        this.societesLoading = false;
      },
    });
  }

  onSocieteChange(): void {
    this.page = 1;
    this.selectedClient = null;
    // Note : l'API /api/v1/clients n'accepte pas encore societeId (schéma Zod
    // pagination/listQuery) — le filtre est transmis mais ignoré côté serveur
    // jusqu'à évolution backend. Le périmètre agence reste appliqué.
    this.loadData();
  }

  applyClientFilters(): void {
    this.selectedClient = null;
    const q = this.clientSearchTerm();
    if (q !== this.search) {
      this.search = q;
      this.page = 1;
      this.loadData();
    }
  }

  private clientSearchTerm(): string {
    return this.filterIdentifiant.trim() || this.filterNom.trim() || this.filterPrenom.trim();
  }

  selectClient(client: ClientRecord): void {
    this.selectedClient = this.selectedClient?.id === client.id ? null : client;
  }

  isExpanded(client: ClientRecord): boolean {
    return this.selectedClient?.id === client.id;
  }

  nomOf(client: ClientRecord): string {
    if (client.nomClient?.trim()) return client.nomClient.trim();
    const parts = this.splitNomComplet(client.nomComplet);
    return parts.nom;
  }

  prenomOf(client: ClientRecord): string {
    if (client.prenomClient?.trim()) return client.prenomClient.trim();
    const parts = this.splitNomComplet(client.nomComplet);
    return parts.prenom;
  }

  private splitNomComplet(nomComplet: string): { nom: string; prenom: string } {
    const tokens = (nomComplet ?? '').trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return { nom: '', prenom: '' };
    if (tokens.length === 1) return { nom: '', prenom: tokens[0] };
    return { prenom: tokens[0], nom: tokens.slice(1).join(' ') };
  }

  professionLibelle(client: ClientRecord): string {
    if (client.profession?.libelleProfession?.trim()) return client.profession.libelleProfession.trim();
    const found = this.professions.find((p) => p.code === client.professionCode);
    return found?.libelle ?? client.professionCode ?? '';
  }

  typeVoieLibelle(client: ClientRecord): string {
    if (client.typeVoie?.libelle?.trim()) return client.typeVoie.libelle.trim();
    const found = this.streetTypes.find((t) => t.code === client.typeRueCode);
    return found?.libelle ?? client.typeRueCode ?? '';
  }

  regionOf(client: ClientRecord): string {
    const codePostal = (client.codePostal ?? '').trim();
    if (!codePostal) return '';
    const found = this.localites.find((l) => l.codePostal === codePostal && l.ville === (client.ville ?? '').trim());
    return found?.region ?? '';
  }

  loadData(): void {
    this.loading = true;
    this.error = '';
    let params = new HttpParams()
      .set('page', this.page)
      .set('size', this.pageSize);
    if (this.section === 'clients' && this.search.trim()) params = params.set('q', this.search.trim());
    if (this.section === 'clients' && this.societeFilter) params = params.set('societeId', this.societeFilter);
    if (this.section === 'reglements' && this.operationFilter) params = params.set('typeOperation', this.operationFilter);
    if (this.section === 'historique' && this.moduleFilter.trim()) params = params.set('module', this.moduleFilter.trim());
    if (this.section !== 'clients' && this.search.trim()) params = params.set('q', this.search.trim());

    if (this.section === 'clients') {
      this.http.get<StandardPage<ClientRecord>>('/api/v1/clients', { params }).subscribe({
        next: (response) => {
          this.clients = response.items;
          this.clientsTotal = response.totalItems;
          this.loading = false;
        },
        error: (error: unknown) => this.failLoad(error),
      });
      this.http.get<{ professions: RefProfession[]; typesRue: RefTypeRue[]; localites: RefLocalite[] }>('/api/v1/referentiels').subscribe({
        next: (response) => {
          this.professions = response.professions;
          this.streetTypes = response.typesRue;
          this.localites = response.localites;
        },
        error: (error: unknown) => {
          if (!this.error) this.error = getApiErrorMessage(error, 'Impossible de charger les référentiels.');
        },
      });
    } else if (this.section === 'reglements') {
      this.http.get<StandardPage<Encaissement>>('/api/v1/consultation/reglements', { params }).subscribe({
        next: (response) => {
          this.reglements = response.items;
          this.reglementsTotal = response.totalItems;
          this.loading = false;
        },
        error: (error: unknown) => this.failLoad(error),
      });
    } else {
      this.http.get<StandardPage<HistoriqueOperation>>('/api/v1/consultation/historique', { params }).subscribe({
        next: (response) => {
          this.historique = response.items;
          this.historiqueTotal = response.totalItems;
          this.loading = false;
        },
        error: (error: unknown) => this.failLoad(error),
      });
    }
  }

  searchData(): void {
    this.page = 1;
    this.loadData();
  }

  changePage(page: number): void {
    this.page = page;
    this.loadData();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadData();
  }

  createClient(): void {
    this.saving = true;
    this.error = '';
    this.feedback = '';
    this.http.post<ClientRecord>('/api/v1/clients', this.client).subscribe({
      next: (response) => {
        this.feedback = `La fiche de ${response.nomComplet} a été créée.`;
        this.client = this.emptyClient();
        this.saving = false;
        this.page = 1;
        this.loadData();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La création du client a échoué.');
        this.saving = false;
      },
    });
  }

  async exportReglements(): Promise<void> {
    this.error = '';
    const makeParams = (page: number) => {
      let params = new HttpParams().set('page', page).set('size', 100);
      if (this.operationFilter) params = params.set('typeOperation', this.operationFilter);
      if (this.search.trim()) params = params.set('q', this.search.trim());
      return params;
    };
    try {
      const firstPage = await firstValueFrom(
        this.http.get<StandardPage<Encaissement>>(
          '/api/v1/consultation/reglements',
          { params: makeParams(1) },
        ),
      );
      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.ceil(Math.max(0, firstPage.totalItems - firstPage.items.length) / 100) },
          (_, index) => firstValueFrom(
            this.http.get<StandardPage<Encaissement>>(
              '/api/v1/consultation/reglements',
              { params: makeParams(index + 2) },
            ),
          ),
        ),
      );
      this.downloadReglementsCsv([firstPage, ...remainingPages].flatMap((response) => response.items));
    } catch (error: unknown) {
      this.error = getApiErrorMessage(error, 'Impossible d’exporter les règlements.');
    }
  }

  private downloadReglementsCsv(reglements: Encaissement[]): void {
    const header = ['Quittance', 'Police', 'Souscripteur', 'Opération', 'Mode', 'Montant_TND', 'Date_Valeur', 'Référence'];
    const rows = reglements.map((item) => [
      item.numeroQuittance,
      item.numeroPolice ?? '',
      item.souscripteurNom ?? '',
      item.typeOperation,
      item.modePaiement,
      item.montant.toFixed(3),
      item.dateValeur,
      item.referenceBancaire,
    ].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'reglements-bancassurance.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  operationLabel(value: string): string {
    return value.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
  }

  paymentLabel(value: string): string {
    return value.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
  }

  /** Mappe action legacy → libellé affiché (fidélité historiqueDecisions.xhtml : actionLibelle). */
  actionLibelle(action: string): string {
    const map: Record<string, string> = {
      'VALIDEE': 'Validée',
      'A_COMPLETER': 'À compléter',
      'REFUSEE': 'Refusée',
      'ANNULEE': 'Annulée',
      'EN_COURS': 'En cours',
      'CREATION': 'Création',
      'MODIFICATION': 'Modification',
      'SUPPRESSION': 'Suppression'
    };
    return map[action] ?? action;
  }

  /** Formate la date en DD/MM/YYYY HH:mm (fidélité f:convertDateTime pattern="dd/MM/yyyy HH:mm"). */
  formatDateAction(horodatage: string): string {
    if (!horodatage) return '—';
    const d = new Date(horodatage);
    if (isNaN(d.getTime())) return horodatage; // fallback si format inattendu
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  /** Retourne la classe CSS pour la ligne (fidélité dc-histo-ok/ko/neutre). */
  historiqueRowClass(item: HistoriqueOperation): string {
    const action = item.action ?? '';
    if (action === 'VALIDEE') return 'dc-histo-ok';
    if (action === 'A_COMPLETER') return 'dc-histo-ko';
    return 'dc-histo-neutre';
  }

  private failLoad(error: unknown): void {
    this.error = getApiErrorMessage(error, 'Impossible de charger les données.');
    if (this.section === 'clients') {
      this.clients = [];
      this.clientsTotal = 0;
    } else if (this.section === 'reglements') {
      this.reglements = [];
      this.reglementsTotal = 0;
    } else {
      this.historique = [];
      this.historiqueTotal = 0;
    }
    this.loading = false;
  }

  private emptyClient(): Omit<ClientRecord, 'id' | 'agenceId' | 'societeId' | 'createdAt'> {
    return {
      typePieceIdentite: 'CIN',
      numeroPieceIdentite: '',
      nomComplet: '',
      telephone: '',
      email: '',
      professionCode: '',
      typeRueCode: '',
      adresseLigne: '',
      codePostal: '',
      ville: '',
    };
  }
}
