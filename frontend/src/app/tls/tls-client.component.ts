import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { TlsParcoursService, TlsClientData } from './tls-parcours.service';
import { ClientService, type ClientDto } from '../core/services/client.service';
import { getApiErrorMessage } from '../core/services/api-error';
import type { RefProfession, RefTypeRue, RefLocalite } from '@shared/bancassurance';

@Component({
  selector: 'app-tls-client',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './tls-client.component.html',
  styleUrls: ['./tls-client.component.css'],
})
export class TlsClientComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  submitted = false;
  loading = false;
  error: string | null = null;
  clientNotice: string | null = null;
  apiBlockedNotice: string | null = null;
  submitError: string | null = null;

  professions: RefProfession[] = [];
  typesRue: RefTypeRue[] = [];
  localitesRef: RefLocalite[] = [];
  gouvernorats: string[] = [];
  codePostals: string[] = [];

  maxDate: string;
  private subs: Subscription[] = [];
  private suppressCascade = false; // P1: drapeau pour éviter l'écrasement pendant le patch ordonné
  private referentielsLoaded = false; // P1: référentiels chargés ?

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private clientService: ClientService,
    private parcours: TlsParcoursService
  ) {
    // Calcul de la date max (aujourd'hui - 18 ans)
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    this.maxDate = d.toISOString().split('T')[0];
  }

  ngOnInit(): void {
    this.initForm();
    this.loadReferentiels();
    this.setupCascade();
    this.patchFromSaved();
    this.setupTypeDocValidators(); // P1: validateurs identifiant selon typeDoc
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  private initForm(): void {
    this.form = this.fb.group({
      typePers: ['SO', [Validators.required]],
      typeDoc: ['CIN'],
      identifiant: ['', [Validators.required, Validators.minLength(4)]],
      nomClient: ['', [Validators.required, Validators.pattern(/^[a-zA-ZÀ-ú\s' ]+$/)]],
      prenomClient: [''],
      datNaissance: [''],
      profession: [''],
      sexe: [''],
      numAdr: [''],
      typeVoie: ['', [Validators.required]],
      adrClient: ['', [Validators.required]],
      gouver: [''],
      codePostal: [''],
      localite: [{ value: '', disabled: false }, [Validators.required]], // P2: enabled + readonly (template), required valide
      tel: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      mail: ['', [Validators.pattern(/^[_A-Za-z0-9-\+]+(\.[_A-Za-z0-9-]+)*@[A-Za-z0-9-]+(\.[A-Za-z0-9]+)*(\.[A-Za-z]{2,})$/)]],
    });

    // Gestion conditionnelle des champs PA
    this.subs.push(
      this.form.get('typePers')!.valueChanges.subscribe(type => {
        this.updateValidators(type, { clearOnSwitch: true }); // P2: ne wipe que sur vrai switch utilisateur
      })
    );

    // Initialisation des validateurs pour le type par défaut (SO)
    this.updateValidators('SO');
  }

  /** P1: Met à jour les validateurs identifiant selon typeDoc (CIN → pattern CIN, sinon minLength 4).
   * Règles legacy pour Passeport/CarteSejour : INCONNUES (bean Java clientBean.identificationValidator absent du dépôt). */
  private setupTypeDocValidators(): void {
    this.subs.push(
      this.form.get('typeDoc')!.valueChanges.subscribe(typeDoc => {
        const isPA = this.isPA;
        if (!isPA) return; // En mode SO, identifiant reste minLength(4)
        const ctrl = this.form.get('identifiant')!;
        if (typeDoc === 'CIN') {
          ctrl.setValidators([Validators.required, Validators.pattern(/^[0,1]\d{7}$/)]);
        } else {
          // Passeport / CarteSejour : règles legacy inconnues → minLength(4) défensif, documenté
          ctrl.setValidators([Validators.required, Validators.minLength(4)]);
        }
        ctrl.updateValueAndValidity();
      })
    );
  }

  /** P1+P2: Met à jour les validateurs selon typePers.
   * @param clearOnSwitch true = vrai switch utilisateur (wipe PA fields), false = autofill/patch (préserve valeurs). */
  private updateValidators(type: 'SO' | 'PA', opts?: { clearOnSwitch?: boolean }): void {
    const paFields = ['typeDoc', 'prenomClient', 'datNaissance', 'profession', 'sexe'];
    const clear = opts?.clearOnSwitch ?? false;

    if (type === 'PA') {
      paFields.forEach(f => {
        const ctrl = this.form.get(f)!;
        ctrl.enable();
      });
      // Profession et sexe restent optionnels (conforme legacy clientAssistTLS.xhtml,
      // où seul leur <p:message> existe sans attribut required).
      this.form.get('typeDoc')!.setValidators([Validators.required]);
      this.form.get('prenomClient')!.setValidators([Validators.required]);
      this.form.get('datNaissance')!.setValidators([Validators.required]);
      this.form.get('profession')!.setValidators(null); // optionnel (legacy)
      this.form.get('sexe')!.setValidators(null); // optionnel (legacy)
      // Validateur identifiant selon typeDoc courant (CIN → pattern, sinon minLength 4)
      this.setupIdentifiantValidatorsForTypeDoc(this.form.get('typeDoc')!.value);
    } else {
      if (clear) {
        // Vrai switch SO → wipe PA fields
        paFields.forEach(f => {
          const ctrl = this.form.get(f)!;
          ctrl.clearValidators();
          ctrl.setValue('');
          ctrl.disable();
        });
      } else {
        // Autofill/patch : on désactive sans vider (valeurs conservées pour l'affichage, mais non soumises)
        paFields.forEach(f => {
          const ctrl = this.form.get(f)!;
          ctrl.clearValidators();
          ctrl.disable();
        });
      }
      // Validateur standard pour l'identifiant en mode SO
      this.form.get('identifiant')!.setValidators([
        Validators.required,
        Validators.minLength(4)
      ]);
    }

    this.form.get('identifiant')!.updateValueAndValidity();
    paFields.forEach(f => this.form.get(f)!.updateValueAndValidity());
  }

  /** Helper: validateurs identifiant selon typeDoc (mode PA seulement). */
  private setupIdentifiantValidatorsForTypeDoc(typeDoc: string): void {
    const ctrl = this.form.get('identifiant')!;
    if (typeDoc === 'CIN') {
      ctrl.setValidators([Validators.required, Validators.pattern(/^[0,1]\d{7}$/)]);
    } else {
      // Passeport / CarteSejour : règles legacy inconnues (bean Java absent) → minLength(4)
      ctrl.setValidators([Validators.required, Validators.minLength(4)]);
    }
    ctrl.updateValueAndValidity();
  }

  private loadReferentiels(): void {
    this.subs.push(
      this.http.get<{ professions: RefProfession[], typesRue: RefTypeRue[], localites: RefLocalite[] }>('/api/v1/referentiels')
        .subscribe({
          next: (res) => {
            this.professions = res.professions;
            this.typesRue = res.typesRue;
            this.localitesRef = res.localites;
            this.gouvernorats = Array.from(new Set(res.localites.map(l => l.region))).sort();
            this.referentielsLoaded = true;
            // P1: un autofill/restauration F5 a pu arriver avant les référentiels -> rejouer la cascade
            this.replayPendingCascade();
          },
          error: (err) => {
            this.error = "Erreur lors du chargement des référentiels : " + getApiErrorMessage(err, 'Référentiels indisponibles — les listes restent vides (aucune valeur fictive).');
          }
        })
    );
  }

  private setupCascade(): void {
    this.subs.push(
      this.form.get('gouver')!.valueChanges.subscribe(region => {
        if (this.suppressCascade) return; // P1: ne pas écraser pendant patch ordonné
        this.codePostals = this.codePostalsFor(region);
        this.form.patchValue({ codePostal: '', localite: '' });
      })
    );

    this.subs.push(
      this.form.get('codePostal')!.valueChanges.subscribe(cp => {
        if (this.suppressCascade) return; // P1: ne pas écraser pendant patch ordonné
        this.form.get('localite')!.setValue(this.localiteFor(this.form.get('gouver')!.value, cp));
      })
    );
  }

  private patchFromSaved(): void {
    const saved = this.parcours.getCurrentState().client;
    if (saved) {
      this.patchClientData(saved);
    }
  }

  /** Restaure l'état validé dans le parcours (F5) ou applique des données sans écraser
   * la cascade : gouvernorat → code postal → localité patchés avec la cascade bloquée. */
  private patchClientData(saved: TlsClientData): void {
    this.suppressCascade = true;
    try {
      const expectedLocalite = this.localiteFor(saved.gouver ?? '', saved.codePostal ?? '');
      this.form.patchValue({
        ...saved,
        localite: expectedLocalite || saved.localite || ''
      });
      if (saved.gouver) {
        this.codePostals = this.codePostalsFor(saved.gouver);
      }
      this.updateValidators(saved.typePers, { clearOnSwitch: false });
      this.markCascadeFieldsAsTouched(saved);
    } finally {
      this.suppressCascade = false;
    }
  }

  onRechercherDocument(): void {
    const id = this.form.get('identifiant')?.value;
    if (!id || id.length < 4) return;

    this.loading = true;
    this.error = null;
    this.clientNotice = null;
    this.submitError = null;

    this.subs.push(
      this.clientService.rechercher(id, 1, 1).subscribe({
        next: (res) => {
          this.loading = false;
          if (res.items && res.items.length > 0) {
            const c = res.items[0];
            this.clientNotice = "Client trouvé dans la base de données.";
            this.patchFromClientSearch(c);
          } else {
            this.clientNotice = "Aucun client trouvé avec cet identifiant. Veuillez saisir les informations.";
          }
        },
        error: (err) => {
          this.loading = false;
          this.error = "Erreur de recherche : " + getApiErrorMessage(err, "Recherche client « " + (id ?? '') + " » : échec de l'appel GET /api/v1/clients.");
        }
      })
    );
  }

  /** P1: Patch ordonné depuis la recherche client (API ne fournit PAS typePers).
   *  - Conserve le typePers actuel de l'utilisateur (ne JAMAIS inférer depuis typePieceIdentite).
   *  - typeDoc = API value (CIN/PASSEPORT) ; RC géré gracieusement sans modifier typePers.
   *  - Déduit gouver depuis ville/codePostal via localitesRef.
   *  - Patch dans l'ordre : gouver → codePostal → localite (suppressCascade évite la race). */
  private patchFromClientSearch(c: ClientDto): void {
    const currentTypePers = this.form.get('typePers')!.value; // P1: garde le choix utilisateur
    const typeDoc = c.typePieceIdentite === 'RC' ? 'CIN' : c.typePieceIdentite; // RC → CIN fallback (legacy RC=Registre Commerce = société)

    // Déduire gouver depuis ville + codePostal via localitesRef
    let gouver = '';
    if (this.localitesRef.length > 0 && c.codePostal && c.ville) {
      const loc = this.localitesRef.find(l => l.codePostal === c.codePostal && l.ville === c.ville);
      if (loc) gouver = loc.region;
    }

    this.suppressCascade = true; // P1: bloquer les subscribers cascade pendant le patch ordonné
    try {
      // 1) typeDoc d'abord (déclenche validateurs identifiant via setupTypeDocValidators)
      this.form.patchValue({ typeDoc });
      // 2) identifiant + champs simples
      this.form.patchValue({
        identifiant: c.numeroPieceIdentite,
        nomClient: this.extractNom(c.nomComplet),
        prenomClient: this.extractPrenom(c.nomComplet),
        tel: c.telephone,
        mail: c.email ?? '',
        profession: c.professionCode ?? ''
      });
      // 3) gouver → codePostal → localite (dans l'ordre, cascade bloquée)
      if (gouver) this.form.patchValue({ gouver });
      if (c.codePostal) this.form.patchValue({ codePostal: c.codePostal });
      this.form.patchValue({ localite: c.ville });
      // 4) Mettre à jour codePostals pour le nouveau gouver (si changé)
      if (gouver) {
        this.codePostals = this.codePostalsFor(gouver);
      }
      // 5) Validateurs selon typePers ACTUEL (ne change pas typePers !), preserve values
      this.updateValidators(currentTypePers, { clearOnSwitch: false });
      this.markCascadeFieldsAsTouched({ gouver, codePostal: c.codePostal, localite: c.ville });
    } finally {
      this.suppressCascade = false;
    }
  }

  private codePostalsFor(gouver: string): string[] {
    return Array.from(new Set(
      this.localitesRef
        .filter(l => l.region === gouver)
        .map(l => l.codePostal)
    )).sort();
  }

  private localiteFor(gouver: string, codePostal: string): string {
    return this.localitesRef.find(l => l.codePostal === codePostal && l.region === gouver)?.ville ?? '';
  }

  /** P1: rejoue le triplet gouvernorat → code postal → localité une fois les référentiels
   * disponibles, si un autofill (recherche) ou une restauration F5 a eu lieu avant leur chargement.
   * Ne fait rien si le gouvernorat est déjà résolu ou si l'utilisateur a déjà fait un choix. */
  private replayPendingCascade(): void {
    const gouverCtrl = this.form.get('gouver')!;
    const codePostalCtrl = this.form.get('codePostal')!;
    const localiteCtrl = this.form.get('localite')!;

    if (gouverCtrl.value || !codePostalCtrl.value) {
      return;
    }

    const loc = this.localitesRef.find(
      l => l.codePostal === codePostalCtrl.value && (!localiteCtrl.value || l.ville === localiteCtrl.value)
    );
    if (!loc) {
      return;
    }

    this.suppressCascade = true;
    try {
      gouverCtrl.setValue(loc.region);
      this.codePostals = this.codePostalsFor(loc.region);
      localiteCtrl.setValue(loc.ville);
      this.markCascadeFieldsAsTouched({ gouver: loc.region, codePostal: codePostalCtrl.value, localite: loc.ville });
    } finally {
      this.suppressCascade = false;
    }
  }

  private markCascadeFieldsAsTouched(values: Partial<TlsClientData>): void {
    if (values.gouver) {
      this.form.get('gouver')!.markAsTouched();
    }
    if (values.codePostal) {
      this.form.get('codePostal')!.markAsTouched();
    }
    if (values.localite) {
      this.form.get('localite')!.markAsTouched();
    }
  }

  private extractNom(nomComplet: string): string {
    return nomComplet.split(' ')[0] || nomComplet;
  }

  private extractPrenom(nomComplet: string): string {
    const parts = nomComplet.split(' ');
    return parts.length > 1 ? parts.slice(1).join(' ') : '';
  }

  onReset(): void {
    this.form.reset({ typePers: 'SO', typeDoc: 'CIN' });
    this.updateValidators('SO');
    this.parcours.reset();
    this.submitted = false;
    this.error = null;
    this.clientNotice = null;
    this.apiBlockedNotice = null;
    this.submitError = null;
  }

  /** P2: Soumission invalide → marquer tous les champs touched, afficher erreur récap, ne pas faire silently nothing. */
  onSubmit(): void {
    this.submitted = true;
    this.error = null;
    this.apiBlockedNotice = null;
    this.submitError = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.submitError = "Le formulaire contient des erreurs. Veuillez corriger les champs en rouge.";
      return;
    }

    const data: TlsClientData = this.form.getRawValue();
    this.parcours.setClient(data);

    // Mission TLS-01 : Blocage car TLS-02 n'existe pas encore
    this.apiBlockedNotice = "Étape suivante (TLS-02 : Devis) non implémentée — en attente de développement du parcours TLS spécifique.";
  }

  // Helpers pour le template
  get isPA(): boolean {
    return this.form.get('typePers')?.value === 'PA';
  }
}
