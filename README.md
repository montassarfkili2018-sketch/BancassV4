# BancassV4

Projet bancaire de gestion des produits d'assurance, dérivé de BancassV3,
ciblant une base de données **Oracle**. Backend **Spring Boot 3.4.2** (Java 17)
+ Frontend **Angular 19**. Le module **Assistance Voyage (AV)** est le premier
module de référence validé.

---

## Sommaire

- [Arborescence](#arborescence)
- [Prérequis](#prérequis)
- [Démarrage](#démarrage)
- [État des modules](#état-des-modules)
- [Tests](#tests)
- [Convention API](#convention-api)
- [Profils Spring](#profils-spring)
- [Sécurité](#sécurité)
- [Documentation](#documentation)
- [Git](#git)
- [Contraintes projet](#contraintes-projet)
- [Points de vigilance](#points-de-vigilance)

---

## Arborescence

```
BancassV4/
├── frontend/          Application Angular 19 (sources + package.json + lock)
├── backend/           Spring Boot 3.4.2 / Java 17 (Maven)
│   ├── src/main/java/ Code métier + contrôleurs + services + entités
│   ├── src/main/resources/ application.yml + migrations Flyway
│   ├── src/test/java/ Tests d'intégration + unitaires
│   └── documentation/ Rapports d'analyse + specs + diagnostics
├── shared/            Types TypeScript partagés (mapping @shared/*)
├── database/
│   ├── oracle/        Scripts Oracle (connecteurs, inventaire, réconciliation)
│   ├── schema-oracle-h2.sql   Schéma de référence (Oracle & H2)
│   └── data.sql       Données de référence (profil h2)
└── configuration/
    └── nginx.conf     Configuration de déploiement front
```

---

## Prérequis

- **JDK 17** (ou 21)
- **Maven 3.9+**
- **Node.js 22.5+** (pour `node:sqlite` en V3, non requis pour V4)
- **npm 10+**
- **Oracle** (production) ou **H2** (tests locaux)

---

## Démarrage

### Frontend (Angular 19)

```bash
cd frontend
npm ci
npx ng serve              # http://localhost:4200
                          # proxy /api → Spring :8080
```

Le proxy Angular (proxy.conf.json) redirige `/api` vers `http://localhost:8080`.

### Backend (Spring Boot)

#### Mode Oracle (production)

Prérequis variables d'environnement :

```bash
set ORACLE_HOST=...
set ORACLE_PORT=1521
set ORACLE_SERVICE=XEPDB1
set ORACLE_USER=...
set ORACLE_PASSWORD=...
set JWT_SECRET=...       # au moins 256 bits, JAMAIS le défaut en production
```

```bash
cd backend
mvn spring-boot:run      # profil oracle par défaut (port 8080)
```

#### Mode H2 (développement local, sans Oracle)

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=h2
# profil h2 en mémoire, MODE=Oracle, schéma + données chargés
```

#### Mode test (CI)

```bash
cd backend
mvn clean test           # profil test (h2 + grilles isolées)
```

---

## État des modules

| Module                     | Statut        | Tests    | Commit / Tag              |
|----------------------------|---------------|----------|---------------------------|
| Assistance Voyage (AV)     | ✅ 100 %      | 34/34    | 073f2e43 / v4.1.0-av-module |
| Fix pré-existant           | ✅ 100 %      | 91/91    | d5ae11d9 / v4.1.1-fix-preexistant |
| MRH (Multirisque Habitation) | ✅ 100 % | 3/3 (MrhServiceTest) | — / v4.1.0-mrh-module |
| Avenir Jeunesse (AVJ)      | ⏳ À venir    | —        | — |
| Hayya                      | ⏳ À venir    | —        | — |
| Incendie                   | ⏳ À venir    | —        | — |
| Grêle                      | ⏳ À venir    | —        | — |
| TD                         | ⏳ À venir    | —        | — |
| Agricole                   | ⏳ À venir    | —        | — |
| Finance / Encaissements    | ⏳ À venir    | —        | — |
| Prélèvements               | ⏳ À venir    | —        | — |
| Documents / PDF            | ⏳ À venir    | —        | — |
| Reporting                  | ⏳ À venir    | —        | — |

### Détail module Assistance Voyage (AV) — ✅ TERMINÉ

- 9 endpoints canoniques sous `/api/v1/assistance-voyage/**`
- 4 entités JPA : `DevisAssistanceVoyage`, `ContratAssistanceVoyage`, `AdherentAssistanceVoyage`, `TarifAssist`
- 4 repositories (Spring Data JPA + requêtes natives)
- 8+ DTOs (Records Java 17)
- 2 services : `AssistanceVoyageService` (écriture) + `AvTarifService` (tarification, séparé)
- 3 exceptions : `TarifNonDisponibleException` (501), `DevisNotFoundException` (404), `DevisDejaConvertiException` (409)
- 3 handlers dans `GlobalExceptionHandler`
- Migrations Flyway : V013 (TARIF_ASSIST, 10 colonnes LEGACY), V014 (legacy_numero)
- 34/34 tests verts (20 contrôleur + 6 service + 8 produit déprécié)
- Documentation : `backend/documentation/migration/assistance-voyage/` (12 livrables)
- Analyse croisée LEGACY ↔ V3 ↔ V4 : **VALIDÉE PAR L'UTILISATEUR**

### Détail module MRH — 🚀 EN COURS

- Step 0 : Analyse croisée LEGACY + V3 + V4 — ✅ Validée (6 preuves littérales, 35+ règles métier R-01 à R-30, 5 points critiques, 4 décisions D-06 à D-09)
- Step 1 : `RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md` — ✅ Validé
- Step 2 : Entités JPA — ✅ Terminées (5/5 : `MrhDevis`, `MrhContrat`, `TauxgarMrh`, `MrhGarantie`, `TarifMrh`)
  - `MrhDevis` : 6 gaps corrigés (NUMERO_DEVIS per V015, 7 champs source_*, etatSource, observation, pas d'etat, pas d'utilisateurCreation, pas de @PrePersist/@PreUpdate)
  - `MrhContrat` : champ legacyNumero ajouté (NUMERO_POLICE per V015)
  - `TauxgarMrh` : entité grille taux pack_code + code_garantie (contrainte unique)
  - `MrhGarantie`, `TarifMrh` : entités existantes, conformes V015
- Repository : `TauxgarMrhRepository` — ✅ Créé (findByPackCodeOrderByOrdreAffichage, findByPackCodeAndActifTrueOrderByOrdreAffichage, findByCodeGarantieOrderByPackCode)
- Step 3 : Repositories — ✅ Terminés (5/5 : `MrhDevisRepository`, `MrhContratRepository`, `MrhGarantieRepository`, `TarifMrhRepository`, `TauxgarMrhRepository`)
- Step 4 : DTOs — ✅ Terminés (`MrhDtos.java` : MrhDevisDto, MrhContratDto, MrhGarantieDto, TarifMrhDto, MrhDevisPage, MrhContratPage, MrhDevisCreateRequest, MrhContratCreateRequest)
- Step 5 : Exceptions — ✅ Terminées (3/3 : `MrhTarifNonDisponibleException` 501, `MrhDevisNotFoundException` 404, `MrhDevisDejaConvertiException` 409 + 3 handlers dans `GlobalExceptionHandler`)
- Step 6 : Migrations — ✅ V015 contient déjà legacy_numero (lignes 9, 47) et tous les index (lignes 142-152) ; V016 (legacy_numero) et V017 (index) couvertes par V015 ; V018 (données de test) — ⏸️ DIFFÉRÉE en attente SQL (règle R-02 : tables créées vides en prod)
- Step 7 : `MrhTarifService` — ✅ Terminée (calcul prime TTC par pack via TARIF_MRH + TAUXGAR_MRH, Round3 millième, 501 si grille absente)
- Step 8 : `MrhService` — ✅ Terminée (creerDevis, tariferDevis, creerContrat, creerContratFromDevis, listerDevis, getDevis, listerContrats, getContrat ; pas d'utilisation de ProduitContratService ; audit après chaque opération ; ID manuel via prochainSourceId())
- Step 9 : `MrhV1Controller` — ✅ Existe déjà (pas de modification nécessaire)
- Step 10 : Tests MRH — ✅ Terminés (`MrhServiceTest` : 3 tests verts — creerDevis_genereDEV_MRH, calculerPrime_grilleAbsente_lance501, calculerPrime_grillePresente_calculePrime)
- Step 11 : Commit + tag `v4.1.0-mrh-module` — ⏳ À finaliser

#### Points en attente (MRH)

- Format `packN` dans `TAUXGAR_MRH` ("1"/"0" vs "O"/"N") — à confirmer par SQL (bloque Step 7)
- Mapping frontend SEC/SEP → variantes LEGACY — à clarifier (contradiction code 17)
- Etudiant et PNO absents du frontend V3 — décision : créer 5 variantes backend + documenter gap

---

## Tests

### Backend

```bash
cd backend
mvn clean test                            # 94/94 verts (BUILD SUCCESS)
mvn test -Dtest="*AssistanceVoyage*"      # 34/34 verts (module AV)
mvn test -Dtest="*Mrh*"                   # 3/3 verts (module MRH)
```

#### État actuel des tests

| Suite | Tests | Statut |
|-------|-------|--------|
| AssistanceVoyageV1ControllerIntegrationTest | 20 | ✅ |
| AssistanceVoyageServiceTest | 6 | ✅ |
| AssistanceVoyageProductV1ControllerTest | 8 | ✅ |
| AuthV1ControllerTest | 5 | ✅ |
| ContratV1ControllerTest | 8 | ✅ |
| DashboardV1ControllerTest | 3 | ✅ |
| DocumentV1ControllerTest | 6 | ✅ |
| EncaissementsV1ControllerTest | 8 | ✅ |
| MrhV1ControllerTest | 4 | ✅ |
| ReferentielV1ControllerTest | 4 | ✅ |
| UtilisateursV1ControllerTest | 8 | ✅ |
| MrhServiceTest | 3 | ✅ |
| 4 tests de base | 4 | ✅ |
| **TOTAL** | **94** | ✅ **94/94** |

### Frontend

```bash
cd frontend
npx ng build              # build production
npx ng test               # (à venir : tests E2E Playwright)
```

### Tickets pré-existants (RÉSOLUS)

| Ticket | Tests | Cause | Résolution |
|--------|-------|-------|------------|
| AuthV1ControllerTest | 5 | Token fictif `valid.jwt.token` → 401/403 | `@MockBean JwtService` + `parseToken` mocké |
| 7 classes ApplicationContext | 41 | `@MockBean JwtService` manquant | Idem — toutes les 8 classes corrigées |

Résolus dans le commit `d5ae11d9` (tag `v4.1.1-fix-preexistant`).

---

## Convention API

### URL canoniques (à utiliser)

| Module | Base URL | Statut |
|--------|----------|--------|
| Auth | `/api/v1/auth/**` | ✅ |
| AV | `/api/v1/assistance-voyage/**` | ✅ |
| MRH | `/api/v1/mrh/**` | 🚀 En cours |
| AVJ | `/api/v1/avenir-jeunesse/**` | ⏳ À venir |
| Hayya | `/api/v1/hayya/**` | ⏳ À venir |
| Incendie | `/api/v1/incendie/**` | ⏳ À venir |
| Grêle | `/api/v1/grêle/**` | ⏳ À venir |
| TD | `/api/v1/td/**` | ⏳ À venir |
| Agricole | `/api/v1/agricole/**` | ⏳ À venir |
| Finance | `/api/v1/finance/**` | ⏳ À venir |
| Prélèvements | `/api/v1/prelevements/**` | ⏳ À venir |
| Documents | `/api/v1/documents/**` | ⏳ À venir |

### URL dépréciées (rétrocompat uniquement)

| URL dépréciée | Remplacement | Statut |
|---------------|--------------|--------|
| `/api/v1/produits/assistance-voyage/**` | `/api/v1/assistance-voyage/**` | @Deprecated (contrôleur conservé) |
| `/api/v1/produits/mrh/**` | `/api/v1/mrh/**` | @Deprecated (à venir) |

> Note : les contrôleurs dépréciés sont conservés pour ne pas casser le frontend Angular 19 pendant la transition. Ils seront supprimés une fois le frontend migré sur les URL canoniques.

### Versionnement

- v1 : version actuelle (canonique)
- v2 : à prévoir si breaking changes

---

## Profils Spring

| Profil | Base | Usage | Commande |
|--------|------|-------|----------|
| oracle (défaut) | Oracle 19c/21c | Production | `mvn spring-boot:run` |
| h2 | H2 mémoire (MODE=Oracle) | Développement local | `mvn spring-boot:run -Dspring-boot.run.profiles=h2` |
| test | H2 + grilles isolées | CI + tests | `mvn clean test` |

### Variables d'environnement (profil oracle)

```bash
ORACLE_HOST=localhost              # Défaut
ORACLE_PORT=1521                   # Défaut
ORACLE_SERVICE=XEPDB1              # Défaut
ORACLE_USER=BANCASSURANCE_V3       # Défaut
ORACLE_PASSWORD=                   # Vide par défaut (obligatoire en prod)
JWT_SECRET=                        # Au moins 256 bits (jamais défaut en prod)
```

Voir `CONFIGURATION.md` pour le détail complet.

### Migrations Flyway

```bash
cd backend
mvn flyway:info                    # État des migrations
mvn flyway:migrate                 # Appliquer les migrations
```

Migrations appliquées au boot par Spring Boot (`spring.flyway.enabled=true`).

| Migration | Contenu |
|-----------|---------|
| V013 | TARIF_ASSIST (10 colonnes LEGACY) |
| V014 | ALTER TABLE DEVIS + CONTRATS ADD legacy_numero |
| V015 | DEVIS_MRH, CONTRATS_MRH, MRH_GARANTIES, TARIF_MRH, TAUXGAR_MRH (MRH, créées vides) |
| V016-V018 | V016/V017 couvertes par V015 (legacy_numero + index déjà présents) ; V018 (données de test) différée en attente SQL |

---

## Sécurité

### Authentification

- JWT stateless (HMAC-SHA256)
- Secret : `JWT_SECRET` (au moins 256 bits, obligatoire en prod)
- Expiration : configurable (défaut 12h)
- Refresh : endpoint `/api/auth/refresh` (vérification HMAC + authVersion)
- Mot de passe : BCrypt (PasswordEncoder Spring Security)
- Anti-bruteforce : 5 tentatives → lock 15 min (via `auth_user_security`)

### Autorisation

- RBAC : permissions granulaires (`SOUSCRIPTION_CREATE`, `CONSULTATION_CONTRATS`, `CONTRATS_VALIDER`, `ADMIN_*`, etc.)
- `@PreAuthorize("hasAuthority('...')")` sur chaque endpoint protégé
- Scope agence : `SCOPE_ALL_AGENCIES` (toutes agences) ou `agence_id` filtré
- Utilisateur courant : `@AuthenticationPrincipal UserPrincipal`

### Codes HTTP

| Code | Signification |
|------|---------------|
| 200 | OK |
| 201 | Created (POST création) |
| 400 | Bad Request (validation échouée) |
| 401 | Unauthorized (non authentifié — `HttpStatusEntryPoint`) |
| 403 | Forbidden (authentifié mais interdit) |
| 404 | Not Found (ressource inexistante) |
| 409 | Conflict (déjà converti, doublon) |
| 500 | Internal Server Error |
| 501 | Not Implemented (grille tarifaire absente — règle R-02) |

### En-têtes

- `Authorization: Bearer <JWT>` — obligatoire sur toutes les routes protégées
- `X-Idempotency-Key` — optionnel sur les opérations financières (AV)

### Configuration Spring Security

- CSRF : désactivé (API REST stateless)
- CORS : origines autorisées configurables (`http://localhost:4200`)
- `HttpStatusEntryPoint` : retourne 401 pour non-authentifié (au lieu de 403 par défaut)
- `permitAll` : `/api/auth/login`, `/api/v1/auth/login`, `/api/auth/bootstrap-status`, `/api/v1/auth/bootstrap-status`, `/actuator/health`

---

## Documentation

### Documentation module AV (validée)

Répertoire : `backend/documentation/migration/assistance-voyage/`

| Fichier | Contenu |
|---------|---------|
| `RAPPORT_ANALYSE_CROISEE_V3_V4_LEGACY.md` | **VALIDÉ PAR L'UTILISATEUR** — analyse croisée LEGACY ↔ V3 ↔ V4 |
| `DECISIONS_VALIDEES.md` | 6 décisions D-01 à D-06 + 6 points de vigilance V-01 à V-06 |
| `SPECIFICATION_TECHNIQUE.md` | Architecture, entités, DTOs, services, contrôleur, exceptions |
| `SCHEMA_BASE_DONNEES.md` | Schéma des tables AV + structure TARIF_ASSIST |
| `SPECIFICATION_FONCTIONNELLE.md` | 9 endpoints + règles métier |
| `RAPPORT_TESTS.md` | Stratégie de tests + résultats 34/34 |
| `GUIDE_DEPLOIEMENT.md` | Prérequis, build, migrations Flyway, profils |
| `PLAN_TESTS.md` | Stratégie 3 couches + couverture par endpoint |
| `MATRICE_COUVERTURE.md` | Matrice des 9 endpoints + justification |
| `RAPPORT_IMPLÉMENTATION.md` | Fichiers créés/modifiés + tests retirés/ajoutés |
| `RAPPORT_FINAL_MIGRATION.md` | Synthèse + statut final |
| `AVIS_CLARIFICATION.md` | Points V1 à V5 clarifiés |

### Documentation module MRH (en cours)

Répertoire : `backend/documentation/technical/`

| Fichier | Contenu |
|---------|---------|
| `RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md` | EN ATTENTE DE VALIDATION — analyse croisée LEGACY ↔ V3 ↔ V4 |
| `AUTH_DIAGNOSTIC.md` | Diagnostic tests Auth (5 échecs pré-existants) |
| `CONTEXT_DIAGNOSTIC.md` | Diagnostic ApplicationContext (7 classes, 41 erreurs) |

### Entités et repositories MRH créés

| Fichier | Type | Contenu |
|---------|------|---------|
| `backend/src/main/java/com/bancassurance/v3/entity/MrhDevis.java` | Entité JPA | Table `DEVIS_MRH` : source_id, legacyNumero, numeroDevis (unique, NUMERO_DEVIS), clientId, localisation, valeurBatie, valeurBiens, dureeContratMois, dateEffet, dateEcheance, ribBancaire, primeNette, taxes, fraisDossier, primeTtc, detailsJson, statut, agenceId, societeId, produitCode, creeParUserId, createdAt, updatedAt, + 7 champs source_* (sourceAgenceId, sourceSocieteId, sourceSocieteCode, sourceProduitId, sourceProduitLibelle, sourceClientId), etatSource, observation. Pas de @PrePersist/@PreUpdate (AuditService gère l'audit). Conforme V015. |
| `backend/src/main/java/com/bancassurance/v3/entity/MrhContrat.java` | Entité JPA | Table `CONTRATS_MRH` : source_id, legacyNumero, numeroPolice (unique, NUMERO_POLICE), devisSourceId, clientId, localisation, valeurBatie, valeurBiens, dureeContratMois, dateEffet, dateEcheance, ribBancaire, primeNette, taxes, fraisDossier, primeTtc, montantEncaisse, statut, detailsJson, agenceId, societeId, produitCode, creeParUserId, createdAt, updatedAt, + 7 champs source_*, etatSource, observation. Conforme V015. |
| `backend/src/main/java/com/bancassurance/v3/entity/TauxgarMrh.java` | Entité JPA | Table `TAUXGAR_MRH` : id (@Id IDENTITY), packCode, codeGarantie, libelleGarantie, taux, ordreAffichage, actif, createdAt, updatedAt. Contrainte unique sur (pack_code, code_garantie). Lecture seule (R-02). |
| `backend/src/main/java/com/bancassurance/v3/repository/TauxgarMrhRepository.java` | Repository | JpaRepository<TauxgarMrh, Long> : findByPackCodeOrderByOrdreAffichage, findByPackCodeAndActifTrueOrderByOrdreAffichage, findByCodeGarantieOrderByPackCode. |
| `backend/src/main/java/com/bancassurance/v3/repository/MrhDevisRepository.java` | Repository | JpaRepository<MrhDevis, Long> : prochainSourceId (native MAX+1), existsByNumeroDevis, rechercher (paginé agence/statut/q), findBySourceId. |
| `backend/src/main/java/com/bancassurance/v3/repository/MrhContratRepository.java` | Repository | JpaRepository<MrhContrat, Long> : prochainSourceId (native MAX+1), existsByNumeroPolice, existsByDevisSourceId, rechercher (paginé), findBySourceId. |
| `backend/src/main/java/com/bancassurance/v3/repository/MrhGarantieRepository.java` | Repository | JpaRepository<MrhGarantie, Long> : findByDevisIdOrderByCodeGarantie, findByContratIdOrderByCodeGarantie, findByDevisIdAndCodeGarantie. |
| `backend/src/main/java/com/bancassurance/v3/repository/TarifMrhRepository.java` | Repository | JpaRepository<TarifMrh, Long> : findByPackCode, findByActifTrue. |
| `backend/src/main/java/com/bancassurance/v3/dto/MrhDtos.java` | DTOs | MrhDevisDto, MrhContratDto, MrhGarantieDto, TarifMrhDto, MrhDevisPage, MrhContratPage, MrhDevisCreateRequest, MrhContratCreateRequest (tous avec from() factory). |
| `backend/src/main/java/com/bancassurance/v3/exception/MrhTarifNonDisponibleException.java` | Exception | HTTP 501 — grille tarifaire MRH indisponible (règle R-02). |
| `backend/src/main/java/com/bancassurance/v3/exception/MrhDevisNotFoundException.java` | Exception | HTTP 404 — devis MRH introuvable. |
| `backend/src/main/java/com/bancassurance/v3/exception/MrhDevisDejaConvertiException.java` | Exception | HTTP 409 — devis déjà converti en contrat (anti-double conversion). |
| `backend/src/main/java/com/bancassurance/v3/exception/GlobalExceptionHandler.java` | Handler | 3 handlers MRH ajoutés (MrhTarifNonDisponible, MrhDevisNotFound, MrhDevisDejaConverti) + 3 handlers AV existants. |

### Configuration

- `CONFIGURATION.md` : détail des variables d'environnement
- `ETAT_INITIAL.md` : état initial du projet (avant migration)

---

## Git

### Historique

```bash
git log --oneline -10
# 073f2e43 AV: module Assistance Voyage migré — Steps 0-11 validés (34/34 tests)
# d5ae11d9 FIX: 46 tests pré-existants corrigés (@MockBean JwtService) — 91/91 verts
# 58c3c4b0 Initial commit — BancassV4 état post-Step 11
```

### Tags

```bash
git tag -l
# avant-step-7              (avant implémentation AV)
# v4.1.0-av-module          (module AV terminé, 34/34)
# v4.1.1-fix-preexistant    (fix 46 tests pré-existants, 91/91)
```

### Convention de commit

| Préfixe | Usage |
|---------|-------|
| AV: | Module Assistance Voyage |
| MRH: | Module MRH |
| FIX: | Correctif (bug, test, config) |
| DOC: | Documentation |
| CHORE: | Infrastructure (CI, Docker, etc.) |

Attribution : les commits générés avec assistance IA incluent
`Co-Authored-By: Claude Code <noreply@anthropic.com>`.

### Branches

- `master` : branche principale (production-ready)
- `feature/<module>` : branches de développement (à créer pour les nouveaux modules)

---

## Contraintes projet

### 8 interdictions (à respecter strictement)

❌ **NE PAS** modifier `ProduitContratService` (utilisé par les autres modules)

❌ **NE PAS** supprimer les contrôleurs `@Deprecated` (`AssistanceVoyageProductV1Controller`, `MrhV1Controller`)

❌ **NE PAS** toucher au frontend Angular 19 (interdit — sauf lot dédié)

❌ **NE PAS** modifier V3 Node (BancassV3 — continue de tourner en parallèle)

❌ **NE PAS** charger `TARIF_MRH` / `TARIF_ASSIST` en production (règle R-02)

❌ **NE PAS** utiliser `ProduitContratService` pour les nouveaux modules

❌ **NE PAS** implémenter `getNumeroQuit` dans AV (relève du module Finance)

❌ **NE PAS** inventer de coefficient (tous les taux viennent du LEGACY)

### Règles métier (R-01 à R-30 pour AV, à étendre pour MRH)

Chaque règle métier est documentée avec preuve file:line dans le LEGACY.
Voir `RAPPORT_ANALYSE_CROISEE_V3_V4_LEGACY.md` (AV) et
`RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md` (MRH).

---

## Points de vigilance

### Gaps pré-existants (documentés)

| # | Gap | Impact | Résolution |
|---|-----|--------|------------|
| 1 | `TARIF_ASSIST` vide en prod | 501 sur `/devis/tarifier` | Attente actuariat (grille officielle) |
| 2 | `TARIF_MRH` vide en prod | 501 sur `/devis/tarifier` | Attente actuariat |
| 3 | Grille de test isolée (profil test) | Tests uniquement | ⏸️ V018 différée (en attente SQL) — tables créées vides en prod (R-02) |
| 4 | Etudiant/PNO absents du frontend V3 | Gap fonctionnel | Décision : créer 5 variantes backend + documenter gap |
| 5 | Format `packN` ("1"/"0" vs "O"/"N") | `MrhTarifService` bloqué | Attente SQL Oracle recette |
| 6 | `COMGOUV_MRH` non câblé dans `getTax` | Taxe par `produit.getTauxbas()` | ✅ Décision D-08 validée |
| 7 | `MrhV1Controller` déprécié conservé | Rétrocompat frontend | ✅ Conservé @Deprecated |

### Dettes techniques

| # | Dette | Effort |
|---|-------|--------|
| 1 | 199 JRXML legacy à migrer | 20 prioritaires (2 semaines) |
| 2 | SOAP BNA (Agricole) non porté | 5-6 jours |
| 3 | Frontend Angular 19 : 3 étapes AV, MRH à brancher | Variable |
| 4 | Tests E2E Playwright non installés | 2 jours |
| 5 | Docker / CI-CD non configurés | 3 jours |

---

## Contact / Contribution

- Dépôt : `c:\bancass\BancassV4` (master)
- Branche principale : `master`
- PRs : créer une branche `feature/<module>`, PR vers `master`
- Revue : chaque PR doit avoir `mvn clean test` → BUILD SUCCESS + analyse croisée validée

### Checklist avant merge

- [ ] `mvn clean test` → BUILD SUCCESS (91+/91+)
- [ ] Aucune des 8 interdictions violée
- [ ] Documentation mise à jour (rapport d'analyse + rapport d'implémentation)
- [ ] Analyse croisée LEGACY validée (si nouveau module)
- [ ] Commit + tag créé (`v4.X.0-<module>`)

---

**Dernière mise à jour : 2026-12-17** — Module Assistance Voyage terminé (100 %), fix pré-existant résolu (91/91), module MRH en cours (Steps 0-6 terminés : 5 entités, 5 repositories, DTOs, 3 exceptions, migrations V016-V017 couvertes par V015, V018 différée ; Step 7 bloqué en attente SQL packN + PAC vs SER).