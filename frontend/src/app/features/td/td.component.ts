import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-td',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="page-container">
      <div class="page-header">
        <h1>Assurance Temporaire Décès (TD)</h1>
      </div>
      <div class="tab-navigation">
        <a routerLink="souscription" routerLinkActive="active" class="tab-button">Souscription</a>
        <a routerLink="devis" routerLinkActive="active" class="tab-button">Devis</a>
        <a routerLink="contrat" routerLinkActive="active" class="tab-button">Contrats</a>
      </div>
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .page-container { padding: 20px; }
    .tab-navigation { display: flex; gap: 10px; margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 10px; }
    .tab-button { padding: 10px 20px; cursor: pointer; text-decoration: none; color: #333; }
    .tab-button.active { border-bottom: 2px solid #007bff; font-weight: bold; color: #007bff; }
  `]
})
export class TdComponent {}
