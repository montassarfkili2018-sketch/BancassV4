# FMG_15_01_JOURNAL_EXECUTION — Journal d'exécution

Mission FMG-15-01 : MOCK GLOBAL DE 100 % DES API BANCASSV4.

| Date | Phase | Action | Résultat |
| :--- | :--- | :--- | :--- |
| 2026-12-28 | Phase 0 | Vérification git : branche `main`, aucune commit/push, aucun changement backend/BDD. | OK |
| 2026-12-28 | Phase 1 | Inventaire exhaustif des appels HTTP (30 fichiers `this.http.*`, 41 références `/api/v1`). | OK |
| 2026-12-28 | Phase 1 | Revue des URL internes `/api/avj` (non utilisées par les composants). | Documentée |
| 2026-12-28 | Phase 1 | Revue du MockRegistry : couverture partielle (Clients/Contrats/AVJ/Incendie/MRH/Hayya). | GAP identifié |
| 2026-12-28 | Phase 1 | Revue de `avj.service.ts` : contrat « jamais simulé » pour `/devis/tarifier`. | Tensions identifiées |
| 2026-12-28 | Phase 1 | Création des inventaires détaillés par module (12 fichiers). | Terminé |

## Contrôle de conformité READ-ONLY

- Aucun fichier `backend/src/**` modifié.
- Aucun fichier SQL, H2 ou Oracle modifié.
- Aucun fichier `pom.xml`, `application.yml` ou profil Spring modifié.
- Aucune modification frontend hors documents d'inventaire (phase en cours).
- Aucun commit ni push effectué.

## Tensions à arbitrer

1. **Couverture 100 % vs non-modification backend** : les endpoints `/api/v1/bordereaux/*`, `/api/v1/td/*`, `/api/v1/grele/*`, `/api/v1/prelevements/*`, `/api/v1/admin/*` n'existent pas côté backend. Leur simulation MOCK est une illusion de démonstration : doit être clairement identifiée comme fictive et non persistante.
2. **Contrat `avj.service.ts` (« jamais simulé »)** : `POST /api/avj/devis/tarifier` (URL interne, non utilisée) interdit la simulation. Le MockRegistry simule actuellement `/api/v1/assistance-voyage/devis/tarifier` — endpoints **distincts**. Cohérence à vérifier et à documenter.
3. **Résultat 501 des grilles officielles** : le mission demande de ne pas inventer de règles métier. Les mockes de tarification produisent des montants fictifs : à étiqueter explicitement comme démonstration.
