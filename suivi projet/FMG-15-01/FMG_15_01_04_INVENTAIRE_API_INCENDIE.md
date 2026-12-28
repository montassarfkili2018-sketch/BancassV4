# FMG_15_01_04_INVENTAIRE_API_INCENDIE.md

Inventaire exhaustif des APIs pour le module Incendie (base `/api/v1/incendie`).

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| POST | `/api/v1/incendie/devis` | Mocké (MockRegistry) |
| POST | `/api/v1/incendie/devis/tarifier` | Mocké (prime fictive) |
| GET | `/api/v1/incendie/devis/{id}` | Non mocké (non configuré) |
| GET | `/api/v1/incendie/devis` (page) | Non mocké (non configuré) |
| POST | `/api/v1/incendie/devis/{devisSourceId}/contrat` | Mocké (MockRegistry) |
| POST | `/api/v1/incendie/contrat/from-devis/{id}` | Non mocké (non configuré) |
| GET | `/api/v1/incendie/contrats/{id}` | Non mocké (non configuré) |
| GET | `/api/v1/incendie/contrats` (page) | Mocké |
| GET | `/api/v1/incendie/contrats/` (page) | Mocké |
| PUT | `/api/v1/incendie/contrat/{contratId}/status` | Non mocké (non configuré) |
