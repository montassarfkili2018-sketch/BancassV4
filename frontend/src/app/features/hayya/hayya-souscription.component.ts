import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HayyaService, HayyaDevisCreateInput } from './hayya.service';
import { ClientService, ClientDto } from '../../core/services/client.service';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';

export interface BeneficiaireItem {
  nom: string;
  prenom: string;
  cinPasseport: string;
  lienParente: string;
  quotePart: number;
}

@Component({
  selector: 'app-hayya-souscription',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="module-card">
      <h2 class="section-title">Formulaire de souscription — INVESTI / FUTURE DREAMS (HAYYA)</h2>

      @if (errorMessage) {
        <div class="notice error" role="alert">
          {{ errorMessage }}
        </div>
      }

      @if (successMessage) {
        <div class="notice success" role="status">
          {{ successMessage }}
        </div>
      }

      <!-- Section 0: Recherche & Sélection du Client (Obligatoire backend) -->
      <fieldset class="form-section">
        <legend class="section-subtitle">1. Assuré / Client (Obligatoire)</legend>

        <div class="form-grid">
          <div class="field full-width">
            <label for="clientSearch">Rechercher un client (CIN, Nom, Passeport)</label>
            <div class="search-input-group">
              <input
                id="clientSearch"
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Ex: 08812345 ou Ben Ali"
                (keyup.enter)="rechercherClient()"
              />
              <button type="button" class="module-button secondary" (click)="rechercherClient()" [disabled]="isSearchingClient">
                {{ isSearchingClient ? 'Recherche...' : 'Rechercher' }}
              </button>
              <button type="button" class="module-button secondary" (click)="toggleNewClientForm()">
                {{ showNewClientForm ? 'Masquer Nouveau Client' : '+ Nouveau Client' }}
              </button>
            </div>
          </div>

          @if (searchResults.length > 0) {
            <div class="field full-width client-results">
              <label>Résultats de recherche :</label>
              <div class="results-list">
                @for (c of searchResults; track c.id) {
                  <div class="result-item" [class.selected]="selectedClient?.id === c.id" (click)="selectClient(c)">
                    <strong>{{ c.nomComplet }}</strong> — {{ c.typePieceIdentite }}: {{ c.numeroPieceIdentite }} — Tél: {{ c.telephone }} (Agence: {{ c.agenceId }})
                  </div>
                }
              </div>
            </div>
          }

          @if (selectedClient) {
            <div class="field full-width client-badge">
              <span class="badge-label">Client sélectionné :</span>
              <strong>{{ selectedClient.nomComplet }}</strong> (CIN/Pièce: {{ selectedClient.numeroPieceIdentite }}, ID: {{ selectedClient.id }})
            </div>
          }
        </div>

        <!-- Inline Creation Form for New Client -->
        @if (showNewClientForm) {
          <div class="new-client-box">
            <h4>Nouveau Client</h4>
            <div class="form-grid">
              <div class="field">
                <label for="newTypePiece">Type Pièce *</label>
                <select id="newTypePiece" [(ngModel)]="newClient.typePieceIdentite">
                  <option value="CIN">CIN</option>
                  <option value="PASSEPORT">PASSEPORT</option>
                  <option value="RC">RC</option>
                </select>
              </div>
              <div class="field">
                <label for="newNumPiece">N° Pièce *</label>
                <input id="newNumPiece" type="text" [(ngModel)]="newClient.numeroPieceIdentite" placeholder="N° pièce" />
              </div>
              <div class="field">
                <label for="newNomComplet">Nom Complet *</label>
                <input id="newNomComplet" type="text" [(ngModel)]="newClient.nomComplet" placeholder="Nom et prénom" />
              </div>
              <div class="field">
                <label for="newTel">Téléphone *</label>
                <input id="newTel" type="text" [(ngModel)]="newClient.telephone" placeholder="Tél" />
              </div>
              <div class="field">
                <label for="newEmail">Email</label>
                <input id="newEmail" type="email" [(ngModel)]="newClient.email" placeholder="Email" />
              </div>
              <div class="field">
                <label for="newVille">Ville *</label>
                <input id="newVille" type="text" [(ngModel)]="newClient.ville" placeholder="Ville" />
              </div>
            </div>
            <div class="actions-row">
              <button type="button" class="module-button" (click)="creerClient()" [disabled]="isCreatingClient">
                {{ isCreatingClient ? 'Création...' : 'Enregistrer Client' }}
              </button>
            </div>
          </div>
        }
      </fieldset>

      <!-- Section 1: Contrat & Police -->
      <fieldset class="form-section">
        <legend class="section-subtitle">2. Caractéristiques du Contrat</legend>

        <div class="form-grid">
          <div class="field">
            <label for="policeCode">Police (Convention) *</label>
            <select id="policeCode" [(ngModel)]="policeCode">
              <option value="002707PPM000">CONVENTION BANCAIRE GP - 002707PPM000</option>
              <option value="002707PPM001">CONVENTION EPARTRA - 002707PPM001</option>
            </select>
          </div>

          <div class="field">
            <label for="ageAssure">Âge de l'assuré (années)</label>
            <input id="ageAssure" type="number" [(ngModel)]="ageAssure" min="18" max="75" placeholder="Ex: 35" />
          </div>

          <div class="field">
            <label for="dateEffet">Date d'effet *</label>
            <input id="dateEffet" type="date" [(ngModel)]="dateEffet" (change)="onDateEffetOrDureeChange()" />
          </div>

          <div class="field">
            <label for="dureeContrat">Durée du contrat (années) *</label>
            <input id="dureeContrat" type="number" [(ngModel)]="dureeContrat" min="1" max="40" (change)="onDateEffetOrDureeChange()" />
            @if (dureeContrat && num(dureeContrat) < 8) {
              <span class="field-hint warning-hint">
                Si la durée est &lt; à 8 ans, ce contrat ne donne pas droit à l'avantage fiscal.
              </span>
            }
          </div>

          <div class="field">
            <label for="dateEcheance">Date d'échéance *</label>
            <input id="dateEcheance" type="date" [(ngModel)]="dateEcheance" />
          </div>

          <div class="field">
            <label for="fractionnement">Fractionnement de la prime *</label>
            <select id="fractionnement" [(ngModel)]="fractionnement">
              <option [value]="1">Annuel</option>
              <option [value]="2">Semestriel</option>
              <option [value]="3">Trimestriel</option>
              <option [value]="4">Mensuel</option>
              <option [value]="5">PRIME UNIQUE</option>
            </select>
          </div>

          <div class="field">
            <label for="croissance">Taux de croissance de la prime (%)</label>
            <select id="croissance" [(ngModel)]="croissance">
              <option [value]="0">0%</option>
              <option [value]="1">1%</option>
              <option [value]="2">2%</option>
              <option [value]="3">3%</option>
              <option [value]="4">4%</option>
              <option [value]="5">5%</option>
              <option [value]="6">6%</option>
              <option [value]="7">7%</option>
              <option [value]="8">8%</option>
              <option [value]="9">9%</option>
              <option [value]="10">10%</option>
              <option [value]="15">15%</option>
              <option [value]="20">20%</option>
              <option [value]="25">25%</option>
            </select>
          </div>

          <div class="field">
            <label for="capitalAssure">Capital Assuré (TND) * (min: 1 000 DT)</label>
            <input id="capitalAssure" type="number" [(ngModel)]="capitalAssure" min="1000" step="100" />
          </div>

          <div class="field">
            <label for="primeNette">Prime Nette Annuelle (TND) * (min: 50 DT)</label>
            <input id="primeNette" type="number" [(ngModel)]="primeNette" min="50" step="10" (input)="recalculerPrimeRecap()" />
          </div>
        </div>
      </fieldset>

      <!-- Section 2: Mode de Paiement & RIB -->
      <fieldset class="form-section">
        <legend class="section-subtitle">3. Mode de Règlement &amp; Coordonnées Bancaires</legend>

        <div class="form-grid">
          <div class="field">
            <label for="modePaiement">Mode de paiement *</label>
            <select id="modePaiement" [(ngModel)]="modePaiement">
              <option [value]="1">Direct</option>
              <option [value]="2">Prélèvements bancaires</option>
            </select>
          </div>

          <div class="field">
            <label for="banqueCode">Banque *</label>
            <select id="banqueCode" [(ngModel)]="banqueCode">
              <option value="">Sélectionner une banque</option>
              @for (b of banquesList; track b.code) {
                <option [value]="b.code">{{ b.libelle }}</option>
              }
            </select>
          </div>

          <div class="field">
            <label for="agenceBancaire">Agence bancaire</label>
            <input id="agenceBancaire" type="text" [(ngModel)]="agenceBancaire" placeholder="Libellé agence bancaire" />
          </div>

          <div class="field full-width">
            <label for="ribBancaire">RIB Bancaire (20 à 34 chiffres) *</label>
            <input id="ribBancaire" type="text" [(ngModel)]="ribBancaire" placeholder="Ex: 03000000000000000000" />
            <span class="field-hint">Obligatoire pour la souscription du contrat Hayya.</span>
          </div>

          <div class="field">
            <label>Payeur de prime *</label>
            <div class="radio-group">
              <label><input type="radio" name="payeurType" [value]="1" [(ngModel)]="payeurType" /> Assuré</label>
              <label><input type="radio" name="payeurType" [value]="2" [(ngModel)]="payeurType" /> Autre</label>
            </div>
          </div>

          @if (payeurType === 2) {
            <div class="field">
              <label for="payeurNom">Nom &amp; Prénom Payeur *</label>
              <input id="payeurNom" type="text" [(ngModel)]="payeurNom" />
            </div>
            <div class="field">
              <label for="payeurCin">CIN / Passeport Payeur *</label>
              <input id="payeurCin" type="text" [(ngModel)]="payeurCin" />
            </div>
            <div class="field">
              <label for="payeurAdresse">Adresse Payeur *</label>
              <input id="payeurAdresse" type="text" [(ngModel)]="payeurAdresse" />
            </div>
          }
        </div>
      </fieldset>

      <!-- Section 3: Clause de Bénéficiaires -->
      <fieldset class="form-section">
        <legend class="section-subtitle">4. Clause des Bénéficiaires</legend>

        <div class="form-grid">
          <div class="field full-width">
            <label>Bénéficiaires en cas de vie :</label>
            <div class="radio-group">
              <label><input type="radio" name="benefVieChoice" [value]="1" [(ngModel)]="benefVieChoice" /> Assuré</label>
              <label><input type="radio" name="benefVieChoice" [value]="2" [(ngModel)]="benefVieChoice" /> Enfant(s)</label>
              <label><input type="radio" name="benefVieChoice" [value]="3" [(ngModel)]="benefVieChoice" /> Autres</label>
            </div>
          </div>

          <div class="field full-width">
            <label>Bénéficiaires en cas de décès :</label>
            <div class="radio-group stack">
              <label><input type="radio" name="benefDecesChoice" [value]="1" [(ngModel)]="benefDecesChoice" /> Le conjoint à défaut les enfants nés ou à naître à défaut les ayants droit</label>
              <label><input type="radio" name="benefDecesChoice" [value]="2" [(ngModel)]="benefDecesChoice" /> Enfant(s)</label>
              <label><input type="radio" name="benefDecesChoice" [value]="3" [(ngModel)]="benefDecesChoice" /> Conjoint</label>
              <label><input type="radio" name="benefDecesChoice" [value]="4" [(ngModel)]="benefDecesChoice" /> Parent(s)</label>
              <label><input type="radio" name="benefDecesChoice" [value]="5" [(ngModel)]="benefDecesChoice" /> Autres</label>
            </div>
          </div>
        </div>

        <!-- Table des Bénéficiaires désignés -->
        <div class="benef-table-box">
          <div class="benef-header">
            <h5>Liste des bénéficiaires nommés</h5>
            <button type="button" class="module-button secondary" (click)="addBeneficiaire()">+ Ajouter un bénéficiaire</button>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Prénom</th>
                  <th>CIN / Passeport</th>
                  <th>Lien de parenté</th>
                  <th>Quote-part (%)</th>
                  <th>Modifier</th>
                  <th>Supprimer</th>
                </tr>
              </thead>
              <tbody>
                @for (b of meBeneficiaires; track $index) {
                  <tr>
                    <td><input type="text" id="benef-nom-{{$index}}" [(ngModel)]="b.nom" placeholder="Nom" /></td>
                    <td><input type="text" [(ngModel)]="b.prenom" placeholder="Prénom" /></td>
                    <td><input type="text" [(ngModel)]="b.cinPasseport" placeholder="CIN/Pass" /></td>
                    <td><input type="text" [(ngModel)]="b.lienParente" placeholder="Parenté" /></td>
                    <td><input type="number" [(ngModel)]="b.quotePart" min="1" max="100" style="width: 70px;" /></td>
                    <td><button type="button" class="btn-icon" (click)="editBeneficiaire($index)">✎</button></td>
                    <td><button type="button" class="btn-icon danger" (click)="removeBeneficiaire($index)">X</button></td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="empty-cell">Aucun bénéficiaire individuel nommé (clause standard active).</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </fieldset>

      <!-- Section 4: Récapitulatif de la Tarification (Calcul Backend Spring) -->
      <fieldset class="form-section">
        <legend class="section-subtitle">5. Décomposition de la Prime (Grille Spring)</legend>

        <div class="recap-grid">
          <div class="recap-item">
            <span>Prime Nette :</span>
            <strong>{{ num(primeNette) | number:'1.3-3' }} TND</strong>
          </div>
          <div class="recap-item">
            <span>Taxes (14%) :</span>
            <strong>{{ taxesEstimees | number:'1.3-3' }} TND</strong>
          </div>
          <div class="recap-item">
            <span>Frais de dossier :</span>
            <strong>80.000 TND</strong>
          </div>
          <div class="recap-item total">
            <span>Prime Totale TTC :</span>
            <strong>{{ primeTtcEstimee | number:'1.3-3' }} TND</strong>
          </div>
        </div>
      </fieldset>

      <!-- Section 5: Structure des Tables de Projection Legacy (15 colonnes complètes) -->
      <fieldset class="form-section">
        <legend class="section-subtitle">6. Projections Financières Previsionnelles (Tables Legacy)</legend>

        <!-- Sous-Table 1: Garanties (3 colonnes) -->
        <div class="sub-table-container">
          <h5 class="sub-table-title">Garanties</h5>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Garantie</th>
                  <th>Capital calculé au TMG</th>
                  <th>Prime Ann.</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Épargne constituée (Vie)</td>
                  <td>{{ num(capitalAssure) | number:'1.3-3' }} TND</td>
                  <td>{{ num(primeNette) | number:'1.3-3' }} TND</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Sous-Table 2: Évolution des garanties (8 colonnes visibles + 4 masquées legacy) -->
        <div class="sub-table-container">
          <h5 class="sub-table-title">Évolution des garanties et épargne</h5>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Année</th>
                  <th>Prime commerciale</th>
                  <th>Capital constitué TMG</th>
                  <th>Participation aux Bénéfices</th>
                  <th>Épargne prévisionnelle avec PB</th>
                  <th>Gain fiscal Annuel</th>
                  <th>Valeur rachat</th>
                  <th>Cumul Versements</th>
                </tr>
              </thead>
              <tbody>
                @for (y of projectionYears; track y) {
                  <tr>
                    <td>{{ y }}</td>
                    <td>{{ num(primeNette) | number:'1.3-3' }}</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>{{ (num(primeNette) * y) | number:'1.3-3' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <p class="table-disclaimer">
            * Les projections actuarielles détaillées (TMG, Taux Réel, PB) ne sont pas calculées par le backend actuel et sont présentées sous réserve du moteur actuariel.
          </p>
        </div>

        <!-- Sous-Table 3: Bilan Financier (5 colonnes) -->
        <div class="sub-table-container">
          <h5 class="sub-table-title">Bilan Financier</h5>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Prime Versée</th>
                  <th>Épargne Prévisionnelle</th>
                  <th>Gain Financier</th>
                  <th>Économie D'impôt</th>
                  <th>Gain total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{{ (num(primeNette) * num(dureeContrat)) | number:'1.3-3' }} TND</td>
                  <td>—</td>
                  <td>—</td>
                  <td>—</td>
                  <td>—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </fieldset>

      <!-- Validation Action Button -->
      <div class="form-actions">
        <button
          type="button"
          class="module-button"
          [disabled]="isSubmitting || !selectedClient"
          (click)="validerSouscription()"
        >
          {{ isSubmitting ? 'Traitement en cours...' : 'Valider En Contrat' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .section-title { font-size: 16px; font-weight: 700; color: #1e3a2b; margin-bottom: 16px; }
    .form-section { border: 1px solid #e4eae2; border-radius: 8px; padding: 16px; margin-bottom: 20px; background: #fff; }
    .section-subtitle { font-size: 13px; font-weight: 700; color: #284b38; padding: 0 6px; }

    .search-input-group { display: flex; gap: 8px; }
    .search-input-group input { flex: 1; }
    .client-results { margin-top: 10px; }
    .results-list { border: 1px solid #dfe6dc; border-radius: 6px; max-height: 150px; overflow-y: auto; background: #fafdf9; }
    .result-item { padding: 8px 12px; font-size: 11px; cursor: pointer; border-bottom: 1px solid #edf2ec; }
    .result-item:hover, .result-item.selected { background: #e2ede0; color: #1e3a2b; }
    .client-badge { background: #f0f6ee; padding: 10px 14px; border-radius: 6px; border: 1px solid #cce0c7; font-size: 12px; color: #234733; }

    .new-client-box { margin-top: 14px; padding: 14px; border: 1px dashed #a2c29b; border-radius: 8px; background: #f7faf6; }
    .new-client-box h4 { font-size: 12px; font-weight: 700; color: #284b38; margin-bottom: 10px; }
    .actions-row { margin-top: 10px; text-align: right; }

    .warning-hint { color: #b85d00; font-size: 10px; font-weight: 600; margin-top: 4px; display: block; }

    .radio-group { display: flex; gap: 16px; font-size: 12px; align-items: center; }
    .radio-group.stack { flex-direction: column; align-items: flex-start; gap: 8px; }

    .benef-table-box { margin-top: 14px; border-top: 1px solid #edf2ec; padding-top: 12px; }
    .benef-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .benef-header h5 { font-size: 12px; font-weight: 700; color: #284b38; margin: 0; }
    .btn-icon { border: 1px solid #d5dfd3; background: #fff; border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 11px; }
    .btn-icon.danger { color: #a82626; border-color: #f1c5c5; }
    .empty-cell { text-align: center; color: #758578; font-style: italic; font-size: 11px; }

    .recap-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; background: #f4f8f3; padding: 14px; border-radius: 8px; border: 1px solid #dce8d8; }
    .recap-item { display: flex; flex-direction: column; font-size: 11px; color: #48594d; }
    .recap-item strong { font-size: 13px; color: #1e3a2b; margin-top: 4px; }
    .recap-item.total strong { font-size: 15px; color: #0d592b; }

    .sub-table-container { margin-bottom: 16px; }
    .sub-table-title { font-size: 12px; font-weight: 700; color: #284b38; margin-bottom: 6px; }
    .table-disclaimer { font-size: 10px; color: #728275; font-style: italic; margin-top: 6px; }

    .form-actions { margin-top: 24px; text-align: right; }
  `],
})
export class HayyaSouscriptionComponent implements OnInit {
  private hayyaService = inject(HayyaService);
  private clientService = inject(ClientService);
  private authService = inject(AuthService);

  // Status & Messages
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  // Client Selection & Creation
  searchQuery = '';
  isSearchingClient = false;
  searchResults: ClientDto[] = [];
  selectedClient: ClientDto | null = null;
  showNewClientForm = false;
  isCreatingClient = false;
  newClient: Partial<ClientDto> = {
    typePieceIdentite: 'CIN',
    numeroPieceIdentite: '',
    nomComplet: '',
    telephone: '',
    email: '',
    ville: ''
  };

  // Form Fields (Legacy Devis 7ayya)
  policeCode = '002707PPM000';
  ageAssure = '';
  dateEffet = new Date().toISOString().split('T')[0];
  dureeContrat = '';
  dateEcheance = '';
  fractionnement = 1; // 1: Annuel
  croissance = 0;
  capitalAssure = '';
  primeNette = '';

  // Règlement & Banque
  modePaiement = 2; // 2: Prélèvements
  banqueCode = '';
  agenceBancaire = '';
  ribBancaire = '';
  payeurType = 1; // 1: Assuré
  payeurNom = '';
  payeurCin = '';
  payeurAdresse = '';

  // Beneficiaires
  benefVieChoice = 1; // 1: Assuré
  benefDecesChoice = 1; // 1: Conjoint
  meBeneficiaires: BeneficiaireItem[] = [];

  // Recalculated Primes (Taxes 14%, Frais 80) — recalculées à vide au chargement
  taxesEstimees = 0;
  primeTtcEstimee = 0;

  // List of 28 Tunisian Banks from legacy XHTML
  banquesList = [
    { code: 'BIAT', libelle: 'BIAT - Banque Internationale Arabe de Tunisie' },
    { code: 'AMEN', libelle: 'AMEN BANK' },
    { code: 'ATB', libelle: 'ATB - Arab Tunisian Bank' },
    { code: 'BNA', libelle: 'BNA - Banque Nationale Agricole' },
    { code: 'BT', libelle: 'BT - Banque de Tunisie' },
    { code: 'STB', libelle: 'STB - Société Tunisienne de Banque' },
    { code: 'UIB', libelle: 'UIB - Union Internationale de Banques' },
    { code: 'UBCI', libelle: 'UBCI - Union Bancaire pour le Commerce et l\'Industrie' },
    { code: 'ATTIJARI', libelle: 'Attijari Bank' },
    { code: 'ZITOUNA', libelle: 'Banque Zitouna' },
    { code: 'BH', libelle: 'BH Bank' },
    { code: 'BTK', libelle: 'BTK - Banque Tunsio-Koweitienne' },
    { code: 'BTE', libelle: 'BTE - Banque de Tunisie et des Émirats' },
    { code: 'WIFAK', libelle: 'Wifak International Bank' },
    { code: 'AL_BARAKA', libelle: 'Al Baraka Bank' },
    { code: 'ABC', libelle: 'Bank ABC' },
    { code: 'BFT', libelle: 'BFT - Banque Franco-Tunisienne' },
    { code: 'CITI', libelle: 'Citibank' },
    { code: 'TQB', libelle: 'Tunisian Qatari Bank (TQB)' },
    { code: 'POSTE', libelle: 'La Poste Tunisienne' },
    { code: 'BTL', libelle: 'BTL - Banque Tuniso-Libyenne' },
    { code: 'CITI_ONSHORE', libelle: 'CITIBANK Tunisian Branch onshore' },
    { code: 'NAIB', libelle: 'NAIB Bank' },
    { code: 'TSB', libelle: 'TSB - Tunisian Saudi Bank' },
    { code: 'BTS', libelle: 'BTS - Banque Tunisienne de Solidarité' },
    { code: 'QNB', libelle: 'QNB - Qatar National Bank' },
    { code: 'TIB', libelle: 'TIB - Tunis International Bank' },
    { code: 'AUTRE', libelle: 'Autre Établissement Financier' },
  ];

  get projectionYears(): number[] {
    const years: number[] = [];
    const count = Math.min(Math.max(1, Number(this.dureeContrat) || 1), 20);
    for (let i = 1; i <= count; i++) {
      years.push(i);
    }
    return years;
  }

  /** Convertit une valeur saisie (champ numérique) pour les récapitulatifs — 0 si vide. */
  num(v: unknown): number {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  ngOnInit(): void {
    this.calculateEcheance();
    this.recalculerPrimeRecap();
  }

  calculateEcheance(): void {
    if (!this.dateEffet || !this.dureeContrat) return;
    const d = new Date(this.dateEffet);
    d.setFullYear(d.getFullYear() + Number(this.dureeContrat));
    this.dateEcheance = d.toISOString().split('T')[0];
  }

  onDateEffetOrDureeChange(): void {
    this.calculateEcheance();
  }

  recalculerPrimeRecap(): void {
    const pNette = Number(this.primeNette) || 0;
    this.taxesEstimees = Math.round(pNette * 0.14 * 1000) / 1000;
    this.primeTtcEstimee = Math.round((pNette + this.taxesEstimees + 80) * 1000) / 1000;
  }

  rechercherClient(): void {
    if (!this.searchQuery.trim()) return;
    this.isSearchingClient = true;
    this.errorMessage = '';

    this.clientService.rechercher(this.searchQuery.trim(), 1, 10).subscribe({
      next: (res) => {
        this.searchResults = res.items || [];
        this.isSearchingClient = false;
        if (this.searchResults.length === 1) {
          this.selectClient(this.searchResults[0]);
        } else if (this.searchResults.length === 0) {
          this.errorMessage = 'Aucun client trouvé avec ce critère.';
        }
      },
      error: (err) => {
        this.isSearchingClient = false;
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors de la recherche du client.');
      }
    });
  }

  selectClient(c: ClientDto): void {
    this.selectedClient = c;
    this.searchResults = [];
  }

  toggleNewClientForm(): void {
    this.showNewClientForm = !this.showNewClientForm;
  }

  creerClient(): void {
    if (!this.newClient.typePieceIdentite || !this.newClient.numeroPieceIdentite || !this.newClient.nomComplet || !this.newClient.telephone) {
      this.errorMessage = 'Veuillez remplir les champs obligatoires du nouveau client (Type, N°, Nom, Téléphone).';
      return;
    }

    this.isCreatingClient = true;
    this.errorMessage = '';

    const payload: ClientDto = {
      typePieceIdentite: this.newClient.typePieceIdentite as 'CIN' | 'PASSEPORT' | 'RC',
      numeroPieceIdentite: this.newClient.numeroPieceIdentite,
      nomComplet: this.newClient.nomComplet,
      telephone: this.newClient.telephone,
      email: this.newClient.email || '',
      ville: this.newClient.ville || 'Tunis'
    };

    this.clientService.creer(payload).subscribe({
      next: (client) => {
        this.isCreatingClient = false;
        this.showNewClientForm = false;
        this.selectClient(client);
        this.successMessage = `Client ${client.nomComplet} créé et sélectionné avec succès.`;
      },
      error: (err) => {
        this.isCreatingClient = false;
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors de la création du client.');
      }
    });
  }

  addBeneficiaire(): void {
    this.meBeneficiaires.push({
      nom: '',
      prenom: '',
      cinPasseport: '',
      lienParente: '',
      quotePart: 100
    });
  }

  editBeneficiaire(index: number): void {
    // Édition en ligne réelle : chaque champ de la ligne est déjà éditable (ngModel)
    // et enregistré avec le devis (validerSouscription). Le bouton ancre la ligne
    // dans le viewport et positionne le clavier sur son premier champ.
    const id = `benef-nom-${index}`;
    const target = document.getElementById(id) as HTMLInputElement | null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus({ preventScroll: true });
      target.select();
    }
  }

  removeBeneficiaire(index: number): void {
    this.meBeneficiaires.splice(index, 1);
  }

  validerSouscription(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedClient || !this.selectedClient.id) {
      this.errorMessage = 'Un client valide doit être sélectionné.';
      return;
    }

    if (!this.ageAssure) {
      this.errorMessage = 'Veuillez renseigner l’âge de l’assuré.';
      return;
    }

    if (!this.dureeContrat) {
      this.errorMessage = 'Veuillez renseigner la durée du contrat.';
      return;
    }

    if (!this.banqueCode) {
      this.errorMessage = 'Veuillez sélectionner une banque.';
      return;
    }

    if (!this.ribBancaire || !/^[0-9]{20,34}$/.test(this.ribBancaire.trim())) {
      this.errorMessage = 'Le RIB bancaire est obligatoire et doit comporter entre 20 et 34 chiffres.';
      return;
    }

    if (Number(this.capitalAssure) < 1000) {
      this.errorMessage = 'Le capital assuré doit être d’au moins 1 000 DT.';
      return;
    }

    if (Number(this.primeNette) < 50) {
      this.errorMessage = 'La prime nette doit être d’au moins 50 DT.';
      return;
    }

    if (this.dateEcheance <= this.dateEffet) {
      this.errorMessage = 'La date d’échéance doit être postérieure à la date d’effet.';
      return;
    }

    this.isSubmitting = true;

    const detailsPayload = {
      policeCode: this.policeCode,
      ageAssure: Number(this.ageAssure),
      dureeContrat: Number(this.dureeContrat),
      fractionnement: this.fractionnement,
      croissance: this.croissance,
      modePaiement: this.modePaiement,
      banqueCode: this.banqueCode,
      agenceBancaire: this.agenceBancaire,
      payeurType: this.payeurType,
      payeurNom: this.payeurNom,
      payeurCin: this.payeurCin,
      payeurAdresse: this.payeurAdresse,
      benefVieChoice: this.benefVieChoice,
      benefDecesChoice: this.benefDecesChoice,
      beneficiairesNommes: this.meBeneficiaires
    };

    const input: HayyaDevisCreateInput = {
      clientId: this.selectedClient.id,
      capitalAssure: Number(this.capitalAssure),
      primeNette: Number(this.primeNette),
      dateEffet: this.dateEffet,
      dateEcheance: this.dateEcheance,
      ribBancaire: this.ribBancaire.trim(),
      details: detailsPayload,
      agenceId: this.authService.currentUser()?.agenceId
    };

    this.hayyaService.creerDevis(input).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        this.successMessage = `Devis Hayya souscrit avec succès ! N° Devis : ${res.numeroDevis} (Statut: ${res.statut}, Total TTC: ${res.primeTtc} TND).`;
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = getApiErrorMessage(err, 'Échec de la souscription du devis Hayya.');
      }
    });
  }
}
