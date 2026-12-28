# RAPPORT DE MAJ — FMG-11 (Consolidation et Vérification)

**Date** : 2026-12-27
**Mission parente** : FRONTEND-MIGRATION-GLOBAL (FMG) — Phases 0 à 4 (Audit et Planification)
**Périmètre de FMG-11** : documentation uniquement — aucun code Angular/Java/SQL/test modifié, aucune base de données modifiée, aucun test historique modifié, aucun commit.

---

## 1. Objet

Rapprocher les décomptes déclaratifs R0 de la mission FMG (Phases 0 à 4) avec le système de fichiers Legacy, compléter le statut des 9 livrables, corriger les coquilles, et contrôler la cohérence inter-documentaire des 9 livrables FMG_01…FMG_09 et du suivi projet, en appliquant le motif de correction **R1** (corrections ciblées, ajout de notes, conservation des constats qualitatifs et des valeurs **RAPPORTÉES**).

## 2. Contexte

La mission FMG (Phases 0 à 4) avait livré 9 livrables sous `documentation/technical/FRONTEND-MIGRATION-GLOBAL/`, verdict « AUDIT GLOBAL ET PLANIFICATION TERMINÉS — PHASES DE MIGRATION EFFECTIVE NON DÉMARRÉES ». Trois chiffres déclaratifs R0 n'étaient pas soutenus par une vérification au système de fichiers, et le statut des 9 livrables était incomplet dans FMG_07. La mission **FMG-11 — Consolidation et vérification** a prescrit un passage de cohérence sans toucher au code ni à la BDD.

## 3. Corrections (motif R1)

| Fichier | Correction | Valeur retirée | Résultat conservé |
|:---|:---|:---|:---|
| `FMG_01_INVENTAIRE_EXHAUSTIF_LEGACY.md` §0 | Décompte `.xhtml` | « 74 (10 + 64) » | **76 (10 racine + 66 `sec/`)** — les 11 fichiers complémentaires listés (doublons, gabarits, canal TLS) ; table R0 de 67 lignes conservée en **RAPPORTÉ**, aucun écran déduit |
| `FMG_01_INVENTAIRE_EXHAUSTIF_LEGACY.md` §4 | Décompte Jasper | « 226 fichiers `.jasper` » (non sourcé) | **100 `.jasper` / 99 `.jrxml` (199 gabarits)** ; répartitions estimatives (~25/~35/~40/~30/~60/~36) conservées, à pondérer sur base 100, non recalculées |
| `FMG_05_REGISTRE_BLOCAGES.md` B-01 | Décompte Jasper | « 226 fichiers `.jasper` » | **100 fichiers `.jasper` non migrés en V4** ; statut **Ouvert** et constat qualitatif inchangés |
| `FMG_07_STATUT_NIVEAU_PREUVE.md` tableau | Complétude | Lignes FMG_08/FMG_09 absentes | Lignes ajoutées (`OK`) ; **aucun statut existant modifié** |
| `FMG_03_MATRICE_COUVERTURE_LEGACY_V4.md` §0/§1/§2 | Cohérence | « partiellement migrés » (Jasper) ; noms de fichiers R0 présentés comme réels | §0 décompte 76 (48/16/10 **RAPPORTÉ**, non recalculé) ; §1 noms de fichiers R0 qualifiés **abstraction fonctionnelle** (référence = FMG_01 §1) ; §2 Jasper aligné sur B-01 → **non migrés (Ouvert)** |
| `RAPPORT_MAJ_FMG.md` l.17/l.54 | Correction + coquille | « PRODUICTS » | Intitulé FMG_01 complété note R1 ; coquille corrigée « PRODUICTS » → « **PRODUITS** » ; « 74 écrans » conservé tel que prescrit dans la ligne de clôture |

## 4. Méthode

Vérification au système de fichiers Legacy (`Ba-war/src/main/webapp/`) du nombre de `.xhtml` (76) et du nombre de `.jasper`/`.jrxml` (100 / 99, dont `report/report1.jrxml` sans `.jasper` associé) ; identification exacte de chaque occurrence déclarative erronée ou incomplète sur les 9 livrables ; correction ciblée en ajout de notes R1 (aucune suppression de contenu source) ; contrôle croisé des valeurs entre FMG_01, FMG_03, FMG_05, FMG_07 et `RAPPORT_MAJ_FMG` ; ajout d'une entrée `historique` unique au tableau de bord ; contrôle syntaxique `node --check`.

## 5. Contrôles Croisés Exécutés

- **Jasper = 100 / 99 (199 gabarits)** cohérent entre FMG_01 §4, FMG_05 B-01 et FMG_03 §2 ; « 226 » retiré partout.
- **xhtml = 76 (10 + 66)** cohérent entre FMG_01 §0 et FMG_03 §0 ; les 11 fichiers complémentaires documentés une seule fois (FMG_01 §0) et référencés.
- **« partiellement migrés » → « non migrés (Ouvert) »** aligné entre FMG_03 §2 et FMG_05 B-01.
- **Noms de fichiers matrice R0** qualifiés abstraction (FMG_03 §1) ; FMG_01 §1 référence autoritative ; statuts de couverture **RAPPORTÉS** inchangés.
- **9 livrables listés** dans FMG_07 et `RAPPORT_MAJ_FMG` §1 (9/9).
- **Ligne de clôture verbatim** : « 74 écrans » conservé tel que prescrit ; coquille seule corrigée.
- **48/16/10 (65 %/22 %/13 %)** et répartitions Jasper conservées en **RAPPORTÉ**, non recalculées en R1.
- `RAPPORT_MAJ_FMG.md` : cohérent avec les corrections ; aucune incohérence résiduelle.

## 6. État des livrables FMG_01…FMG_09

**Invariants** — aucun livrable n'a été supprimé ni réécrit ; seules des notes R1 ciblées ont été ajoutées (FMG_01, FMG_03, FMG_05, FMG_07) et un rapport MAJ corrigé (`RAPPORT_MAJ_FMG`). FMG_02, FMG_04, FMG_06, FMG_08, FMG_09 n'ont pas été modifiés.

## 7. Vérification des Compteurs Historiques

Compteurs tests des missions antérieures au statut **RAPPORTÉ** (non recalculés, non ajoutés, non fusionnés, non requalifiés) :

| Compteur | Contexte historique | Statut |
|:---|:---|:---|
| 273/273 | Backend (suite) | RAPPORTÉ |
| 101/101 | Frontend | RAPPORTÉ |
| 169/169 | AVJ | RAPPORTÉ |
| 87/87 | Frontend Phase 1 | RAPPORTÉ |
| 266/266 | Incendie | RAPPORTÉ |
| 162/162 | MRH H2 | RAPPORTÉ |

## 8. Modifications Apportées (Manifeste)

**Fichiers modifiés en FMG-11 :**
- `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG_01_INVENTAIRE_EXHAUSTIF_LEGACY.md` — §0 (76 .xhtml + 11 fichiers complémentaires), §4 (100 .jasper / 99 .jrxml, retrait 226)
- `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG_03_MATRICE_COUVERTURE_LEGACY_V4.md` — §0, §1, §2 (trois notes R1)
- `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG_05_REGISTRE_BLOCAGES.md` — B-01 (100 .jasper), note R1
- `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG_07_STATUT_NIVEAU_PREUVE.md` — FMG_08 / FMG_09 ajoutés, note R1
- `Suivi projet/RAPPORT_MAJ_FMG.md` — l.17 (correction FMG_01), l.54 (coquille PRODUITS)
- `Suivi projet/assets/js/project-data.js` — 1 entrée `historique` FMG-11 ajoutée (module Transversal, auteur Pilotage global) ; `modules[]`, `tests[]`, `anomalies[]`, `risques[]`, `planAction[]` intacts

**Fichiers créés en FMG-11 :**
- `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG_11_JOURNAL_CORRECTIONS.md`
- `Suivi projet/RAPPORT_MAJ_FMG-11.md` (ce document)

**Fichiers contrôlés invariants (FMG-11) :**
- `FMG_02_AUDIT_ARCHITECTURE_V4.md` — `FMG_04_MATRICE_ENTITES_BDD.md` — `FMG_06_PLAN_MIGRATION_MODULES.md` — `FMG_08_RAPPORT_PERFORMANCE.md` — `FMG_09_STRATEGIE_TESTS.md`
- `Suivi projet/index.html` — `Suivi projet/roadmap.html`
- Code applicatif (backend/frontend), base de données, tests historiques — aucun changement

## 9. Contrôle du Code JS (`project-data.js`)

- Ajout de 1 entrée `historique` (FMG-11) en tête de l'array `historique` (plus récent d'abord), sans toucher aux autres entries ni aux autres tables.
- Contrôle syntaxique `node --check project-data.js` → **CHECK_OK** (validé après édition).

## 10. Sans Incidence

| Élément | État | Justification |
|:---|:---|:---|
| Compteurs tests historiques | **Inchangés** (273/273, 101/101, 169/169, 87/87, 266/266, 162/162) | Règle d'or — statut RAPPORTÉ, non réexécutés ni modifiés |
| Pourcentages modules | **Inchangés** | Phase de consolidation documentaire, aucun développement engagé |
| Statuts des modules fonctionnels | **Inchangés** | Seules des notes R1 ont été ajoutées à la documentation |
| Calendrier GLOBAL-03 Agricole | **Inchangé** | Interdiction de modifier le calendrier GLOBAL-03 |
| `index.html` / `roadmap.html` | **Inchangés** | Aucune incohérence démontrée nécessitant leur mise à jour |
| Code applicatif / BDD / tests | **Inchangés** | Périmètre documentation uniquement |
| Commits | **Aucun commit effectué** | Spécification FMG |

## 11. Résultat Final

Les décomptes déclaratifs R0 sont alignés avec le système de fichiers Legacy (76 `.xhtml`, 100 `.jasper` / 99 `.jrxml`) ; le statut des 9 livrables est complet (FMG_07) ; les coquilles sont corrigées ; les 9 livrables parents sont préservés et cohérents ; aucune valeur n'a été inventée ni recalculée, les valeurs **RAPPORTÉES** sont conservées ; aucun code applicatif, aucune base de données, aucun test historique n'a été modifié ; le suivi projet est actualisé. **Verdict FMG-11 : NETTOYAGE DOCUMENTAIRE VALIDÉ — COHÉRENCE CONFIRMÉE.**

## 12. Limites de FMG-11

- FMG-11 est une correction documentaire de cohérence : elle ne constitue ni une autorisation d'implémentation, ni une décision métier.
- Les valeurs de couverture (48/16/10), les répartitions Jasper estimatives et les compteurs tests demeurent **RAPPORTÉS** et non recalculés en R1.
- Les Phases 5 à 14 de la migration demeurent en attente d'autorisation.

## 13. Référence

Rapport complet de la correction : `FMG_11_JOURNAL_CORRECTIONS.md` (FRONTEND-MIGRATION-GLOBAL). Mission parente : `RAPPORT_MAJ_FMG.md`.

---

**FMG-11 TERMINÉ — CONSOLE ET VÉRIFICATION VALIDÉE — 9 LIVRABLES PRÉSERVÉS ET COHÉRENTS — SUIVI PROJET ACTUALISÉ — 0 MODIFICATION DU CODE APPLICATIF ET DE LA BASE DE DONNÉES — PHASES 5 À 14 EN ATTENTE D'AUTORISATION.**
