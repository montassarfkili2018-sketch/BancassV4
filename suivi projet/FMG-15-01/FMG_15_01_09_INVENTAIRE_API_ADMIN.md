# FMG_15_01_09_INVENTAIRE_API_ADMIN.md

Inventaire exhaustif des APIs Administration / Configuration / Architecture.

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| GET | `/api/v1/admin/societes` | Non mocké (non configuré) |
| GET | `/api/v1/admin/profils` | Non mocké (non configuré) |
| GET | `/api/v1/admin/agences` | Non mocké (non configuré) |
| GET | `/api/v1/admin/utilisateurs` | Non mocké (non configuré) |
| GET | `/api/v1/admin/parametres` | Non mocké (non configuré) |
| POST | `/api/v1/admin/utilisateurs` | Non mocké (non configuré) |
| POST | `/api/v1/admin/agences` | Non mocké (non configuré) |
| PATCH | `/api/v1/admin/utilisateurs/{id}/toggle-statut` | Non mocké (non configuré) |
| PATCH | `/api/v1/admin/profils/{id}` | Non mocké (non configuré) |
| PATCH | `/api/v1/admin/parametres` | Non mocké (non configuré) |
| POST | `/api/v1/admin/parametres` | Non mocké (non configuré) |
| GET | `/api/v1/admin/overview` | Non mocké (non configuré) |
| POST | `/api/v1/admin/cache/clear` | Non mocké (non configuré) |
| GET | `/api/v1/architecture/file` | Non mocké (non configuré) |
| GET | `/api/v1/architecture/tree` | Non mocké (non configuré) |
| POST | `/api/v1/admin/connecteurs` | **Real (toujours)** — blacklist MockRegistry |
| GET/PUT/PATCH/DELETE `/api/v1/admin/connecteurs/...` | **Real (toujours)** — blacklist MockRegistry |
| GET | `/api/v1/referentiels/...` | **Real (toujours)** — blacklist MockRegistry |
