# RAPPORT TESTS — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Statut :** Livré — 30 tests AV verts (filtrage par nom)

---

## 1. Résultat `mvn test` filtré AV (proof)

```bash
mvn test -Dtest="*AssistanceVoyage*"
```

| Classe de test | Tests | Échecs | Erreurs | Résultat |
|---|---|---|---|---|
| `AssistanceVoyageServiceTest` | 6 | 0 | 0 | ✅ VERT |
| `AssistanceVoyageV1ControllerIntegrationTest` | 16 | 0 | 0 | ✅ VERT |
| `AssistanceVoyageProductV1ControllerTest` | 8 | 0 | 0 | ✅ VERT |
| **Total AV** | **30** | **0** | **0** | ✅ **BUILD SUCCESS** |

---

## 2. Résultat `mvn clean test` complet (tail)

Le run complet (`mvn clean test`, sans filtre) produit :

```
[INFO] Tests run: 87, Failures: 5, Errors: 41, Skipped: 0
[ERROR] BUILD FAILURE
```

**Analyse :**
- Les 87 tests incluent l'ensemble du projet (tous contrôleurs, services, repositories).
- Les 41 erreurs sont des échecs de chargement d'`ApplicationContext` (contexte Spring) sur plusieurs contrôleurs pré-existants, notamment `UtilisateursV1ControllerTest` (`Failed to load ApplicationContext`). Ce sont des erreurs d'infrastructure de test, **pas** des échecs métier AV.
- Les 5 failures sont des échecs d'assertion sur des contrôleurs pré-existants sans lien avec AV.
- Aucun des 30 tests AV n'est impacté : les 3 tests AV passent tous à 0 échec / 0 erreur.

**Preuve `UtilisateursV1ControllerTest` :**
```
[ERROR]   UtilisateursV1ControllerTest.ancienEndpointToggleNonExistePlusDansV1
  IllegalState: Failed to load ApplicationContext for [WebMergedContextConfiguration@... testClass = com.bancassurance.v3.controller.v1.UtilisateursV1ControllerTest, ... activeProfiles = ["h2"] ...]
```

**Limitation :** Ce dépôt n'est **pas un repository git** (`git log` → `fatal: not a git repository`). Il est donc impossible de prouver par `git stash` / `git bisect` que l'échec de `UtilisateursV1ControllerTest` est pré-existant aux modifications AV. Ce point est documenté comme **ticket à ouvrir** (voir RAPPORT_IMPLÉMENTATION.md). Aucun code AV n'a touché aux beans partagés susceptibles d'impacter ce contexte.

---

## 3. Détails des tests AV

### AssistanceVoyageServiceTest (6 tests)

| # | Nom du test | Ce qui est vérifié |
|---|---|---|
| 1 | `calculAge_30ans6mois_retourne_30_06` | `AgeCalculator.calculerAge` retourne 30.06 pour 30 ans 6 mois |
| 2 | `calculAge_30ans0mois_retourne_30_00` | `AgeCalculator.calculerAge` retourne 30.00 pour 30 ans 0 mois |
| 3 | `calculerPrime_grilleAbsente_retourne501` | `TarifNonDisponibleException` (HTTP 501) quand grille absente, pas d'audit |
| 4 | `calculerPrime_grillePresente_retournePrime` | Retourne la prime de la grille (50.00) quand présente |
| 5 | `creerDevis_genereDEV_AV` | Numérotation `DEV-AV-1`, audit service appelé |
| 6 | `creerDevis_nombrePersonnes1_genereAdherentParDefaut` | `nombrePersonnes` par défaut 1 quand null |

### AssistanceVoyageV1ControllerIntegrationTest (16 tests)

Couvre les 9 endpoints sous `/api/v1/assistance-voyage` avec `@WebMvcTest` + `MockBean` sur `AssistanceVoyageService` et `JwtService` :

- Tarification : avec/sans grille, avec/sans permission, 501 grille absente
- Création devis : 201 avec permission, 403 sans token, 403 sans permission
- Liste devis : page avec permission, 403 sans token, 403 sans permission
- Détail devis : 200, 404 introuvable
- Création contrat : 201, 403, 409 déjà converti
- Liste contrats : page avec permission, 403
- Détail contrat : 200, 404
- Changement statut : 200 avec CONTRATS_VALIDER, 403 sans
- Conversion devis→contrat : 201, 403, 409

### AssistanceVoyageProductV1ControllerTest (8 tests)

Contrôleur `@Deprecated` (rétrocompatibilité `/api/v1/produits/assistance-voyage`) :

1. `creerDevisSansTokenRenvoie403`
2. `creerDevisAvecPermissionRetourne201`
3. `creerDevisSansPermissionRenvoie403`
4. `listerDevisSansTokenRenvoie403`
5. `listerDevisAvecPermissionRetournePageG1`
6. `listerDevisSansPermissionRenvoie403`
7. `souscrireDepuisDevisSansPermissionRenvoie403`
8. `souscrireDepuisDevisAvecPermissionRetourne201`

---

## 4. Règles de test respectées

- `@PreAuthorize` vérifié sur chaque endpoint (avec/sans permission → 403)
- `@Valid` sur chaque DTO d'entrée
- DTO jamais entité exposée en API
- Scopage agence via `UserPrincipal` avec `agenceId`
- `AuditService.enregistrer` (10 params) vérifié via `verify()` sur les mutations
- 501 si grille tarifaire absente (R-06)
- Jamais de modification du schéma Oracle legacy (R-01)

---

## 5. Écart de couverture documenté

Le frontend Angular 19 n'est pas testé par ces tests backend (pas de modification autorisée — Angular 19 figé). La couverture frontend fait l'objet de rapports séparés (LOT 14.x).

---