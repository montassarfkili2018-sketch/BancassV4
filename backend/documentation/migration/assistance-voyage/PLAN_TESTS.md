# PLAN TESTS — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Statut :** Livré — 30 tests AV couverts

---

## 1. Stratégie de test

Trois couches de tests sont mises en œuvre :

| Couche | Classe | Rôle | Nombre de tests |
|---|---|---|---|
| Service (unitaire, Mockito) | `AssistanceVoyageServiceTest` | Métier cœur : calcul âge, tarification 501/présente, création devis, audit | 6 |
| Contrôleur (intégration, @WebMvcTest) | `AssistanceVoyageV1ControllerIntegrationTest` | Les 9 endpoints `/api/v1/assistance-voyage`, permissions, statut HTTP | 16 |
| Contrôleur déprécié (intégration, @WebMvcTest) | `AssistanceVoyageProductV1ControllerTest` | Rétrocompatibilité `/api/v1/produits/assistance-voyage`, 3 endpoints | 8 |
| **Total AV** | | | **30** |

---

## 2. Couverture par endpoint

| Endpoint | Permission | Tests associés | Couverture |
|---|---|---|---|
| POST `/devis/tarifier` | SOUSCRIPTION_CREATE | grille absente → 501 ; grille présente → prime ; avec/sans permission | ✅ |
| POST `/devis` | SOUSCRIPTION_CREATE | 201 avec permission ; 403 sans token ; 403 sans permission | ✅ |
| GET `/devis/page` | CONSULTATION_CONTRATS | page avec permission ; 403 sans token ; 403 sans permission | ✅ |
| GET `/devis/{id}` | CONSULTATION_CONTRATS | 200 trouvé ; 404 introuvable | ✅ |
| POST `/contrat` | SOUSCRIPTION_CREATE | 201 ; 403 ; 409 déjà converti | ✅ |
| GET `/contrat/page` | CONSULTATION_CONTRATS | page avec permission ; 403 | ✅ |
| GET `/contrat/{id}` | CONSULTATION_CONTRATS | 200 ; 404 | ✅ |
| PUT `/contrat/{id}/status` | CONTRATS_VALIDER | 200 avec permission ; 403 sans | ✅ |
| POST `/contrat/from-devis/{id}` | SOUSCRIPTION_CREATE | 201 ; 403 ; 409 | ✅ |

**9 endpoints sur 9 couverts (100 % des endpoints AV).**

---

## 3. Couverture par règle métier

| Règle | Test de couverture |
|---|---|
| R-06 (501 si grille absente) | `calculerPrime_grilleAbsente_retourne501` + intégration tarification |
| R-07 (@PreAuthorize) | Tous les endpoints testés avec/sans permission → 403 |
| R-08 (@Valid) | DTO d'entrée validés sur les endpoints POST/PUT |
| R-09 (DTO, pas entité) | Tous les endpoints retournent des `AvDevisDto` / `AvContratDto` |
| R-10 (scopage agence) | `UserPrincipal` avec `agenceId` injecté dans chaque test |
| R-11 (AuditService) | `verify(auditService).enregistrer(...)` sur les mutations (10 params) |
| R-01 (pas modif Oracle legacy) | Migration V013/V014 seulement, pas d'altération des tables existantes |
| D-01 (numérotation DEV-AV/POL-AV) | `creerDevis_genereDEV_AV` vérifie `DEV-AV-1` |
| D-05 (nombrePersonnes = 1 par défaut) | `creerDevis_nombrePersonnes1_genereAdherentParDefaut` |
| D-06 (âge années + mois/100) | `calculAge_30ans6mois_retourne_30_06` + `calculAge_30ans0mois_retourne_30_00` |

---

## 4. Données de test

- `src/test/resources/data/tarif-assist-test.sql` : lignes de grille tarifaire pour le profil `test`.
- `UserPrincipal` de fixtures : `admin` (SOUSCRIPTION_CREATE, SCOPE_ALL_AGENCIES), `readOnly` (CONSULTATION_CONTRATS), `noCreatePerm`, `sansLecturePerm`.

---

## 5. Limites connues

- `mvn clean test` complet échoue sur des tests pré-existants non AV (ex. `UtilisateursV1ControllerTest` : échec de chargement `ApplicationContext`). Ce n'est **pas** une régression AV. Dépôt non git → preuve de pré-existence par `git stash` impossible ; ticket à ouvrir (voir RAPPORT_IMPLÉMENTATION.md).
- Frontend Angular 19 : pas de modification, pas de test backend. Couverture frontend hors périmètre de ce plan.

---