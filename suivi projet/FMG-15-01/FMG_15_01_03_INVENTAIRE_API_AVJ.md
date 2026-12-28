# FMG_15_01_03_INVENTAIRE_API_AVJ.md

Inventaire exhaustif des APIs pour le module Assistance Voyage (AVJ / support de vente).
Deux bases distinctes ont été identifiées :
- `/api/v1/assistance-voyage` (contrat frontend, cible mockée par le MockRegistry) ;
- `/api/avj` (ancienne URL interne, non utilisée par les composants actuels — documentée pour traçabilité).

## Sous-ensemble `/api/v1/assistance-voyage`

| Méthode | Endpoint | État (Mock/Real/Absent) |
| :--- | :--- | :--- |
| POST | `/api/v1/assistance-voyage/devis` | Mocké |
| GET | `/api/v1/assistance-voyage/devis` | Mocké |
| POST | `/api/v1/assistance-voyage/contrat` | Mocké |
| GET | `/api/v1/assistance-voyage/contrat` | Mocké |
| PUT | `/api/v1/assistance-voyage/contrat/{id}/status` | Mocké |
| POST | `/api/v1/assistance-voyage/contrat/from-devis/` | Mocké |
| POST | `/api/v1/assistance-voyage/devis/tarifier` | Mocké (voir contrat spécifique ci-dessous) |
| POST | `/api/v1/assistance-voyage/encaissement` | Mocké |
| POST | `/api/v1/assistance-voyage/devis/{id}/imprimer` | Mocké |
| POST | `/api/v1/assistance-voyage/notice/imprimer` | Mocké |

## Sous-ensemble `/api/avj` (traçabilité, non utilisé)

| Méthode | Endpoint | État |
| :--- | :--- | :--- |
| POST | `/api/avj/devis` | Absent côté MockRegistry (non appelé) |
| POST | `/api/avj/devis/tarifier` | Non appelé ; service `avj.service.ts` interdit toute simulation (jamais simulé ni remplacé par un montant fictif) |
| POST | `/api/avj/devis/{idProposition}/contrat` | Non appelé |
| GET | `/api/avj/devis` | Non appelé |
| GET | `/api/avj/devis/{idProposition}` | Non appelé |
| GET | `/api/avj/devis/{idProposition}/adherents` | Non appelé |
| POST | `/api/avj/contrats` | Non appelé |
| GET | `/api/avj/contrats` | Non appelé |
| GET | `/api/avj/contrats/{idAdhesion}` | Non appelé |
| GET | `/api/avj/contrats/{idAdhesion}/adherents` | Non appelé |
| POST | `/api/avj/adherents` | Non appelé |

**Contrat spécifique :** `POST /api/v1/assistance-voyage/devis/tarifier` doit renvoyer le tarif calculé par le mock à partir des champs `dureeJours`/`duree` et `nombrePersonnes`/`nombrePersonne` (D-01 : montant fictif clairement identifié comme démonstration).
