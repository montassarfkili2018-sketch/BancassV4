import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContratDto, ContratService } from '../../core/services/contrat.service';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { PaginationComponent } from '../../shared/pagination.component';

/**
 * Écran 3 — « Gestion des Contrats » (legacy webapp/sec/Contrat.xhtml).
 * Frontend-only : liste via /api/v1/consultation/contrats (paginée),
 * création via POST /api/v1/contrats/projet, annulation via /:id/annuler.
 * Gaps backend documentés : pas de PUT/DELETE contrat, pas de persistance
 * garanties, champs legacy (agelimit, txCom, typeTx, tauxPrime…) en `details`.
 */
@Component({
  selector: 'app-gestion-contrats',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <span class="module-kicker">Contrats</span>
          <h1>Gestion des Contrats</h1>
          <p>Liste des Contrats</p>
        </div>
      </header>

      @if (error) {
        <div class="notice error" role="alert">{{ error }}</div>
      }
      @if (success) {
        <div class="notice ok" role="status">{{ success }}</div>
      }

      <section class="results-card">
        <div class="results-heading">
          <div>
            <span class="module-kicker">LISTE</span>
            <h2>Liste des Contrats</h2>
          </div>
          <span class="result-count">{{ contrats.length }} contrat(s)</span>
        </div>

        <div class="col-filters">
          <label class="filter-field">
            <span>Numero de Police</span>
            <input [(ngModel)]="filterPolice" name="filterPolice" placeholder="Filtrer…" (ngModelChange)="onFilterChange()" />
          </label>
          <label class="filter-field">
            <span>Libellé</span>
            <input [(ngModel)]="filterLibelle" name="filterLibelle" placeholder="Filtrer…" (ngModelChange)="onFilterChange()" />
          </label>
        </div>

        @if (loading) {
          <div class="empty-state">Chargement…</div>
        } @else if (!contrats.length) {
          <div class="empty-state">Aucun contrat</div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Numero de Police</th>
                  <th>Date debut</th>
                  <th>Date fin</th>
                  <th>Etat Police</th>
                  <th>age limite</th>
                  <th>Tx commission</th>
                  <th>Libellé</th>
                </tr>
              </thead>
              <tbody>
                @for (contrat of contrats; track contrat.id) {
                  <tr
                    class="contract-row"
                    tabindex="0"
                    [class.selected]="selected?.id === contrat.id"
                    (click)="select(contrat)"
                    (keydown.enter)="select(contrat)"
                  >
                    <td class="et-strong">{{ contrat.numeroPolice }}</td>
                    <td>{{ contrat.dateEffet | date:'dd/MM/yyyy' }}</td>
                    <td>{{ contrat.dateEcheance | date:'dd/MM/yyyy' }}</td>
                    <td>
                      <span class="et-badge" [class]="getEtatClass(contrat.statut)">
                        {{ getEtatLabel(contrat.statut) }}
                      </span>
                    </td>
                    <td>{{ detail(contrat, 'agelimit') }}</td>
                    <td>{{ detail(contrat, 'txCom') }}</td>
                    <td>{{ contrat.produitLibelle || getProductLabel(contrat.produitCode) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalItems]="totalItems"
            [page]="page"
            [pageSize]="pageSize"
            [pageSizeOptions]="pageSizeOptions"
            (pageChange)="goToPage($event)"
            (pageSizeChange)="changePageSize($event)"
          />
        }

        <div class="footer-actions">
          <button class="module-button" type="button" (click)="openCreate()">＋ Ajouter</button>
          <button class="module-button secondary" type="button" [disabled]="!selected" (click)="openView()">👁 Voir</button>
          <button class="module-button secondary" type="button" [disabled]="!selected" (click)="openEdit()">✎ Modifier</button>
          <button class="module-button danger" type="button" [disabled]="!selected" (click)="openDelete()">🗑 Supprimer</button>
          <button class="module-button secondary" type="button" [disabled]="!selected" (click)="openGaranties()">＋ Garantie</button>
        </div>
      </section>

      <!-- ═══ Dialog Ajouter ═══ -->
      @if (dialog === 'create') {
        <div class="dialog-backdrop" (click)="closeDialog()">
          <div class="dialog" role="dialog" aria-label="Ajouter un Contrat" (click)="$event.stopPropagation()">
            <h3>Ajouter un Contrat</h3>
            <form (ngSubmit)="submitCreate()" class="dialog-form">
              <label><span>numero de police: *</span><input [(ngModel)]="draft.numeroPolice" name="cp" required /></label>
              <label><span>libelle:</span><input [(ngModel)]="draft.libelle" name="cl" /></label>
              <label><span>num convention:</span><input [(ngModel)]="draft.numConvention" name="cc" /></label>
              <label><span>Produit:</span>
                <select [(ngModel)]="draft.produitCode" name="cprod">
                  <option value="ASSISTANCE_VOYAGE">Assistance voyage</option>
                  <option value="INCENDIE">Incendie</option>
                  <option value="UNIVERSITY_INVESTI">UNIVERSITY INVESTI</option>
                </select>
              </label>
              <label><span>Souscripteur (nom):</span><input [(ngModel)]="draft.souscripteurNom" name="cnom" required /></label>
              <label><span>CIN:</span><input [(ngModel)]="draft.souscripteurCin" name="ccin" required /></label>
              <label><span>Téléphone:</span><input [(ngModel)]="draft.souscripteurTel" name="ctel" required /></label>
              <label><span>RIB bancaire:</span><input [(ngModel)]="draft.ribBancaire" name="crib" required /></label>
              <label><span>Date effet:</span><input [(ngModel)]="draft.dateEffet" name="cdeb" type="date" required /></label>
              <label><span>Date fin:</span><input [(ngModel)]="draft.dateEcheance" name="cfin" type="date" required /></label>
              <label><span>Capital assuré:</span><input [(ngModel)]="draft.capitalAssure" name="ccap" type="number" min="0" step="0.001" required /></label>
              <label><span>Mode Payement:</span>
                <select [(ngModel)]="draft.modePaiement" name="cmode">
                  <option value="PRELEVEMENT_COMPTE">Prélèvement compte</option>
                  <option value="VIREMENT">Virement</option>
                  <option value="CHEQUE">Chèque</option>
                  <option value="ESPECES">Espèces</option>
                </select>
              </label>
              <label><span>age limite:</span><input [(ngModel)]="draft.agelimit" name="cage" /></label>
              <label><span>Tx commission:</span><input [(ngModel)]="draft.txCom" name="ctxcom" /></label>
              <fieldset>
                <legend>Taux de prime:</legend>
                <label class="radio-line"><input type="radio" name="ctxpr" value="Unique" [(ngModel)]="draft.txpr" /> Unique</label>
                <label class="radio-line"><input type="radio" name="ctxpr" value="Variable" [(ngModel)]="draft.txpr" /> Variable</label>
              </fieldset>
              <fieldset>
                <legend>Taux de prime:</legend>
                <label class="radio-line"><input type="radio" name="ctypeTx" value="Global" [(ngModel)]="draft.typeTx" /> Global</label>
                <label class="radio-line"><input type="radio" name="ctypeTx" value="Annuel" [(ngModel)]="draft.typeTx" /> Annuel</label>
              </fieldset>
              <div class="dialog-actions">
                <button class="module-button" type="submit" [disabled]="saving">{{ saving ? 'Ajout…' : 'Ajouter' }}</button>
                <button class="module-button secondary" type="button" (click)="closeDialog()">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ═══ Dialog Voir ═══ -->
      @if (dialog === 'view' && selected) {
        <div class="dialog-backdrop" (click)="closeDialog()">
          <div class="dialog" role="dialog" aria-label="Details Contrat" (click)="$event.stopPropagation()">
            <h3>Details Contrat</h3>
            <div class="view-grid">
              <div class="et-kv"><span>numero de police</span><b>{{ selected.numeroPolice }}</b></div>
              <div class="et-kv"><span>num convention</span><b>{{ detail(selected, 'convention') || detail(selected, 'numConvention') }}</b></div>
              <div class="et-kv"><span>Date effet</span><b>{{ selected.dateEffet | date:'dd/MM/yyyy' }}</b></div>
              <div class="et-kv"><span>Mode Payement</span><b>{{ detail(selected, 'modePaiement') || detail(selected, 'modePaye') }}</b></div>
              <div class="et-kv"><span>age limite</span><b>{{ detail(selected, 'agelimit') }}</b></div>
              <div class="et-kv"><span>Tx commission</span><b>{{ detail(selected, 'txCom') }}</b></div>
              <div class="et-kv"><span>Taux de prime</span><b>variable par durée et age</b></div>
              <div class="et-kv"><span>Taux de prime</span><b>Global</b></div>
            </div>
            <div class="dialog-actions">
              <button class="module-button secondary" type="button" (click)="closeDialog()">Fermer</button>
            </div>
          </div>
        </div>
      }

      <!-- ═══ Dialog Modifier ═══ -->
      @if (dialog === 'edit' && selected) {
        <div class="dialog-backdrop" (click)="closeDialog()">
          <div class="dialog" role="dialog" aria-label="Modifier un Contrat" (click)="$event.stopPropagation()">
            <h3>Modifier un Contrat</h3>
            <form (ngSubmit)="submitEdit()" class="dialog-form">
              <label><span>numero de police:</span><input [(ngModel)]="editDraft.numeroPolice" name="ep" /></label>
              <label><span>num convention:</span><input [(ngModel)]="editDraft.numConvention" name="ec" /></label>
              <label><span>Date effet:</span><input [(ngModel)]="editDraft.dateEffet" name="edeb" type="date" /></label>
              <label><span>Mode Payement:</span><input [(ngModel)]="editDraft.modePaiement" name="emode" /></label>
              <label><span>age limite:</span><input [(ngModel)]="editDraft.agelimit" name="eage" /></label>
              <label><span>Tx commission:</span><input [(ngModel)]="editDraft.txCom" name="etxcom" /></label>
              <fieldset>
                <legend>Taux de prime:</legend>
                <label class="radio-line"><input type="radio" name="etxpr" value="Unique" [(ngModel)]="editDraft.txpr" /> Unique <input [(ngModel)]="editDraft.tauxPrime" name="etaux" placeholder="taux" /></label>
                <label class="radio-line"><input type="radio" name="etxpr" value="Variable" [(ngModel)]="editDraft.txpr" /> Variable
                  <select [(ngModel)]="editDraft.tauxPrimeVar" name="econsole">
                    <option value="dur">variable par durée et age</option>
                    <option value="age">variable par age</option>
                    <option value="cap">variable par capital</option>
                  </select>
                </label>
              </fieldset>
              <fieldset>
                <legend>Taux de prime:</legend>
                <label class="radio-line"><input type="radio" name="etypeTx" value="Global" [(ngModel)]="editDraft.typeTx" /> Global</label>
                <label class="radio-line"><input type="radio" name="etypeTx" value="Annuel" [(ngModel)]="editDraft.typeTx" /> Annuel</label>
              </fieldset>
              <div class="gap-note">⚠ Aucun endpoint backend de modification directe n'existe (pas de PUT/PATCH /contrats/:id) : ce formulaire est en lecture/édition locale non persistée.</div>
              <div class="dialog-actions">
                <button class="module-button" type="submit">Modifier</button>
                <button class="module-button secondary" type="button" (click)="closeDialog()">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ═══ Dialog Supprimer (annulation) ═══ -->
      @if (dialog === 'delete' && selected) {
        <div class="dialog-backdrop" (click)="closeDialog()">
          <div class="dialog" role="dialog" aria-label="Supprimer un Contrat" (click)="$event.stopPropagation()">
            <h3>Supprimer un Contrat</h3>
            <p class="dialog-text">Supprimer le contrat <b>{{ selected.numeroPolice }}</b> ? Il sera annulé (le backend n'effectue pas de suppression physique).</p>
            <form (ngSubmit)="submitDelete()" class="dialog-form">
              <label><span>Motif (5 caractères min.):</span><input [(ngModel)]="deleteMotif" name="dmotif" required minlength="5" /></label>
              <div class="dialog-actions">
                <button class="module-button danger" type="submit" [disabled]="saving">{{ saving ? 'Suppression…' : 'Supprimer' }}</button>
                <button class="module-button secondary" type="button" (click)="closeDialog()">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ═══ Dialog Garanties ═══ -->
      @if (dialog === 'garanties' && selected) {
        <div class="dialog-backdrop" (click)="closeDialog()">
          <div class="dialog" role="dialog" aria-label="Details Garanties" (click)="$event.stopPropagation()">
            <h3>Details Garanties — {{ selected.numeroPolice }}</h3>
            <form (ngSubmit)="submitGaranties()" class="dialog-form">
              <div class="et-kv"><span>Garantie de Base:</span><b>Décès</b></div>
              <fieldset>
                <legend>Exclusions Garantie de Base:</legend>
                @for (item of exclusionsBase; track item) {
                  <label class="check-line"><input type="checkbox" [(ngModel)]="garanties[EXCL_BASE_PREFIX + item]" [name]="'gb-' + item" /> {{ item }}</label>
                }
              </fieldset>
              <fieldset>
                <legend>Garantie Complémentaires</legend>
                @for (item of garantiesComp; track item) {
                  <label class="check-line"><input type="checkbox" [(ngModel)]="garanties[COMP_PREFIX + item]" [name]="'gc-' + item" /> {{ item }}</label>
                }
              </fieldset>
              <fieldset>
                <legend>Exclusions Garantie Complémentaires:</legend>
                @for (item of exclusionsComp; track item) {
                  <label class="check-line"><input type="checkbox" [(ngModel)]="garanties[EXCL_COMP_PREFIX + item]" [name]="'gx-' + item" /> {{ item }}</label>
                }
              </fieldset>
              <div class="gap-note">⚠ Aucun endpoint backend de persistance des garanties n'existe : sélection locale uniquement (non persistée).</div>
              <div class="dialog-actions">
                <button class="module-button" type="submit">Ajouter</button>
                <button class="module-button secondary" type="button" (click)="closeDialog()">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .module-page { display: grid; gap: 20px; }
    .module-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .module-kicker { color: #809176; font-size: 9px; font-weight: 800; letter-spacing: .15em; }
    h1 { margin: 7px 0 5px; color: #17332a; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(27px, 3vw, 36px); font-weight: 400; letter-spacing: -.04em; }
    .module-heading p { margin: 0; color: #849087; font-size: 12px; }
    .results-card { padding: 20px; border: 1px solid #e6ece5; border-radius: 12px; background: #fff; box-shadow: 0 8px 26px rgba(24,56,39,.04); }
    .results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .results-heading h2 { margin: 5px 0 0; color: #203b2e; font-size: 15px; }
    .result-count { color: #849087; font-size: 10px; }
    .col-filters { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
    .filter-field { display: grid; gap: 7px; color: #637166; font-size: 10px; font-weight: 700; min-width: 220px; flex: 1; }
    input, select { min-height: 41px; padding: 0 11px; border: 1px solid #dfe6dc; border-radius: 8px; outline: 0; color: #23392c; background: #fff; font-size: 12px; }
    input[type="checkbox"], input[type="radio"] { min-height: auto; }
    input:focus, select:focus { border-color: #769354; box-shadow: 0 0 0 3px rgba(135,164,92,.14); }
    .module-button { min-height: 41px; padding: 0 15px; border: 0; border-radius: 8px; color: #fff; background: #1b4033; font-size: 11px; font-weight: 700; cursor: pointer; }
    .module-button:hover:not(:disabled) { background: #285643; }
    .module-button:disabled { opacity: .45; cursor: not-allowed; }
    .module-button.secondary { border: 1px solid #dfe6dc; color: #526055; background: #fff; }
    .module-button.danger { background: #984b3e; }
    .module-button.danger:hover:not(:disabled) { background: #b05a49; }
    .table-wrap { overflow-x: auto; }
    .data-table { width: 100%; min-width: 760px; border-collapse: collapse; text-align: left; font-size: 11px; }
    .data-table th { padding: 12px 9px; border-bottom: 1px solid #e9eee8; color: #89968b; font-size: 9px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    .data-table td { padding: 12px 9px; border-bottom: 1px solid #f0f3ef; color: #526055; vertical-align: middle; }
    .contract-row { cursor: pointer; }
    .contract-row:hover, .contract-row:focus { outline: 0; background: #f7faf4; }
    .contract-row.selected { background: #eef4e6; }
    .et-strong { font-weight: 700; }
    .et-badge { display: inline-flex; padding: 4px 7px; border-radius: 20px; white-space: nowrap; font-size: 9px; font-weight: 700; }
    .et-badge-ok { color: #376d43; background: #edf6e9; }
    .et-badge-warn { color: #8a641c; background: #fff4d8; }
    .et-badge-off { color: #984b3e; background: #fff0ec; }
    .empty-state { padding: 36px 12px; color: #879288; text-align: center; font-size: 11px; }
    .footer-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #e9eee8; }
    .notice { padding: 10px 12px; border-radius: 6px; font-size: 10px; }
    .notice.error { border: 1px solid #f0d7d0; background: #fff4f0; color: #8d3529; }
    .notice.ok { border: 1px solid #d4e6c8; background: #f3f9ee; color: #376d43; }
    .dialog-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-start; justify-content: center; padding: 32px 16px; background: rgba(23,51,42,.45); overflow-y: auto; }
    .dialog { width: min(560px, 100%); padding: 22px; border-radius: 12px; background: #fff; box-shadow: 0 24px 60px rgba(24,56,39,.22); }
    .dialog h3 { margin: 0 0 16px; color: #203b2e; font-size: 16px; }
    .dialog-form { display: grid; gap: 12px; }
    .dialog-form label { display: grid; gap: 6px; color: #637166; font-size: 10px; font-weight: 700; }
    .dialog-form fieldset { border: 1px solid #e9eee8; border-radius: 8px; padding: 10px 12px; display: grid; gap: 6px; }
    .dialog-form fieldset legend { color: #526055; font-size: 10px; font-weight: 700; padding: 0 4px; }
    .radio-line, .check-line { display: flex !important; align-items: center; gap: 7px; font-weight: 400 !important; color: #354c3c !important; }
    .dialog-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 6px; }
    .dialog-text { color: #526055; font-size: 12px; margin: 0 0 14px; }
    .view-grid { display: grid; gap: 4px; }
    .et-kv { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid #f0f3ef; min-height: 38px; }
    .et-kv span { color: #89968b; font-size: 9px; }
    .et-kv b { color: #354c3c; font-size: 11px; font-weight: 700; }
    .gap-note { padding: 10px 12px; border-radius: 6px; font-size: 10px; border: 1px solid #eee0b8; background: #fffaf0; color: #7a6414; }
    @media (max-width: 700px) {
      .filter-field { min-width: 100%; }
      .data-table { min-width: 600px; }
      .footer-actions button { flex: 1; }
    }
  `],
})
export class GestionContratsComponent implements OnInit {
  private readonly contratService = inject(ContratService);
  private readonly auth = inject(AuthService);

  readonly pageSizeOptions = [10, 20, 30, 40, 50];

  // Legacy Contrat.xhtml — garanties
  readonly exclusionsBase = [
    'Suicide', 'Guerre', 'Aviation', 'Meurtre par le bénéficiaire',
    'Sports dangereux', 'Absorption de drogue',
  ];
  readonly garantiesComp = [
    'Invalidité', 'Invalidité totale et permanente',
    'Invalidité totale et definitive', 'Invalidité totale absolue et definitive',
  ];
  readonly exclusionsComp = [
    "Acte Intentionnels de l'assuré", 'Participation à une crime ou rixe',
    'Rayonnement atomique', 'Sport', 'Usage des stupéfiants',
    'Suiside ou tentative', 'Ivresse',
  ];
  readonly EXCL_BASE_PREFIX = 'exclBase:';
  readonly COMP_PREFIX = 'comp:';
  readonly EXCL_COMP_PREFIX = 'exclComp:';

  contrats: ContratDto[] = [];
  loading = false;
  error = '';
  success = '';
  page = 1;
  pageSize = 10;
  totalItems = 0;
  selected: ContratDto | null = null;

  filterPolice = '';
  filterLibelle = '';

  dialog: 'create' | 'view' | 'edit' | 'delete' | 'garanties' | null = null;
  saving = false;

  draft = this.emptyDraft();
  editDraft = this.emptyDraft();
  deleteMotif = '';
  garanties: Record<string, boolean> = {};

  ngOnInit(): void {
    this.loadPage();
  }

  private emptyDraft() {
    return {
      numeroPolice: '',
      libelle: '',
      numConvention: '',
      produitCode: 'ASSISTANCE_VOYAGE' as ContratDto['produitCode'],
      souscripteurNom: '',
      souscripteurCin: '',
      souscripteurTel: '',
      souscripteurEmail: '',
      ribBancaire: '',
      dateEffet: '',
      dateEcheance: '',
      capitalAssure: 0,
      modePaiement: 'PRELEVEMENT_COMPTE' as 'PRELEVEMENT_COMPTE' | 'VIREMENT' | 'CHEQUE' | 'ESPECES',
      modePaye: '',
      agelimit: '',
      txCom: '',
      txpr: 'Unique',
      typeTx: 'Global',
      tauxPrime: '',
      tauxPrimeVar: 'dur',
    };
  }

  onFilterChange(): void {
    this.page = 1;
    this.loadPage();
  }

  goToPage(page: number): void {
    this.page = Math.min(this.maxPage(), Math.max(1, page));
    this.loadPage();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadPage();
  }

  private maxPage(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  private loadPage(): void {
    this.loading = true;
    this.error = '';
    this.contratService.rechercherPage(
      {
        q: this.filterPolice.trim() || undefined,
        produitCode: this.filterLibelleProduitCode() || undefined,
      },
      this.page,
      this.pageSize,
    ).subscribe({
      next: (response) => {
        this.contrats = response.items.filter((c) => this.matchesLibelle(c));
        this.totalItems = response.totalItems;
        this.loading = false;
        if (this.selected && !this.contrats.some((c) => c.id === (this.selected as unknown as { id?: number }).id)) {
          this.selected = null;
        }
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger la liste des contrats.');
        this.contrats = [];
        this.totalItems = 0;
        this.loading = false;
      },
    });
  }

  /** Libellé legacy = produitLibelle ; filtre colonne `contains` (côté client). */
  private filterLibelleProduitCode(): string | undefined {
    return undefined;
  }

  private matchesLibelle(contrat: ContratDto): boolean {
    const needle = this.filterLibelle.trim().toLowerCase();
    if (!needle) return true;
    const libelle = (contrat.produitLibelle || this.getProductLabel(contrat.produitCode) || '').toLowerCase();
    return libelle.includes(needle);
  }

  select(contrat: ContratDto): void {
    this.selected = contrat;
  }

  detail(contrat: ContratDto, key: string): string {
    const v = contrat.details?.[key];
    return v === undefined || v === null ? '' : String(v);
  }

  getProductLabel(code?: string): string {
    switch (code) {
      case 'ASSISTANCE_VOYAGE': return 'Assistance voyage';
      case 'INCENDIE': return 'Incendie';
      case 'UNIVERSITY_INVESTI': return 'UNIVERSITY INVESTI';
      default: return code ?? '';
    }
  }

  getEtatLabel(statut?: string): string {
    switch (statut?.toUpperCase()) {
      case 'ACTIF': return 'En vigueur';
      case 'EN_ATTENTE_PAIEMENT': return 'En cours';
      case 'ANNULE': return 'Annulé';
      case 'ECHU': return 'Échu';
      default: return statut ?? '';
    }
  }

  getEtatClass(statut?: string): string {
    switch (statut?.toUpperCase()) {
      case 'ACTIF': return 'et-badge-ok';
      case 'EN_ATTENTE_PAIEMENT': return 'et-badge-warn';
      case 'ANNULE': return 'et-badge-off';
      default: return '';
    }
  }

  // ─── Ajouter ───
  openCreate(): void {
    this.draft = this.emptyDraft();
    this.dialog = 'create';
    this.error = '';
  }

  submitCreate(): void {
    this.saving = true;
    this.error = '';
    const payload: ContratDto = {
      nPolice: this.draft.numeroPolice,
      numeroPolice: this.draft.numeroPolice,
      produitCode: this.draft.produitCode,
      souscripteurNom: this.draft.souscripteurNom,
      souscripteurCin: this.draft.souscripteurCin,
      souscripteurTel: this.draft.souscripteurTel,
      souscripteurEmail: this.draft.souscripteurEmail || undefined,
      ribBancaire: this.draft.ribBancaire,
      dateEffet: this.draft.dateEffet,
      dateEcheance: this.draft.dateEcheance,
      capitalAssure: this.draft.capitalAssure,
      primeNette: 0,
      montantEncaisse: 0,
      details: {
        libelle: this.draft.libelle,
        numConvention: this.draft.numConvention,
        modePaye: this.draft.modePaiement,
        agelimit: this.draft.agelimit,
        txCom: this.draft.txCom,
        txpr: this.draft.txpr,
        typeTx: this.draft.typeTx,
        tauxPrime: this.draft.txpr === 'Unique' ? this.draft.tauxPrime : this.draft.tauxPrimeVar,
      },
    };
    this.contratService.creerProjet(payload).subscribe({
      next: () => {
        this.saving = false;
        this.success = 'Contrat ajouté.';
        this.closeDialog();
        this.page = 1;
        this.loadPage();
      },
      error: (error: unknown) => {
        this.saving = false;
        this.error = getApiErrorMessage(error, "Impossible d'ajouter le contrat.");
      },
    });
  }

  // ─── Voir ───
  openView(): void {
    if (this.selected) this.dialog = 'view';
  }

  // ─── Modifier ───
  openEdit(): void {
    if (!this.selected) return;
    const c = this.selected;
    this.editDraft = {
      ...this.emptyDraft(),
      numeroPolice: c.numeroPolice ?? '',
      numConvention: this.detail(c, 'numConvention') || this.detail(c, 'convention'),
      dateEffet: c.dateEffet ?? '',
      modePaiement: (this.detail(c, 'modePaye') || 'PRELEVEMENT_COMPTE') as typeof this.editDraft.modePaiement,
      agelimit: this.detail(c, 'agelimit'),
      txCom: this.detail(c, 'txCom'),
      txpr: this.detail(c, 'txpr') || 'Unique',
      typeTx: this.detail(c, 'typeTx') || 'Global',
      tauxPrime: this.detail(c, 'tauxPrime'),
      tauxPrimeVar: this.detail(c, 'tauxPrimeVar') || 'dur',
    };
    this.dialog = 'edit';
  }

  submitEdit(): void {
    // Gap backend : pas de PUT/PATCH /contrats/:id — édition locale uniquement.
    if (this.selected) {
      this.selected = {
        ...this.selected,
        numeroPolice: this.editDraft.numeroPolice || this.selected.numeroPolice,
        dateEffet: this.editDraft.dateEffet || this.selected.dateEffet,
        details: {
          ...(this.selected.details ?? {}),
          numConvention: this.editDraft.numConvention,
          modePaye: this.editDraft.modePaiement,
          agelimit: this.editDraft.agelimit,
          txCom: this.editDraft.txCom,
          txpr: this.editDraft.txpr,
          typeTx: this.editDraft.typeTx,
          tauxPrime: this.editDraft.txpr === 'Unique' ? this.editDraft.tauxPrime : this.editDraft.tauxPrimeVar,
        },
      };
    }
    this.success = 'Modifications appliquées localement (non persistées : aucun endpoint backend).';
    this.closeDialog();
  }

  // ─── Supprimer (annulation) ───
  openDelete(): void {
    if (!this.selected) return;
    this.deleteMotif = '';
    this.dialog = 'delete';
  }

  submitDelete(): void {
    if (!this.selected) return;
    const id = (this.selected as unknown as { id?: number }).id;
    if (id === undefined) {
      this.error = 'Identifiant contrat introuvable.';
      return;
    }
    this.saving = true;
    this.error = '';
    this.contratService.annuler(id, this.deleteMotif.trim()).subscribe({
      next: () => {
        this.saving = false;
        this.success = 'Contrat annulé.';
        this.selected = null;
        this.closeDialog();
        this.loadPage();
      },
      error: (error: unknown) => {
        this.saving = false;
        this.error = getApiErrorMessage(error, 'Impossible de supprimer (annuler) le contrat.');
      },
    });
  }

  // ─── Garanties ───
  openGaranties(): void {
    if (!this.selected) return;
    this.garanties = {};
    const stored = this.selected.details?.['garanties'];
    if (stored !== undefined && stored !== null) {
      try {
        const parsed = typeof stored === 'string' ? JSON.parse(stored) : stored;
        if (parsed && typeof parsed === 'object') {
          this.garanties = parsed as Record<string, boolean>;
        }
      } catch {
        /* ignore */
      }
    }
    this.dialog = 'garanties';
  }

  submitGaranties(): void {
    // Gap backend : pas de persistance garanties — état local uniquement.
    this.success = 'Garanties mises à jour localement (non persistées : aucun endpoint backend).';
    this.closeDialog();
  }

  closeDialog(): void {
    this.dialog = null;
  }
}
