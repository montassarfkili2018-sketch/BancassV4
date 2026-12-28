# FMG_15_01_10_INVENTAIRE_API_BORDEREAUX.md

Inventaire exhaustif des APIs Bordereaux (module E-048).

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| GET | `/api/v1/bordereaux/referentiels` | Non mocké (non configuré) |
| GET | `/api/v1/referentiels/societes` | **Real (toujours)** — blacklist MockRegistry |
| GET | `/api/v1/bordereaux/produits` (param `profil=`) | Non mocké (non configuré) |
| GET | `/api/v1/bordereaux/imprimer` (options) | Non mocké (non configuré) |
| GET | `/api/v1/documents` | Non mocké (non configuré) |
| POST | `/api/v1/documents` | Non mocké (non configuré) |
| PATCH | `/api/v1/documents/{id}/validation` | Non mocké (non configuré) |

**Contrainte FMG-14-03 :** aucun endpoint `/api/v1/bordereaux/*` n'existe dans le backend. En mode MOCK, le MockRegistry doit soit simuler explicitement la réponse (mentionner la nature fictive et non persistante), soit laisser passer en REAL avec un état clair. Décision à documenter dans le journal d'exécution.
