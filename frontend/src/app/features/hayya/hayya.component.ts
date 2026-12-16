import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HayyaSouscriptionComponent } from './hayya-souscription.component';
import { HayyaDevisComponent } from './hayya-devis.component';
import { HayyaContratComponent } from './hayya-contrat.component';

@Component({
  selector: 'app-hayya',
  standalone: true,
  imports: [CommonModule, HayyaSouscriptionComponent, HayyaDevisComponent, HayyaContratComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Hayya</div>
          <h1>INVESTI / FUTURE DREAMS</h1>
          <p>Souscription, devis et contrats du produit INVESTI / FUTURE DREAMS.</p>
        </div>
      </header>
      <nav class="hay-tabs" aria-label="Vues Hayya">
        <button type="button" [class.active]="onglet === 'souscription'" (click)="onglet = 'souscription'">Souscription</button>
        <button type="button" [class.active]="onglet === 'devis'" (click)="onglet = 'devis'">Devis</button>
        <button type="button" [class.active]="onglet === 'contrat'" (click)="onglet = 'contrat'">Contrats</button>
      </nav>
      @if (onglet === 'souscription') { <app-hayya-souscription></app-hayya-souscription> }
      @else if (onglet === 'devis') { <app-hayya-devis></app-hayya-devis> }
      @else { <app-hayya-contrat></app-hayya-contrat> }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .hay-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .hay-tabs button { padding: 8px 11px; border: 1px solid #e4eae2; border-radius: 8px; color: #6f7e72; background: transparent; font-size: 11px; font-weight: 700; cursor: pointer; }
    .hay-tabs button.active { border-color: #cbd9bd; color: #284b38; background: #f1f5ec; }
  `],
})
export class HayyaComponent {
  onglet: 'souscription' | 'devis' | 'contrat' = 'souscription';
}
