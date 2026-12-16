import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ContratDto, ContratService } from '../../core/services/contrat.service';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { StandardPage } from '../../core/services/client.service';
import { PaginationComponent } from '../../shared/pagination.component';

interface DocumentRow {
  id: number;
  contratId: string;
  numeroPolice: string;
  souscripteurNom: string;
  typePiece: string;
  nomFichier: string;
  mimeType: string;
  tailleOctets: number;
  statutValidation: 'RECU' | 'VALIDE' | 'REJETE';
  fichierDataUrl: string;
  commentaire: string;
  uploadParNom: string;
  createdAt: string;
}

const DOCUMENT_TYPES = [
  { code: 'CIN', label: 'Carte nationale d’identité' },
  { code: 'PASSEPORT', label: 'Passeport' },
  { code: 'BULLETIN_ADHESION', label: 'Bulletin d’adhésion signé' },
  { code: 'TITRE_PROPRIETE', label: 'Titre de propriété / bail' },
  { code: 'RIB', label: 'Relevé d’identité bancaire' },
  { code: 'ATTESTATION_SCOLARITE', label: 'Attestation de scolarité' },
];

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div><div class="module-kicker">Gestion documentaire</div><h1>Pièces justificatives</h1><p>Déposez des justificatifs sur une police et suivez leur validation.</p></div>
      </header>

      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }
      @if (feedback) { <div class="notice success" role="status">{{ feedback }}</div> }

      @if (auth.hasPermission('DOCUMENTS_UPLOAD')) {
        <section class="module-card">
          <h2>Déposer une pièce</h2>
          <form class="form-grid" (ngSubmit)="upload()" #uploadForm="ngForm">
            <label class="field">Rechercher une police
              <div class="contract-search">
                <input [(ngModel)]="contractSearch" name="contractSearch" placeholder="N° police, souscripteur ou CIN">
                <button class="module-button secondary" type="button" (click)="searchContracts()" [disabled]="searchingContracts">Chercher</button>
              </div>
            </label>
            <label class="field">Contrat
              <select [(ngModel)]="contratId" name="contratId" required>
                <option [ngValue]="''" disabled>Sélectionner une police</option>
                @for (contract of contracts; track contract.nPolice) {
                  <option [ngValue]="contract.nPolice">{{ contract.nPolice }} — {{ contract.souscripteurNom }}</option>
                }
              </select>
            </label>
            <label class="field">Type de pièce
              <select [(ngModel)]="typePiece" name="typePiece" required>
                @for (type of documentTypes; track type.code) {
                  <option [value]="type.code">{{ type.label }}</option>
                }
              </select>
            </label>
            <label class="field">Fichier (PDF, JPG ou PNG — 4 Mo maximum)
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" (change)="selectFile($event)" required>
            </label>
            <label class="field">Commentaire (facultatif)
              <input [(ngModel)]="commentaire" name="commentaire" maxlength="500" placeholder="Information utile au traitement">
            </label>
            <div class="form-actions">
              <button class="module-button" type="submit" [disabled]="uploadForm.invalid || !selectedFile || uploading">
                {{ uploading ? 'Envoi en cours…' : 'Envoyer la pièce' }}
              </button>
            </div>
          </form>
        </section>
      }

      <section class="module-card">
        <div class="module-toolbar">
          <h2 style="margin:0; flex:1">Pièces archivées</h2>
          <input [(ngModel)]="documentSearch" (ngModelChange)="documentsPage = 1" placeholder="Rechercher une police, un client ou un fichier" aria-label="Rechercher une pièce">
          <select [(ngModel)]="documentStatus" (ngModelChange)="documentsPage = 1" aria-label="Filtrer par statut">
            <option value="">Tous les statuts</option><option value="RECU">À vérifier</option><option value="VALIDE">Validées</option><option value="REJETE">Rejetées</option>
          </select>
          <button class="module-button secondary" type="button" (click)="searchDocuments()" [disabled]="loading">Rechercher</button>
        </div>
        @if (loading) {
          <div class="empty-state">Chargement des pièces…</div>
        } @else if (documents.length === 0) {
          <div class="empty-state">Aucune pièce justificative trouvée.</div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Police / client</th><th>Pièce</th><th>Fichier</th><th>Déposée le</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                @for (document of documents; track document.id) {
                  <tr>
                    <td><strong>{{ document.numeroPolice }}</strong><br>{{ document.souscripteurNom }}</td>
                    <td>{{ typeLabel(document.typePiece) }}</td>
                    <td><a [href]="document.fichierDataUrl" [download]="document.nomFichier">{{ document.nomFichier }}</a><br><small>{{ sizeLabel(document.tailleOctets) }}</small></td>
                    <td>{{ document.createdAt | date:'short' }}</td>
                    <td><span class="status-pill" [class.pending]="document.statutValidation === 'RECU'" [class.rejected]="document.statutValidation === 'REJETE'">{{ statusLabel(document.statutValidation) }}</span></td>
                    <td>
                      @if (auth.hasPermission('DOCUMENTS_VALIDATE') && document.statutValidation === 'RECU') {
                        <div class="action-row">
                          <button class="module-button" type="button" (click)="validate(document, 'VALIDE')">Valider</button>
                          <button class="module-button danger" type="button" (click)="validate(document, 'REJETE')">Rejeter</button>
                        </div>
                      } @else { <span>—</span> }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination
            [totalItems]="totalDocuments"
            [page]="documentsPage"
            [pageSize]="pageSize"
            (pageChange)="changePage($event)"
            (pageSizeChange)="changePageSize($event)"
          />
        }
      </section>
    </section>
  `,
  styles: [`
    .action-row { display: flex; flex-wrap: wrap; gap: 5px; }
    .action-row .module-button { min-height: 31px; padding: 0 9px; font-size: 9px; }
    .data-table small { color: #909b91; font-size: 9px; }
    .data-table a { color: #43694c; text-decoration: none; }
    .data-table a:hover { text-decoration: underline; }
    .module-toolbar input { flex: 1 1 220px; }
    .module-toolbar select { width: auto; min-width: 150px; }
    .contract-search { display: flex; gap: 7px; }
    .contract-search input { min-width: 0; flex: 1; }
    .contract-search .module-button { min-height: 36px; padding: 0 10px; white-space: nowrap; }
    @media (max-width: 650px) { .module-toolbar { align-items: flex-start; } }
  `],
})
export class DocumentsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly contractService = inject(ContratService);

  readonly documentTypes = DOCUMENT_TYPES;
  contracts: ContratDto[] = [];
  documents: DocumentRow[] = [];
  totalDocuments = 0;
  loading = true;
  uploading = false;
  error = '';
  feedback = '';
  contratId = '';
  contractSearch = '';
  searchingContracts = false;
  typePiece = 'CIN';
  commentaire = '';
  selectedFile: File | null = null;
  selectedFileDataUrl = '';
  documentSearch = '';
  documentStatus: DocumentRow['statutValidation'] | '' = '';
  documentsPage = 1;
  pageSize = 10;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';
    let params = new HttpParams().set('page', this.documentsPage).set('size', this.pageSize);
    if (this.documentSearch.trim()) params = params.set('q', this.documentSearch.trim());
    if (this.documentStatus) params = params.set('status', this.documentStatus);
    forkJoin([
      this.contractService.rechercher({ q: this.contractSearch.trim() || undefined }),
      this.http.get<StandardPage<DocumentRow>>('/api/v1/documents', { params }),
    ]).subscribe({
      next: ([contracts, response]) => {
        this.contracts = contracts;
        this.documents = response.items;
        this.totalDocuments = response.totalItems;
        if (!this.contratId && contracts.length) this.contratId = contracts[0].nPolice ?? '';
        this.loading = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les pièces et les contrats.');
        this.documents = [];
        this.totalDocuments = 0;
        this.loading = false;
      },
    });
  }

  searchContracts(): void {
    this.searchingContracts = true;
    this.contractService.rechercher({ q: this.contractSearch.trim() || undefined }).subscribe({
      next: (contracts) => {
        this.contracts = contracts;
        if (!contracts.some((contract) => contract.nPolice === this.contratId)) {
          this.contratId = contracts[0]?.nPolice ?? '';
        }
        this.searchingContracts = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de rechercher les contrats.');
        this.searchingContracts = false;
      },
    });
  }

  searchDocuments(): void {
    this.documentsPage = 1;
    this.loadData();
  }

  changePage(page: number): void {
    this.documentsPage = page;
    this.loadData();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.documentsPage = 1;
    this.loadData();
  }

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      this.error = 'La taille du fichier ne doit pas dépasser 4 Mo.';
      input.value = '';
      return;
    }
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      this.error = 'Format de fichier non autorisé. Choisissez un PDF, JPG ou PNG.';
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.selectedFile = file;
        this.selectedFileDataUrl = reader.result;
        this.error = '';
      }
    };
    reader.onerror = () => {
      this.error = 'La lecture du fichier a échoué.';
    };
    reader.readAsDataURL(file);
  }

  upload(): void {
    if (!this.contratId || !this.selectedFile || !this.selectedFileDataUrl) return;
    this.uploading = true;
    this.error = '';
    this.feedback = '';
    this.http.post('/api/v1/documents', {
      contratId: this.contratId,
      typePiece: this.typePiece,
      nomFichier: this.selectedFile.name,
      mimeType: this.selectedFile.type,
      tailleOctets: this.selectedFile.size,
      fichierDataUrl: this.selectedFileDataUrl,
      commentaire: this.commentaire,
    }).subscribe({
      next: () => {
        this.feedback = 'La pièce a été envoyée et ajoutée à la file de validation.';
        this.selectedFile = null;
        this.selectedFileDataUrl = '';
        this.commentaire = '';
        this.uploading = false;
        this.documentsPage = 1;
        this.loadData();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Le dépôt de la pièce a échoué.');
        this.uploading = false;
      },
    });
  }

  validate(document: DocumentRow, statutValidation: 'VALIDE' | 'REJETE'): void {
    this.error = '';
    this.feedback = '';
    const commentaire = statutValidation === 'VALIDE'
      ? 'Pièce vérifiée et conforme.'
      : 'Pièce illisible ou non conforme, merci de numériser à nouveau.';
    this.http.patch(`/api/v1/documents/${document.id}/validation`, { statutValidation, commentaire }).subscribe({
      next: () => {
        this.feedback = statutValidation === 'VALIDE' ? 'Pièce validée.' : 'Pièce rejetée.';
        this.documentsPage = 1;
        this.loadData();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La mise à jour de la pièce a échoué.');
      },
    });
  }

  typeLabel(type: string): string {
    return this.documentTypes.find((item) => item.code === type)?.label ?? type;
  }

  statusLabel(status: DocumentRow['statutValidation']): string {
    return status === 'RECU' ? 'À vérifier' : status === 'VALIDE' ? 'Validée' : 'Rejetée';
  }

  sizeLabel(bytes: number): string {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  }
}
