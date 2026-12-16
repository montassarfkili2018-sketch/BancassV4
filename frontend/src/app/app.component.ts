import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { AuthFlowService } from './core/services/auth-flow.service';
import { FrontendConfigService } from './core/services/frontend-config.service';
import { DemoBannerComponent } from './shared/demo-banner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DemoBannerComponent],
  template: `
    @if (isDemo()) {
      <app-demo-banner />
    }
    @if (auth.currentUser(); as user) {
      <div class="workspace">
        @if (mobileMenuOpen) {
          <button class="sidebar-backdrop" type="button" aria-label="Fermer le menu" (click)="closeMobileMenu()"></button>
        }
        <aside class="sidebar" [class.mobile-open]="mobileMenuOpen">
          <a class="brand-lockup" routerLink="/dashboard" aria-label="Accueil Bancassurance" (click)="closeMobileMenu()">
            <img src="/assets/logos/star-assurances.png" alt="STAR Assurances" />
            <span class="brand-divider"></span>
            <img class="stb-logo" src="/assets/logos/stb.png" alt="STB Bank" />
          </a>

          <div class="sidebar-caption">ESPACE DE GESTION</div>
          <nav id="main-navigation" class="main-nav" aria-label="Navigation principale" (click)="closeMobileMenu()">
            <div class="nav-group">
              <div class="nav-group-title">Tableau de bord</div>
              <a routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
                <span class="nav-mark">01</span> Tableau de bord
              </a>
            </div>
            @if (auth.hasPermission('SOUSCRIPTION_CREATE')) {
              <div class="nav-group">
                <div class="nav-group-title">Souscription &amp; contrats</div>
                <a routerLink="/assistance-voyage" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
                  <span class="nav-mark">02</span> Assistance de voyage
                </a>
                <a routerLink="/incendie" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
                  <span class="nav-mark">03</span> Incendie
                </a>
                <a routerLink="/tarifs/incendie" routerLinkActive="active">
                  <span class="nav-mark">02</span> Tarification Incendie
                </a>
                <a routerLink="/souscription/UNIVERSITY_INVESTI" routerLinkActive="active">
                  <span class="nav-mark">02</span> UNIVERSITY INVESTI
                </a>
                <a routerLink="/mrh/client" routerLinkActive="active">
                  <span class="nav-mark">02</span> Multirisque Habitation
                </a>
                <a routerLink="/hayya" routerLinkActive="active">
                  <span class="nav-mark">02</span> INVESTI / FUTURE DREAMS
                </a>
                <a routerLink="/grele" routerLinkActive="active">
                  <span class="nav-mark">02</span> Assurance Grêle
                </a>
                <a routerLink="/td" routerLinkActive="active">
                  <span class="nav-mark">02</span> Assurance Temporaire Décès
                </a>
                <a routerLink="/avenir-jeunesse" routerLinkActive="active">
                  <span class="nav-mark">02</span> Avenir Jeunesse
                </a>
              </div>
            }
            @if (auth.hasPermission('CONSULTATION_CONTRATS')) {
              <div class="nav-group">
                <div class="nav-group-title">Consultation</div>
                <a routerLink="/consultation/contrats" routerLinkActive="active">
                  <span class="nav-mark">03</span> Recherche de contrats
                </a>
                <a routerLink="/consultation/clients" routerLinkActive="active">
                  <span class="nav-mark">03</span> Clients &amp; référentiels
                </a>
                <a routerLink="/contrats/gestion" routerLinkActive="active">
                  <span class="nav-mark">03</span> Gestion des Contrats
                </a>
              </div>
            }
            @if (auth.hasPermission('DOCUMENTS_UPLOAD') || auth.hasPermission('DOCUMENTS_VALIDATE')) {
              <div class="nav-group">
                <div class="nav-group-title">Gestion documentaire</div>
                <a routerLink="/documents" routerLinkActive="active">
                  <span class="nav-mark">04</span> Pièces justificatives
                </a>
              </div>
            }
            @if (auth.hasPermission('FINANCE_ENCAISSEMENT') || auth.hasPermission('FINANCE_VERSEMENT_LIBRE') || auth.hasPermission('FINANCE_ANNULATION')) {
              <div class="nav-group">
                <div class="nav-group-title">Gestion financière</div>
                @if (auth.hasPermission('FINANCE_ENCAISSEMENT')) {
                  <a routerLink="/finance/encaissement" routerLinkActive="active">
                    <span class="nav-mark">05</span> Encaissement terme
                  </a>
                }
                @if (auth.hasPermission('FINANCE_VERSEMENT_LIBRE')) {
                  <a routerLink="/finance/versement" routerLinkActive="active">
                    <span class="nav-mark">05</span> Versement libre
                  </a>
                }
                @if (auth.hasPermission('FINANCE_ANNULATION')) {
                  <a routerLink="/finance/annulation" routerLinkActive="active">
                    <span class="nav-mark">05</span> Annulation de contrat
                  </a>
                  <!-- Transferts : même permission FINANCE_ANNULATION (gap documenté - pas de FINANCE_TRANSFERT dédié) -->
                  <a routerLink="/finance/transfert" routerLinkActive="active">
                    <span class="nav-mark">05</span> Transferts
                  </a>
                }
                @if (auth.hasPermission('FINANCE_ENCAISSEMENT')) {
                  <a routerLink="/prelevements" routerLinkActive="active">
                    <span class="nav-mark">05</span> Prélèvements SEPA / CMI
                  </a>
                }
              </div>
            }
            @if (auth.hasPermission('CONSULTATION_REGLEMENTS') || auth.hasPermission('CONSULTATION_HISTORIQUE')) {
              <div class="nav-group">
                <div class="nav-group-title">Suivi</div>
                @if (auth.hasPermission('CONSULTATION_REGLEMENTS')) {
                  <a routerLink="/consultation/reglements" routerLinkActive="active">
                    <span class="nav-mark">06</span> Situation des règlements
                  </a>
                }
                @if (auth.hasPermission('CONSULTATION_HISTORIQUE')) {
                  <a routerLink="/consultation/historique" routerLinkActive="active">
                    <span class="nav-mark">06</span> Historique des opérations
                  </a>
                }
              </div>
            }
            @if (auth.hasPermission('ADMIN_UTILISATEURS') || auth.hasPermission('ADMIN_PROFILS') || auth.hasPermission('ADMIN_AGENCES') || auth.hasPermission('ADMIN_PARAMETRAGE')) {
              <div class="nav-group">
                <div class="nav-group-title">Administration</div>
                @if (auth.hasPermission('ADMIN_UTILISATEURS')) {
                  <a routerLink="/administration/utilisateurs" routerLinkActive="active">
                    <span class="nav-mark">07</span> Utilisateurs
                  </a>
                }
                @if (auth.hasPermission('ADMIN_PROFILS')) {
                  <a routerLink="/administration/profils" routerLinkActive="active">
                    <span class="nav-mark">07</span> Profils &amp; habilitations
                  </a>
                }
                @if (auth.hasPermission('ADMIN_AGENCES')) {
                  <a routerLink="/administration/societes" routerLinkActive="active">
                    <span class="nav-mark">07</span> Sociétés
                  </a>
                  <a routerLink="/administration/agences" routerLinkActive="active">
                    <span class="nav-mark">07</span> Agences
                  </a>
                  <a routerLink="/administration/conventions" routerLinkActive="active">
                    <span class="nav-mark">07</span> Conventions
                  </a>
                }
                @if (auth.hasPermission('ADMIN_PARAMETRAGE')) {
                  <a routerLink="/administration/parametres" routerLinkActive="active">
                    <span class="nav-mark">07</span> Paramétrage &amp; sources
                  </a>
                  <a routerLink="/administration/configuration" routerLinkActive="active">
                    <span class="nav-mark">07</span> Configuration
                  </a>
                  <a routerLink="/administration/connecteurs" routerLinkActive="active">
                    <span class="nav-mark">07</span> Connexions externes
                  </a>
                  <a routerLink="/administration/connecteurs/console" routerLinkActive="active">
                    <span class="nav-mark">07</span> Console API DEV
                  </a>
                  <a routerLink="/tarifs/societes" routerLinkActive="active">
                    <span class="nav-mark">07</span> Tarifs &amp; Primes
                  </a>
                }
              </div>
            }
          </nav>

          <div class="nav-group">
            <div class="nav-group-title">Mon compte</div>
            <a routerLink="/profil" routerLinkActive="active">
              <span class="nav-mark">–</span> Mon profil
            </a>
            <a routerLink="/mot-de-passe" routerLinkActive="active">
              <span class="nav-mark">–</span> Mot de passe
            </a>
            <a routerLink="/changer-email" routerLinkActive="active">
              <span class="nav-mark">–</span> Changer email
            </a>
          </div>

          <div class="sidebar-footer">
            <div class="user-avatar">{{ initials(user.nomComplet) }}</div>
            <div class="user-summary">
              <strong>{{ user.nomComplet }}</strong>
              <span>{{ user.agenceLibelle }}</span>
            </div>
            <button class="logout-button" type="button" aria-label="Se déconnecter" (click)="logout()">↗</button>
          </div>
        </aside>

        <div class="workspace-main">
          <header class="topbar">
            <button
              class="mobile-menu-toggle"
              type="button"
              [attr.aria-expanded]="mobileMenuOpen"
              aria-controls="main-navigation"
              [attr.aria-label]="mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu de navigation'"
              (click)="toggleMobileMenu()"
            >☰</button>
            <div class="breadcrumb"><span>STAR × STB</span><i>/</i> Portail bancassurance</div>
            <div class="topbar-status"><span></span> Environnement sécurisé</div>
          </header>
          <main class="page-content"><router-outlet /></main>
        </div>
      </div>
    } @else {
      <router-outlet />
    }
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .workspace { min-height: 100vh; display: grid; grid-template-columns: minmax(238px, 258px) minmax(0, 1fr); background: #f5f7f5; }
    .sidebar { position: sticky; top: 0; z-index: 20; height: 100vh; min-height: 0; display: flex; flex-direction: column; padding: 22px 16px 18px; color: #eef4ed; background: #0c2621; }
    .brand-lockup { min-height: 62px; display: flex; align-items: center; justify-content: center; gap: 9px; padding: 7px 4px 18px; border-bottom: 1px solid rgba(255,255,255,.12); }
    .brand-lockup img { width: 92px; height: 46px; object-fit: contain; background: #fff; border-radius: 5px; }
    .brand-lockup .stb-logo { width: 78px; }
    .brand-divider { width: 1px; height: 34px; background: rgba(255,255,255,.22); }
    .sidebar-caption { margin: 26px 10px 11px; color: #8ca49b; font-size: 10px; font-weight: 700; letter-spacing: .16em; }
    .main-nav { min-height: 0; flex: 1; display: grid; align-content: start; gap: 13px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #426259 transparent; }
    .nav-group { min-width: 0; display: grid; gap: 4px; }
    .nav-group-title { padding: 3px 11px 5px; color: #8ca49b; font-size: 9px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    .main-nav a { min-height: 38px; display: flex; align-items: center; gap: 11px; padding: 9px 10px; color: #c4d2cb; text-decoration: none; font-size: 11px; line-height: 1.35; border-radius: 9px; transition: background .2s, color .2s, transform .2s; }
    .main-nav a:hover { color: #fff; background: rgba(255,255,255,.07); transform: translateX(2px); }
    .main-nav a.active { color: #fff; background: #1b4338; box-shadow: inset 3px 0 #b9d765; }
    .nav-mark { color: #92a99e; font-size: 10px; font-variant-numeric: tabular-nums; }
    .sidebar-footer { display: flex; align-items: center; gap: 10px; margin-top: auto; padding: 15px 3px 0; border-top: 1px solid rgba(255,255,255,.12); }
    .user-avatar { width: 35px; height: 35px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 50%; color: #203d31; background: #d3e2aa; font-size: 11px; font-weight: 800; }
    .user-summary { min-width: 0; display: grid; gap: 4px; flex: 1; }
    .user-summary strong, .user-summary span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .user-summary strong { font-size: 11px; color: #f5f7f4; }
    .user-summary span { font-size: 10px; color: #9fb3a9; }
    .logout-button { width: 29px; height: 29px; border: 0; border-radius: 8px; color: #b7c8bf; background: transparent; cursor: pointer; }
    .logout-button:hover { color: #fff; background: rgba(255,255,255,.1); }
    .workspace-main { min-width: 0; }
    .topbar { height: 74px; display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 0 clamp(20px, 4vw, 56px); border-bottom: 1px solid #e8ede8; background: rgba(255,255,255,.78); }
    .breadcrumb { color: #8b9690; font-size: 12px; }
    .breadcrumb span { color: #284b3e; font-weight: 700; }
    .breadcrumb i { margin: 0 10px; color: #c2cbc5; font-style: normal; }
    .topbar-status { display: flex; align-items: center; gap: 8px; color: #64736a; font-size: 11px; }
    .topbar-status span { width: 7px; height: 7px; border-radius: 50%; background: #71ac5b; box-shadow: 0 0 0 4px #e8f3e5; }
    .page-content { max-width: 1440px; margin: 0 auto; padding: clamp(24px, 4vw, 54px); }
    .mobile-menu-toggle, .sidebar-backdrop { display: none; }
    @media (max-width: 760px) {
      .workspace { grid-template-columns: minmax(0, 1fr); }
      .sidebar { position: fixed; inset: 0 auto 0 0; width: min(300px, 86vw); height: 100dvh; padding: 18px 16px; visibility: hidden; transform: translateX(-105%); transition: transform .22s ease, visibility .22s ease; box-shadow: 16px 0 44px rgba(0,0,0,.2); }
      .sidebar.mobile-open { visibility: visible; transform: translateX(0); }
      .sidebar-backdrop { position: fixed; inset: 0; z-index: 19; display: block; border: 0; background: rgba(7,22,18,.48); }
      .brand-lockup { justify-content: flex-start; }
      .sidebar-caption { margin-top: 24px; }
      .main-nav { display: grid; overflow-y: auto; padding-top: 6px; }
      .nav-group { display: grid; flex: initial; gap: 4px; padding-right: 0; border-right: 0; }
      .nav-group-title { display: block; }
      .main-nav a { min-height: 40px; flex: initial; padding: 10px 11px; }
      .nav-mark { display: inline; }
      .sidebar-footer { display: flex; }
      .topbar { height: 58px; justify-content: flex-start; padding: 0 16px; }
      .mobile-menu-toggle { width: 35px; height: 35px; display: grid; place-items: center; flex: 0 0 auto; border: 1px solid #e4eae2; border-radius: 8px; color: #294c3b; background: #fff; cursor: pointer; font-size: 17px; }
      .breadcrumb { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .topbar-status { margin-left: auto; font-size: 0; }
      .page-content { min-width: 0; padding: 22px 14px; }
    }
    @media (prefers-reduced-motion: reduce) { .sidebar, .main-nav a { transition: none; } }
  `],
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly flow = inject(AuthFlowService);
  private readonly config = inject(FrontendConfigService);
  readonly isDemo = this.config.isDemo;
  mobileMenuOpen = false;

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  logout(): void {
    this.closeMobileMenu();
    this.auth.logout();
    // Déconnexion volontaire : on ne mémorise aucune page de la session
    // précédente — le prochain re-login retombe sur le Dashboard.
    this.flow.clearIntendedUrl();
    void this.router.navigate(['/login']);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }
}
