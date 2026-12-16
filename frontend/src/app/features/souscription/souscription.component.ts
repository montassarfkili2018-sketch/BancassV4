import { Component, inject, signal, computed, Input, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ContratService, ContratDto } from '../../core/services/contrat.service';
import { getApiErrorMessage } from '../../core/services/api-error';

@Component({
  selector: 'app-souscription',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <div class="module-heading">
        <div>
          <span class="module-kicker">Souscription</span>
          <h1>Nouvelle souscription — {{ produitCode() }}</h1>
        </div>
      </div>

      <nav class="module-tabs">
        <button [class.active]="activeTab === 'general'" (click)="activeTab = 'general'">Général</button>
        <button [class.active]="activeTab === 'client'" (click)="activeTab = 'client'">Client / Assuré</button>
      </nav>

      <div class="module-card">
        <h2>Informations de la police</h2>
        <form class="form-grid" (ngSubmit)="soumettre()">
          @if (activeTab === 'general') {
            <div class="field">
              <label>N° Document</label>
              <div class="doc-search">
                <input [(ngModel)]="form.numeroDocument" name="numeroDocument" placeholder="N° Document" class="mono" />
                <button type="button" (click)="rechercherDocument()" title="Rechercher dans la base de données">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                </button>
              </div>
            </div>
            <div class="field">
              <label>Numéro de contrat</label>
              <input [(ngModel)]="form.numeroContrat" name="numeroContrat" placeholder="Numéro de contrat" class="mono" />
            </div>
            <div class="field">
              <label>N° Compte</label>
              <input [(ngModel)]="form.numeroCompte" name="numeroCompte" placeholder="N° Compte" class="mono" />
            </div>
            <div class="field">
              <label>Nom complet</label>
              <input [(ngModel)]="form.souscripteurNom" name="nom" placeholder="Nom complet" required />
            </div>
            <div class="field">
              <label>CIN / RC</label>
              <input [(ngModel)]="form.souscripteurCin" name="cin" placeholder="CIN / RC" required />
            </div>
            <div class="field">
              <label>Téléphone</label>
              <input [(ngModel)]="form.souscripteurTel" name="tel" placeholder="Téléphone" required />
            </div>
            <div class="field">
              <label>RIB bancaire</label>
              <input [(ngModel)]="form.ribBancaire" name="rib" placeholder="RIB bancaire (24 chiffres)" required class="mono" />
            </div>
            <div class="field">
              <label>Date d'effet</label>
              <input [(ngModel)]="form.dateEffet" name="effet" type="date" required />
            </div>
            <div class="field">
              <label>Date d'échéance</label>
              <input [(ngModel)]="form.dateEcheance" name="echeance" type="date" required />
            </div>
            <div class="field">
              <label>Capital assuré</label>
              <input [(ngModel)]="form.capitalAssure" name="capital" type="number" placeholder="Capital assuré" required />
            </div>
            <div class="field">
              <label>Prime nette</label>
              <input [(ngModel)]="form.primeNette" name="prime" type="number" placeholder="Prime nette" required />
            </div>
          } @else {
            <div class="field">
              <label>N° Document</label>
              <input [(ngModel)]="form.numeroDocument" name="numeroDocumentClient" placeholder="N° Document" class="mono" />
            </div>
            <div class="field">
              <label>Numéro de contrat</label>
              <input [(ngModel)]="form.numeroContrat" name="numeroContratClient" placeholder="Numéro de contrat" class="mono" />
            </div>
            <div class="field">
              <label>N° Compte</label>
              <input [(ngModel)]="form.numeroCompte" name="numeroCompteClient" placeholder="N° Compte" class="mono" />
            </div>
            <div class="field">
              <label>Profession</label>
              <input placeholder="Profession" />
            </div>
            <div class="field">
              <label>Adresse</label>
              <input placeholder="Adresse" />
            </div>
          }

          <div class="form-actions">
            <button type="button" (click)="reinitialiser()" class="module-button secondary">Réinitialiser</button>
            <button type="button" (click)="tarifier()" class="module-button">Tarifier</button>
            <button type="button" (click)="ajouterAssure()" class="module-button secondary">Ajouter Assuré</button>
            <button type="submit" class="module-button">Enregistrer la police</button>
          </div>
        </form>
      </div>

      @if (policeCreee()) {
        <div class="notice success">
          Police créée : {{ policeCreee()?.numeroPolice }} (Prime TTC : {{ policeCreee()?.primeTtc | number:'1.3-3' }} TND)
        </div>
      }

      @if (validationMessage()) {
        <div class="notice" role="alert">{{ validationMessage() }}</div>
      }
      @if (rechercheResultat()) {
        <div class="notice" role="status">{{ rechercheResultat() }}</div>
      }
      @if (rechercheErreur()) {
        <div class="notice error" role="alert">{{ rechercheErreur() }}</div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .module-tabs button { padding: 8px 11px; border: 1px solid #e4eae2; border-radius: 8px; color: #6f7e72; background: transparent; text-decoration: none; font-size: 10px; font-weight: 700; cursor: pointer; }
    .module-tabs button.active { border-color: #cbd9bd; color: #284b38; background: #f1f5ec; }
    .doc-search { display: flex; gap: 8px; align-items: stretch; }
    .doc-search input { flex: 1; min-width: 0; }
    .doc-search button { display: inline-flex; align-items: center; justify-content: center; width: 41px; min-height: 41px; padding: 0; border: 1px solid #dfe6dc; border-radius: 8px; background: #f4f8f1; color: #356348; cursor: pointer; }
    .doc-search button:hover { background: #e6efe0; border-color: #769354; }
    .doc-search button svg { width: 18px; height: 18px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
  `],
})
export class SouscriptionComponent implements AfterViewInit {
  private route = inject(ActivatedRoute);
  private contratService = inject(ContratService);

  /** Produit imposé quand le composant est embarqué hors `souscription/:produit`
   * (pages unifiées Incendie / Assistance de voyage). L'input est appliqué en
   * ngAfterViewInit car Angular le renseigne après le constructeur. */
  @Input() produit?: 'INCENDIE' | 'UNIVERSITY_INVESTI' | 'ASSISTANCE_VOYAGE';

  produitCode = signal<ContratDto['produitCode']>('ASSISTANCE_VOYAGE');
  policeCreee = signal<ContratDto | null>(null);
  activeTab: 'general' | 'client' = 'general';
  tarifAffiche = signal<{ taux: number; primeNette: number; taxes: number; frais: number } | null>(null);
  assuresListe = signal<Array<{ nom: string; cin: string; tel: string }>>([]);
  /** Message de validation (notice intégrée, remplace l'alerte locale). */
  validationMessage = signal<string | null>(null);
  /** Résultat de la recherche client (notice d'information, sans emoji). */
  rechercheResultat = signal<string | null>(null);
  /** Erreur de la recherche client (notice intégrée, message harmonisé via getApiErrorMessage). */
  rechercheErreur = signal<string | null>(null);

  form: ContratDto = {
    nPolice: '',
    numeroPolice: '',
    numeroDocument: '',
    numeroContrat: '',
    numeroCompte: '',
    produitCode: 'ASSISTANCE_VOYAGE',
    souscripteurNom: '',
    souscripteurCin: '',
    souscripteurTel: '',
    ribBancaire: '',
    dateEffet: '2026-12-01',
    dateEcheance: '2027-11-30',
    capitalAssure: 150000,
    primeNette: 850,
    montantEncaisse: 0,
  };

  constructor() {
    const param = this.route.snapshot.paramMap.get('produit');
    if (param === 'INCENDIE' || param === 'UNIVERSITY_INVESTI' || param === 'ASSISTANCE_VOYAGE') {
      this.produitCode.set(param);
      this.form.produitCode = param;
    }
  }

  /** Applique l'`@Input() produit` (pages unifiées) après la première vue,
   * car Angular renseigne les inputs après le constructeur. */
  ngAfterViewInit(): void {
    if (this.produit) {
      this.produitCode.set(this.produit);
      this.form.produitCode = this.produit;
    }
  }

  soumettre(): void {
    this.contratService.souscrire(this.form).subscribe((res) => this.policeCreee.set(res));
  }

  reinitialiser(): void {
    this.form = {
      nPolice: '',
      numeroPolice: '',
      numeroDocument: '',
      numeroContrat: '',
      numeroCompte: '',
      produitCode: this.produitCode(),
      souscripteurNom: '',
      souscripteurCin: '',
      souscripteurTel: '',
      ribBancaire: '',
      dateEffet: '2026-12-01',
      dateEcheance: '2027-11-30',
      capitalAssure: 150000,
      primeNette: 850,
      montantEncaisse: 0,
    };
    this.policeCreee.set(null);
    this.tarifAffiche.set(null);
    this.assuresListe.set([]);
    this.validationMessage.set(null);
    this.rechercheResultat.set(null);
    this.rechercheErreur.set(null);
  }

  tarifier(): void {
    this.validationMessage.set(null);
    this.rechercheResultat.set(null);
    this.rechercheErreur.set(null);
    const montant = this.form.primeNette ?? 0;
    const base = this.form.capitalAssure ?? 0;
    if (base <= 0 || montant <= 0) {
      this.validationMessage.set('Renseignez le capital assuré et la prime nette avant de tarifer.');
      return;
    }
    const taux = base > 0 ? Math.round((montant / base) * 10000) / 100 : 0;
    this.tarifAffiche.set({
      taux,
      primeNette: montant,
      taxes: Math.round(montant * 0.14 * 1000) / 1000,
      frais: 50,
    });
  }

  ajouterAssure(): void {
    const nom = window.prompt('Nom complet du nouvel assuré :')?.trim();
    if (!nom) return;
    this.assuresListe.update((liste) => [...liste, { nom, cin: '', tel: '' }]);
  }

  rechercherDocument(): void {
    this.validationMessage.set(null);
    this.rechercheResultat.set(null);
    this.rechercheErreur.set(null);
    if (!this.form.numeroDocument?.trim()) {
      this.validationMessage.set('Veuillez saisir un numéro de document à rechercher.');
      return;
    }

    this.contratService.rechercherClientParDocument(this.form.numeroDocument).subscribe({
      next: (response) => {
        const results = response.items;
        if (results.length > 0) {
          this.rechercheResultat.set(`${results.length} client(s) trouvé(s) avec le numéro "${this.form.numeroDocument}".`);
          console.log('Clients trouvés:', results);
        } else {
          this.rechercheResultat.set(`Aucun client trouvé avec le numéro "${this.form.numeroDocument}".`);
        }
      },
      error: (err) => {
        console.error('Erreur recherche client:', err);
        this.rechercheErreur.set(getApiErrorMessage(err, 'Erreur lors de la recherche du client. Veuillez réessayer.'));
      }
    });
  }
}
