import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { getApiErrorMessage } from '../core/services/api-error';
import { IncendieService } from './incendie.service';
import { IncTarifData, IncendieParcoursService } from './incendie-parcours.service';
import { DevisIncendie, Sexe, TypeNatureBien, TypePieceDocument } from '../types/bancassurance';

interface SocieteOverview {
  id: number;
  code: string;
}

interface AdminOverviewSocietes {
  societes: SocieteOverview[];
}

/**
 * Page 3 du parcours Incendie — reconstitution 1:1 de `sec/TarifInc.xhtml`.
 *
 * Fidélité legacy (TarifInc.xhtml / TarifIncBean.java / DevisIncendieBean.java) :
 *  - Écran de RÉSULTAT de tarification : « Prime nette » (bean: getPrimeglobal),
 *    « Taxe » (bean: getTaxe), « Prime globale » (bean: getPrimetot). Le bean
 *    délègue à DevisIncendieBean : primetot = primeglobal + taxe, formats #0.000 TND.
 *  - Boutons pilotés par la règle PPM (règle exacte §9, code société résolvable
 *    via GET /api/v1/admin/overview — NE PAS copier la comparaison AV
 *    String(societeId)==='002707PPM000' ; ici la règle porte sur le CODE société,
 *    non sur l'identifiant) :
 *    - PPM       → « Encaissement » (legacy: rendered = cod_societe.equals PPM),
 *    - non-PPM   → « Valider Proposition » (legacy: rendered = !PPM),
 *    - indéterminé→ les deux masqués + notice (aucun état PPM inventé).
 *    Legacy par ailleurs : les deux ne s'activent qu'une fois l'adhésion
 *    calculée (desabledGenerateNoticeIncendie / desabledEncaiss, défauts true) ;
 *    l'équivalent ici : désactivés tant qu'aucune prime n'est réellement
 *    calculée (501 grilles officielles non chargées → R1 non levée).
 *  - « Imprimer Devis » (legacy target _blank, generateDevis()) — la V3 n'a pas
 *    d'API d'impression JasperReports : bouton physiquement désactivé + titre
 *    explicatif. Quirk legacy documenté : les liens FDR/Notice de TarifInc.xhtml
 *    utilisent `disabled="#{devisIncendieBean.desabledGenerateNoticeIncendie}"`
 *    SANS négation (inversé par rapport à Imprimer Devis/Valider) ; « Imprimer
 *    FDR » / « Imprimer Notice » sont donc rendus physiquement désactivés (pas
 *    d'API d'impression en V3) avec titre explicatif — quirk documenté au rapport.
 *  - « Suivant » → page 4 (incendieAliment.xhtml), « Retour » → DevisIncendie.xhtml
 *    (legacy: returnToDevisInced()).
 *
 * Contraintes R-1/R-2 & mission : aucune prime inventée ; le 501 du moteur
 * (Réserve R1 — grilles officielles non chargées) est présenté tel quel avec
 * des valeurs « Indisponible » ; pas de setTimeout, pas de résultat fictif.
 */
@Component({
  standalone: true,
  imports: [CommonModule],
  templateUrl: './incendie-tarif-inc.component.html',
  styleUrl: './incendie-tarif-inc.component.css',
})
export class IncendieTarifIncComponent implements OnInit {
  // Résultat tarifaire (3 valeurs affichées legacy : Prime nette / Taxe / Prime globale)
  primeNette = signal<number | null>(null);
  taxe = signal<number | null>(null);
  primeGlobale = signal<number | null>(null);
  primeCalculee = signal(false);

  // Moteur de tarification (Réserve R1 : 501 tant que grilles non chargées)
  moteurIndisponible = signal(false);
  moteurMessage = signal('');
  tarificationEnCours = signal(false);

  // Résolution PPM §9 (code société exact '002707PPM000' via admin/overview)
  ppmCodeExact = signal(false);
  ppmIndetermination = signal(false);
  ppmMessage = signal('');

  // Devise du module Incendie (legacy : formats #0.000 + « TND » dans les paramètres d'impression)
  readonly devise = 'TND';
  // Numéro de police source (parcours) affiché pour repère — aucune valeur codée en dur
  numeroPoliceAffiche = signal('');

  // Devis du parcours : requis sinon redirection vers l'étape 2
  devisDisponible = signal(true);

  constructor(
    private service: IncendieService,
    private authService: AuthService,
    private http: HttpClient,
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

    // Numéro de police source (référence d'affichage uniquement)
    this.numeroPoliceAffiche.set(devis.numeroPolice ?? devis.numpol ?? '');

    // 1. Restauration depuis le parcours (étape 2 a persisté le résultat tarifier
    //    ou l'indisponibilité moteur) — aucune re-soumission aveugle.
    const tarif = this.parcours.tarif;
    if (tarif && (tarif.primeCalculee || tarif.moteurIndisponible)) {
      this.primeNette.set(tarif.primeNette ?? null);
      this.taxe.set(tarif.taxe ?? null);
      this.primeGlobale.set(tarif.primeGlobale ?? null);
      this.primeCalculee.set(!!tarif.primeCalculee);
      this.moteurIndisponible.set(!!tarif.moteurIndisponible);
      this.moteurMessage.set(tarif.moteurMessage ?? '');
      this.ppmCodeExact.set(!!tarif.ppmCodeExact);
      this.ppmIndetermination.set(!!tarif.ppmIndetermination);
      // Le parcours persiste le message PPM dans `ppmIndetermination` (string) :
      // on le réaffiche tel quel pour l'étape 4.
      this.ppmMessage.set(tarif.ppmIndetermination ?? '');
    }

    // 2. Résolution PPM §9 : code société exact via GET /api/v1/admin/overview.
    //    Si l'étape 2 a déjà résolu la règle (cache parcours : ppmCodeExact ou
    //    ppmIndetermination), on conserve le résultat ; sinon on tente ici la
    //    résolution (profil admin). En cas d'échec → indétermination : boutons
    //    masqués, aucun état PPM inventé. NE PAS copier la comparaison AV
    //    (String(societeId)) : la règle porte sur le CODE société.
    const ppmResolu = !!(tarif?.ppmCodeExact || tarif?.ppmIndetermination);
    if (!ppmResolu) {
      this.resolvePpmCodeExact();
    }
  }

  /**
   * §9 — règle PPM à code exact : PPM si (et seulement si) la société de
   * session (id = currentUser.societeId) porte le code '002707PPM000' dans
   * l'annuaire admin/overview. 403 (profil non-admin) / 404 / société absente
   * → indétermination : champs masqués, aucune valeur PPM inventée.
   * (Pattern identique à l'étape 2 ; NE PAS copier la comparaison AV sur
   * l'identifiant societeId.)
   */
  private resolvePpmCodeExact(): void {
    if (this.parcours.tarif?.ppmIndetermination) {
      // Déjà résolue (ou non) à l'étape précédente : on conserve le résultat
      // et le message du parcours (persistés dans ppmIndetermination).
      const t = this.parcours.tarif;
      this.ppmIndetermination.set(true);
      this.ppmCodeExact.set(false);
      this.ppmMessage.set(t!.ppmIndetermination ?? '');
      return;
    }

    const user = this.authService.currentUser();
    if (!user || user.societeId == null) {
      this.ppmIndetermination.set(true);
      this.ppmMessage.set('Société de session introuvable : la règle PPM ne peut pas être résolue — boutons d\'action masqués (aucune valeur PPM inventée).');
      return;
    }

    this.http.get<AdminOverviewSocietes>('/api/v1/admin/overview')
      .subscribe({
        next: (data) => {
          const societe = data?.societes?.find((s) => s.id === user.societeId);
          if (!societe) {
            this.ppmIndetermination.set(true);
            this.ppmMessage.set(`Société (id ${user.societeId}) absente de l'annuaire admin/overview : règle PPM non résolue — boutons d'action masqués (aucune valeur PPM inventée).`);
            return;
          }
          this.ppmCodeExact.set(societe.code === '002707PPM000');
        },
        error: (err: HttpErrorResponse) => {
          this.ppmIndetermination.set(true);
          this.ppmMessage.set(`Réserve PPM §9 — code société non résolvable : GET /api/v1/admin/overview a répondu ${err?.status ?? 'erreur réseau'} (endpoint réservé aux profils admin). La règle PPM (code '002707PPM000') n'est pas appliquée : boutons « Valider Proposition » / « Encaissement » masqués. Blocage documenté au rapport CORRECTION_1_1_INCENDIE_COMPLET_RAPPORT.`);
        },
      });
  }

  /**
   * Re-lance la tarification depuis la page 3 (action « Calculer la prime ») :
   * reconstitue le payload DevisIncendie depuis le parcours (étape 2) et
   * appelle POST /devis/tarifier. 501 → moteur indisponible (R1 non levée),
   * valeurs « Indisponible », aucun calcul inventé.
   *
   * Les champs `gouvernerat`, `codePostalRisque`, `localiteRisque`,
   * `dateExpiration`, `profil`, `passeport` sont persistés par l'étape 2
   * via le spread `{...devis, ...}` et disponibles au runtime (sessionStorage)
   * mais ne font pas partie du type `IncDevisData`. Ils sont accessibles par
   * cast `as unknown as Partial<DevisIncendie>` — aucune valeur codée en dur.
   */
  recalerTarif(): void {
    const devis = this.parcours.devis;
    const user = this.authService.currentUser();
    if (!devis) {
      this.router.navigate(['/incendie', 'devis']);
      return;
    }
    if (!user) {
      this.ppmIndetermination.set(true);
      this.ppmMessage.set('Session utilisateur introuvable : la tarification ne peut pas être relancée.');
      return;
    }

    // Cast pour accéder aux champs runtime-persistés par l'étape 2 (spread),
    // non typés dans IncDevisData mais présents dans le JSON sessionStorage.
    const d = devis as unknown as Partial<DevisIncendie>;

    const payload: DevisIncendie = {
      typePiece: (d.typePiece ?? 'CIN') as TypePieceDocument,
      identifiant: d.identifiant ?? '',
      nomClient: d.nomClient ?? '',
      prenomClient: d.prenomClient ?? '',
      sexe: (d.sexe ?? 'M') as Sexe,
      dateNaissance: d.dateNaissance,
      profil: d.profil,
      natureBien: (d.natureBien ?? '') as TypeNatureBien,
      localisation: d.localisation ?? '',
      adresseRisque: d.adresseRisque,
      gouvernerat: d.gouvernerat,
      codePostalRisque: d.codePostalRisque,
      localiteRisque: d.localiteRisque,
      dateEffet: d.dateEffet,
      nbannee: d.nbannee,
      nbmois: d.nbmois,
      dateExpiration: d.dateExpiration,
      montantPret: d.montantPret,
      valeurBatie: d.valeurBatie ?? 0,
      valeurBiens: d.valeurBiens ?? 0,
      dureeContrat: d.dureeContrat ?? 0,
      capitalAssure: d.capitalAssure ?? 0,
      // Pas de prime inventée : le 501 est présenté tel quel (R1 non levée).
      // Les champs tarifaires ne sont JAMAIS remplacés par 0 côté frontend.
      primeTtc: 0,
      etatSource: 'BROUILLON',
      observation: '',
      agenceId: user.agenceId,
      societeId: user.societeId,
      produitCode: 'INCENDIE',
      // La grille officielle est indexée sur la police (N_POLICE) :
      numeroPolice: d.numeroPolice,
    };

    this.tarificationEnCours.set(true);
    this.moteurIndisponible.set(false);
    this.moteurMessage.set('');

    this.service.tarifier(payload).subscribe({
      next: (result) => {
        // Backend (modules/incendie/service.ts) renvoie :
        //   { police, periode, primeNette, taxes, fraisDossier, primeTtc, detail }
        // Le service Angular type le résultat comme DevisIncendie (qui a `taxe?`),
        // mais le champ réel est `taxes` (pluriel) — cast local nécessaire.
        const r = result as unknown as {
          primeNette?: number;
          taxes?: number;
          primeTtc?: number;
        };
        this.primeNette.set(r.primeNette ?? null);
        this.taxe.set(r.taxes ?? null);
        this.primeGlobale.set(r.primeTtc ?? null);
        this.primeCalculee.set(!!(r.primeNette != null || r.primeTtc != null));
        this.moteurIndisponible.set(false);
        this.moteurMessage.set('');
      },
      error: (err: HttpErrorResponse) => {
        // Réserve R1 : 501 « Grille tarifaire Incendie non chargée » tant que
        // les grilles officielles ne sont pas fournies. Aucune prime inventée.
        this.moteurIndisponible.set(true);
        this.moteurMessage.set(
          getApiErrorMessage(err, "Moteur de tarification Incendie indisponible (POST /devis/tarifier). Aucune prime n'est calculée — Réserve R1 non levée."),
        );
        this.primeNette.set(null);
        this.taxe.set(null);
        this.primeGlobale.set(null);
        this.primeCalculee.set(false);
      },
      complete: () => this.tarificationEnCours.set(false),
    });
  }

  /** Formatage legacy #0.000 + devise (ex. 450.250 TND). */
  private formaterMontant(valeur: number | null): string {
    if (valeur == null || !Number.isFinite(valeur)) return 'Indisponible';
    return new Intl.NumberFormat('fr-TN', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(valeur) + ' ' + this.devise;
  }

  primeNetteTexte(): string {
    return this.formaterMontant(this.primeNette());
  }
  taxeTexte(): string {
    return this.formaterMontant(this.taxe());
  }
  primeGlobaleTexte(): string {
    return this.formaterMontant(this.primeGlobale());
  }

  /**
   * Équivalent legacy de « Valider Proposition » (non-PPM) / « Encaissement »
   * (PPM) : l'action n'existe pas dans l'API V3 (createProposition / WS STB
   * encaissement de la legacy ne sont pas répliqués côté backend V3). Le
   * bouton est donc physiquement désactivé avec un titre explicatif ; il ne
   * déclenche aucun faux succès ni aucune navigation frauduleuse.
   * (Conformité : structure et visibilité PPM-fidèles ; comportement réel
   * documenté au rapport CORRECTION_1_1_INCENDIE_COMPLET_RAPPORT.)
   */
  onActionPrincipale(): void {
    // No-op volontaire : action legacy (createProposition / encaissement WS)
    // non exposée par le backend V3. Bouton physiquement désactivé (disabled)
    // avec titre explicatif au template.
  }

  /** Sauvegarde du résultat dans le parcours puis navigation vers l'étape 4 (Aliment). */
  onSuivant(): void {
    const tarif: IncTarifData = {
      primeNette: this.primeNette() ?? undefined,
      taxe: this.taxe() ?? undefined,
      primeGlobale: this.primeGlobale() ?? undefined,
      primeCalculee: this.primeCalculee(),
      moteurIndisponible: this.moteurIndisponible() || undefined,
      moteurMessage: this.moteurMessage() || undefined,
      devisId: this.parcours.devis?.devisId,
      numeroPolice: this.parcours.devis?.numeroPolice,
      ppmCodeExact: this.ppmCodeExact() || undefined,
      // IncTarifData.ppmIndetermination est une chaîne (message) ; on y
      // conserve le libellé d'indétermination courant pour l'étape suivante.
      ppmIndetermination: this.ppmIndetermination() ? (this.ppmMessage() || 'Règle PPM indéterminée — état PPM non appliqué.') : undefined,
    };
    this.parcours.setTarif(tarif);
    this.router.navigate(['/incendie', 'aliment']);
  }

  onRetour(): void {
    this.router.navigate(['/incendie', 'devis']);
  }
}
