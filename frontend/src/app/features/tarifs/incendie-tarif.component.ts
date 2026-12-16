import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { IncendieService } from '../../incendie/incendie.service';
import { AuthService } from '../../core/services/auth.service';
import { DevisIncendie, TypeNatureBien, TypePieceDocument, Sexe, EtatSource } from '../../types/bancassurance';

/**
 * Écran 5 — Tarification Incendie (frontend-only, backend inchangé).
 *
 * Le legacy `TarifInc.xhtml` est un écran de RÉSULTAT (prime nette / taxe /
 * prime globale + actions Imprimer Devis, Valider Proposition, Encaissement,
 * FDR, Notice) alimenté par le devis déjà saisi dans l’écran devis
 * (déjà migré : `IncendieDevisComponent`). Le backend V3 n’expose pas
 * d’endpoint de tarification pure et ne calcule aucune grille Incendie
 * (`primeTtc ?? 0` dans `backend/modules/incendie/service.ts`) : l’écran
 * ci-dessous crée donc un devis complet conforme à `incDevisCreateSchema`
 * via `POST /api/v1/incendie/devis`, puis affiche le résultat retourné
 * (prime nette / taxe / prime globale formatées `#0.000` comme le legacy).
 * Gap backend documenté dans le rapport Écran 5.
 *
 * Réserve R1 (tarification Incendie) : le moteur tarifaire officiel n'est
 * PAS disponible (grilles Oracle non validées, tables officielles vides —
 * migration 037). Conformément à la mission frontend R1–R4 :
 * - le frontend appelle maintenant le vrai endpoint `POST /devis/tarifier`
 *   (existant dans routes.ts) qui retourne HTTP 501 tant que les grilles
 *   officielles ne sont pas chargées ;
 * - les primes affichées sont celles retournées par le backend à la
 *   création du devis (0 — aucune grille chargée, aucun calcul
 *   approximatif, aucune prime fictive) ;
 * - toute réponse HTTP 501 ("moteur indisponible") est gérée explicitement
 *   avec un message dédié, sans bloquer le reste de l'écran ;
 * - la création du devis complet via `POST /devis` est conservée telle
 *   quelle (fonctionnalité existante, inchangée).
 */
@Component({
  selector: 'app-incendie-tarif',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './incendie-tarif.component.html',
  styles: []
})
export class IncendieTarifComponent {
  tarifForm: FormGroup;
  submitted = false;
  isLoading = false;
  resultat: DevisIncendie | null = null;
  erreur: string | null = null;
  /** Vrai si la dernière soumission a retourné HTTP 501 (moteur tarifaire indisponible). */
  moteurIndisponible = false;

  readonly typePieces: TypePieceDocument[] = ['CIN', 'PASSEPORT'];
  readonly typeNatureBien: TypeNatureBien[] = ['ENTREPOT_COMMERCIAL', 'HABITATION', 'LOCAL_COMMERCIAL', 'TERRAIN'];
  readonly sexes: Sexe[] = ['M', 'F'];

  constructor(private fb: FormBuilder, private incendieService: IncendieService, private authService: AuthService) {
    this.tarifForm = this.fb.group({
      // Client / identité — champs requis par incDevisCreateSchema
      typePiece: ['CIN', Validators.required],
      identifiant: ['', [Validators.required, Validators.minLength(4)]],
      nomClient: ['', [Validators.required, Validators.minLength(2)]],
      prenomClient: ['', [Validators.required, Validators.minLength(2)]],
      passeport: [''],
      dateNaissance: [''],
      sexe: ['M', Validators.required],
      profil: [''],
      // Bien assuré
      natureBien: ['ENTREPOT_COMMERCIAL', Validators.required],
      localisation: ['', Validators.required],
      valeurBatie: [0, [Validators.required, Validators.min(0)]],
      valeurBiens: [0, [Validators.required, Validators.min(0)]],
      dureeContrat: [12, [Validators.required, Validators.min(1)]],
      capitalAssure: [100000, [Validators.required, Validators.min(1000)]],
      formeContrat: ['']
    });
  }

  onSubmit(): void {
    this.submitted = true;
    this.erreur = null;
    this.resultat = null;
    this.moteurIndisponible = false;
    if (this.tarifForm.invalid) {
      this.tarifForm.markAllAsTouched();
      return;
    }

    const v = this.tarifForm.getRawValue();
    const user = this.authService.currentUser();

    if (!user) {
      this.erreur = 'Session utilisateur introuvable. Veuillez vous reconnecter.';
      return;
    }

    // Devis complet conforme à incDevisCreateSchema (backend inchangé).
    // Les champs source sont omis (convention AV : pas de FK inventées).
    // primeNette/taxe/fraisDossier sont optionnels (non fournis).
    // primeTtc à 0 : aucune grille Incendie n'est calculée côté backend V3.
    const etatSource: EtatSource = 'BROUILLON';
    const devis: DevisIncendie = {
      typePiece: v.typePiece as TypePieceDocument,
      identifiant: String(v.identifiant ?? '').trim(),
      nomClient: String(v.nomClient ?? '').trim(),
      prenomClient: String(v.prenomClient ?? '').trim(),
      passeport: v.passeport || undefined,
      dateNaissance: v.dateNaissance || undefined,
      sexe: (v.sexe || 'M') as Sexe,
      profil: v.profil || undefined,
      natureBien: v.natureBien as TypeNatureBien,
      localisation: String(v.localisation ?? '').trim(),
      valeurBatie: Number(v.valeurBatie),
      valeurBiens: Number(v.valeurBiens),
      dureeContrat: Number(v.dureeContrat),
      capitalAssure: Number(v.capitalAssure),
      primeTtc: 0,
      etatSource,
      observation: v.formeContrat ? `Forme du contrat : ${v.formeContrat}` : '',
      agenceId: user.agenceId,
      societeId: user.societeId,
      produitCode: 'INCENDIE'
      // clientId omis volontairement : le DTO le rend optionnel et le backend
      // rejette un clientId inconnu ("Client n°1 introuvable", vérifié en
      // runtime Écran 5). La création sans clientId retourne 201.
    };

    this.isLoading = true;
    this.incendieService.tarifier(devis).subscribe({
      next: (result: DevisIncendie) => {
        this.isLoading = false;
        this.resultat = result;
      },
      error: (err: unknown) => {
        this.isLoading = false;
        const e = err as { status?: number; error?: { message?: string } };
        if (e?.status === 501) {
          // HTTP 501 — moteur tarifaire Incendie indisponible (grille officielle non chargée).
          this.moteurIndisponible = true;
          this.erreur =
            'Moteur tarifaire Incendie indisponible (HTTP 501) : la grille tarifaire officielle n’est pas chargée — aucune prime ne peut être calculée (réserve R1 ouverte). Le devis n’a pas été enregistré.';
          console.error('Tarification Incendie indisponible (501) :', err);
          return;
        }
        this.erreur =
          e?.error?.message ||
          (e?.status === 400
            ? 'Données invalides (voir console / réseau).'
            : 'Erreur lors de la création du devis (voir console / réseau).');
        console.error('Erreur tarification Incendie :', err);
      }
    });
  }

  onReset(): void {
    this.tarifForm.reset({
      typePiece: 'CIN',
      identifiant: '',
      nomClient: '',
      prenomClient: '',
      passeport: '',
      dateNaissance: '',
      sexe: 'M',
      profil: '',
      natureBien: 'ENTREPOT_COMMERCIAL',
      localisation: '',
      valeurBatie: 0,
      valeurBiens: 0,
      dureeContrat: 12,
      capitalAssure: 100000,
      formeContrat: ''
    });
    this.submitted = false;
    this.resultat = null;
    this.erreur = null;
    this.moteurIndisponible = false;
  }
}
