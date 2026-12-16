import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IncendieDevisComponent } from './incendie-devis.component';
import { IncendieContratComponent } from './incendie-contrat.component';
import { SouscriptionComponent } from '../features/souscription/souscription.component';

/**
 * Page unifiée « Incendie » :
 * regroupe les 3 vues précédentes séparées (Souscription / Devis / Contrat)
 * derrière 3 boutons dans une seule page racine (même schéma que
 * l'Assistance de voyage).
 */
@Component({
  selector: 'app-incendie',
  standalone: true,
  imports: [
    CommonModule,
    SouscriptionComponent,
    IncendieDevisComponent,
    IncendieContratComponent,
  ],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Incendie</div>
          <h1>Incendie</h1>
          <p>Souscription, devis et contrats du produit Incendie.</p>
        </div>
      </header>

      <nav class="inc-tabs" aria-label="Vues Incendie">
        <button
          type="button"
          [class.active]="onglet === 'souscription'"
          (click)="onglet = 'souscription'"
        >
          Souscription
        </button>
        <button
          type="button"
          [class.active]="onglet === 'devis'"
          (click)="onglet = 'devis'"
        >
          Devis
        </button>
        <button
          type="button"
          [class.active]="onglet === 'contrat'"
          (click)="onglet = 'contrat'"
        >
          Contrat
        </button>
      </nav>

      @if (onglet === 'souscription') {
        <app-souscription produit="INCENDIE"></app-souscription>
      } @else if (onglet === 'devis') {
        <app-incendie-devis></app-incendie-devis>
      } @else {
        <app-incendie-contrat></app-incendie-contrat>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .inc-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .inc-tabs button {
      padding: 8px 11px;
      border: 1px solid #e4eae2;
      border-radius: 8px;
      color: #6f7e72;
      background: transparent;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .inc-tabs button.active { border-color: #cbd9bd; color: #284b38; background: #f1f5ec; }
  `],
})
export class IncendieComponent {
  /** Onglet affiché. La vue par défaut est la souscription. */
  onglet: 'souscription' | 'devis' | 'contrat' = 'souscription';
}
