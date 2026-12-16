import { Component, OnInit, signal, computed, effect, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { getApiErrorMessage } from '../../core/services/api-error';

export interface Parametre {
  cle: string;
  valeur: string;
  groupe: string;
  description: string;
  updatedAt: string;
  ordre?: number;
}

export interface ParametreCreate {
  cle: string;
  valeur: string;
  groupe: string;
  description: string;
  type: 'STRING' | 'BOOLEAN';
  ordre: number;
}

@Component({
  selector: 'app-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  templateUrl: './configuration.component.html',
  styleUrls: ['./configuration.component.scss']
})
export class ConfigurationComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);

  // Signals for state management
  parametres = signal<Parametre[]>([]);
  filteredParametres = signal<Parametre[]>([]);
  isLoading = signal(false);
  isSaving = signal<string | null>(null);
  showAddDialog = signal(false);
  searchTerm = signal('');
  selectedGroupe = signal<string>('');

  // États d'erreur explicites (indisponibilité API, échec) — jamais masqués.
  loadError = signal<string | null>(null);
  cacheMessage = signal<string | null>(null);
  addError = signal<string | null>(null);
  saveError = signal<string | null>(null);

  // Form for add dialog
  addForm: FormGroup = this.fb.group({
    cle: ['', [Validators.required, Validators.pattern(/^[A-Z0-9_]+$/)]],
    valeur: ['', Validators.required],
    groupe: ['', Validators.required],
    description: ['', Validators.required],
    type: ['STRING', Validators.required],
    ordre: [0, [Validators.required, Validators.min(0)]]
  });

  // Computed values
  groupes = computed(() => {
    const groups = new Set(this.parametres().map(p => p.groupe));
    return Array.from(groups).sort();
  });

  editingRow = signal<string | null>(null);
  editValues = signal<Record<string, { ordre: number; valeur: string }>>({});

  @ViewChild('addDialog') addDialogRef!: ElementRef<HTMLDialogElement>;

  constructor() {
    effect(() => {
      const term = this.searchTerm().toLowerCase();
      const groupe = this.selectedGroupe();
      let filtered = this.parametres();

      if (term) {
        filtered = filtered.filter(p =>
          p.cle.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.valeur.toLowerCase().includes(term)
        );
      }

      if (groupe) {
        filtered = filtered.filter(p => p.groupe === groupe);
      }

      // Sort by ordre then cle
      filtered.sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0) || a.cle.localeCompare(b.cle));
      this.filteredParametres.set(filtered);
    });
  }

  ngOnInit(): void {
    this.loadParametres();
  }

  loadParametres(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.http.get<Parametre[]>('/api/v1/admin/overview').subscribe({
      next: (data) => {
        // Extract parametres from overview response
        const params = data as any;
        if (params.parametres) {
          const withOrdre = params.parametres.map((p: Parametre, idx: number) => ({
            ...p,
            ordre: p.ordre ?? idx
          }));
          this.parametres.set(withOrdre);
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement paramètres:', err);
        this.loadError.set(getApiErrorMessage(err, 'Impossible de charger les paramètres. Vérifiez que le backend est démarré.'));
        this.isLoading.set(false);
      }
    });
  }

  refreshParametres(): void {
    this.loadParametres();
  }

  clearGlobalCache(): void {
    // L'endpoint POST /api/v1/admin/cache/clear n'existe pas dans l'API V3 :
    // l'échec doit être affiché explicitement, sans rechargement présenté comme succès.
    this.cacheMessage.set(null);
    this.http.post('/api/v1/admin/cache/clear', {}).subscribe({
      next: () => {
        this.cacheMessage.set('Cache global purgé.');
        this.loadParametres();
      },
      error: (err) => {
        console.warn('Cache clear endpoint not available:', err);
        this.cacheMessage.set(
          "Purge du cache global indisponible : l'endpoint POST /api/v1/admin/cache/clear n'existe pas dans l'API V3. Réponse API : "
          + getApiErrorMessage(err, 'erreur inconnue')
        );
      }
    });
  }

  startEdit(param: Parametre): void {
    this.editingRow.set(param.cle);
    this.editValues.update(v => ({
      ...v,
      [param.cle]: {
        ordre: param.ordre ?? 0,
        valeur: param.valeur
      }
    }));
  }

  saveEdit(param: Parametre): void {
    const editValue = this.editValues()[param.cle];
    if (!editValue) return;

    this.isSaving.set(param.cle);
    this.saveError.set(null);
    this.http.patch('/api/v1/admin/parametres', {
      cle: param.cle,
      valeur: editValue.valeur
    }).subscribe({
      next: () => {
        // L'API PATCH ne persiste que { cle, valeur } : seule la valeur est
        // confirmée par le backend. L'ordre saisi est un index d'affichage local
        // (pas persistable via l'API V3) — il n'est pas re-poussé sur la ligne.
        this.parametres.update(params =>
          params.map(p => p.cle === param.cle ? { ...p, valeur: editValue.valeur } : p)
        );
        this.editingRow.set(null);
        this.isSaving.set(null);
      },
      error: (err) => {
        console.error('Erreur sauvegarde:', err);
        this.saveError.set(getApiErrorMessage(err, "Erreur lors de la sauvegarde du paramètre '" + param.cle + "'."));
        this.isSaving.set(null);
        // Revert on error
        this.cancelEdit(param);
      }
    });
  }

  cancelEdit(param: Parametre): void {
    this.editingRow.set(null);
    this.editValues.update(v => {
      const { [param.cle]: removed, ...rest } = v;
      return rest;
    });
  }

  onOrdreChange(param: Parametre, event: Event): void {
    // L'ordre est un index d'affichage local uniquement : l'API V3 ne permet pas
    // de le persister (PATCH /api/v1/admin/parametres accepte seulement { cle, valeur }).
    const input = event.target as HTMLInputElement;
    const ordre = parseInt(input.value, 10) || 0;
    this.editValues.update(v => ({
      ...v,
      [param.cle]: { ...v[param.cle], ordre }
    }));
  }

  onValeurChange(param: Parametre, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.editValues.update(v => ({
      ...v,
      [param.cle]: { ...v[param.cle], valeur: input.value }
    }));
  }

  openAddDialog(): void {
    this.addError.set(null);
    this.addForm.reset({
      cle: '',
      valeur: '',
      groupe: '',
      description: '',
      type: 'STRING',
      ordre: this.getNextOrdre()
    });
    this.showAddDialog.set(true);
  }

  closeAddDialog(): void {
    this.showAddDialog.set(false);
    this.addError.set(null);
    this.addForm.reset();
  }

  // Getters template-safe (Angular 19.2.25 rejette @if(signal() as x) — NG8107/NG8102).
  editOrdre(param: Parametre): number {
    const v = this.editValues()[param.cle];
    return (v && v.ordre !== undefined) ? v.ordre : (param.ordre ?? 0);
  }

  editValeur(param: Parametre): string {
    const v = this.editValues()[param.cle];
    return (v && v.valeur !== undefined) ? v.valeur : param.valeur;
  }

  getNextOrdre(): number {
    const maxOrdre = Math.max(...this.parametres().map(p => p.ordre ?? 0), 0);
    return maxOrdre + 1;
  }

  submitAdd(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }

    const formValue = this.addForm.value as ParametreCreate;
    this.isSaving.set('new');
    this.addError.set(null);

    this.http.post('/api/v1/admin/parametres', formValue).subscribe({
      next: (newParam: any) => {
        // Création confirmée par l'API : seule voie ajoutant une ligne réelle.
        this.parametres.update(params => [...params, {
          cle: formValue.cle,
          valeur: formValue.valeur,
          groupe: formValue.groupe,
          description: formValue.description,
          updatedAt: newParam?.updatedAt || new Date().toISOString(),
          ordre: formValue.ordre
        }]);
        this.closeAddDialog();
        this.isSaving.set(null);
      },
      error: (err) => {
        // Aucun endpoint POST /api/v1/admin/parametres dans l'API V3 :
        // indisponibilité affichée explicitement, pas de fallback silencieux
        // ni d'ajout fictif de ligne locale.
        console.error('Erreur création:', err);
        this.addError.set(
          "La création de paramètre est indisponible : aucun endpoint POST /api/v1/admin/parametres dans l'API V3. Réponse API : "
          + getApiErrorMessage(err, 'erreur inconnue')
        );
        this.isSaving.set(null);
      }
    });
  }

  onTypeChange(): void {
    const type = this.addForm.get('type')?.value;
    const valeurControl = this.addForm.get('valeur');
    if (type === 'BOOLEAN') {
      valeurControl?.setValue('false');
      valeurControl?.setValidators([Validators.required]);
    } else {
      valeurControl?.setValue('');
      valeurControl?.setValidators([Validators.required]);
    }
    valeurControl?.updateValueAndValidity();
  }

  getValeurOptions(type: string): string[] {
    return type === 'BOOLEAN' ? ['true', 'false'] : [];
  }

  trackByCle(index: number, param: Parametre): string {
    return param.cle;
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
  }

  onGroupeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedGroupe.set(target.value);
  }
}