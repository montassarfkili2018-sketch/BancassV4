# FMG_15_01_12_INVENTAIRE_API_DOCUMENTS.md

Inventaire exhaustif des APIs Documents / Finance / Consultation / Dashboard / Auth (non-produits).

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| GET | `/api/v1/documents` | Non mocké (non configuré) |
| POST | `/api/v1/documents` | Non mocké (non configuré) |
| PATCH | `/api/v1/documents/{id}/validation` | Non mocké (non configuré) |
| POST | `/api/v1/finance/adhesions-annulation` | Non mocké (non configuré) |
| GET | `/api/v1/finance/adhesions-annulation` | Non mocké (non configuré) |
| POST | `/api/v1/finance/pack-annulation/chercher` | Non mocké (non configuré) |
| POST | `/api/v1/finance/pack-annulation/confirmer` | Non mocké (non configuré) |
| POST | `/api/v1/contrats/finance/annulation` | Non mocké (non configuré) |
| POST | `/api/v1/encaissements/finance/encaissement` | Non mocké (non configuré) |
| GET | `/api/v1/consultation/reglements` | Non mocké (non configuré) |
| GET | `/api/v1/consultation/historique` | Non mocké (non configuré) |
| GET | `/api/v1/admin/overview` | Non mocké (non configuré) |
| GET | `/api/v1/dashboard` | **Real (toujours)** — blacklist MockRegistry |
| GET | `/api/v1/auth/register` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/unlock/request` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/unlock/verify` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/unlock/reset` | Non mocké (auth toujours réelle) |
| PUT | `/api/v1/auth/profile` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/password-change` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/forgot-password` | Non mocké (auth toujours réelle) |
| POST | `/api/v1/auth/refresh` | **Real (toujours)** — blacklist MockRegistry |
| GET | `/api/v1/auth/me` | **Real (toujours)** — blacklist MockRegistry |
| GET | `/api/v1/auth/bootstrap-status` | **Real (toujours)** — blacklist MockRegistry |
| POST | `/api/v1/auth/reessayer-agence` | Non mocké (non configuré) |
