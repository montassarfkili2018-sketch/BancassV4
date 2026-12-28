# Rapport de mise à jour du suivi — GLOBAL-02-R4

**Mission** : GLOBAL-02-R4 — Consolidation documentaire et réconciliation globale.
**Périmètre** : `C:\bancass\BancassV4`. Lecture seule applicative : **aucun fichier applicatif (Angular / Java / SQL / config) modifié.** Seuls les fichiers du dossier `Suivi projet` (tableau de bord) et la documentation `documentation/technical/global-migration/GLOBAL-02-R4/` sont modifiés.
**Date** : 2026-12-27.
**Règle d'or** : aucun statut, compteur, date ou verdict n'est inventé ; chaque valeur est traçable sur une source R4 (R3.1 = vérité de référence), le lot D-13-R1 ou les faits MRH-R1.

---

## 1. Objet de la mise à jour

Consolidation documentaire de l'ensemble de la migration globale GLOBAL-02 (R4) : réconciliation des registres de décisions et d'anomalies, alignement des verdicts modules, publication du rapport de consolidation et mise à jour du tableau de bord de suivi.

Cette phase (Phase 7) ne modifie **aucun code applicatif** — elle ne fait que :
1. publier le rapport de mise à jour du tableau de bord (ce fichier),
2. synchroniser les données du tableau de bord (`project-data.js`) avec l'état R4,
3. mettre à jour la page d'accueil `index.html` (dates, note de MAJ, compteurs, paragraphe D-13, pied de page),
4. pointer vers les livrables documentaires R4 (rapport de consolidation, registres, priorisation, journal de vérification).

## 2. État R4 consolidé (constats tracés)

### 2.1 Verdict global

**GLOBAL-02-R4 : CONSOLIDATION DOCUMENTAIRE RÉUSSID — PARCOURS H2 VALIDÉS SOUS RÉSERVES — HORS TARIFICATION OFFICIELLE ET HORS RECETTE ORACLE PHYSIQUE.**

- **Oracle** = réserve physique permanente sur **tous** les modules : aucun module n'est « VALIDÉ SANS RÉSERVE ».
- **Règle R-06** : un HTTP 501 pour une grille tarifaire manquante est légitime (« Aucun tarif inventé »).
- Les parcours H2 sont validés hors tarification officielle ; la tarification officielle et la recette Oracle physique restent hors périmètre.

### 2.2 Verdicts modules (alignés sur R4)

| Module | Verdict | Statut dashboard | Réserves |
|---|---|---|---|
| AVJ | VALIDÉ H2 (sous réserves) | `TERMINE` | Parcours H2 validés hors tarification officielle |
| MRH | VALIDÉ H2 (sous réserves Oracle) | `TERMINE` | D-01…D-10 ouverts, en attente Oracle |
| Hayya | VALIDÉ H2 (sous réserves) | `EN_COURS` (80 %) | D-13 levée via lot D-13-R1 ; D-05 / D-06 restantes ouvertes ; jalons adaptateurs 2026-12-28 `A_DEMARRER` |
| Incendie | PARTIELLEMENT VALIDÉ | `TERMINE` | Réserves A1 + grille tarifaire officielle + Oracle ; 501 légitime (R-06) |
| Agricole | PARTIELLEMENT VALIDÉ | `EN_COURS` | 501 BLOQUANTE ; grille tarifaire officielle absente |

### 2.3 Suites de tests (faits tracés, jamais réinventés)

- Évolution backend : 162/162 (MRH) → 169/169 (AVJ) → 185/185 (Hayya) → 217/217 (TD/Agricole) → 266/266 (Incendie) → **273/273 (lot D-13-R1)**.
- **Frontend : 101/101** (3 suites Jest, 55 cas logiques uniques, redondance 46 cas documentée).
- Les valeurs 87/87 et 169/169 sont conservées comme **faits historiques** du 2026-12-24 (cellules statiques de `index.html`, non réécrites).

### 2.4 Résolution de D-13 (lot D-13-R1)

- **D-13 RÉSOLUE SOUS RÉSERVES** via lot dédié D-13-R1 : blocage `[42122]` résolu, correctif `@Column(name="ID_PROPOSITION")` sur `Devis.java`, suite complète **273/273**, statut du lot **CLÔTURÉ**.
- **Réserve Oracle permanente conservée** (Oracle = réserve physique sur tous modules).
- Le filtre P1-1 est fonctionnellement correct mais ne pouvait pas être démontré en live sur le profil H2 réel tant que D-13 bloquait le CRUD devis.

## 3. Manifeste des fichiers modifiés (Suivi projet uniquement)

| Fichier | Changement | Justification (constat vérifié) |
|---|---|---|
| `RAPPORT_MAJ_GLOBAL-02-R4.md` | **Créé** (ce rapport) | Livrable Phase 7 de GLOBAL-02-R4 |
| `assets/js/project-data.js` | `tests.anomalies` → `ouvertes: 10, critiques: 0, majeures: 0, mineures: 10` ; `anomalies[]` D-13 → `statut: "Résolue"` (Majeure, « RÉSOLUE SOUS RÉSERVES via lot D-13-R1 … 273/273 … réserve Oracle permanente ») ; entrées `historique` | Source de vérité du tableau de bord (constats R4 / D-13-R1) |
| `index.html` | `#date-maj` → 27 décembre 2026 ; note de MAJ titrée « 27 décembre 2026 (GLOBAL-02-R4, consolidation documentaire) » ; paragraphe MAJ (verdict global, D-13 résolue, verdicts modules, Option A) ; compteurs `anom-*` → 10/0/0/10 ; paragraphe D-13 ; pied de page « Généré le 27 décembre 2026 » | Synchronisation de l'affichage statique avec l'état R4 |

**Non modifiés** (inchangés, par design) :
- Les cellules statiques historiques `87/87` et `169/169` de `index.html` (conservées comme faits historiques du 24/12/2026, conformément à la note du fichier).
- `roadmap.html` (livrable figé du 24/12/2026 — seul `project-data.js` porte les données vivantes).
- Les 5 pages HTML `suivi-*.html` + `historique-avancement.html` (coquilles statiques alimentées par `project-data.js`).
- **Tous les fichiers applicatifs** (Angular / Java / SQL / config) — aucune modification.

`node --check project-data.js` : exécuté après modification (constat de validité syntaxique).

## 4. Livrables documentaires R4 (pointés, non créés ici)

Situés dans `documentation/technical/global-migration/GLOBAL-02-R4/` :

- `R4_INVENTAIRE_SOURCES.md` — inventaire des sources (R3.1 = vérité de référence).
- `R4_STATUTS_MODULES.md` — statuts de chaque module (voir §2.2).
- `R4_REGISTRE_ANOMALIES_RECONCILIE.md` — registre d'anomalies réconcilié.
- `R4_REGISTRE_DECISIONS_RECONCILIE.md` — registre de décisions réconcilié (17 décisions ; 9 À CONFIRMER MÉTIER).
- `R4_PRIORISATION_MIGRATION.md` — priorisation et lot recommandé GLOBAL-03.
- `R4_RAPPORT_CONSOLIDATION.md` — rapport de consolidation (verdict global, réserves permanentes, décision utilisateur en attente).
- `R4_JOURNAL_VERIFICATION.md` — journal de vérification de la cohérence finale (Phase 8).

## 5. Lot recommandé pour GLOBAL-03

- **Option A — grilles tarifaires officielles, Agricole d'abord** (recommandée) : **NON démarré**, en attente des grilles tarifaires officielles + autorisation explicite.
- Options B (recette Oracle) / C (connecteurs REST) : postposées.

## 6. Contraintes respectées

- **Documentation only** : aucun changement Angular / Java / SQL / config.
- **Aucune valeur inventée** : tout statut, compteur, date, verdict est tracé sur une source R4, le lot D-13-R1 ou les faits MRH-R1.
- **Oracle = réserve permanente** sur tous les modules ; aucun « VALIDÉ SANS RÉSERVE ».
- **R-06** : 501 légitime pour grille tarifaire manquante ; aucun tarif inventé.
- Vocabulaire `statut` du tableau de bord respecté : `TERMINE | EN_COURS | A_DEMARRER | BLOQUE`.
- Compteurs `index.html` (10/0/0/10) alignés sur la source de vérité `tests.anomalies` de `project-data.js`.
- Aucune donnée supprimée ; aucun `git reset --hard` / `git checkout .` ; aucun secret commité.

## 7. Décision utilisateur en attente

La consolidation documentaire est livrée ; **la décision utilisateur reste ouverte** (verdicts globaux « sous réserves »). Voir `R4_RAPPORT_CONSOLIDATION.md` §5 pour la liste complète (9 décisions À CONFIRMER MÉTIER, grille Agricole, D-14/D-15/D-16/D-17, lot Option A, recette Oracle, périmètres P4).

---
**Auteur** : Équipe migration · **Version** : 1.0 · **Dernière mise à jour** : 2026-12-27
