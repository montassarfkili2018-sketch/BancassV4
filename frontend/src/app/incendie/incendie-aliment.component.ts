import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IncAlimentData, IncendieParcoursService } from './incendie-parcours.service';

/**
 * Page 4 du parcours Incendie — reconstitution 1:1 de `sec/incendieAliment.xhtml`.
 *
 * Fidélité legacy (incendieAliment.xhtml / PackBean.java) :
 *  - Champ lecture seule « Produit Speculation » (`packBean.prodspeculation`),
 *    « Speculation » (`packBean.speculation`, rendu legacy uniquement pour les
 *    profils BNAA/BNA) et « Speculation detail » (`packBean.speculationDetail`) :
 *    dans la legacy ces valeurs proviennent de l'appel WS de décision de crédit
 *    (`port2.getDetailsDecision()`, iSpeculationDAO) — cette source n'existe
 *    PAS dans l'API V3. Conformément à la mission (aucune valeur fictive), les
 *    trois slots sont affichés en lecture seule « Indisponible » — aucune valeur
 *    inventée, blocage documenté au rapport CORRECTION_1_1_INCENDIE_COMPLET_RAPPORT.
 *  - « Situation de risque » : p:inputTextarea maxlength=255, required,
 *    message legacy exact « Il faut remplir le champ situation de risque ».
 *  - Bouton « Suivant » (legacy `packBean.enregistrerIncendieAL()` : valide
 *    situation_risque puis passe à l'onglet Contrat) :
 *    - la V3 ne dispose d'AUCUNE API d'enregistrement aliment/pack
 *      (vérification backend : aucun endpoint aliment/pack dans
 *      modules/incendie/routes.ts) → `IncAlimentData.sauvegardeReelle = false` :
 *      l'étape persiste ses données dans le parcours (mémoire + sessionStorage)
 *      mais NE PRÉSENTE JAMAIS la sauvegarde comme réussie (notice explicite).
 *    - « Retour » → page 3 (Tarif / Proposition).
 */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incendie-aliment.component.html',
  styleUrl: './incendie-aliment.component.css',
})
export class IncendieAlimentComponent implements OnInit {
  // Slots lecture seule — source legacy (WS décision de crédit) absente en V3
  readonly prodspeculationIndisponible = true;

  // Situation de risque (required legacy, maxlength 255)
  situationRisque = signal('');
  situationTouchee = signal(false);
  /** Message legacy exact : « Il faut remplir le champ situation de risque » */
  situationErreur = signal('');

  // Blocage documenté : aucune API réelle d'enregistrement aliment/pack en V3
  noticeSauvegarde = signal('');

  // Devis du parcours : requis sinon redirection vers l'étape 2
  devisDisponible = signal(true);

  constructor(
    private router: Router,
    private parcours: IncendieParcoursService,
  ) {}

  ngOnInit(): void {
    const devis = this.parcours.devis;
    if (!devis) {
      this.devisDisponible.set(false);
      this.router.navigate(['/incendie', 'devis']);
      return;
    }

    // Restauration depuis le parcours (mémoire + sessionStorage, survive F5)
    const aliment = this.parcours.aliment;
    if (aliment?.situationRisque) {
      this.situationRisque.set(aliment.situationRisque);
    }
  }

  onSituationInput(value: string): void {
    // Tronquage fidèle à maxlength=255 du p:inputTextarea legacy
    this.situationRisque.set(value.slice(0, 255));
  }

  /**
   * « Suivant » — équivalent de `packBean.enregistrerIncendieAL()` :
   * valide la situation de risque (message legacy exact), persiste l'étape 4
   * dans le parcours (avec `sauvegardeReelle: false` — aucune API d'enregistrement
   * aliment/pack dans le backend V3) puis navigue vers l'étape 5 (Contrat).
   * La sauvegarde n'est JAMAIS présentée comme réussie : notice explicite.
   */
  onSuivant(): void {
    this.situationTouchee.set(true);
    const situation = this.situationRisque().trim();
    if (situation.length === 0) {
      this.situationErreur.set("Il faut remplir le champ situation de risque");
      return;
    }
    this.situationErreur.set('');

    const aliment: IncAlimentData = {
      // Pas de source V3 pour ces champs (legacy WS décision de crédit) :
      // rien à persister, aucune valeur fictive.
      situationRisque: situation,
      sauvegardeReelle: false,
    };
    this.parcours.setAliment(aliment);
    this.noticeSauvegarde.set(
      'Étape 4 conservée dans le parcours (mémoire + sessionStorage). Aucune API d’enregistrement aliment/pack n’existe dans le backend V3 : cette étape n’est pas enregistrée côté serveur et la sauvegarde n’est pas présentée comme réussie (blocage documenté au rapport).',
    );
    this.router.navigate(['/incendie', 'contrat']);
  }

  onRetour(): void {
    this.router.navigate(['/incendie', 'tarif']);
  }
}
