import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MrhParcoursService, MrhWizardData, MrhEnfantData } from '../mrh-parcours.service';
import { MrhService, MrhDevisRequest } from '../mrh.service';
import { getApiErrorMessage } from '../../../core/services/api-error';

@Component({
  selector: 'app-mrh-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './mrh-wizard.component.html',
  styleUrls: ['./mrh-wizard.component.css'],
})
export class MrhWizardComponent implements OnInit, OnDestroy {
  currentStep = 1;
  form!: FormGroup;
  submitted = false;
  loading = false;
  error: string | null = null;

  // Enfants assurés (Step 4)
  enfants: MrhEnfantData[] = [];
  newEnfant: MrhEnfantData = { nom: '', prenom: '', dateNaissance: '', niveauScolaire: '' };

  // Référentiels (vides car non branchés)
  polices: any[] = [];
  qualites: any[] = [];
  naturesRisque: any[] = [];
  gouvernorats: any[] = [];
  codePostals: any[] = [];
  niveauxScolaires: any[] = [];
  packs: any[] = [
    { id: 3, code: 'PAC', libelle: 'Pack' },
    { id: 4, code: 'SEC', libelle: 'Sécurité' },
    { id: 5, code: 'SEP', libelle: 'Sécurité+' },
  ];

  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private mrhService: MrhService,
    public parcours: MrhParcoursService
  ) {}

  goToClient(): void {
    this.router.navigate(['/mrh/client']);
  }

  ngOnInit(): void {
    if (!this.parcours.client) {
      this.router.navigate(['/mrh/client']);
      return;
    }
    this.initForm();
    this.restoreState();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private initForm(): void {
    this.form = this.fb.group({
      // Étape 1 : CONTRAT
      police: ['', Validators.required],
      identifiantClient: [{ value: this.parcours.client?.identifiant, disabled: true }],
      typeContrat: ['R', Validators.required], // R: Renouvelable, F: Ferme
      duree: ['Annuelle'], // Annuelle / Prorata
      dateEffet: [new Date().toISOString().split('T')[0], Validators.required],
      fractionnement: [{ value: '1', disabled: true }],
      echeanceDate: [{ value: '', disabled: true }],
      extinction: [{ value: '', disabled: true }],
      lastEcheanceDate: [''],

      // Étape 2 : RISQUE
      idQualite: ['', Validators.required],
      idNatureRisque: ['', Validators.required],
      nbrPieceLess: [0, [Validators.required, Validators.min(0)]],
      valeurMobilier: [0, [Validators.required, Validators.min(1)]],
      nbrPieceMore: [0, [Validators.required, Validators.min(0)]],
      superficieGarage: [0, [Validators.required, Validators.min(0)]],
      adrRisque: ['', Validators.required],
      gouverRisque: ['', Validators.required],
      codePostalRisque: ['', Validators.required],
      localiteRisque: [{ value: '', disabled: true }, Validators.required],
      residence: ['PRINCIPALE'], // PRINCIPALE / SECONDAIRE
      redemption: [false],

      // Étape 3 : GARANTIES
      idPack: [3, Validators.required],
      assh: [false],
      sv: [false],
      rcg: [false],
      jp: [false],
      scolaire: [false],
      nbrChild: [0],
      objM: [false],
      valmultim: [0],
      pansol: [false],
      valPansol: [0],
    });

    // Cascade Risque
    this.form.get('gouverRisque')!.valueChanges.subscribe(() => {
      this.form.get('codePostalRisque')!.setValue('');
      this.form.get('localiteRisque')!.setValue('');
      this.form.get('localiteRisque')!.disable();
    });

    this.form.get('codePostalRisque')!.valueChanges.subscribe(val => {
      if (val) this.form.get('localiteRisque')!.enable();
      else this.form.get('localiteRisque')!.disable();
    });

    // Logic Step 1
    this.form.get('typeContrat')!.valueChanges.subscribe(val => {
      const duree = this.form.get('duree')!;
      if (val === 'R') {
        duree.setValue('Annuelle');
        duree.disable();
      } else {
        duree.enable();
      }
    });

    // Logic Step 3 (Visibility rules)
    this.form.get('idPack')!.valueChanges.subscribe(packId => {
      // Reset extensions if pack changes and they are not valid for new pack
      const pack = Number(packId);
      if (pack === 4 || pack === 5 || pack === 3) this.form.get('assh')!.setValue(false);
      if (pack !== 3) {
        this.form.get('sv')!.setValue(false);
        this.form.get('rcg')!.setValue(false);
        this.form.get('scolaire')!.setValue(false);
        this.form.get('nbrChild')!.setValue(0);
      }
      if (pack !== 3 && pack !== 5) this.form.get('jp')!.setValue(false);
      if (pack !== 3 && pack !== 4) {
        this.form.get('objM')!.setValue(false);
        this.form.get('valmultim')!.setValue(0);
      }
      if (pack === 4) {
        this.form.get('pansol')!.setValue(false);
        this.form.get('valPansol')!.setValue(0);
      }
    });
  }

  private restoreState(): void {
    const saved = this.parcours.wizard;
    if (saved) {
      this.form.patchValue(saved);
      this.enfants = saved.enfants || [];
      if (saved.localiteRisque) this.form.get('localiteRisque')!.enable();
      // Restore additional wizard state that was missing
      if (saved.tarifCalcule) {
        this.parcours.setWizard({
          ...saved,
          tarifCalcule: true
        });
      }
    }
  }

  get showChildrenStep(): boolean {
    const packId = Number(this.form.get('idPack')?.value);
    const scolaire = this.form.get('scolaire')?.value;
    return scolaire && packId === 3;
  }

  nextStep(): void {
    this.submitted = true;
    if (this.isStepInvalid(this.currentStep)) return;

    this.saveState();
    this.submitted = false;

    if (this.currentStep === 3 && !this.showChildrenStep) {
      this.currentStep = 5;
      this.calculateTariff();
    } else if (this.currentStep === 4) {
      this.currentStep = 5;
      this.calculateTariff();
    } else {
      this.currentStep++;
    }
  }

  prevStep(): void {
    this.error = null;
    if (this.currentStep <= 1) return;
    if (this.currentStep === 5 && !this.showChildrenStep) {
      this.currentStep = 3;
    } else {
      this.currentStep--;
    }
  }

  private isStepInvalid(step: number): boolean {
    const f = this.form;
    if (step === 1) {
      return f.get('police')!.invalid || f.get('typeContrat')!.invalid || f.get('dateEffet')!.invalid;
    }
    if (step === 2) {
      return f.get('idQualite')!.invalid || f.get('idNatureRisque')!.invalid ||
             f.get('valeurMobilier')!.invalid || f.get('adrRisque')!.invalid ||
             f.get('gouverRisque')!.invalid || f.get('localiteRisque')!.invalid;
    }
    if (step === 3) {
      return f.get('idPack')!.invalid;
    }
    if (step === 4) {
      return this.enfants.length === 0;
    }
    return false;
  }

  private saveState(): void {
    const raw = this.form.getRawValue();
    const data: MrhWizardData = {
      ...raw,
      enfants: this.enfants,
      tarifCalcule: this.parcours.wizard?.tarifCalcule || false,
      primeNette: this.parcours.wizard?.primeNette,
      fraisContrat: this.parcours.wizard?.fraisContrat,
      taxe: this.parcours.wizard?.taxe,
      primeGlobale: this.parcours.wizard?.primeGlobale,
    };
    this.parcours.setWizard(data);
  }

  // ENFANTS (Step 4)
  addEnfant(): void {
    if (!this.newEnfant.nom || !this.newEnfant.prenom || !this.newEnfant.dateNaissance) return;
    this.enfants.push({ ...this.newEnfant });
    this.newEnfant = { nom: '', prenom: '', dateNaissance: '', niveauScolaire: '' };
  }

  removeEnfant(index: number): void {
    this.enfants.splice(index, 1);
  }

  // TARIF (Step 5)
  calculateTariff(): void {
    this.loading = true;
    this.error = null;

    const raw = this.form.getRawValue();
    const pack = this.packs.find(p => p.id === Number(raw.idPack));

    // Construction du payload conforme au DTO backend ProduitDtos.DevisRequest.
    // Les champs non saisissables dans ce parcours (capitalAssure, primeNette,
    // ribBancaire, agenceId) ne sont pas disponibles cote frontend : ils sont
    // documentes dans frontend/TODO_ENDPOINTS.md et laisses a resoudre par la
    // session/backend sans inventer de donnees.
    const request: MrhDevisRequest = {
      clientId: Number(this.parcours.client?.identifiant) || 0,
      capitalAssure: 0,
      primeNette: 0,
      dateEffet: raw.dateEffet,
      dateEcheance: raw.echeanceDate || raw.dateEffet,
      ribBancaire: '',
      detailsJson: JSON.stringify({
        nbrPieceLess: raw.nbrPieceLess,
        valeurMobilier: raw.valeurMobilier,
        nbrPieceMore: raw.nbrPieceMore,
        superficieGarage: raw.superficieGarage,
        adrRisque: raw.adrRisque,
        gouverRisque: raw.gouverRisque,
        codePostalRisque: raw.codePostalRisque,
        localiteRisque: raw.localiteRisque,
        residence: raw.residence,
        redemption: raw.redemption,
        idPack: raw.idPack,
        assh: raw.assh,
        sv: raw.sv,
        rcg: raw.rcg,
        jp: raw.jp,
        scolaire: raw.scolaire,
        nbrChild: raw.nbrChild,
        objM: raw.objM,
        valmultim: raw.valmultim,
        pansol: raw.pansol,
        valPansol: raw.valPansol,
      }),
      agenceId: 0,
    };

    // LOT 02 (Type 1) : POST /api/v1/produits/mrh/devis (alias legacy /api/produits/mrh/devis),
    // réponse G2 : DevisResponseDto nu (plus d'enveloppe { devis: ... }), 201 conservé.
    this.mrhService.creerDevis(request).subscribe({
      next: (res) => {
        const devis = res;
        const current = this.parcours.wizard!;
        this.parcours.setWizard({
          ...current,
          tarifCalcule: true,
          primeNette: Number(devis.primeNette),
          fraisContrat: Number(devis.fraisDossier),
          taxe: Number(devis.taxes),
          primeGlobale: Number(devis.primeTtc),
          devisId: devis.id,
          numeroDevis: devis.numeroDevis
        });
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Erreur lors du calcul de la tarification.');
        const current = this.parcours.wizard!;
        this.parcours.setWizard({
          ...current,
          tarifCalcule: false,
          tarifMessage: this.error
        });
      }
    });
  }

  onPrintDevis(): void {
    alert('Impression Devis : Service non branché côté backend.');
  }

  onValidateProposition(): void {
    if (!this.parcours.wizard?.devisId) {
      alert('Aucun devis à valider. Veuillez d\'abord calculer le tarif.');
      return;
    }
    this.mrhService.souscrireDepuisDevis(this.parcours.wizard.devisId).subscribe({
      next: (contrat) => {
        const current = this.parcours.wizard!;
        this.parcours.setWizard({
          ...current,
          numeroPolice: contrat.numeroPolice,
          statut: contrat.statut,
        });
        alert(`Contrat souscrit avec succès : ${contrat.numeroPolice} (${contrat.statut}).`);
      },
      error: (err) => {
        this.error = getApiErrorMessage(err, 'Erreur lors de la validation de la proposition.');
      }
    });
  }

  onPrintNotice(): void {
    alert('Impression Notice : Service non branché côté backend.');
  }

  resetWizard(): void {
    if (confirm('Voulez-vous vraiment réinitialiser ce devis ?')) {
      this.parcours.resetFrom('wizard');
      this.initForm();
      this.currentStep = 1;
      this.enfants = [];
    }
  }
}
