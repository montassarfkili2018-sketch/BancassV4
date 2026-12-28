# FMG_15_01_11_INVENTAIRE_API_PRELEVEMENTS.md

Inventaire exhaustif des APIs Prélèvements.

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| GET | `/api/v1/prelevements/lots` | Non mocké (non configuré) |
| GET | `/api/v1/prelevements/lots/{id}` | Non mocké (non configuré) |
| POST | `/api/v1/prelevements/lots/{id}/generer-xml` | Non mocké (non configuré) |
| POST | `/api/v1/prelevements/lots/{id}/reconcilier` | Non mocké (non configuré) |
| POST | `/api/v1/prelevements/lots/{lot.lot.id}/importer-rejets` | Non mocké (non configuré) |

**Contrainte :** décisions métier D-12/D-13 ouvertes (schema Oracle vs H2). Le MockRegistry ne doit pas surinterpréter ces règles : les réponses simulées restent des fixtures fictives sans règle métier inventée.
