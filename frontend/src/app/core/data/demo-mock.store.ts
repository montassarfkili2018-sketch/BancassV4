import { computed, signal } from '@angular/core';

/**
 * Store réactif de la démo locale (PHASE 1 Frontend First).
 *
 * ═══════════════════════════════════════════════════════════════════════
 *  DONNÉES DE DÉMONSTRATION — NE JAMAIS PRÉSENTER COMME RÉELLES
 * ════════════════════════════════════════════════════════════════════════
 *
 * • Aucune donnée ne quitte le navigateur.
 * • Aucun montant n'est un tarif réel : aucune prime n'est calculée ici.
 * • Les brouillons restent en mémoire (session) ; ils peuvent être
 *   restaurés après F5 (sessionStorage) mais ne sont JAMAIS persistés
 *   dans la base métier.
 * • Les actions « émission de contrat », « encaissement » ou
 *   « validation réglementaire » sont explicitement signalées
 *   « non disponibles en mode démo » dans l'UI.
 *
 * Ce module sera remplacé, en PHASE 2, par les providers HTTP
 * (même interface) sans toucher aux composants.
 */
export interface DemoNotice {
  /** Texte court affiché par le bandeau démo. */
  text: string;
  /** Catégorie pour la couleur du bandeau. */
  kind: 'info' | 'warning' | 'error';
}

class DemoStoreImpl {
  private static counter = 0;
  private readonly noticesMap = new Map<number, DemoNotice>();
  /** Liste réactive des messages de démo (lue par le bandeau via computed). */
  readonly notices = signal<readonly DemoNotice[]>([]);
  readonly activeCount = computed(() => this.notices().length);

  /** Enregistre un message de démonstration ; retourne la clé de révocation. */
  notify(text: string, kind: DemoNotice['kind'] = 'info'): number {
    const key = ++DemoStoreImpl.counter;
    const notice: DemoNotice = { text, kind };
    this.noticesMap.set(key, notice);
    this.notices.update(list => [...list, notice]);
    return key;
  }

  /** Retire un message précédemment enregistré. */
  dismiss(key: number): void {
    const notice = this.noticesMap.get(key);
    if (!notice) return;
    this.noticesMap.delete(key);
    this.notices.update(list => list.filter(n => n !== notice));
  }

  /** Réinitialise complètement la démo (messages). */
  reset(): void {
    this.noticesMap.clear();
    this.notices.set([]);
  }
}

/** Instance unique partagée — importée directement, pas via DI. */
export const DemoStore = new DemoStoreImpl();
