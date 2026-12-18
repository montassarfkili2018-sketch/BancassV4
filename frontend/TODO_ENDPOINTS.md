# TODO Endpoints / Champs non couverts — Parcours MRH (frontend)

Ce fichier recense les champs du DTO backend `ProduitDtos.DevisRequest`
(appelé par `MrhService.creerDevis` sur `POST /api/v1/produits/mrh/devis`)
qui ne sont pas disponibles dans le parcours frontend actuel (écran Client +
wizard Adhésion, 5 étapes). Aucun de ces champs n'est inventé : ils sont
laissés à leur valeur par défaut (0 / '') et doivent être résolus par la
session ou le backend avant toute mise en production réelle.

## Champs du DevisRequest non couverts côté frontend

| Champ | Type backend | Contrainte backend | Valeur actuelle frontend | Pourquoi non couvert |
|-------|--------------|-------------------|-------------------------|---------------------|
| `clientId` | `Long @Positive` | Obligatoire, > 0 | `0` (depuis `parcours.client.identifiant` parsé en number) | Aucun endpoint de recherche client MRH n'est branché ; l'identifiant saisi à l'écran Client est un identifiant libre (CIN/Passport/CarteSéjour), pas un ID métier backend. |
| `capitalAssure` | `BigDecimal @DecimalMin(1000)` | Obligatoire, >= 1000 | `0` | Aucun champ "capital assuré" n'existe dans le XHTML legacy ni dans le formulaire wizard. |
| `primeNette` | `BigDecimal @DecimalMin(50)` | Obligatoire, >= 50 | `0` | La prime nette est le résultat du calcul tarifaire backend ; le frontend ne doit pas l'inventer localement. |
| `ribBancaire` | `String @Pattern ^[0-9]{20,34}$` | Obligatoire, 20-34 chiffres | `''` | Aucun champ RIB n'est saisi dans le parcours MRH actuel. |
| `agenceId` | `Long @Positive` | Obligatoire, > 0 | `0` | Aucun sélecteur d'agence n'est branché dans le parcours MRH actuel. |

## Endpoint `POST /api/v1/produits/mrh/devis/{devisId}/contrat`

L'appel `MrhService.souscrireDepuisDevis(devisId)` est bien branché sur
`onValidateProposition()` et envoie un body vide `{}` (le backend n'attend
qu'un `devisId` en path + le principal authentifié). Aucun champ supplémentaire
n'est requis côté frontend pour cet appel.

## Etat de validation

- Build frontend : à vérifier (`npm run build` / `ng build`).
- `tsc` : à vérifier (Aucune erreur de compilation attendue).
- Tests frontend : `npm test` (suite 87 tests selon l'historique LOT 14).

## Liens

- `frontend/src/app/features/mrh/mrh.service.ts` — service dédié + interfaces `MrhDevisRequest`, `MrhDevisResponse`, `MrhContratResponse`.
- `frontend/src/app/features/mrh/mrh-wizard/mrh-wizard.component.ts` — construction du payload `MrhDevisRequest` et branchement `souscrireDepuisDevis`.
- `backend/src/main/java/com/bancassurance/v3/dto/ProduitDtos.java` — définition des records `DevisRequest`, `DevisResponseDto`, `ContratResponseDto`.
- `backend/src/main/java/com/bancassurance/v3/controller/v1/MrhV1Controller.java` — contrôleur `/api/v1/produits/mrh` (2 endpoints POST + 1 GET).
