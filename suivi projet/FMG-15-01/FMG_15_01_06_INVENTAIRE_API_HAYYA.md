# FMG_15_01_06_INVENTAIRE_API_HAYYA.md

Inventaire exhaustif des APIs pour le module Hayya (base `/api/v1/produits/hayya`).

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| POST | `/api/v1/produits/hayya/devis` | Mocké (MockRegistry, DevisResponseDto 15 champs) |
| GET | `/api/v1/produits/hayya/devis` | Mocké (MockRegistry) |
| GET | `/api/v1/produits/hayya/devis/{id}` | Mocké (MockRegistry, via préfixe `/devis/`) |
| POST | `/api/v1/produits/hayya/devis/{id}/contrat` | Mocké (MockRegistry, ContratResponseDto 18 champs) |
| GET | `/api/v1/produits/hayya/contrats` | Mocké (MockRegistry, page) |
| GET | `/api/v1/produits/hayya/contrats/{id}` | Mocké (MockRegistry) |
