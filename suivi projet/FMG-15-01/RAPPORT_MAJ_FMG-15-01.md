# RAPPORT_MAJ_FMG-15-01 — MOCK GLOBAL DE 100 % DES API BANCASSV4

## A. État

Mission en cours. Phase 1 (inventaire) terminée, livrables L01–L12 créés sous `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG-15-01/`.
L'objectif est un environnement MOCK global, centralisé et mesuré, sans modification backend ni BDD.

## B. Contrôle READ-ONLY

- Branche `main`, aucun commit/push par l'agent.
- Aucun fichier `backend/src/**`, SQL, schéma, `pom.xml` ou `application.yml` modifié.
- Aucune évolution de contrat backend autorisée ou effectuée.

## C. Inventaire réalisé

- 30 fichiers Angular avec `this.http.*`.
- 41 références `/api/v1` dans le frontend.
- 12 fichiers d'inventaire par module créés dans `Suivi projet/FMG-15-01/` (provisoires, à remplacer par les noms L01–L12).
- 12 livrables nommés L01–L12 créés sous `documentation/technical/FRONTEND-MIGRATION-GLOBAL/FMG-15-01/`.
- Revue du MockRegistry : couverture partielle (6 modules mockés, 29 entrées whitelistées).

## D. Écarts et risques

| ID | Écart | Action |
| :--- | :--- | :--- |
| R-01 | Couverture MOCK partielle (admin, bordereaux, prélèvements, td, grele, finance, documents, configuration, dashboard non mockés) | Étendre MockRegistry (phase suivante) |
| R-02 | Tensions `avj.service.ts` (interdit toute simulation) vs MockRegistry actuel | Arbitrer et documenter dans L04/L08/L11 |
| R-03 | Endpoints inexistants côté backend (`/api/v1/bordereaux/*`, etc.) | Mock explicitement fictif et non persistant |
| R-04 | Montants de tarification fictifs vs « aucune règle métier inventée » | Étiqueter comme démonstration |

## E. 12 livrables (L01–L12)

- L01 FMG_15_01_01_INVENTAIRE_GLOBAL_API.md
- L02 FMG_15_01_02_AUDIT_ARCHITECTURE_MOCK_REAL.md
- L03 FMG_15_01_03_MATRICE_API_FRONTEND_BACKEND.md
- L04 FMG_15_01_04_AUDIT_CONTRATS_DTO.md
- L05 FMG_15_01_05_ARCHITECTURE_MOCK_CENTRALISEE.md
- L06 FMG_15_01_06_CATALOGUE_FIXTURES.md
- L07 FMG_15_01_07_REGISTRE_OPERATIONS_MOCK.md
- L08 FMG_15_01_08_CONTROLES_ISOLATION_MOCK_REAL.md
- L09 FMG_15_01_09_COUVERTURE_MOCK_MODULES.md
- L10 FMG_15_01_10_RAPPORT_TESTS_MOCK.md
- L11 FMG_15_01_11_GAPS_LIMITES_API.md
- L12 FMG_15_01_12_SYNTHESE_FINALE.md

## F. Prochaines étapes

1. Compléter le contenu détaillé de L01–L12 à partir des inventaires provisoires.
2. Arbitrer les tensions R-01…R-04.
3. Étendre le MockRegistry pour couvrir 100 % des endpoints identifiés, sans modifier backend.
4. Ajouter tests unitaires de couverture (fichiers `*.spec.ts` existants à vérifier).
5. Mettre à jour `index.html`, `roadmap.html` et `project-data.js`.

## G. Verdict final

À confirmer parmi les 4 verdicts officiels (§19 du spec FMG-15-01).
