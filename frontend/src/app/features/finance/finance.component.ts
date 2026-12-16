import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ContratDto, ContratService } from '../../core/services/contrat.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';

type FinanceOperation = 'encaissement' | 'versement' | 'annulation';
type AnnulationType = 'adhesion' | 'pack' | 'renonciation';

/** Réponse du v1 /api/v1/encaissements (EncaissementDto, G2 : objet nu). */
interface EncaissementResponse {
  id: number;
  numeroQuittance: string;
  contratId: string;
  typeOperation: string;
  modePaiement: string;
  montant: number;
  referenceBancaire: string;
  dateValeur: string;
  statut: string;
  agenceId: number;
  operateurId: number;
}

interface AdhesionItem {
  numeroAdhesion: string;
  selected: boolean;
}

interface PackPoliceDTO {
  list: Array<{ packPolicePK: string }>;
  etat: number; // 0 = normal, 2 = warning/erreur
  msg: string;
}

// ===== RENONCIATION INTERFACES =====
interface RenonciationProduit {
  libelleProduit: string;
  codeProduit?: string;
}

interface RenonciationSociete {
  codeSociete: string;
  libelleSociete: string;
}

interface RenonciationAdhesion {
  nadhesion: string;
  police: {
    nPolice: string;
    codProdui: { libelleProduit: string; codeProduit?: string };
  };
  utilisateur: { agence: { codeAgence: string } };
  client: { identifiant: string; nomClient: string; prenomClient: string };
  mtPrime: number;
  taxe: number;
  cout: number;
  modePaiementHayya?: Array<{ modep: number }>;
  etat: 'V' | 'E' | 'A' | 'N';
  datcreation: string;
  codeSociete?: string;
}

interface RenonciationDetail {
  nadhesion: string;
  police: { codProdui: { libelleProduit: string } };
  utilisateur: { agence: { codeAgence: string } };
  client: { identifiant: string; nomClient: string; prenomClient: string };
  mtPrime: number;
  taxe: number;
  cout: number;
  datcreation: string;
  // Situation actuelle
  libelleFractionnementInitial: string;
  modePaieActuel: '1' | '2';
  jourPrelevementActuel?: string;
  moisPrelevementActuel?: string;
  // Modifiable
  modePaiementModifiable: boolean;
  motifNonModifiable?: string;
  modeFige: boolean;
  messageModeFige?: string;
  modificationDetectee: boolean;
  // Options
  listeFractionnements: string[];
  joursDisponibles: string[];
  moisDisponibles: string[];
  afficherJourBlock: boolean;
  afficherMois: boolean;
}

interface RenonciationSearchCriteria {
  libelleProduit: string;
  nadhesion: string;
  cin: string;
  codeSociete: string;
  codeAgence: string;
  from: Date | null;
  to: Date | null;
}

@Component({
  selector: 'app-finance',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Gestion financière</div>
          <h1>{{ heading }}</h1>
          <p>Enregistrez et suivez les opérations financières des contrats de votre périmètre.</p>
        </div>
      </header>

      <nav class="module-tabs" aria-label="Opérations financières">
        @if (auth.hasPermission('FINANCE_ENCAISSEMENT')) { <a routerLink="/finance/encaissement" routerLinkActive="active">Encaissement terme</a> }
        @if (auth.hasPermission('FINANCE_VERSEMENT_LIBRE')) { <a routerLink="/finance/versement" routerLinkActive="active">Versement libre</a> }
        @if (auth.hasPermission('FINANCE_ANNULATION')) { <a routerLink="/finance/annulation" routerLinkActive="active">Annulation</a> }
      </nav>

      @if (operation === 'annulation') {
        <nav class="module-tabs sub-tabs" aria-label="Types d'annulation">
          <a (click)="setAnnulationType('adhesion')" [class.active]="annulationType() === 'adhesion'" href="javascript:void(0)">Annulation Adhésion</a>
          <a (click)="setAnnulationType('pack')" [class.active]="annulationType() === 'pack'" href="javascript:void(0)">Annulation Pack</a>
          <a (click)="setAnnulationType('renonciation')" [class.active]="annulationType() === 'renonciation'" href="javascript:void(0)">Renonciation</a>
        </nav>
      }

      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }
      @if (feedback) { <div class="notice success" role="status">{{ feedback }}</div> }

      <section class="module-card">
        @if (loading) {
          <div class="empty-state">Chargement…</div>
        } @else if (operation === 'annulation' && annulationType() === 'adhesion') {
          <!-- Annulation Adhésion - PickList dual list -->
          <div class="picklist-container">
            <div class="picklist-column source">
              <h4>Adhésions disponibles</h4>
              <div class="picklist-search">
                <input [(ngModel)]="adhesionSourceSearch" (ngModelChange)="filterAdhesions()" placeholder="Filtrer..." class="search-input">
              </div>
              <div class="picklist-list" #sourceList>
                @for (item of filteredSourceAdhesions(); track item.numeroAdhesion) {
                  <div class="picklist-item" [class.selected]="item.selected" (click)="toggleAdhesionSelection(item, 'source')">
                    {{ item.numeroAdhesion }}
                  </div>
                } @empty {
                  <div class="picklist-empty">Aucune adhésion disponible</div>
                }
              </div>
            </div>
            <div class="picklist-controls">
              <button class="module-button secondary" (click)="moveAllToTarget()" [disabled]="filteredSourceAdhesions().length === 0" title="Tout déplacer">
                <span class="arrow">»</span>
              </button>
              <button class="module-button secondary" (click)="moveSelectedToTarget()" [disabled]="!hasSelectedSource()" title="Déplacer sélection">
                <span class="arrow">›</span>
              </button>
              <button class="module-button secondary" (click)="moveSelectedToSource()" [disabled]="!hasSelectedTarget()" title="Retourner sélection">
                <span class="arrow">‹</span>
              </button>
              <button class="module-button secondary" (click)="moveAllToSource()" [disabled]="filteredTargetAdhesions().length === 0" title="Tout retourner">
                <span class="arrow">«</span>
              </button>
            </div>
            <div class="picklist-column target">
              <h4>Adhésions à annuler</h4>
              <div class="picklist-list" #targetList>
                @for (item of filteredTargetAdhesions(); track item.numeroAdhesion) {
                  <div class="picklist-item" [class.selected]="item.selected" (click)="toggleAdhesionSelection(item, 'target')">
                    {{ item.numeroAdhesion }}
                  </div>
                } @empty {
                  <div class="picklist-empty">Sélectionnez des adhésions à annuler</div>
                }
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button class="module-button" (click)="loadAdhesions()" [disabled]="loading" title="Rafraîchir la liste">
              <span class="refresh-icon">↻</span> Raffraîchir
            </button>
            <button class="module-button danger" (click)="confirmAnnulationAdhesion()" [disabled]="submitting || filteredTargetAdhesions().length === 0" [class.loading]="submitting">
              {{ submitting ? 'Annulation…' : 'Confirmer l\'annulation' }}
            </button>
          </div>

        } @else if (operation === 'annulation' && annulationType() === 'pack') {
          <!-- Annulation Pack - Recherche police + confirmation -->
          <form class="form-grid" (ngSubmit)="searchPack()" #packSearchForm="ngForm">
            <label class="field" style="grid-column:1 / -1">Numéro de police (pack)
              <div class="pack-search">
                <input [(ngModel)]="packNumPolice" name="packNumPolice" type="text" pattern="[0-9]+" required minlength="1" maxlength="20" placeholder="Saisir le numéro de police (chiffres uniquement)" (input)="onPackNumPoliceInput($event)">
                <button class="module-button" type="submit" [disabled]="packSearchForm.invalid || packSubmitting">
                  {{ packSubmitting ? 'Recherche…' : 'Chercher' }}
                </button>
              </div>
            </label>

            @if (packError) { <div class="notice error" role="alert" style="grid-column:1/-1">{{ packError }}</div> }
            @if (packInfo) { <div class="notice info" role="status" style="grid-column:1/-1">{{ packInfo }}</div> }

            @if (packPoliceDTO(); as pack) {
              <div class="pack-result" style="grid-column:1 / -1">
                <h4>Résultat de la recherche</h4>
                <p class="pack-message" [class.warning]="pack.etat === 2">{{ pack.msg }}</p>
                <div class="pack-list">
                  @for (item of pack.list; track item.packPolicePK) {
                    <div class="pack-item">{{ item.packPolicePK }}</div>
                  }
                </div>

                @if (pack.etat === 0) {
                  <div class="confirmation-area">
                    <label class="checkbox-field" style="grid-column:1/-1">
                      <input [(ngModel)]="packConfirm" name="packConfirm" type="checkbox" required>
                      Je confirme l'annulation de ce pack ({{ pack.list.length }} police(s))
                    </label>
                    <button class="module-button danger" type="button" (click)="confirmAnnulationPack()" [disabled]="!packConfirm || packSubmitting" [class.loading]="packSubmitting">
                      {{ packSubmitting ? 'Annulation…' : 'Confirmer l\'annulation du pack' }}
                    </button>
                  </div>
                } @else {
                  <p class="notice error" style="grid-column:1/-1">L'annulation n'est pas possible : {{ pack.msg }}</p>
                }
              </div>
            }
          </form>

        } @else if (operation === 'annulation' && annulationType() === 'renonciation') {
          <!-- Renonciation - Reconstruction 1:1 depuis renonciation.xhtml -->
          <div class="renonciation-module">
            <!-- CRITERES DE RECHERCHE -->
            <div class="gv-card">
              <div class="gv-card-head">
                <i class="fa fa-search"></i> Critères de recherche
                <span class="gv-card-subtitle">Affinez votre recherche de contrats</span>
              </div>
              <div class="gv-card-body">
                <div class="search-section">
                  <div class="search-section-title">
                    <span class="search-section-number">01</span>
                    <i class="fa fa-file-text-o"></i>
                    Identification du contrat
                  </div>
                  <div class="search-grid search-grid-identification">
                    @if (afficherProduit) {
                      <div class="et-fld">
                        <label>Produit</label>
                        <select [(ngModel)]="renonciationCriteria().libelleProduit" (ngModelChange)="onCriteriaChange($event, 'libelleProduit')" class="form-select">
                          <option value="" disabled selected>Tous les produits</option>
                          @for (p of renonciationProduits(); track p.libelleProduit) {
                            <option [value]="p.libelleProduit">{{ p.libelleProduit }}</option>
                          }
                        </select>
                      </div>
                    }
                    <div class="et-fld">
                      <label for="renonciationContrat">Contrat N°</label>
                      <input id="renonciationContrat" type="text" [(ngModel)]="renonciationCriteria().nadhesion" (ngModelChange)="onCriteriaChange($event, 'nadhesion')" placeholder="Numéro du contrat" class="form-input">
                    </div>
                    <div class="et-fld">
                      <label for="renonciationCin">Identifiant client (CIN)</label>
                      <input id="renonciationCin" type="text" [(ngModel)]="renonciationCriteria().cin" (ngModelChange)="onCriteriaChange($event, 'cin')" placeholder="Numéro CIN" class="form-input">
                    </div>
                    @if (afficherSociete) {
                      <div class="et-fld">
                        <label>Société</label>
                        <select [(ngModel)]="renonciationCriteria().codeSociete" (ngModelChange)="onCriteriaChange($event, 'codeSociete')" class="form-select">
                          <option value="">Toutes</option>
                          @for (s of renonciationSocietes(); track s.codeSociete) {
                            <option [value]="s.codeSociete">{{ s.libelleSociete }}</option>
                          }
                        </select>
                      </div>
                    }
                    @if (afficherAgence) {
                      <div class="et-fld">
                        <label for="renonciationCodeAgence">Code agence</label>
                        <input id="renonciationCodeAgence" type="text" [(ngModel)]="renonciationCriteria().codeAgence" (ngModelChange)="onCriteriaChange($event, 'codeAgence')" placeholder="Code agence" class="form-input">
                      </div>
                    }
                  </div>
                </div>

                <div class="search-section">
                  <div class="search-section-title">
                    <span class="search-section-number">02</span>
                    <i class="fa fa-calendar"></i>
                    Période de création
                  </div>
                  <div class="search-grid search-grid-dates">
                    <div class="et-fld">
                      <label for="renonciationDateDebut">Date début (Du)</label>
                      <input id="renonciationDateDebut" type="date" [(ngModel)]="dateDebutStr" (ngModelChange)="onDateDebutChange($event)" class="form-input">
                    </div>
                    <div class="et-fld">
                      <label for="renonciationDateFin">Date fin (Au)</label>
                      <input id="renonciationDateFin" type="date" [(ngModel)]="dateFinStr" (ngModelChange)="onDateFinChange($event)" class="form-input">
                    </div>
                  </div>
                </div>

                <div class="search-footer">
                  <span class="search-footer-hint"><i class="fa fa-info-circle"></i> Renseignez les critères souhaités</span>
                  <span class="rn-actions">
                    <button class="module-button secondary rn-btn-reset" (click)="reinitialiserRenonciation()" type="button">
                      <i class="fa fa-eraser"></i> Réinitialiser
                    </button>
                    <button class="module-button gv-btn-main" (click)="chercherRenonciation()" type="button" [disabled]="renonciationLoading">
                      <i class="fa fa-search"></i> {{ renonciationLoading ? 'Recherche...' : 'Rechercher' }}
                    </button>
                  </span>
                </div>
              </div>
            </div>

            <!-- RESULTATS -->
            <div class="gv-card">
              <div class="gv-card-head">
                <i class="fa fa-list"></i> Contrats
                <span class="gv-card-subtitle">Cliquez sur une ligne pour modifier le mode de paiement</span>
              </div>
              <div class="gv-card-body">
                <div class="rn-exports">
                  <button class="rn-export" (click)="exportExcel()" type="button" title="Exporter en Excel" [disabled]="filteredRenonciationAdhesions.length === 0">
                    <i class="fa fa-file-excel-o"></i> Excel
                  </button>
                  <button class="rn-export" (click)="exportPdf()" type="button" title="Exporter en PDF" [disabled]="filteredRenonciationAdhesions.length === 0">
                    <i class="fa fa-file-pdf-o"></i> PDF
                  </button>
                </div>

                <div class="data-table-container">
                  <table class="et-table" role="grid">
                    <thead>
                      <tr>
                        <th style="width:150px;">Produit</th>
                        <th style="width:120px;">Contrat N°</th>
                        <th style="width:100px;text-align:center;">Agence</th>
                        <th style="width:140px;">Identifiant client</th>
                        <th style="width:190px;">Client</th>
                        <th style="width:140px;" class="et-num">Montant prime (TND)</th>
                        <th style="width:150px;">Mode de paiement</th>
                        <th style="width:120px;">État</th>
                        <th style="width:120px;">Date création</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (item of filteredRenonciationAdhesions; track item.nadhesion; let i = $index) {
                        <tr [class.et-row1]="i % 2 === 0" [class.et-row2]="i % 2 === 1" [class.selected]="selectedRenonciationAdhesion?.nadhesion === item.nadhesion" (click)="onRowSelect(item)">
                          <td>{{ item.police.codProdui.libelleProduit }}</td>
                          <td class="et-strong">{{ item.nadhesion }}</td>
                          <td style="text-align:center;">{{ item.utilisateur.agence.codeAgence }}</td>
                          <td>{{ item.client.identifiant }}</td>
                          <td>{{ item.client.nomClient }} {{ item.client.prenomClient }}</td>
                          <td class="et-num">{{ (item.mtPrime + item.taxe + item.cout) | number:'1.3-3' }}</td>
                          <td>
                            <span class="et-badge" [class.et-badge-ok]="getModePaiementLabel(item) === 'Prélèvement'" [class.et-badge-off]="getModePaiementLabel(item) !== 'Prélèvement'">
                              {{ getModePaiementLabel(item) }}
                            </span>
                          </td>
                          <td>
                            <span class="et-badge" [class.et-badge-ok]="item.etat === 'V'" [class.et-badge-warn]="item.etat === 'N'" [class.et-badge-off]="item.etat === 'E' || item.etat === 'A'">
                              {{ getEtatLabel(item.etat) }}
                            </span>
                          </td>
                          <td>{{ formatDate(item.datcreation) }}</td>
                        </tr>
                      } @empty {
                        <tr>
                          <td colspan="9" style="text-align:center; padding: 20px;">Aucun contrat ne correspond à votre recherche</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- DETAIL + MODE DE PAIEMENT -->
            @if (selectedRenonciationAdhesion && renonciationDetail) {
              <!-- DETAIL DU CONTRAT -->
              <div class="gv-card">
                <div class="gv-card-head">
                  <i class="fa fa-file-text-o"></i>
                  Contrat {{ selectedRenonciationAdhesion.nadhesion }}
                </div>
                <div class="gv-card-body">
                  <div class="et-detail">
                    <div class="et-box">
                      <div class="et-box-title">Contrat</div>
                      <div class="et-kv"><span>Produit</span><b>{{ selectedRenonciationAdhesion.police.codProdui.libelleProduit }}</b></div>
                      <div class="et-kv"><span>N° adhésion</span><b>{{ selectedRenonciationAdhesion.nadhesion }}</b></div>
                      <div class="et-kv"><span>Agence</span><b>{{ selectedRenonciationAdhesion.utilisateur.agence.codeAgence }}</b></div>
                      <div class="et-kv"><span>Date création</span><b>{{ formatDate(selectedRenonciationAdhesion.datcreation) }}</b></div>
                    </div>
                    <div class="et-box">
                      <div class="et-box-title">Client</div>
                      <div class="et-kv"><span>Nom</span><b>{{ selectedRenonciationAdhesion.client.nomClient }} {{ selectedRenonciationAdhesion.client.prenomClient }}</b></div>
                      <div class="et-kv"><span>Identifiant</span><b>{{ selectedRenonciationAdhesion.client.identifiant }}</b></div>
                    </div>
                    <div class="et-box">
                      <div class="et-box-title">Situation actuelle</div>
                      <div class="et-kv"><span>Montant prime (TND)</span><b>{{ (selectedRenonciationAdhesion.mtPrime + selectedRenonciationAdhesion.taxe + selectedRenonciationAdhesion.cout) | number:'1.3-3' }}</b></div>
                      <div class="et-kv"><span>Fractionnement</span><b>{{ renonciationDetail.libelleFractionnementInitial }}</b></div>
                      <div class="et-kv"><span>Mode de paiement</span><b>{{ renonciationDetail.modePaieActuel === '2' ? 'Prélèvements bancaires' : 'Direct' }}</b></div>
                      @if (renonciationDetail.modePaieActuel === '2') {
                        <div class="et-kv"><span>Jour de prélèvement</span><b>{{ renonciationDetail.jourPrelevementActuel }}</b></div>
                        <div class="et-kv"><span>Mois de prélèvement</span><b>{{ renonciationDetail.moisPrelevementActuel }}</b></div>
                      }
                    </div>
                  </div>
                </div>
              </div>

              <!-- MODE DE PAIEMENT -->
              <div class="gv-card">
                <div class="gv-card-head">
                  <i class="fa fa-credit-card"></i> Fractionnement et mode de paiement
                </div>

                @if (!renonciationDetail.modePaiementModifiable) {
                  <div class="gv-card-body">
                    <div class="rn-info"><i class="fa fa-info-circle"></i> {{ renonciationDetail.motifNonModifiable }}</div>
                  </div>
                } @else {
                  <div class="gv-card-body">
                    <div class="search-section">
                      <div class="rn-grid">
                        <div class="et-fld">
                          <label for="renonciationFrac">Fractionnement</label>
                          <select id="renonciationFrac" [(ngModel)]="selectedFrac" (ngModelChange)="onFracChange($event)" class="form-select" [disabled]="renonciationSaving">
                            <option value="" disabled selected>Sélectionnez...</option>
                            @for (f of renonciationDetail.listeFractionnements; track f) {
                              <option [value]="f">{{ f }}</option>
                            }
                          </select>
                        </div>
                        <div class="rn-fld">
                          <label>Mode de paiement</label>
                          <div class="rn-radio" [class.disabled]="renonciationDetail.modeFige">
                            <label>
                              <input type="radio" name="modePaie" value="1" [(ngModel)]="selectedModePaie" (ngModelChange)="onModeChange($event)" [disabled]="renonciationDetail.modeFige || renonciationSaving">
                              Direct
                            </label>
                            <label>
                              <input type="radio" name="modePaie" value="2" [(ngModel)]="selectedModePaie" (ngModelChange)="onModeChange($event)" [disabled]="renonciationDetail.modeFige || renonciationSaving">
                              Prélèvements bancaires
                            </label>
                          </div>
                        </div>
                        @if (renonciationDetail.afficherJourBlock) {
                          <div class="et-fld">
                            <label for="renonciationJourPrel">Jour de prélèvement</label>
                            <select id="renonciationJourPrel" [(ngModel)]="selectedJourPrelevement" (ngModelChange)="onJourChange($event)" class="form-select" [disabled]="renonciationSaving">
                              <option value="" disabled selected>-- Sélectionner --</option>
                              @for (j of renonciationDetail.joursDisponibles; track j) {
                                <option [value]="j">{{ j }}</option>
                              }
                            </select>
                          </div>
                        }
                        @if (renonciationDetail.afficherMois) {
                          <div class="et-fld">
                            <label for="renonciationMoisPrel">Mois de prélèvement</label>
                            <select id="renonciationMoisPrel" [(ngModel)]="selectedMoisPrelevement" class="form-select" disabled>
                              <option value="" disabled selected>-- Sélectionner --</option>
                              @for (m of renonciationDetail.moisDisponibles; track m) {
                                <option [value]="m">{{ m }}</option>
                              }
                            </select>
                          </div>
                        }
                      </div>

                      @if (renonciationDetail.modeFige) {
                        <div class="rn-note"><i class="fa fa-lock"></i> {{ renonciationDetail.messageModeFige }}</div>
                      }
                    </div>

                    <div class="gv-card-body" style="padding-top:0;">
                      <div class="search-footer" style="margin-top:0;">
                        <span class="search-footer-hint"><i class="fa fa-info-circle"></i> Le bouton s'active dès qu'une modification est détectée</span>
                        <span class="rn-actions">
                          <button class="module-button secondary rn-btn-reset" (click)="annulerSelectionRenonciation()" type="button">
                            <i class="fa fa-times"></i> Annuler
                          </button>
                          <button class="module-button gv-btn-main" (click)="openConfirmModification()" type="button" [disabled]="!modificationDetectee || renonciationSaving">
                            <i class="fa fa-save"></i> Enregistrer
                          </button>
                        </span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- CONFIRMATION DIALOG -->
            @if (showConfirmDialog) {
              <div class="dialog-overlay" (click)="closeConfirmDialog()">
                <div class="confirm-dialog" (click)="$event.stopPropagation()">
                  <div class="dc-confirm-head">
                    <i class="fa fa-exclamation-triangle dc-confirm-icon"></i>
                    <div class="dc-confirm-text">
                      Voulez-vous vraiment confirmer la modification<br>du fractionnement / mode de paiement de ce contrat ?
                    </div>
                  </div>
                  <div class="up-footer">
                    <button class="module-button secondary star-dialog-cancel" (click)="closeConfirmDialog()" type="button">
                      <i class="fa fa-times"></i> Retour
                    </button>
                    <button class="module-button gv-btn-main dc-btn-completer" (click)="confirmerModification()" type="button" [disabled]="renonciationSaving">
                      <i class="fa fa-check"></i> {{ renonciationSaving ? 'Enregistrement...' : 'Oui, confirmer' }}
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>

        } @else {
          <!-- Encaissement / Versement libre -->
          @if (eligibleContracts.length === 0) {
            <div class="empty-state">
              {{ operation === 'versement' ? 'Aucun contrat UNIVERSITY INVESTI actif pour un versement libre.' : 'Aucun contrat disponible pour cette opération.' }}
            </div>
          } @else {
            <form class="form-grid" (ngSubmit)="submit()" #operationForm="ngForm">
              <label class="field" style="grid-column:1 / -1">Rechercher une police
                <div class="contract-search">
                  <input [(ngModel)]="contractSearch" name="contractSearch" placeholder="N° police, souscripteur ou CIN">
                  <button class="module-button secondary" type="button" (click)="searchContracts()" [disabled]="loading">Rechercher</button>
                </div>
              </label>
              <label class="field" style="grid-column:1 / -1">Police concernée
                <select [(ngModel)]="selectedContractId" name="contratId" required (ngModelChange)="onContractChange($event)">
                  @for (contract of filteredEligibleContracts; track contract.nPolice) {
                    <option [ngValue]="contract.nPolice">{{ contract.numeroPolice }} — {{ contract.souscripteurNom }} · {{ contract.produitCode }}</option>
                  }
                </select>
              </label>

              @if (activeContract; as contract) {
                <div class="contract-summary">
                  <span>Prime TTC <strong>{{ contract.primeTtc | number:'1.3-3' }} TND</strong></span>
                  <span>Déjà encaissé <strong>{{ contract.montantEncaisse | number:'1.3-3' }} TND</strong></span>
                  <span>Statut <strong>{{ contract.statut }}</strong></span>
                </div>
              }

              @if (operation === 'annulation') {
                <label class="field" style="grid-column:1 / -1">Motif détaillé (5 caractères minimum)
                  <textarea [(ngModel)]="motif" name="motif" required minlength="5" maxlength="500" placeholder="Indiquez le motif de l'annulation"></textarea>
                </label>
                <label class="checkbox-field">
                  <input [(ngModel)]="rembourser" name="rembourser" type="checkbox">
                  Rembourser le montant encaissé, le cas échéant
                </label>
              } @else {
                <label class="field">Montant (TND)
                  <input [(ngModel)]="montant" name="montant" type="number" min="0.001" max="50000000" step="0.001" required>
                </label>
                <label class="field">Mode de paiement
                  <select [(ngModel)]="modePaiement" name="modePaiement" required>
                    <option value="PRELEVEMENT_COMPTE">Prélèvement compte</option>
                    <option value="VIREMENT">Virement</option>
                    <option value="CHEQUE">Chèque</option>
                    <option value="ESPECES">Espèces</option>
                  </select>
                </label>
                <label class="field">Référence bancaire
                  <input [(ngModel)]="referenceBancaire" name="referenceBancaire" required maxlength="80" placeholder="Référence de l'opération">
                </label>
                <label class="field">Date de valeur
                  <input [(ngModel)]="dateValeur" name="dateValeur" type="date" required>
                </label>
              }

              <div class="form-actions">
                <button class="module-button" [class.danger]="operation === 'annulation'" type="submit" [disabled]="operationForm.invalid || submitting">
                  {{ getSubmitButtonLabel() }}
                </button>
              </div>
            </form>
          }
        }
      </section>
    </section>
  `,
  styles: [`
    .contract-summary { display: flex; flex-wrap: wrap; gap: 10px 24px; grid-column: 1 / -1; padding: 14px; border: 1px solid #e8eee4; border-radius: 9px; color: #78857a; background: #f8faf6; font-size: 10px; }
    .contract-summary span { display: flex; gap: 6px; align-items: center; }
    .contract-summary strong { color: #31523b; }
    .contract-search { display: flex; gap: 8px; }
    .contract-search input { min-width: 0; flex: 1; }
    .checkbox-field { display: flex; align-items: center; gap: 8px; grid-column: 1 / -1; color: #526055; font-size: 11px; }
    .checkbox-field input { accent-color: #315c3f; }
    .pack-search { display: flex; gap: 8px; }
    .pack-search input { min-width: 0; flex: 1; }
    .pack-result { margin-top: 16px; padding: 16px; border: 1px solid #e8eee4; border-radius: 9px; background: #f8faf6; }
    .pack-result h4 { margin: 0 0 12px; color: #31523b; font-size: 13px; }
    .pack-message { margin: 0 0 12px; padding: 8px 12px; border-radius: 6px; font-size: 12px; background: #e8f5e9; color: #2e7d32; }
    .pack-message.warning { background: #fff3e0; color: #e65100; }
    .pack-list { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    .pack-item { padding: 6px 12px; background: white; border: 1px solid #d0d8d0; border-radius: 4px; font-family: monospace; font-size: 12px; }
    .confirmation-area { padding-top: 12px; border-top: 1px solid #e8eee4; }

    /* PickList Styles */
    .picklist-container { display: grid; grid-template-columns: 1fr auto 1fr; gap: 16px; align-items: start; margin-bottom: 16px; }
    .picklist-column { display: flex; flex-direction: column; min-height: 300px; }
    .picklist-column h4 { margin: 0 0 8px; font-size: 12px; color: #31523b; font-weight: 600; }
    .picklist-search { margin-bottom: 8px; }
    .search-input { width: 100%; padding: 8px 12px; border: 1px solid #c8d0c8; border-radius: 6px; font-size: 12px; box-sizing: border-box; }
    .picklist-list { flex: 1; overflow-y: auto; border: 1px solid #c8d0c8; border-radius: 6px; max-height: 350px; min-height: 200px; }
    .picklist-item { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; cursor: pointer; font-size: 12px; transition: background 0.15s; }
    .picklist-item:last-child { border-bottom: none; }
    .picklist-item:hover { background: #f0f5f0; }
    .picklist-item.selected { background: #d4e6d5; color: #2e7d32; font-weight: 500; }
    .picklist-empty { padding: 20px; text-align: center; color: #999; font-size: 12px; }
    .picklist-controls { display: flex; flex-direction: column; gap: 8px; align-items: center; padding-top: 40px; }
    .picklist-controls .module-button { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; padding: 0; font-size: 16px; }
    .picklist-controls .arrow { display: block; }
    .refresh-icon { display: inline-block; animation: spin 1s linear infinite; margin-right: 4px; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .form-actions { display: flex; gap: 12px; margin-top: 16px; flex-wrap: wrap; }

    /* Sub-tabs */
    .sub-tabs {
      display: flex; gap: 4px; margin-top: 8px; padding: 4px; background: #f5f7f5; border-radius: 8px;
      border: 1px solid #e8eee4;
    }
    .sub-tabs a {
      padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 500; color: #526055;
      text-decoration: none; transition: all 0.15s;
    }
    .sub-tabs a:hover { background: #e8f0e8; color: #31523b; }
    .sub-tabs a.active { background: #315c3f; color: white; }

    .notice.info { background: #e3f2fd; color: #1565c0; border-color: #bbdefb; }

    /* ===== RENONCIATION STYLES ===== */
    .renonciation-module { display: flex; flex-direction: column; gap: 16px; }

    /* Cards */
    .gv-card { border: 1px solid #e8eee4; border-radius: 9px; background: #fff; overflow: hidden; }
    .gv-card-head { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: #f5f7f5; border-bottom: 1px solid #e8eee4; }
    .gv-card-head i { color: #315c3f; font-size: 16px; }
    .gv-card-head > span:first-child { font-weight: 600; color: #31523b; font-size: 14px; }
    .gv-card-subtitle { color: #78857a; font-size: 11px; margin-left: auto; }
    .gv-card-body { padding: 16px; }

    /* Search sections */
    .search-section { margin-bottom: 16px; }
    .search-section:last-of-type { margin-bottom: 8px; }
    .search-section-title { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 12px; color: #31523b; font-weight: 600; }
    .search-section-title i { color: #315c3f; }
    .search-section-number { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; background: #315c3f; color: white; border-radius: 50%; font-size: 11px; font-weight: 700; }

    .search-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .search-grid-identification { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .search-grid-dates { grid-template-columns: repeat(2, 1fr); max-width: 480px; }

    .et-fld { display: flex; flex-direction: column; gap: 4px; }
    .et-fld label { font-size: 11px; font-weight: 500; color: #526055; }
    .et-fld .form-input,
    .et-fld .form-select { padding: 8px 12px; border: 1px solid #c8d0c8; border-radius: 6px; font-size: 12px; box-sizing: border-box; background: white; }
    .et-fld .form-input:focus,
    .et-fld .form-select:focus { outline: none; border-color: #315c3f; box-shadow: 0 0 0 2px rgba(49, 92, 63, 0.15); }
    .et-fld .form-input[disabled],
    .et-fld .form-select[disabled] { background: #f5f7f5; color: #999; cursor: not-allowed; }

    .rn-fld { display: flex; flex-direction: column; gap: 4px; }
    .rn-fld label { font-size: 11px; font-weight: 500; color: #526055; }
    .rn-radio { display: flex; gap: 24px; flex-wrap: wrap; }
    .rn-radio label { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; color: #31523b; }
    .rn-radio.disabled { opacity: 0.6; pointer-events: none; }
    .rn-radio input[type="radio"] { accent-color: #315c3f; width: 16px; height: 16px; }

    .rn-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; align-items: start; }

    /* Search footer */
    .search-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; padding-top: 12px; border-top: 1px solid #eef0ee; flex-wrap: wrap; gap: 12px; }
    .search-footer-hint { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #78857a; }
    .search-footer-hint i { color: #315c3f; }
    .rn-actions { display: flex; gap: 8px; }

    /* Buttons */
    .module-button { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 500; border: none; cursor: pointer; transition: all 0.15s; white-space: nowrap; }
    .module-button:disabled { opacity: 0.6; cursor: not-allowed; }
    .module-button.secondary { background: #f0f2f0; color: #526055; border: 1px solid #d0d8d0; }
    .module-button.secondary:hover:not(:disabled) { background: #e4e8e4; }
    .module-button.gv-btn-main { background: #315c3f; color: white; }
    .module-button.gv-btn-main:hover:not(:disabled) { background: #2a5238; }
    .module-button.danger { background: #c62828; color: white; }
    .module-button.danger:hover:not(:disabled) { background: #b71c1c; }
    .module-button.loading { position: relative; color: transparent; }
    .module-button.loading::after { content: ''; position: absolute; width: 16px; height: 16px; border: 2px solid transparent; border-top-color: currentColor; border-radius: 50%; animation: spin 0.8s linear infinite; }

    .rn-btn-reset { color: #e65100; border-color: #ffccbc; background: #fff3e0; }
    .rn-btn-reset:hover:not(:disabled) { background: #ffe0b2; }

    /* Exports */
    .rn-exports { display: flex; gap: 8px; margin-bottom: 12px; }
    .rn-export { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: #f5f7f5; border: 1px solid #e8eee4; border-radius: 6px; font-size: 11px; color: #31523b; cursor: pointer; transition: all 0.15s; }
    .rn-export:hover:not(:disabled) { background: #e8f0e8; border-color: #315c3f; }
    .rn-export:disabled { opacity: 0.5; cursor: not-allowed; }
    .rn-export i { font-size: 13px; }
    .rn-export i.fa-file-excel-o { color: #2e7d32; }
    .rn-export i.fa-file-pdf-o { color: #c62828; }

    /* Data table */
    .data-table-container { overflow-x: auto; }
    .et-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .et-table th { padding: 10px 8px; background: #f5f7f5; color: #31523b; font-weight: 600; text-align: left; border-bottom: 2px solid #e8eee4; white-space: nowrap; }
    .et-table td { padding: 10px 8px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
    .et-table tbody tr { cursor: pointer; transition: background 0.15s; }
    .et-table tbody tr:hover { background: #f5faf5; }
    .et-table tbody tr.selected { background: #e8f5e9; }
    .et-row1 { background: #fff; }
    .et-row2 { background: #fafbfa; }
    .et-strong { font-weight: 600; color: #31523b; }
    .et-num { text-align: right; font-variant-numeric: tabular-nums; font-family: monospace; }
    .et-badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
    .et-badge-ok { background: #e8f5e9; color: #2e7d32; }
    .et-badge-warn { background: #fff3e0; color: #e65100; }
    .et-badge-off { background: #f5f5f5; color: #9e9e9e; }

    /* Detail section */
    .et-detail { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .et-box { padding: 12px; background: #f8faf6; border: 1px solid #e8eee4; border-radius: 8px; }
    .et-box-title { margin: 0 0 10px; padding-bottom: 8px; border-bottom: 1px solid #e8eee4; font-size: 11px; font-weight: 600; color: #31523b; text-transform: uppercase; letter-spacing: 0.5px; }
    .et-kv { display: flex; justify-content: space-between; gap: 8px; padding: 4px 0; font-size: 11px; }
    .et-kv span { color: #78857a; }
    .et-kv b { color: #31523b; font-weight: 600; text-align: right; min-width: 0; word-break: break-word; }

    /* Info / Note */
    .rn-info { display: flex; align-items: flex-start; gap: 8px; padding: 12px; background: #e3f2fd; border: 1px solid #bbdefb; border-radius: 8px; color: #1565c0; font-size: 12px; }
    .rn-info i { margin-top: 2px; color: #1565c0; }
    .rn-note { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #fff3e0; border: 1px solid #ffe0b2; border-radius: 8px; color: #e65100; font-size: 11px; margin-top: 8px; }
    .rn-note i { color: #e65100; }

    /* Confirmation Dialog */
    .dialog-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .confirm-dialog { background: white; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.15); max-width: 420px; width: 100%; overflow: hidden; animation: dialogIn 0.2s ease; }
    @keyframes dialogIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    .dc-confirm-head { display: flex; align-items: flex-start; gap: 12px; padding: 20px 20px 12px; }
    .dc-confirm-icon { color: #e65100; font-size: 24px; margin-top: 2px; flex-shrink: 0; }
    .dc-confirm-text { color: #31523b; font-size: 13px; line-height: 1.5; }
    .up-footer { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 16px 16px; border-top: 1px solid #e8eee4; background: #f5f7f5; }
    .star-dialog-cancel { color: #526055; }
    .dc-btn-completer { background: #315c3f; color: white; }
    .dc-btn-completer:hover:not(:disabled) { background: #2a5238; }

    /* Responsive */
    @media (max-width: 900px) {
      .et-detail { grid-template-columns: 1fr; }
      .search-grid { grid-template-columns: 1fr; }
      .rn-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class FinanceComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly contratService = inject(ContratService);

  operation: FinanceOperation = 'encaissement';
  contracts: ContratDto[] = [];
  contractSearch = '';
  selectedContractId = '';
  modePaiement: 'PRELEVEMENT_COMPTE' | 'VIREMENT' | 'CHEQUE' | 'ESPECES' = 'PRELEVEMENT_COMPTE';
  montant = 0;
  referenceBancaire = '';
  dateValeur = new Date().toISOString().slice(0, 10);
  motif = '';
  rembourser = true;
  loading = true;
  submitting = false;
  error = '';
  feedback = '';

  // Annulation specific state
  annulationType = signal<AnnulationType>('adhesion');

  // Adhesion annulation (pickList)
  sourceAdhesions: AdhesionItem[] = [];
  targetAdhesions: AdhesionItem[] = [];
  adhesionSourceSearch = '';
  adhesionTargetSearch = '';

  // Pack annulation
  packNumPolice = '';
  packPoliceDTO = signal<PackPoliceDTO | null>(null);
  packConfirm = false;
  packSubmitting = false;
  packError = '';
  packInfo = '';

  // Renonciation state
  renonciationCriteria = signal<RenonciationSearchCriteria>({
    libelleProduit: '',
    nadhesion: '',
    cin: '',
    codeSociete: '',
    codeAgence: '',
    from: null,
    to: null,
  });

  // String-based date fields for two-way binding with <input type="date">
  dateDebutStr = '';
  dateFinStr = '';

  // Reference data (mocked per profile)
  renonciationProduits = signal<RenonciationProduit[]>([
    { libelleProduit: 'INCENDIE', codeProduit: 'INC' },
    { libelleProduit: 'ASSISTANCE VOYAGE', codeProduit: 'AV' },
    { libelleProduit: 'HAYYA', codeProduit: 'HAY' },
    { libelleProduit: 'TD', codeProduit: 'TD' },
    { libelleProduit: 'GRELE', codeProduit: 'GRE' },
    { libelleProduit: 'AGRICOLE', codeProduit: 'AGR' },
    { libelleProduit: 'MRH', codeProduit: 'MRH' },
    { libelleProduit: 'AVENIR JEUNESSE', codeProduit: 'AVJ' },
  ]);
  renonciationSocietes = signal<RenonciationSociete[]>([
    { codeSociete: 'S01', libelleSociete: 'SOCIÉTÉ TUNISIENNE D\'ASSURANCES' },
    { codeSociete: 'S02', libelleSociete: 'COMAR' },
    { codeSociete: 'S03', libelleSociete: 'STAR' },
  ]);

  renonciationAdhesions: RenonciationAdhesion[] = [];
  filteredRenonciationAdhesions: RenonciationAdhesion[] = [];
  selectedRenonciationAdhesion: RenonciationAdhesion | null = null;
  renonciationDetail: RenonciationDetail | null = null;
  renonciationLoading = false;
  renonciationError = '';
  renonciationFeedback = '';
  renonciationSaving = false;

  // Confirmation dialog
  showConfirmDialog = false;

  // Form fields for modification
  selectedFrac = '';
  selectedModePaie: '1' | '2' = '1';
  selectedJourPrelevement = '';
  selectedMoisPrelevement = '';

  // Initial values for modification detection
  initialFrac = '';
  initialModePaie: '1' | '2' = '1';
  initialJourPrelevement = '';
  initialMoisPrelevement = '';

  // Modification detection
  get modificationDetectee(): boolean {
    return (
      this.selectedFrac !== this.initialFrac ||
      this.selectedModePaie !== this.initialModePaie ||
      this.selectedJourPrelevement !== this.initialJourPrelevement ||
      this.selectedMoisPrelevement !== this.initialMoisPrelevement
    );
  }

  // Profile-based visibility
  get afficherProduit(): boolean {
    return this.auth.currentUser()?.profilCode === 'MSTA' || this.auth.currentUser()?.profilCode === 'PSTA';
  }
  get afficherSociete(): boolean {
    return this.auth.currentUser()?.profilCode === 'MSTA' || this.auth.currentUser()?.profilCode === 'PSTA';
  }
  get afficherAgence(): boolean {
    return this.auth.currentUser()?.profilCode === 'PSTA';
  }

  filteredSourceAdhesions = computed(() =>
    this.sourceAdhesions.filter(item =>
      item.numeroAdhesion.toLowerCase().includes(this.adhesionSourceSearch.toLowerCase())
    )
  );

  filteredTargetAdhesions = computed(() =>
    this.targetAdhesions.filter(item =>
      item.numeroAdhesion.toLowerCase().includes(this.adhesionTargetSearch.toLowerCase())
    )
  );

  get heading(): string {
    if (this.operation === 'versement') return 'Versement libre';
    if (this.operation === 'annulation') {
      const type = this.annulationType();
      if (type === 'adhesion') return 'Annulation d\'adhésion';
      if (type === 'pack') return 'Annulation de pack';
      return 'Renonciation';
    }
    return 'Encaissement terme';
  }

  get eligibleContracts(): ContratDto[] {
    return this.contracts.filter((contract) =>
      contract.statut !== 'ANNULE' &&
      (this.operation !== 'versement' || contract.produitCode === 'UNIVERSITY_INVESTI'),
    );
  }

  get filteredEligibleContracts(): ContratDto[] {
    const query = this.contractSearch.trim().toLocaleLowerCase();
    if (!query) return this.eligibleContracts;
    const matching = this.eligibleContracts.filter((contract) => [
      contract.numeroPolice ?? '',
      contract.souscripteurNom,
      contract.souscripteurCin ?? '',
    ].some((value) => value.toLocaleLowerCase().includes(query)));
    const selected = this.activeContract;
    return selected && !matching.some((contract) => contract.nPolice === selected.nPolice)
      ? [selected, ...matching]
      : matching;
  }

  get activeContract(): ContratDto | undefined {
    return this.eligibleContracts.find((contract) => contract.nPolice === this.selectedContractId);
  }

  ngOnInit(): void {
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
      const operation = data['operation'];
      if (operation === 'versement' || operation === 'annulation' || operation === 'encaissement') {
        this.operation = operation;
      }
      if (this.operation === 'annulation') {
        this.loadAdhesions();
      } else {
        this.loadContracts();
      }
    });
  }

  loadContracts(): void {
    this.loading = true;
    this.error = '';
    this.contratService.rechercher({ q: this.contractSearch.trim() || undefined }).subscribe({
      next: (contracts) => {
        this.contracts = contracts;
        const selected = this.eligibleContracts.find((contract) => contract.nPolice === this.selectedContractId)
          ?? this.eligibleContracts[0];
        this.selectedContractId = selected?.nPolice ?? '';
        this.setDefaultAmount(selected);
        this.loading = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les contrats.');
        this.loading = false;
      },
    });
  }

  loadAdhesions(): void {
    this.loading = true;
    this.error = '';
    // LOT 02 Type 3 : GET/POST /finance/adhesions-annulation = domaine absent du
    // backend Spring v4 (services AdhesionAnnulationService/PackAnnulationService du
    // legacy Node, hors périmètre LOT 02) — gap conservé, surfacé à l'utilisateur.
    this.http.get<{ adhesions: string[] }>('/api/v1/finance/adhesions-annulation').subscribe({
      next: (response) => {
        // Initialiser: toutes dans source, aucune dans target
        this.sourceAdhesions = response.adhesions.map(a => ({ numeroAdhesion: a, selected: false }));
        this.targetAdhesions = [];
        this.loading = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les adhésions (domaine d’annulation d’adhésion non disponible sur l’API v1).');
        this.loading = false;
      },
    });
  }

  searchContracts(): void {
    this.loadContracts();
  }

  onContractChange(id: string): void {
    this.selectedContractId = id;
    this.setDefaultAmount(this.activeContract);
  }

  setAnnulationType(type: AnnulationType): void {
    this.annulationType.set(type);
    this.packPoliceDTO.set(null);
    this.packNumPolice = '';
    this.packError = '';
    this.packInfo = '';
    this.packConfirm = false;
    this.feedback = '';
    this.error = '';
  }

  // PickList methods for adhesion annulation
  toggleAdhesionSelection(item: AdhesionItem, list: 'source' | 'target'): void {
    item.selected = !item.selected;
  }

  hasSelectedSource(): boolean {
    return this.sourceAdhesions.some(item => item.selected);
  }

  hasSelectedTarget(): boolean {
    return this.targetAdhesions.some(item => item.selected);
  }

  moveSelectedToTarget(): void {
    const selected = this.sourceAdhesions.filter(item => item.selected);
    this.sourceAdhesions = this.sourceAdhesions.filter(item => !item.selected);
    this.targetAdhesions.push(...selected.map(item => ({ ...item, selected: false })));
  }

  moveAllToTarget(): void {
    this.targetAdhesions.push(...this.sourceAdhesions.map(item => ({ ...item, selected: false })));
    this.sourceAdhesions = [];
  }

  moveSelectedToSource(): void {
    const selected = this.targetAdhesions.filter(item => item.selected);
    this.targetAdhesions = this.targetAdhesions.filter(item => !item.selected);
    this.sourceAdhesions.push(...selected.map(item => ({ ...item, selected: false })));
  }

  moveAllToSource(): void {
    this.sourceAdhesions.push(...this.targetAdhesions.map(item => ({ ...item, selected: false })));
    this.targetAdhesions = [];
  }

  filterAdhesions(): void {
    // Computed handles filtering, this just triggers change detection
  }

  confirmAnnulationAdhesion(): void {
    if (this.targetAdhesions.length === 0) return;
    this.submitting = true;
    this.error = '';
    this.feedback = '';

    const numerosAdhesion = this.targetAdhesions.map(item => item.numeroAdhesion);
    // LOT 02 Type 3 : POST /finance/adhesions-annulation absent du backend Spring v4 (gap).
    this.http.post('/api/v1/finance/adhesions-annulation', { numerosAdhesion }).subscribe({
      next: (response: any) => {
        this.feedback = response.message || `${response.count} adhésion(s) annulée(s) avec succès`;
        this.submitting = false;
        this.loadAdhesions(); // Rafraîchir la liste
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, "L'annulation des adhésions a échoué.");
        this.submitting = false;
      },
    });
  }

  onPackNumPoliceInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.packNumPolice = input.value.replace(/[^0-9]/g, '');
  }

  // Pack annulation methods
  searchPack(): void {
    if (!this.packNumPolice.trim()) return;
    this.packSubmitting = true;
    this.packError = '';
    this.packInfo = '';
    this.packPoliceDTO.set(null);

    // LOT 02 Type 3 : POST /finance/pack-annulation/chercher absent du backend Spring v4 (gap).
    this.http.post<PackPoliceDTO>('/api/v1/finance/pack-annulation/chercher', { numPolice: this.packNumPolice }).subscribe({
      next: (pack) => {
        this.packPoliceDTO.set(pack);
        this.packSubmitting = false;
        if (pack.etat === 2) {
          this.packError = pack.msg;
        } else {
          this.packInfo = pack.msg;
        }
      },
      error: (error: unknown) => {
        this.packError = getApiErrorMessage(error, 'La recherche du pack a échoué.');
        this.packSubmitting = false;
      },
    });
  }

  confirmAnnulationPack(): void {
    const pack = this.packPoliceDTO();
    if (!pack || pack.list.length === 0 || !this.packConfirm) return;
    this.packSubmitting = true;
    this.packError = '';

    // LOT 02 Type 3 : POST /finance/pack-annulation/confirmer absent du backend Spring v4 (gap).
    this.http.post('/api/v1/finance/pack-annulation/confirmer', { packPoliceDTO: pack }).subscribe({
      next: (response: any) => {
        this.feedback = response.message || 'Pack annulé avec succès';
        this.packSubmitting = false;
        this.packPoliceDTO.set(null);
        this.packNumPolice = '';
        this.packConfirm = false;
      },
      error: (error: unknown) => {
        this.packError = getApiErrorMessage(error, "L'annulation du pack a échoué.");
        this.packSubmitting = false;
      },
    });
  }

  submit(): void {
    if (!this.activeContract) return;
    this.submitting = true;
    this.error = '';
    this.feedback = '';

    if (this.operation === 'annulation') {
      // LOT 02 (Type 1) : alias legacy /finance/annulation republié en
      // POST /api/v1/contrats/finance/annulation — corps AnnulationFinanceRequest
      // { contratId (id numérique du contrat), motif, rembourser } ; réponse G2 { ok: true }.
      const contrat = this.activeContract;
      if (contrat.id === undefined) {
        this.error = "L’identifiant du contrat est requis pour l’annulation et n’est pas disponible.";
        this.submitting = false;
        return;
      }
      this.http.post<{ ok: boolean }>('/api/v1/contrats/finance/annulation', {
        contratId: contrat.id,
        motif: this.motif,
        rembourser: this.rembourser,
      }).subscribe({
        next: () => {
          this.feedback = `Le contrat ${contrat.numeroPolice} a été annulé.`;
          this.motif = '';
          this.submitting = false;
          this.loadContracts();
        },
        error: (error: unknown) => {
          this.error = getApiErrorMessage(error, "L'annulation du contrat a échoué.");
          this.submitting = false;
        },
      });
      return;
    }

    const key = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${this.activeContract.nPolice}-${Date.now()}`;
    const headers = new HttpHeaders({ 'X-Idempotency-Key': key });
    this.http.post<EncaissementResponse>(
      '/api/v1/encaissements/finance/encaissement',
      {
        contratId: this.activeContract.nPolice,
        typeOperation: this.operation === 'versement' ? 'VERSEMENT_LIBRE' : 'ENCAISSEMENT_TERME',
        modePaiement: this.modePaiement,
        montant: this.montant,
        referenceBancaire: this.referenceBancaire,
        dateValeur: this.dateValeur,
      },
      { headers },
    ).subscribe({
      next: (response) => {
        this.feedback = `Quittance ${response.numeroQuittance} émise. Montant : ${response.montant.toFixed(3)} TND.`;
        this.referenceBancaire = '';
        this.submitting = false;
        this.loadContracts();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, "L'opération financière a échoué.");
        this.submitting = false;
      },
    });
  }

  getSubmitButtonLabel(): string {
    if (this.submitting) return 'Traitement…';
    if (this.operation === 'annulation') return 'Confirmer l\'annulation';
    if (this.operation === 'versement') return 'Enregistrer le versement';
    return 'Enregistrer l\'encaissement';
  }

  private setDefaultAmount(contract: ContratDto | undefined): void {
    if (!contract) {
      this.montant = 0;
    } else if (this.operation === 'encaissement') {
      this.montant = Math.max(0, Number(((contract.primeTtc ?? 0) - (contract.montantEncaisse ?? 0)).toFixed(3)));
    } else if (this.operation === 'versement') {
      this.montant = 1000;
    }
  }

  // ===== RENONCIATION METHODS =====

  onCriteriaChange(value: string, field: keyof RenonciationSearchCriteria): void {
    this.renonciationCriteria.update(c => ({ ...c, [field]: value }));
  }

  onDateDebutChange(value: string): void {
    this.dateDebutStr = value;
    this.renonciationCriteria.update(c => ({ ...c, from: value ? new Date(value) : null }));
  }

  onDateFinChange(value: string): void {
    this.dateFinStr = value;
    this.renonciationCriteria.update(c => ({ ...c, to: value ? new Date(value) : null }));
  }

  reinitialiserRenonciation(): void {
    this.renonciationCriteria.set({
      libelleProduit: '',
      nadhesion: '',
      cin: '',
      codeSociete: '',
      codeAgence: '',
      from: null,
      to: null,
    });
    this.dateDebutStr = '';
    this.dateFinStr = '';
    this.renonciationAdhesions = [];
    this.filteredRenonciationAdhesions = [];
    this.selectedRenonciationAdhesion = null;
    this.renonciationDetail = null;
    this.renonciationError = '';
    this.renonciationFeedback = '';
  }

  chercherRenonciation(): void {
    this.renonciationLoading = true;
    this.renonciationError = '';
    this.renonciationFeedback = '';

    const criteria = this.renonciationCriteria();
    const params = new URLSearchParams();
    if (criteria.libelleProduit) params.set('libelleProduit', criteria.libelleProduit);
    if (criteria.nadhesion) params.set('nadhesion', criteria.nadhesion);
    if (criteria.cin) params.set('cin', criteria.cin);
    if (criteria.codeSociete) params.set('codeSociete', criteria.codeSociete);
    if (criteria.codeAgence) params.set('codeAgence', criteria.codeAgence);
    if (criteria.from) params.set('from', criteria.from.toISOString().split('T')[0]);
    if (criteria.to) params.set('to', criteria.to.toISOString().split('T')[0]);

    // GAP: Endpoint POST /api/v1/finance/renonciation/chercher does not exist in backend
    this.surfaceGap('POST /api/v1/finance/renonciation/chercher', 'Recherche contrats renonciation', params.toString());

    // Mock data for UI development (remove when backend is ready)
    this.renonciationAdhesions = this.generateMockRenonciationData(criteria);
    this.filteredRenonciationAdhesions = [...this.renonciationAdhesions];
    this.renonciationLoading = false;
    this.renonciationFeedback = `${this.renonciationAdhesions.length} contrat(s) trouvé(s)`;
  }

  private generateMockRenonciationData(criteria: RenonciationSearchCriteria): RenonciationAdhesion[] {
    // Mock data - replace with real API response
    const mockData: RenonciationAdhesion[] = [
      {
        nadhesion: 'ADH-2024-001234',
        police: { nPolice: 'POL-INC-001', codProdui: { libelleProduit: 'INCENDIE', codeProduit: 'INC' } },
        utilisateur: { agence: { codeAgence: 'AG001' } },
        client: { identifiant: '07451234', nomClient: 'BEN AHMED', prenomClient: 'Mohamed' },
        mtPrime: 1250.000, taxe: 187.500, cout: 15.000,
        modePaiementHayya: [{ modep: 1 }],
        etat: 'V',
        datcreation: '2024-01-15T10:30:00',
        codeSociete: 'S01',
      },
      {
        nadhesion: 'ADH-2024-001235',
        police: { nPolice: 'POL-AV-002', codProdui: { libelleProduit: 'ASSISTANCE VOYAGE', codeProduit: 'AV' } },
        utilisateur: { agence: { codeAgence: 'AG002' } },
        client: { identifiant: '12345678', nomClient: 'TRABELSI', prenomClient: 'Fatma' },
        mtPrime: 450.000, taxe: 67.500, cout: 8.000,
        modePaiementHayya: [{ modep: 2 }],
        etat: 'V',
        datcreation: '2024-02-20T14:15:00',
        codeSociete: 'S02',
      },
      {
        nadhesion: 'ADH-2024-001236',
        police: { nPolice: 'POL-HAY-003', codProdui: { libelleProduit: 'HAYYA', codeProduit: 'HAY' } },
        utilisateur: { agence: { codeAgence: 'AG001' } },
        client: { identifiant: '08765432', nomClient: 'GHARBI', prenomClient: 'Ahmed' },
        mtPrime: 890.000, taxe: 133.500, cout: 12.000,
        modePaiementHayya: [{ modep: 2 }],
        etat: 'N',
        datcreation: '2024-03-10T09:45:00',
        codeSociete: 'S01',
      },
    ];

    // Apply filters
    return mockData.filter(item => {
      if (criteria.libelleProduit && item.police.codProdui.libelleProduit !== criteria.libelleProduit) return false;
      if (criteria.nadhesion && !item.nadhesion.includes(criteria.nadhesion)) return false;
      if (criteria.cin && !item.client.identifiant.includes(criteria.cin)) return false;
      if (criteria.codeSociete && item.codeSociete !== criteria.codeSociete) return false;
      if (criteria.codeAgence && item.utilisateur.agence.codeAgence !== criteria.codeAgence) return false;
      if (criteria.from && new Date(item.datcreation) < criteria.from) return false;
      if (criteria.to && new Date(item.datcreation) > criteria.to) return false;
      return true;
    });
  }

  onRowSelect(item: RenonciationAdhesion): void {
    this.selectedRenonciationAdhesion = item;
    this.loadRenonciationDetail(item.nadhesion);
  }

  loadRenonciationDetail(nadhesion: string): void {
    // GAP: Endpoint GET /api/v1/finance/renonciation/detail/{nadhesion} does not exist in backend
    this.surfaceGap('GET /api/v1/finance/renonciation/detail/' + nadhesion, 'Détail contrat renonciation', '');

    // Mock detail data for UI development
    this.renonciationDetail = {
      nadhesion,
      police: { codProdui: { libelleProduit: this.selectedRenonciationAdhesion!.police.codProdui.libelleProduit } },
      utilisateur: { agence: { codeAgence: this.selectedRenonciationAdhesion!.utilisateur.agence.codeAgence } },
      client: { identifiant: this.selectedRenonciationAdhesion!.client.identifiant, nomClient: this.selectedRenonciationAdhesion!.client.nomClient, prenomClient: this.selectedRenonciationAdhesion!.client.prenomClient },
      mtPrime: this.selectedRenonciationAdhesion!.mtPrime,
      taxe: this.selectedRenonciationAdhesion!.taxe,
      cout: this.selectedRenonciationAdhesion!.cout,
      datcreation: this.selectedRenonciationAdhesion!.datcreation,
      libelleFractionnementInitial: 'Annuel',
      modePaieActuel: this.selectedRenonciationAdhesion!.modePaiementHayya?.[0]?.modep === 2 ? '2' : '1',
      jourPrelevementActuel: '05',
      moisPrelevementActuel: '01',
      modePaiementModifiable: true,
      modeFige: false,
      modificationDetectee: false,
      listeFractionnements: ['Annuel', 'Semestriel', 'Trimestriel', 'Mensuel'],
      joursDisponibles: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28'],
      moisDisponibles: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'],
      afficherJourBlock: true,
      afficherMois: false,
    };

    // Initialize form values
    this.selectedFrac = this.renonciationDetail.libelleFractionnementInitial;
    this.selectedModePaie = this.renonciationDetail.modePaieActuel;
    this.selectedJourPrelevement = this.renonciationDetail.jourPrelevementActuel ?? '';
    this.selectedMoisPrelevement = this.renonciationDetail.moisPrelevementActuel ?? '';

    // Store initial values for modification detection
    this.initialFrac = this.selectedFrac;
    this.initialModePaie = this.selectedModePaie;
    this.initialJourPrelevement = this.selectedJourPrelevement;
    this.initialMoisPrelevement = this.selectedMoisPrelevement;
  }

  onFracChange(value: string): void {
    this.selectedFrac = value;
  }

  onModeChange(value: '1' | '2'): void {
    this.selectedModePaie = value;
    // When mode changes to Direct (1), clear prelevement fields
    if (value === '1') {
      this.selectedJourPrelevement = '';
      this.selectedMoisPrelevement = '';
    }
  }

  onJourChange(value: string): void {
    this.selectedJourPrelevement = value;
  }

  annulerSelectionRenonciation(): void {
    this.selectedRenonciationAdhesion = null;
    this.renonciationDetail = null;
    this.selectedFrac = '';
    this.selectedModePaie = '1';
    this.selectedJourPrelevement = '';
    this.selectedMoisPrelevement = '';
  }

  openConfirmModification(): void {
    if (this.modificationDetectee) {
      this.showConfirmDialog = true;
    }
  }

  closeConfirmDialog(): void {
    this.showConfirmDialog = false;
  }

  confirmerModification(): void {
    if (!this.selectedRenonciationAdhesion || !this.renonciationDetail) return;

    this.renonciationSaving = true;
    this.renonciationError = '';
    this.renonciationFeedback = '';

    const payload = {
      nadhesion: this.selectedRenonciationAdhesion.nadhesion,
      fractionnement: this.selectedFrac,
      modePaiement: this.selectedModePaie,
      jourPrelevement: this.selectedJourPrelevement || null,
      moisPrelevement: this.selectedMoisPrelevement || null,
    };

    // GAP: Endpoint PUT /api/v1/finance/renonciation/modifier does not exist in backend
    this.surfaceGap('PUT /api/v1/finance/renonciation/modifier', 'Enregistrement modification renonciation', JSON.stringify(payload));

    // Simulate API call
    setTimeout(() => {
      this.renonciationSaving = false;
      this.renonciationFeedback = 'Modification enregistrée avec succès (simulation - API manquante)';
      this.showConfirmDialog = false;

      // Update local data
      if (this.renonciationDetail) {
        this.renonciationDetail.libelleFractionnementInitial = this.selectedFrac;
        this.renonciationDetail.modePaieActuel = this.selectedModePaie;
        this.renonciationDetail.jourPrelevementActuel = this.selectedJourPrelevement || undefined;
        this.renonciationDetail.moisPrelevementActuel = this.selectedMoisPrelevement || undefined;
        this.renonciationDetail.modificationDetectee = false;
      }

      // Reset initial values
      this.initialFrac = this.selectedFrac;
      this.initialModePaie = this.selectedModePaie;
      this.initialJourPrelevement = this.selectedJourPrelevement;
      this.initialMoisPrelevement = this.selectedMoisPrelevement;
    }, 1000);
  }

  exportExcel(): void {
    // GAP: Export Excel endpoint not implemented in backend
    this.surfaceGap('GET /api/v1/finance/renonciation/export/excel', 'Export Excel renonciation', '');
    this.renonciationFeedback = 'Export Excel non disponible (backend manquant)';
  }

  exportPdf(): void {
    // GAP: Export PDF endpoint not implemented in backend
    this.surfaceGap('GET /api/v1/finance/renonciation/export/pdf', 'Export PDF renonciation', '');
    this.renonciationFeedback = 'Export PDF non disponible (backend manquant)';
  }

  getModePaiementLabel(item: RenonciationAdhesion): string {
    return item.modePaiementHayya?.[0]?.modep === 2 ? 'Prélèvement' : 'Direct';
  }

  getEtatLabel(etat: 'V' | 'E' | 'A' | 'N'): string {
    const labels: Record<'V' | 'E' | 'A' | 'N', string> = {
      'V': 'Valide',
      'E': 'Échue',
      'A': 'Annulée',
      'N': 'Nouvelle',
    };
    return labels[etat] ?? etat;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  private surfaceGap(endpoint: string, description: string, payload: string): void {
    console.warn(`[RENONCIATION GAP] ${description}: ${endpoint}`, payload ? { payload } : '');
    // Could also push to a gap tracking service
  }
}