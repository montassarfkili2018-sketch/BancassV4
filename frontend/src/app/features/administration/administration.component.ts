import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { Agence, ArchitectureTreeNode, Parametre, PermissionCode, Profil, Societe, Utilisateur } from '@shared/bancassurance';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { PaginationComponent } from '../../shared/pagination.component';

type AdminSection = 'utilisateurs' | 'profils' | 'agences' | 'societes' | 'conventions' | 'parametres';

interface AdminOverview {
  utilisateurs: Utilisateur[];
  profils: Profil[];
  agences: Agence[];
  societes: Societe[];
  parametres: Parametre[];
}

const PERMISSIONS: Array<{ code: PermissionCode; label: string }> = [
  { code: 'DASHBOARD_VIEW', label: 'Tableau de bord' },
  { code: 'SOUSCRIPTION_CREATE', label: 'Créer des souscriptions' },
  { code: 'DOCUMENTS_UPLOAD', label: 'Déposer des pièces' },
  { code: 'DOCUMENTS_VALIDATE', label: 'Valider des pièces' },
  { code: 'FINANCE_ENCAISSEMENT', label: 'Encaissement terme' },
  { code: 'FINANCE_VERSEMENT_LIBRE', label: 'Versement libre' },
  { code: 'FINANCE_ANNULATION', label: 'Annulation de contrat' },
  { code: 'CONSULTATION_CONTRATS', label: 'Consulter contrats et clients' },
  { code: 'CONSULTATION_REGLEMENTS', label: 'Consulter règlements' },
  { code: 'CONSULTATION_HISTORIQUE', label: 'Consulter historique' },
  { code: 'ADMIN_UTILISATEURS', label: 'Gérer utilisateurs' },
  { code: 'ADMIN_PROFILS', label: 'Gérer profils' },
  { code: 'ADMIN_AGENCES', label: 'Gérer agences' },
  { code: 'ADMIN_PARAMETRAGE', label: 'Gérer paramètres' },
  { code: 'SCOPE_ALL_AGENCIES', label: 'Accès multi-agences' },
];

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PaginationComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div><div class="module-kicker">Administration</div><h1>{{ heading }}</h1><p>Gérez les référentiels, les habilitations, les agences et les paramètres.</p></div>
      </header>
      <nav class="module-tabs" aria-label="Administration">
        @if (auth.hasPermission('ADMIN_AGENCES')) { <a routerLink="/administration/societes" routerLinkActive="active">Sociétés</a> }
        @if (auth.hasPermission('ADMIN_AGENCES')) { <a routerLink="/administration/agences" routerLinkActive="active">Agences</a> }
        @if (auth.hasPermission('ADMIN_AGENCES')) { <a routerLink="/administration/conventions" routerLinkActive="active">Conventions</a> }
        @if (auth.hasPermission('ADMIN_UTILISATEURS')) { <a routerLink="/administration/utilisateurs" routerLinkActive="active">Utilisateurs</a> }
        @if (auth.hasPermission('ADMIN_PROFILS')) { <a routerLink="/administration/profils" routerLinkActive="active">Profils &amp; habilitations</a> }
        @if (auth.hasPermission('ADMIN_PARAMETRAGE')) { <a routerLink="/administration/parametres" routerLinkActive="active">Paramétrage &amp; sources</a> }
        @if (auth.hasPermission('ADMIN_PARAMETRAGE')) { <a routerLink="/administration/connecteurs">Connexions externes</a> }
      </nav>
      @if (error) { <div class="notice error" role="alert">{{ error }}</div> }
      @if (feedback) { <div class="notice success" role="status">{{ feedback }}</div> }

      @if (loading) {
        <section class="module-card"><div class="empty-state">Chargement des données d’administration…</div></section>
      } @else if (data) {
        @if (section === 'societes') {
          <section class="module-page">
            <section class="module-card">
              <div class="module-toolbar">
                <h2 style="margin:0; flex:1">Liste des Sociétés ({{ filteredSocietes.length }})</h2>
                <input [(ngModel)]="societeSearch" (ngModelChange)="societesPage = 1" placeholder="Code ou raison sociale" aria-label="Rechercher une société">
              </div>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Code Société</th><th>Raison Sociale</th><th>Matricule Fiscal</th><th>Adresse</th><th>Logo</th><th>Type</th><th>État</th><th>Actions</th></tr></thead>
                <tbody>@for (societe of pageSocietes; track societe.id) {
                  <tr>
                    <td><strong>{{ societe.code }}</strong></td>
                    <td>{{ societe.raisonSociale }}</td>
                    <td>—</td>
                    <td>—</td>
                    <td><span class="societe-logo" [title]="societe.raisonSociale">{{ societeInitiales(societe.raisonSociale) }}</span></td>
                    <td>{{ societe.typeEtablissement }}</td>
                    <td><span class="status-pill" [class.inactive]="!societe.actif">{{ societe.actif ? 'Active' : 'Désactivée' }}</span></td>
                    <td>
                      <button class="module-button secondary" type="button" (click)="openSocieteView(societe)">👁 Voir</button>
                      <button class="module-button secondary" type="button" (click)="openSocieteEdit()">✎ Modifier</button>
                      <button class="module-button secondary" type="button" (click)="openSocieteDelete()">🗑 Supprimer</button>
                    </td>
                  </tr>
                }</tbody>
              </table></div>
              @if (!filteredSocietes.length) { <div class="empty-state">Aucune société ne correspond à la recherche.</div> }
              <div class="form-actions" style="margin-top:12px">
                <button class="module-button" type="button" (click)="openSocieteCreate()">＋ Ajouter</button>
              </div>
              <app-pagination [totalItems]="filteredSocietes.length" [page]="societesPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="societesPage = $event" (pageSizeChange)="changePageSize($event)" />
            </section>
          </section>
        } @else if (section === 'conventions') {
          <section class="module-page">
            <section class="module-card">
              <h2>Gestion des Conventions (Référentiel)</h2>
              <p class="protected-note">Les conventions lient les sociétés aux produits d'assurance négociés (ex. packs et grilles tarifaires spécifiques).</p>
              <form class="form-grid" (ngSubmit)="saveConvention()" #convForm="ngForm">
                <label class="field">Société<select [(ngModel)]="newConvention.societeId" name="societeId" required>
                  @for (company of data.societes; track company.id) { <option [ngValue]="company.id">{{ company.raisonSociale }}</option> }
                </select></label>
                <label class="field">Date de début<input [(ngModel)]="newConvention.dateDebut" name="dateDebut" type="date" required></label>
                <label class="field">Date de fin<input [(ngModel)]="newConvention.dateFin" name="dateFin" type="date" required></label>
                <label class="field">Date de signature<input [(ngModel)]="newConvention.dateSignature" name="dateSignature" type="date" required></label>
                <label class="field">Produits
                  <span class="protected-note">PickList des produits indisponible : aucun endpoint produits n’est exposé par le backend. Sélection documentée sans persistance.</span>
                  <select disabled aria-label="Produits disponibles (indisponible)"><option>Aucun produit disponible (API indisponible)</option></select>
                  <select disabled aria-label="Produits sélectionnés (indisponible)"><option>Aucune sélection</option></select>
                </label>
                <div class="form-actions"><button class="module-button" type="submit" [disabled]="true" title="API conventions indisponible — page documentée">Enregistrer (API indisponible)</button></div>
              </form>
            </section>
            <section class="module-card">
              <h2>Liste des Convention</h2>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th aria-label="Déplier"></th><th>Societe</th><th>Date Debut</th><th>Date Fin</th><th>Date Signature</th><th>Dernières mises à jour</th><th>Logo</th><th></th></tr></thead>
                <tbody><tr><td colspan="8"><div class="empty-state">Aucune convention enregistrée dans la base SQLite locale. (Fonctionnalité documentée sans persistance locale requise).</div></td></tr></tbody>
              </table></div>
            </section>
          </section>
        } @else if (section === 'utilisateurs') {
          <section class="module-page">
            <section class="module-card">
              <h2>Créer un compte utilisateur</h2>
              <form class="form-grid" (ngSubmit)="createUser()" #userForm="ngForm">
                <label class="field">Société<select [(ngModel)]="newUser.societeId" name="societeId" required>
                  @for (company of data.societes; track company.id) { <option [ngValue]="company.id">{{ company.raisonSociale }}</option> }
                </select></label>
                <label class="field">{{ isStbSociete(newUser.societeId) ? 'Matricule' : 'Login' }}<input [(ngModel)]="newUser.username" name="username" required minlength="3"></label>
                @if (isStbSociete(newUser.societeId)) {
                  <div class="protected-note">Récupération des informations depuis STB. Merci de patienter… (Recherche STB : API indisponible — saisie manuelle du matricule). <button class="module-button secondary" type="button" (click)="rechercherUtilisateurSTB()">Rechercher</button></div>
                }
                <label class="field">Nom<input [(ngModel)]="newUser.nom" name="nom" required minlength="2"></label>
                <label class="field">Prénom<input [(ngModel)]="newUser.prenom" name="prenom" required minlength="2"></label>
                <label class="field">E-mail<input [(ngModel)]="newUser.email" name="email" type="email" required></label>
                <label class="field">Mot de passe<input [(ngModel)]="newUser.password" name="password" type="password" required minlength="6"></label>
                <label class="field">Retaper le mot de passe<input [(ngModel)]="newUser.passwordConfirm" name="passwordConfirm" type="password" required></label>
                <label class="field">Profil<select [(ngModel)]="newUser.profilId" name="profilId" required>
                  @for (profile of data.profils; track profile.id) { <option [ngValue]="profile.id">{{ profile.libelle }}</option> }
                </select></label>
                <label class="field">Agence<select [(ngModel)]="newUser.agenceId" name="agenceId" required [disabled]="isStbSociete(newUser.societeId) && !stbUserFound">
                  @for (agency of agencesForUserSociete; track agency.id) { <option [ngValue]="agency.id">{{ agency.codeAgence }} — {{ agency.libelle }}</option> }
                </select></label>
                @if (newUser.password && newUser.passwordConfirm && newUser.password !== newUser.passwordConfirm) { <div class="notice error" role="alert">Les mots de passe ne correspondent pas.</div> }
                <div class="form-actions"><button class="module-button" type="submit" [disabled]="userForm.invalid || saving || (newUser.password && newUser.passwordConfirm && newUser.password !== newUser.passwordConfirm)">{{ saving ? 'Création…' : 'Créer le compte' }}</button></div>
              </form>
            </section>
            <section class="module-card">
              <div class="module-toolbar">
                <h2 style="margin:0; flex:1">Liste des utilisateurs ({{ filteredUsers.length }})</h2>
                <button class="module-button secondary" type="button" (click)="exportUsersExcel()" title="Exporter au format Excel (.xls)">📊 Exporter (Excel)</button>
                <input [(ngModel)]="userSearch" (ngModelChange)="usersPage = 1" placeholder="Nom, identifiant, e-mail ou agence" aria-label="Rechercher un utilisateur">
              </div>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Nom</th><th>Prénom</th><th>Login</th><th>Profil</th><th>Situation</th><th>Date création</th><th>Date désactivation</th><th>Date réactivation</th><th>Date dernière connexion</th><th>Société</th><th>Code Agence</th><th>Agence</th><th>Actions</th></tr></thead>
                <tbody>@for (user of pageUsers; track user.id) {
                  <tr>
                    <td>{{ splitName(user.nomComplet).nom }}</td>
                    <td>{{ splitName(user.nomComplet).prenom }}</td>
                    <td><strong>{{ user.username }}</strong><br><small>{{ user.email }} · {{ user.matricule }}</small></td>
                    <td>{{ user.profilLibelle }}</td>
                    <td><span class="status-pill" [class.inactive]="!user.actif">{{ user.actif ? 'Actif' : 'Désactivé' }}</span></td>
                    <td>{{ user.createdAt | date:'dd/MM/yyyy' }}</td>
                    <td>—</td><td>—</td><td>—</td>
                    <td>{{ user.societeNom }}</td>
                    <td>{{ user.agenceCode }}</td>
                    <td>{{ user.agenceLibelle }}</td>
                    <td>
                      <button class="module-button secondary" type="button" (click)="openUserView(user)">👁 Voir</button>
                      <button class="module-button secondary" type="button" (click)="openUserEdit(user)">✎ Modifier</button>
                      <button class="module-button secondary" type="button" [disabled]="user.id === auth.currentUser()?.id || saving" (click)="toggleUser(user)">{{ saving ? 'Mise à jour…' : (user.actif ? 'Désactiver' : 'Activer') }}</button>
                    </td>
                  </tr>
                }</tbody>
              </table></div>
              @if (!filteredUsers.length) { <div class="empty-state">Aucun utilisateur ne correspond à la recherche.</div> }
              <app-pagination [totalItems]="filteredUsers.length" [page]="usersPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="usersPage = $event" (pageSizeChange)="changePageSize($event)" />
            </section>
          </section>
        } @else if (section === 'profils') {
          <section class="module-card">
            <div class="module-toolbar">
              <h2 style="margin:0; flex:1">Habilitations RBAC par profil ({{ filteredProfiles.length }})</h2>
              <input [(ngModel)]="profileSearch" (ngModelChange)="profilesPage = 1" placeholder="Rechercher un profil ou un droit" aria-label="Rechercher un profil">
            </div>
            <div class="profile-grid">
              @for (profile of pageProfiles; track profile.id) {
                <article class="profile-card">
                  <div class="profile-heading"><div><strong>{{ profile.libelle }}</strong><small>{{ profile.code }} · niveau {{ profile.niveauAcces }}</small></div><span class="status-pill">{{ profile.permissions.length }} droits</span></div>
                  <p>{{ profile.description }}</p>
                  <div class="permission-list">
                    @for (permission of permissions; track permission.code) {
                      <label><input type="checkbox" [checked]="profile.permissions.includes(permission.code)" [disabled]="profile.code === 'ADMIN_SIEGE' || saving" (change)="togglePermission(profile, permission.code)"><span>{{ permission.label }}</span></label>
                    }
                  </div>
                  @if (profile.code === 'ADMIN_SIEGE') { <small class="protected-note">Les droits de l’administrateur siège sont protégés.</small> }
                </article>
              }
            </div>
            @if (!filteredProfiles.length) { <div class="empty-state">Aucun profil ne correspond à la recherche.</div> }
            <app-pagination [totalItems]="filteredProfiles.length" [page]="profilesPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="profilesPage = $event" (pageSizeChange)="changePageSize($event)" />
          </section>
        } @else if (section === 'agences') {
          <section class="module-page">
            <section class="module-card">
              <h2>Enregistrer une agence</h2>
              <form class="form-grid" (ngSubmit)="createAgency()" #agencyForm="ngForm">
                <label class="field">Code Agence<input [(ngModel)]="newAgency.codeAgence" name="codeAgence" required></label>
                <label class="field">Libelle<input [(ngModel)]="newAgency.libelle" name="libelle" required></label>
                <label class="field">Adresse<input [(ngModel)]="newAgency.adresse" name="adresse"></label>
                <label class="field">Téléphone<input [(ngModel)]="newAgency.telephone" name="telephone"></label>
                <label class="field">Fax<input value="—" disabled title="Champ legacy sans API (édition agence indisponible)"></label>
                <label class="field">Mail<input value="—" disabled title="Champ legacy sans API (édition agence indisponible)"></label>
                <label class="field">Société<select [(ngModel)]="newAgency.societeId" name="societeId" required>
                  @for (company of data.societes; track company.id) { <option [ngValue]="company.id">{{ company.raisonSociale }}</option> }
                </select></label>
                <label class="field">Ville<input [(ngModel)]="newAgency.ville" name="ville" required></label>
                <div class="form-actions"><button class="module-button" type="submit" [disabled]="agencyForm.invalid || saving">{{ saving ? 'Enregistrement…' : 'Ajouter l’agence' }}</button></div>
              </form>
            </section>
            <section class="module-card">
              <div class="module-toolbar">
                <h2 style="margin:0; flex:1">Agences ({{ filteredAgencies.length }})</h2>
                <input [(ngModel)]="agencySearch" (ngModelChange)="agenciesPage = 1" placeholder="Code, agence, société ou ville" aria-label="Rechercher une agence">
              </div>
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Code Agence</th><th>Libelle</th><th>Societe</th><th>adresse</th><th>Ville</th><th>Téléphone</th><th>État</th><th>Actions</th></tr></thead>
                <tbody>@for (agency of pageAgencies; track agency.id) {
                  <tr><td><strong>{{ agency.codeAgence }}</strong></td><td>{{ agency.libelle }}</td><td>{{ agency.societeNom }}</td><td>{{ agency.adresse || '—' }}</td><td>{{ agency.ville }}</td><td>{{ agency.telephone }}</td><td><span class="status-pill" [class.inactive]="!agency.actif">{{ agency.actif ? 'Active' : 'Désactivée' }}</span></td>
                  <td><button class="module-button secondary" type="button" (click)="openAgenceView(agency)">👁 Voir</button> <button class="module-button secondary" type="button" (click)="openAgenceEdit()">✎ Modifier</button></td></tr>
                }</tbody>
              </table></div>
              @if (!filteredAgencies.length) { <div class="empty-state">Aucune agence ne correspond à la recherche.</div> }
              <app-pagination [totalItems]="filteredAgencies.length" [page]="agenciesPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="agenciesPage = $event" (pageSizeChange)="changePageSize($event)" />
            </section>
          </section>
        } @else {
          <section class="module-page">
            <section class="module-card">
              <div class="module-toolbar">
                <h2 style="margin:0; flex:1">Paramètres généraux</h2>
                <input [(ngModel)]="parameterSearch" (ngModelChange)="parametersPage = 1" placeholder="Clé ou description" aria-label="Rechercher un paramètre">
              </div>
              @if (!filteredParameters.length) { <div class="empty-state">Aucun paramètre ne correspond à la recherche.</div> } @else {
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Clé</th><th>Description</th><th>Valeur</th><th>Dernière modification</th><th></th></tr></thead>
                  <tbody>@for (parameter of pageParameters; track parameter.cle) {
                    <tr>
                      <td><strong>{{ parameter.cle }}</strong><br><small>{{ parameter.groupe }}</small></td>
                      <td>{{ parameter.description }}</td>
                      <td><input class="parameter-input" [(ngModel)]="parameterValues[parameter.cle]" [name]="parameter.cle"></td>
                      <td>{{ parameter.updatedAt | date:'short' }}</td>
                      <td><button class="module-button secondary" type="button" [disabled]="saving" (click)="saveParameter(parameter.cle)">Enregistrer</button></td>
                    </tr>
                  }</tbody>
                </table></div>
                <app-pagination [totalItems]="filteredParameters.length" [page]="parametersPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="parametersPage = $event" (pageSizeChange)="changePageSize($event)" />
              }
            </section>
            <section class="module-card">
              <div class="module-toolbar">
                <h2 style="margin:0; flex:1">Explorateur des sources</h2>
                <input [(ngModel)]="sourceSearch" (ngModelChange)="sourcesPage = 1" placeholder="Rechercher un fichier" aria-label="Rechercher un fichier source">
              </div>
              <div class="source-explorer">
                <div class="source-column">
                  <div class="source-list">
                    @for (filePath of pageSourceFiles; track filePath) {
                    <button type="button" [class.selected]="selectedFilePath === filePath" (click)="openSource(filePath)">{{ filePath }}</button>
                    } @empty { <div class="empty-state">Aucune source disponible.</div> }
                  </div>
                  <app-pagination [totalItems]="filteredSourceFiles.length" [page]="sourcesPage" [pageSize]="pageSize" [pageSizeOptions]="[10,20,30,40,50]" (pageChange)="sourcesPage = $event" (pageSizeChange)="changePageSize($event)" />
                </div>
                <div class="source-content">
                  @if (selectedFilePath) { <div class="source-title">{{ selectedFilePath }}</div><pre>{{ sourceContent || 'Chargement…' }}</pre> }
                  @else { <div class="empty-state">Sélectionnez un fichier pour le consulter.</div> }
                </div>
              </div>
            </section>
          </section>
        }
      }
    </section>

    @if (viewingSociete) {
      <div class="dialog-backdrop" (click)="closeSocieteView()">
        <div class="dialog-card" (click)="$event.stopPropagation()">
          <h3>Détails de la société</h3>
          <div class="et-kv">
            <div><strong>Code Société</strong><span>{{ viewingSociete.code }}</span></div>
            <div><strong>Raison Sociale</strong><span>{{ viewingSociete.raisonSociale }}</span></div>
            <div><strong>Matricule Fiscal</strong><span>—</span></div>
            <div><strong>Adresse</strong><span>—</span></div>
            <div><strong>Type d'établissement</strong><span>{{ viewingSociete.typeEtablissement }}</span></div>
            <div><strong>État</strong><span>{{ viewingSociete.actif ? 'Active' : 'Désactivée' }}</span></div>
          </div>
          <div class="form-actions" style="margin-top:16px"><button class="module-button secondary" type="button" (click)="closeSocieteView()">Fermer</button></div>
        </div>
      </div>
    }

    @if (viewingAgence) {
      <div class="dialog-backdrop" (click)="closeAgenceView()">
        <div class="dialog-card" (click)="$event.stopPropagation()">
          <h3>Détails Agence</h3>
          <div class="et-kv">
            <div><strong>Code Agence</strong><span>{{ viewingAgence.codeAgence }}</span></div>
            <div><strong>Libelle</strong><span>{{ viewingAgence.libelle }}</span></div>
            <div><strong>Societe:</strong><span>{{ viewingAgence.societeNom }}</span></div>
            <div><strong>Adresse</strong><span>{{ viewingAgence.adresse || '—' }}</span></div>
            <div><strong>Téléphone</strong><span>{{ viewingAgence.telephone || '—' }}</span></div>
            <div><strong>Fax</strong><span>—</span></div>
            <div><strong>Mail</strong><span>—</span></div>
            <div><strong>État</strong><span>{{ viewingAgence.actif ? 'Active' : 'Désactivée' }}</span></div>
          </div>
          <div class="form-actions" style="margin-top:16px"><button class="module-button secondary" type="button" (click)="closeAgenceView()">Fermer</button></div>
        </div>
      </div>
    }

    @if (viewingUser) {
      <div class="dialog-backdrop" (click)="closeUserView()">
        <div class="dialog-card" (click)="$event.stopPropagation()">
          <h3>Voir utilisateur</h3>
          <div class="et-kv">
            <div><strong>Société</strong><span>{{ viewingUser.societeNom }}</span></div>
            <div><strong>Nom</strong><span>{{ splitName(viewingUser.nomComplet).nom }}</span></div>
            <div><strong>Prénom</strong><span>{{ splitName(viewingUser.nomComplet).prenom }}</span></div>
            <div><strong>E-mail</strong><span>{{ viewingUser.email }}</span></div>
            <div><strong>Login</strong><span>{{ viewingUser.username }}</span></div>
            <div><strong>Matricule</strong><span>{{ viewingUser.matricule }}</span></div>
            <div><strong>Profil</strong><span>{{ viewingUser.profilLibelle }}</span></div>
            <div><strong>Statut</strong><span>{{ viewingUser.actif ? 'Actif' : 'Désactivé' }}</span></div>
            <div><strong>État de verrouillage</strong><span>— (sécurité du compte : API indisponible)</span></div>
            <div><strong>Première connexion</strong><span>—</span></div>
            <div><strong>Agence</strong><span>{{ viewingUser.agenceCode }} — {{ viewingUser.agenceLibelle }}</span></div>
            <div><strong>Connecté</strong><span>—</span></div>
            <div><strong>Nombre de Tentative</strong><span>—</span></div>
            <div><strong>Date création</strong><span>{{ viewingUser.createdAt | date:'dd/MM/yyyy' }}</span></div>
          </div>
          <p class="protected-note">Le legacy affichait le mot de passe déchiffré : non reproduit pour raisons de sécurité (aucun secret exposé côté API).</p>
          <div class="form-actions" style="margin-top:16px"><button class="module-button secondary" type="button" (click)="closeUserView()">Fermer</button></div>
        </div>
      </div>
    }
  `,
  styles: [`
    .profile-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 13px; }
    .profile-card { padding: 16px; border: 1px solid #e8eee5; border-radius: 10px; background: #fbfcfa; }
    .profile-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .profile-heading > div { display: grid; gap: 4px; }
    .profile-heading strong { color: #31523b; font-size: 12px; }
    .profile-heading small, .profile-card p, .protected-note, .data-table small { color: #89968b; font-size: 9px; }
    .profile-card p { margin: 8px 0 12px; line-height: 1.5; }
    .permission-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .permission-list label { display: flex; align-items: flex-start; gap: 6px; color: #56645a; font-size: 9px; line-height: 1.35; }
    .permission-list input { margin: 0; accent-color: #315c3f; }
    .protected-note { display: block; margin-top: 12px; }
    .parameter-input { min-width: 140px; min-height: 34px; padding: 6px 8px; border: 1px solid #dfe6dc; border-radius: 6px; font-size: 10px; }
    .source-explorer { display: grid; grid-template-columns: minmax(190px, .7fr) minmax(0, 1.3fr); gap: 12px; min-height: 240px; }
    .source-column { min-width: 0; }
    .source-list { max-height: 380px; overflow: auto; display: grid; align-content: start; gap: 3px; }
    .source-list button { padding: 7px 8px; border: 0; border-radius: 5px; color: #526055; background: transparent; text-align: left; font: inherit; font-size: 9px; cursor: pointer; overflow-wrap: anywhere; }
    .source-list button:hover, .source-list button.selected { color: #244b36; background: #eef4e8; }
    .source-content { min-width: 0; max-height: 440px; overflow: auto; border: 1px solid #e8eee5; border-radius: 8px; background: #f8faf7; }
    .source-title { position: sticky; top: 0; padding: 8px 10px; border-bottom: 1px solid #e8eee5; color: #526055; background: #f8faf7; font-size: 9px; }
    .source-content pre { margin: 0; padding: 12px; color: #34493b; white-space: pre-wrap; overflow-wrap: anywhere; font: 10px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
    .dialog-backdrop { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; background: rgba(0,0,0,.45); }
    .dialog-card { width: min(460px, 92vw); padding: 24px; border-radius: 12px; background: #fff; box-shadow: 0 20px 40px rgba(0,0,0,.2); }
    .et-kv { display: grid; gap: 10px; margin-top: 12px; }
    .et-kv div { display: flex; justify-content: space-between; padding-bottom: 8px; border-bottom: 1px solid #edf2ed; font-size: 11px; }
    .et-kv strong { color: #50665a; }
    .et-kv span { color: #1c362b; font-weight: 600; }
    .societe-logo { display:inline-grid; place-items:center; width:42px; height:42px; border-radius:8px; background:#eef4e8; color:#31523b; font-weight:700; font-size:11px; }
    @media (max-width: 650px) { .source-explorer { grid-template-columns: 1fr; } .source-list { max-height: 180px; } .permission-list { grid-template-columns: 1fr; } }
  `],
})
export class AdministrationComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);

  readonly permissions = PERMISSIONS;
  section: AdminSection = 'utilisateurs';
  data: AdminOverview | null = null;
  loading = true;
  saving = false;
  error = '';
  feedback = '';
  parameterValues: Record<string, string> = {};
  sourceFiles: string[] = [];
  selectedFilePath = '';
  sourceContent = '';
  societeSearch = '';
  userSearch = '';
  profileSearch = '';
  agencySearch = '';
  parameterSearch = '';
  sourceSearch = '';
  pageSize = 10;
  societesPage = 1;
  usersPage = 1;
  profilesPage = 1;
  agenciesPage = 1;
  parametersPage = 1;
  sourcesPage = 1;
  newUser = { societeId: 0, nom: '', prenom: '', email: '', username: '', password: '', passwordConfirm: '', profilId: 0, agenceId: this.auth.currentUser()?.agenceId ?? 0 };
  newAgency = { societeId: 0, codeAgence: '', libelle: '', ville: '', adresse: '', telephone: '' };
  newConvention = { societeId: 0, dateDebut: '', dateFin: '', dateSignature: '' };
  viewingSociete: Societe | null = null;
  viewingAgence: Agence | null = null;
  viewingUser: Utilisateur | null = null;
  stbUserFound = false;

  get filteredSocietes(): Societe[] {
    const query = this.societeSearch.trim().toLocaleLowerCase();
    return (this.data?.societes ?? []).filter((societe) => !query || [
      societe.code, societe.raisonSociale, societe.typeEtablissement,
    ].some((value) => value.toLocaleLowerCase().includes(query)));
  }

  get filteredUsers(): Utilisateur[] {
    const query = this.userSearch.trim().toLocaleLowerCase();
    return (this.data?.utilisateurs ?? []).filter((user) => !query || [
      user.nomComplet, user.username, user.email, user.matricule, user.profilLibelle, user.agenceCode,
    ].some((value) => value.toLocaleLowerCase().includes(query)));
  }

  get filteredProfiles(): Profil[] {
    const query = this.profileSearch.trim().toLocaleLowerCase();
    return (this.data?.profils ?? []).filter((profile) => !query || [
      profile.libelle, profile.code, profile.description, ...profile.permissions,
    ].some((value) => value.toLocaleLowerCase().includes(query)));
  }

  get filteredAgencies(): Agence[] {
    const query = this.agencySearch.trim().toLocaleLowerCase();
    return (this.data?.agences ?? []).filter((agency) => !query || [
      agency.codeAgence, agency.libelle, agency.societeNom ?? '', agency.ville, agency.telephone,
    ].some((value) => value.toLocaleLowerCase().includes(query)));
  }

  get agencesForUserSociete(): Agence[] {
    const sid = this.newUser.societeId;
    const all = this.data?.agences ?? [];
    return sid ? all.filter((a) => a.societeId === sid) : all;
  }

  isStbSociete(societeId: number): boolean {
    const soc = (this.data?.societes ?? []).find((s) => s.id === societeId);
    return soc?.code === '002707PPM000';
  }

  splitName(nomComplet: string): { nom: string; prenom: string } {
    const parts = (nomComplet ?? '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return { nom: '', prenom: '' };
    if (parts.length === 1) return { nom: parts[0], prenom: '' };
    return { nom: parts[0], prenom: parts.slice(1).join(' ') };
  }

  societeInitiales(raisonSociale: string): string {
    return (raisonSociale ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]?.toUpperCase()).join('') || '?';
  }

  get filteredParameters(): Parametre[] {
    const query = this.parameterSearch.trim().toLocaleLowerCase();
    return (this.data?.parametres ?? []).filter((parameter) => !query || [
      parameter.cle, parameter.description, parameter.groupe, parameter.valeur,
    ].some((value) => value.toLocaleLowerCase().includes(query)));
  }

  get filteredSourceFiles(): string[] {
    const query = this.sourceSearch.trim().toLocaleLowerCase();
    return this.sourceFiles.filter((filePath) => filePath.toLocaleLowerCase().includes(query));
  }

  get pageSocietes(): Societe[] { return this.paginate(this.filteredSocietes, this.societesPage); }
  get pageUsers(): Utilisateur[] { return this.paginate(this.filteredUsers, this.usersPage); }
  get pageProfiles(): Profil[] { return this.paginate(this.filteredProfiles, this.profilesPage); }
  get pageAgencies(): Agence[] { return this.paginate(this.filteredAgencies, this.agenciesPage); }
  get pageParameters(): Parametre[] { return this.paginate(this.filteredParameters, this.parametersPage); }
  get pageSourceFiles(): string[] { return this.paginate(this.filteredSourceFiles, this.sourcesPage); }

  get heading(): string {
    if (this.section === 'societes') return 'Gestion des sociétés';
    if (this.section === 'conventions') return 'Gestion des conventions';
    if (this.section === 'profils') return 'Profils & habilitations';
    if (this.section === 'agences') return 'Gestion des agences';
    if (this.section === 'parametres') return 'Paramétrage & sources';
    return 'Gestion des utilisateurs';
  }

  ngOnInit(): void {
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
      const section = data['section'];
      if (section === 'societes' || section === 'conventions' || section === 'utilisateurs' || section === 'profils' || section === 'agences' || section === 'parametres') {
        this.section = section;
        this.loadOverview();
      }
    });
  }

  loadOverview(): void {
    this.loading = true;
    this.error = '';
    // G1/G2: /api/v1/admin/overview n'existe pas dans V4 Spring (Type 3 — documenté)
    // On charge chaque référentiel via ses endpoints dédiés
    this.http.get<Societe[]>('/api/v1/admin/societes').subscribe({
      next: (societes) => {
        this.data = { ...this.data, societes } as AdminOverview;
        if (!this.newUser.societeId && societes.length) this.newUser.societeId = societes[0].id;
        if (!this.newAgency.societeId && societes.length) this.newAgency.societeId = societes[0].id;
        if (!this.newConvention.societeId && societes.length) this.newConvention.societeId = societes[0].id;
        this.loadRemainingOverview();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les sociétés.');
        this.loading = false;
      },
    });
  }

  loadRemainingOverview(): void {
    this.http.get<Profil[]>('/api/v1/admin/profils').subscribe({
      next: (profils) => {
        this.data = { ...this.data, profils } as AdminOverview;
        if (!this.newUser.profilId && profils.length) {
          this.newUser.profilId = profils.find((p) => p.code !== 'ADMIN_SIEGE')?.id ?? profils[0].id;
        }
        this.loadAgencesAndUsers();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les profils.');
        this.loading = false;
      },
    });
  }

  loadAgencesAndUsers(): void {
    this.http.get<Agence[]>('/api/v1/admin/agences').subscribe({
      next: (agences) => {
        this.data = { ...this.data, agences } as AdminOverview;
        this.http.get<Utilisateur[]>('/api/v1/admin/utilisateurs').subscribe({
          next: (utilisateurs) => {
            this.data = { ...this.data, utilisateurs } as AdminOverview;
            this.http.get<Parametre[]>('/api/v1/admin/parametres').subscribe({
              next: (parametres) => {
                this.data = { ...this.data, parametres } as AdminOverview;
                this.parameterValues = Object.fromEntries(parametres.map((p) => [p.cle, p.valeur]));
                this.loading = false;
                if (this.section === 'parametres') this.loadSources();
              },
              error: (error: unknown) => {
                this.error = getApiErrorMessage(error, 'Impossible de charger les paramètres.');
                this.loading = false;
              },
            });
          },
          error: (error: unknown) => {
            this.error = getApiErrorMessage(error, 'Impossible de charger les utilisateurs.');
            this.loading = false;
          },
        });
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de charger les agences.');
        this.loading = false;
      },
    });
  }

  openSocieteView(societe: Societe): void {
    this.viewingSociete = societe;
  }

  closeSocieteView(): void {
    this.viewingSociete = null;
  }

  openSocieteCreate(): void {
    this.feedback = 'La création de société nécessite un endpoint d’administration dédié (API non disponible — consultation seule active).';
  }

  openSocieteEdit(societe?: Societe): void {
    this.feedback = 'La modification de société nécessite un endpoint d’administration dédié (API PUT indisponible — consultation seule active).';
  }

  openSocieteDelete(societe?: Societe): void {
    this.feedback = 'La suppression de société nécessite un endpoint d’administration dédié (API DELETE indisponible — aucune suppression effectuée).';
  }

  openAgenceView(agence: Agence): void { this.viewingAgence = agence; }
  closeAgenceView(): void { this.viewingAgence = null; }
  openAgenceEdit(agence?: Agence): void {
    this.feedback = 'La modification d’agence nécessite un endpoint dédié (API PUT indisponible — création seule active).';
  }

  openUserView(user: Utilisateur): void { this.viewingUser = user; }
  closeUserView(): void { this.viewingUser = null; }
  openUserEdit(user?: Utilisateur): void {
    this.feedback = 'La modification d’utilisateur nécessite l’API PUT /api/v1/admin/users/:id (documentée, non câblée ici — toggle actif seul active).';
  }

  rechercherUtilisateurSTB(): void {
    this.feedback = 'Recherche STB indisponible : aucun endpoint de récupération STB n’est exposé (saisie manuelle du matricule requise).';
  }

  exportUsersExcel(): void {
    const headers = ['Nom', 'Prénom', 'Login', 'Profil', 'Situation', 'Date création', 'Société', 'Code Agence', 'Agence'];
    const esc = (v: string) => `<td>${(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</td>`;
    const rows = this.filteredUsers.map((u) => {
      const n = this.splitName(u.nomComplet);
      return `<tr>${esc(n.nom)}${esc(n.prenom)}${esc(u.username)}${esc(u.profilLibelle)}${esc(u.actif ? 'Actif' : 'Désactivé')}${esc(u.createdAt)}${esc(u.societeNom)}${esc(u.agenceCode)}${esc(u.agenceLibelle)}</tr>`;
    }).join('');
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
    const blob = new Blob(['﻿' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'utilisateurs.xls'; a.click();
    URL.revokeObjectURL(url);
  }

  saveConvention(): void {
    this.feedback = 'La gestion des conventions nécessite des tables et endpoints dédiés (API non disponible — formulaire documenté).';
  }

  createUser(): void {
    if (this.newUser.password !== this.newUser.passwordConfirm) {
      this.error = 'Les mots de passe ne correspondent pas.';
      return;
    }
    this.saving = true;
    this.error = '';
    this.feedback = '';
    const payload = {
      nomComplet: `${this.newUser.nom.trim()} ${this.newUser.prenom.trim()}`.trim(),
      email: this.newUser.email,
      username: this.newUser.username,
      password: this.newUser.password,
      profilId: this.newUser.profilId,
      agenceId: this.newUser.agenceId,
      societeId: this.newUser.societeId || undefined,
    };
    this.http.post('/api/v1/admin/utilisateurs', payload).subscribe({
      next: () => {
        this.feedback = 'Le compte utilisateur a été créé.';
        this.newUser = { societeId: this.data?.societes[0]?.id ?? 0, nom: '', prenom: '', email: '', username: '', password: '', passwordConfirm: '', profilId: this.data?.profils[0]?.id ?? 0, agenceId: this.auth.currentUser()?.agenceId ?? 0 };
        this.stbUserFound = false;
        this.saving = false;
        this.loadOverview();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La création du compte a échoué.');
        this.saving = false;
      },
    });
  }

  toggleUser(user: Utilisateur): void {
    this.error = '';
    this.feedback = '';
    this.saving = true;
    this.http.patch(`/api/v1/admin/utilisateurs/${user.id}/toggle-statut`, {}).subscribe({
      next: () => {
        this.feedback = `Le compte ${user.username} a été mis à jour.`;
        this.loadOverview();
        this.saving = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La modification du compte a échoué.');
        this.saving = false;
      },
    });
  }

  togglePermission(profile: Profil, permission: PermissionCode): void {
    if (profile.code === 'ADMIN_SIEGE') return;
    const next = profile.permissions.includes(permission)
      ? profile.permissions.filter((item) => item !== permission)
      : [...profile.permissions, permission];
    this.saving = true;
    this.error = '';
    this.http.patch(`/api/v1/admin/profils/${profile.id}`, { permissions: next }).subscribe({
      next: () => {
        this.feedback = `Les habilitations du profil ${profile.libelle} ont été enregistrées.`;
        this.saving = false;
        this.loadOverview();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La mise à jour des habilitations a échoué.');
        this.saving = false;
        this.loadOverview();
      },
    });
  }

  createAgency(): void {
    this.saving = true;
    this.error = '';
    this.feedback = '';
    this.http.post('/api/v1/admin/agences', this.newAgency).subscribe({
      next: () => {
        this.feedback = 'La nouvelle agence a été enregistrée.';
        this.newAgency = { societeId: this.data?.societes[0]?.id ?? 0, codeAgence: '', libelle: '', ville: '', adresse: '', telephone: '' };
        this.saving = false;
        this.loadOverview();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'La création de l’agence a échoué.');
        this.saving = false;
      },
    });
  }

  saveParameter(key: string): void {
    this.saving = true;
    this.error = '';
    this.feedback = '';
    this.http.patch('/api/v1/admin/parametres', { cle: key, valeur: this.parameterValues[key] ?? '' }).subscribe({
      next: () => {
        this.feedback = `Le paramètre ${key} a été enregistré.`;
        this.saving = false;
        this.loadOverview();
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'L’enregistrement du paramètre a échoué.');
        this.saving = false;
      },
    });
  }

  openSource(filePath: string): void {
    this.selectedFilePath = filePath;
    this.sourceContent = '';
    const params = new HttpParams().set('path', filePath);
    this.http.get<{ content: string }>('/api/v1/architecture/file', { params }).subscribe({
      next: (response) => this.sourceContent = response.content,
      error: (error: unknown) => this.sourceContent = getApiErrorMessage(error, 'Lecture du fichier impossible.'),
    });
  }

  private loadSources(): void {
    this.http.get<{ tree: ArchitectureTreeNode[] }>('/api/v1/architecture/tree').subscribe({
      next: (response) => this.sourceFiles = this.flatten(response.tree).filter((node) => node.type === 'file').map((node) => node.path),
      error: (error: unknown) => this.error = getApiErrorMessage(error, 'Impossible de charger l’explorateur de sources.'),
    });
  }

  private flatten(nodes: ArchitectureTreeNode[]): ArchitectureTreeNode[] {
    return nodes.flatMap((node) => [node, ...(node.children ? this.flatten(node.children) : [])]);
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.societesPage = 1;
    this.usersPage = 1;
    this.profilesPage = 1;
    this.agenciesPage = 1;
    this.parametersPage = 1;
    this.sourcesPage = 1;
  }

  private paginate<T>(items: T[], page: number): T[] {
    const start = (page - 1) * this.pageSize;
    return items.slice(start, start + this.pageSize);
  }
}
