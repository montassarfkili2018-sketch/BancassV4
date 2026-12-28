# RAPPORT DE MAJ — GLOBAL-04-03-R1 (Nettoyage des Indicateurs Non Sourcés & Contrôle Final de Cohérence)

**Date** : 2026-12-27
**Mission parente** : GLOBAL-04-03 — Consolidation de la migration Contrats / Quittances / Encaissements
**Périmètre de R1** : documentation uniquement — aucun code applicatif, aucune base de données, aucun test historique modifié.

---

## 1. Objet

Corriger 3 indicateurs sans source vérifiable (taux de fonctionnalité et pourcentages de couverture, échec arbitraire) introduits dans les livrables de la consolidation GLOBAL-04-03, en conservant les constats qualitatifs sourcés, sans inventer de valeur de remplacement, et contrôler la cohérence des 9 livrables et du suivi projet.

## 2. Contexte

La consolidation GLOBAL-04-03 (9 livrables, verdict « MIGRATION À SÉCURISER ») avait introduit 3 indicateurs sans source : (i) taux de fonctionnalité « 60 % / 40 % » dans le registre des gaps ; (ii) pourcentages de couverture de tests dans la matrice de validation ; (iii) échéance arbitraire « sous 10 jours » dans le FCS-1 de la feuille de route. La spécification R1 a prescrit leur nettoyage, avec conservation des constats qualitatifs, contrôle croisé des 9 livrables, et actualisation du suivi projet.

## 3. Indicateurs Corrigés

| Livrable | Indicateur supprimé | Raison | Résultat qualitatif conservé |
|:---|:---|:---|:---|
| `G04_03_REGISTRE_GAPS_CONSOLIDE.md` | Taux de fonctionnalité 60 % (Contrats) et 40 % (Encaissements) | Absence de compteur de tests exécutés et de base de mesure | Contrats : partiellement fonctionnel (G-07) ; Encaissements : sans infra bancaire ni contrôles financiers (G-09, P-6) ; Quittances : quasi-absent (P-1, G-12) |
| `G04_03_MATRICE_VALIDATION.md` | Pourcentages de couverture de tests (40/60/0/50/20 % ; 0 % intégration/E2E) et taux de verdict §4 (60/40/0 %) | Aucune couverture jamais démontrée ; les compteurs des missions antérieures sont au statut RAPPORTÉ, non exécuté ici | Distinction MOCK ≠ REAL ; tests nominaux documentés ; Quittances sans test ; intégration/E2E non démontrées ; verdict « validation partielle/incomplète » inchangé |
| `G04_03_FEUILLE_DE_ROUTE_MIGRATION.md` | Échéance « sous 10 jours » (FCS-1) | Non contractuelle, non approuvée par les responsables | FCS-1 réécrit : « Obtenir les arbitrages métier requis avant l'autorisation d'implémentation. **Échéance : à définir et confirmer par les responsables concernés.** » |

## 4. Méthode

Lecture complète des 9 livrables + `RAPPORT_MAJ_GLOBAL-04-03.md` + `project-data.js` (étape 1, audit) ; identification exacte de chaque occurrence d'indicateur non sourcé (pas de remplacement de document complet) ; réécriture ciblée en constats qualitatifs avec référence aux gaps P-xx/G-xx ; contrôle croisé par recherche texte des 3 valeurs supprimées sur l'ensemble des livrables ; vérification de la cohérence des 15 décisions et des compteurs historiques ; ajout d'une entrée `historique` unique au tableau de bord ; contrôle syntaxique `node --check`.

## 5. Contrôles Croisés Exécutés

- Recherche des valeurs 60 % / 40 % / 50 % / 20 % / 0 % et « 10 jours » dans l'ensemble des 9 livrables : **aucune autre occurrence** détectée ; les 3 fichiers corrigés étaient les seuls porteurs des valeurs.
- `RAPPORT_FINAL_CONSOLIDATION.md` : n'utilise pas de pourcentage ni d'échéance ; verdict qualitatif « MIGRATION À SÉCURISER » cohérent avec les constats nettoyés.
- `RAPPORT_MAJ_GLOBAL-04-03.md` : n'a jamais repris les indicateurs corrigés (faits qualitatifs uniquement).
- Aucune contradiction entre livrables après nettoyage ; le registre des décisions, l'arbitrage des priorités et le rapport final restent alignés sur les mêmes constats.

## 6. État des 15 Décisions D-01…D-15

**EN ATTENTE** — aucune case d'arbitrage pré-remplie, aucun propriétaire inventé, aucune décision prise par la mission R1. Ordre de traitement recommandé **D-06 → D-07 → D-12 → D-09 → D-10** (non approuvé officiellement, statut inchangé). Niveau 1 = D-06 (Surversement), D-10 (Schéma), P-2 (Permissions), G-10 (Seed). Réserve conservée à l'identique : *« Ne pas procéder à la migration physique vers Oracle tant que D-10 et P-1 ne sont pas résolus. »*

## 7. Vérification des Compteurs Historiques

Compteurs tests des missions antérieures au statut **RAPPORTÉ** (non recalculés, non ajoutés, non fusionnés, non requalifiés) :

| Compteur | Contexte historique | Statut |
|:---|:---|:---|
| 273/273 | Backend HAYYA-02 | RAPPORTÉ |
| 101/101 | Frontend HAYYA-02 | RAPPORTÉ |
| 169/169 | AVJ (2026-12-21) | RAPPORTÉ |
| 87/87 | Frontend Phase 1 | RAPPORTÉ |
| 266/266 | Incendie INC-08B-07 | RAPPORTÉ |
| 162/162 | MRH H2 | RAPPORTÉ |

## 8. Modifications Apportées (Manifeste)

**Fichiers modifiés en R1 :**
- `documentation/technical/global-migration/GLOBAL-04-03/G04_03_REGISTRE_GAPS_CONSOLIDE.md` — §4 réécrit (taux fonctionnels retirés, constats qualitatifs + note d'indicateur non sourcé)
- `documentation/technical/global-migration/GLOBAL-04-03/G04_03_MATRICE_VALIDATION.md` — §2 réécrit (tableau de couverture → constats qualitatifs + notes de méthode) ; §4 (taux de verdict retirés, verdict qualitatif conservé)
- `documentation/technical/global-migration/GLOBAL-04-03/G04_03_FEUILLE_DE_ROUTE_MIGRATION.md` — §3 FCS-1 réécrit (échéance à définir par les responsables concernés) + note de cohérence
- `Suivi projet/assets/js/project-data.js` — 1 entrée `historique` GLOBAL-04-03-R1 ajoutée (module Transversal, auteur Pilotage global) ; `modules[]`, `tests[]`, `anomalies[]`, `risques[]`, `planAction[]` intacts

**Fichiers créés en R1 :**
- `documentation/technical/global-migration/GLOBAL-04-03/G04_03_R1_JOURNAL_CORRECTIONS.md`
- `Suivi projet/RAPPORT_MAJ_GLOBAL-04-03-R1.md` (ce document)

**Fichiers contrôlés invariants (R1) :**
- `G04_03_REGISTRE_DECISIONS_CONSOLIDE.md` — `G04_03_ARBITRAGE_PRIORITES.md` — `G04_03_RAPPORT_FINAL_CONSOLIDATION.md` — `G04_03_SYNTHESE_DIR_MET_CONSOLIDE.md` — `G04_03_REGISTRE_RISQUES_CONSOLIDE.md` — `G04_03_CARTOGRAPHIE_DEPENCES_CONSOLIDE.md`
- `Suivi projet/RAPPORT_MAJ_GLOBAL-04-03.md` — `Suivi projet/index.html` — `Suivi projet/roadmap.html`
- Code applicatif (backend/frontend), base de données, tests historiques — aucun changement

## 9. Contrôle du Code JS (`project-data.js`)

- Ajout de 1 entrée `historique` (GLOBAL-04-03-R1) en tête de l'array `historique` (plus récent d'abord), sans toucher aux autres entries ni aux autres tables.
- Contrôle syntaxique `node --check project-data.js` → **CHECK_OK** (validé après édition).

## 10. Résultat Final

Les 3 indicateurs non sourcés sont nettoyés sans réintroduction de valeur ; les 9 livrables parents sont préservés et cohérents ; les 15 décisions métier sont toujours EN ATTENTE ; aucun code applicatif, aucune base de données, aucun test historique n'a été modifié ; le suivi projet est actualisé. **Verdict R1 : NETTOYAGE DOCUMENTAIRE VALIDÉ — COHÉRENCE CONFIRMÉE.**

## 11. Limites de R1

- R1 est une correction documentaire : elle ne constitue ni une autorisation d'implémentation, ni une décision métier, ni une échéance approuvée.
- Les 15 décisions D-01…D-15 restent suspendues à l'arbitrage des responsables concernés.
- Les compteurs de tests (RAPPORTÉ) ne sont pas ré-exécutés ni recalculés par R1.
- Aucune donnée bancaire réelle n'a été utilisée, aucune preuve Oracle physique fournie.

## 12. Référence

Rapport complet de la correction : `G04_03_R1_JOURNAL_CORRECTIONS.md` (GLOBAL-04-03). Mission parente : `RAPPORT_MAJ_GLOBAL-04-03.md`.

---

**GLOBAL-04-03-R1 TERMINÉ — INDICATEURS NON SOURCÉS NETTOYÉS — SUIVI PROJET ACTUALISÉ — 15 DÉCISIONS MÉTIER EN ATTENTE — AUCUNE IMPLÉMENTATION.**
