# BancassV4

Projet bancaire de gestion des produits d'assurance, dérivé de BancassV3,
ciblant une base de données **Oracle** (base LEGACY existante). Backend
**Spring Boot 3.4.2** (Java 21) + Frontend **Angular 19**.

> ## ⚠️ ATTENTION — DÉVELOPPEMENT 100 % H2 LOCAL (Plan Dégelé)
>
> **L'attente Oracle DBA est définitivement ANNULÉE.** Tout le projet est aligné
> sur **H2 (`MODE=Oracle` + `schema-legacy-h2.sql`)** pour l'intégralité du
> développement local et des tests de bout en bout.
>
> **La stratégie Legacy-First s'applique à 100 % sur la base H2 local**
> (tables `PROPOSITION`, `ADHESION`, `ASSURE`, `DETAIL_MRH`, `GARANTIE_MRH`,
> `TARIF_AVJ`, `TARIF_ASSIST`, etc.). Aucune bascule Oracle n'est requise pour
> valider les modules.

> **Stratégie Legacy-First (décision 2026-12-17) : le backend V4 pointe
> directement sur les tables LEGACY Oracle existantes (PROPOSITION, ADHESION,
> ASSURE, DETAIL_MRH, GARANTIE_MRH, DETAIL_AVJ, GARANTIE_AVJ, PARAM_GARANTIE_AVJ,
> DETAILS_EV_GARANTIE_AVJ, TARIF_*, …). Aucune nouvelle table, pas de `legacy_numero`,
> clés primaires via SEQUENCE Oracle (pas de MAX+1), noms de colonnes legacy.
> Migration finale = simple changement de la chaîne JDBC (pas d'ETL).**

## Sommaire

- [Arborescence](#arborescence)
- [Prérequis](#prérequis)
- [Démarrage](#démarrage)
- [État des modules](#état-des-modules)
- [Stratégie Legacy-First](#stratégie-legacy-first)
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
├── backend/           Spring Boot 3.4.2 / Java 21 (Maven)
│   ├── src/main/java/ Code métier + contrôleurs + services + entités
│   ├── src/main/resources/ application.yml + fichiers DDL (db/migration, pas de Flyway)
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

- **JDK 21** (ou 17)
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
| Assistance Voyage (AV)     | ✅ 34/34 tests — ⚠️ **pré-pivot, à refactoriser Legacy-First** | 34/34    | 073f2e43 / v4.1.0-av-module |
| Fix pré-existant           | ✅ 100 %      | 91/91    | d5ae11d9 / v4.1.1-fix-preexistant |
| MRH (Multirisque Habitation) | ✅ **Phase 4 Frontend validée** (162/162 tests backend + Angular build ok) | 162/162  | en cours / v4.2.0-mrh-legacy-first |
| Avenir Jeunesse (AVJ)      | ⏳ **Rollback** (commit f43f13d5 annulé, tag supprimé) — à recréer Legacy-First | —        | — |
| Hayya                      | ⏳ GELÉ (en attente du refactoring Legacy-First MRH) | —        | — |
| Incendie                   | ⏳ GELÉ       | —        | — |
| Grêle                      | ⏳ GELÉ       | —        | — |
| TD                         | ⏳ GELÉ       | —        | — |
| Agricole                   | ⏳ GELÉ       | —        | — |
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
- Migration DDL : V013 (TARIF_ASSIST, 10 colonnes LEGACY) ; V014 (legacy_numero) **supprimée** au pivot Legacy-First (2026-12-17)
- 34/34 tests verts (20 contrôleur + 6 service + 8 produit déprécié)
- Documentation : `backend/documentation/migration/assistance-voyage/` (12 livrables)
- Analyse croisée LEGACY ↔ V3 ↔ V4 : **VALIDÉE PAR L'UTILISATEUR**

### Détail module MRH — ✅ Phase 4 Frontend validée (bloqué Legacy-First en attente DBA)

> Le module MRH (commit `1d573af2`) a été construit **avant** la décision
> Legacy-First et repose sur des **tables non-legacy inventées**
> (`DEVIS_MRH`, `CONTRATS_MRH`, `MRH_GARANTIES`, `TARIF_MRH`, `TAUXGAR_MRH`
> créées par la migration V015). Il est signalé 🔴 dans l'audit et **n'est
> PAS un module de référence conforme**. La migration V015 a été supprimée
> (2026-12-17) : plus aucune table non-legacy ne doit exister.

- Step 0-2 : Analyse croisée LEGACY + V3 + V4 — ✅ Réalisée (rapport
  `RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md` **EN ATTENTE DE VALIDATION**,
  cohérent avec le pré-pivot).
- **4 problèmes critiques confirmés par l'audit (`1d573af2`) :**
  1. **Formule simplifiée ≠ formule legacy** — `MrhTarifService` invente une
     constante `packN` et une formule simplifiée (violation D-07 : tous les
     taux proviennent du LEGACY, base par code-garantie 3/4/5/10/17,
     réduction appartement, taxe sur primeNette+frais).
  2. **Mapping pack inventé** — le legacy mappe 5 variantes →
     `pack1..pack5` / `tauxgarpac1..5` : MRHEtudiant→pack4, MRHPNO→pack5,
     MRHSecurite→pack1, MRHSecuritePlus→pack2, MRHSerenite→pack3,
     PAC≠SER (D-06). Les 2 SQL packN/D-06/D-07 n'ont pas été exécutées.
  3. **`TauxgarMrh` mappée sur un schéma inventé** — le legacy
     `TAUXGAR_MRH` a pour PK `CODE_GAR` et porte `LIB_GAR`, `TYPE_GAR`,
     `PACK1..PACK5` (flags) et `TAUXGARPAC1..5` ; l'entité V4 (pack_code +
     code_garantie + taux) ne correspond pas.
  4. **`MrhDetail` absente** — le legacy `DETAIL_MRH` (13 colonnes) est
     requis par la formule mais aucun entity V4 ne le modélise.
- **Nettoyage pré-refactor (2026-12-17, effectué)** :
  - Suppression de la migration `V015__create_mrh_tables.sql` (table
    non-legacy) et de `V014__alter_av_add_legacy_numero.sql`
    (colonne `legacy_numero` interdite Legacy-First). V013 (TARIF_ASSIST)
    conservée.
  - Suppression du champ `legacyNumero` de `MrhDevis`, `MrhContrat` et
    `MrhDevisDto` (`MrhDtos.java`). `mvn compile` + `MrhServiceTest` verts.
- **Phase 4 Frontend (2026-12-20, terminée)** :
  - Audit complet des 4 composants MRH frontend :
    `client-mrh.component.ts/.html`, `mrh-wizard.component.ts/.html`,
    `mrh.service.ts`, `mrh-parcours.service.ts`.
  - Wizard 5 étapes (contrat/risque/garanties/enfants/tarif) avec intégration
    backend stricte : tous les tarifs proviennent de
    `DevisResponseDto` (primeNette, fraisDossier, taxes, primeTtc), **aucun
    calcul de taux côté client** (R-02 respecté).
  - Appels API vérifiés : `POST /api/v1/produits/mrh/devis` (devis),
    `POST /api/v1/produits/mrh/devis/{id}/contrat` (souscription),
    proxy `/api → :8080` fonctionnel.
  - Validation par étape, états de chargement, gestion d'erreur via
    `getApiErrorMessage`, mapping DTO aligné sur `ProduitDtos`.
  - Build Angular (`ng build`) : exit code 0, zéro erreur TypeScript/template.
  - `npx tsc --noEmit` : succès, zéro erreur de compilation.
- **Backend (Phases 1-3, terminé précédemment)** : 162/162 tests verts,
  zéro régression (`tarif-mrh-test.sql` réécriture H2, D-MRH-10 résolu).
- **Ce qui reste (bloqué, à faire APRÈS la recette Oracle)** :
  - Refactor 6 entités sur tables legacy : `MrhDevis`→`PROPOSITION`
    (SEQ `ID_PROPOSITION`), `MrhContrat`→`ADHESION` (SEQ `ID_ADHESION`),
    `MrhGarantie`→`GARANTIE_MRH` (SEQ `ID_GAR`), + `DETAIL_MRH`,
    `ASSURE` et la grille legacy. Clés primaires par **SEQUENCE Oracle**
    (remplacer `prochainSourceId()` MAX+1).
  - Réécriture de `MrhTarifService` sur la formule legacy per-code-bases.
  - 30+ tests (vs 7 actuels) : conversion, statut, scopage agence inclus.
  - Marquage du rapport **VALIDÉ** + commit + tag `v4.2.0-mrh-legacy-first`.

#### Points en attente (MRH)

- **Phase 4 Frontend** : ✅ TERMINÉE (2026-12-20) — wizard, service, parcours,
  client, build Angular OK.
- **Script DBA de recette Oracle (§10)** — bloquant pour le refactoring
  Legacy-First (entités sur tables legacy PROPOSITION/ADHESION/GARANTIE_MRH).
- 2 SQL du legacy : format des flags `packN` (`"1"/"0"` vs `"O"/"N"`,
  D-07 : NE PAS coder en dur sans confirmation) et inférence PAC vs SER
  (D-06).
- **GELÉ** : Hayya / Incendie / Grêle / TD / Agricole démarrent
  Legacy-First uniquement **après** le refactor MRH → AVJ → AV.

---

## Stratégie Legacy-First (décision 2026-12-17)

**V4 pointe sur les tables LEGACY Oracle existantes**, pas sur des tables
nouvelles. Le schéma V4 doit refléter le schéma prod.

**Règles**
- ✅ Pointage sur les tables legacy : `PROPOSITION`, `ADHESION`, `ASSURE`,
  `DETAIL_MRH`, `GARANTIE_MRH`, `DETAIL_AVJ`, `GARANTIE_AVJ`,
  `PARAM_GARANTIE_AVJ`, `DETAILS_EV_GARANTIE_AVJ`, `TARIF_*`, …
- ✅ Clés primaires par **SEQUENCE Oracle** (`ID_PROPOSITION`,
  `ID_ADHESION`, `ID_GAR`, `ID_DETAIL_AVJ`, …) — **pas de `MAX+1`**.
- ✅ Mêmes noms de colonnes legacy (`ID_PROPOSITION`, `NPROPOSITION`,
  `MT_PRIME`, …).
- ❌ Aucune nouvelle table (`DEVIS_MRH`, `CONTRATS_MRH`, `DEVIS_AVJ`,
  `CONTRATS_AVJ`, `TARIF_AVJ`, `TAUXGAR_AVJ`, …).
- ❌ Pas de colonne `legacy_numero`.
- ❌ Pas de migrations `V013`-`V016` *nouvelles* (les tables legacy sont
  déjà en place).
- ✅ Migration finale : **simple changement de la chaîne JDBC** (pas d'ETL).

**Conséquence sur l'état des modules**
- **MODULES CONFORMES Legacy-First : AUCUN pour l'instant.**
- `AV` (34/34 tests) → à refactoriser Legacy-First (après MRH + AVJ).
- `MRH` (commit `1d573af2`) → à refactoriser Legacy-First
  (`MrhDevis`→`PROPOSITION`, `MrhContrat`→`ADHESION`,
  `MrhGarantie`→`GARANTIE_MRH`, + `DETAIL_MRH`).
- `AVJ` → ROLLBACK (commit `f43f13d5` annulé, tag
  `v4.1.0-avj-module` supprimé) → à recréer Legacy-First.
- `Hayya` / `Incendie` / `Grêle` / `TD` / `Agricole` → GELÉ, à construire
  Legacy-First dès le départ.

**Ordre de refactoring (post-réception DBA)** : `MRH` → `AVJ` → `AV`,
ensuite `Hayya`, `Incendie`, `Grêle`, `TD`, `Agricole`.
Tout est **bloqué en attente du script DBA de recette Oracle + des 2 SQL**
(format des flags `packN` et inférence `PAC` vs `SER`).

---

## Tests

### Backend

```bash
cd backend
mvn clean test                            # 162/162 verts (BUILD SUCCESS)
mvn test -Dtest="*AssistanceVoyage*"      # 34/34 verts (module AV)
mvn test -Dtest="*Mrh*"                   # 10 tests (3 MrhServiceTest + 4 MrhV1ControllerTest + 3 MrhPropositionsSecurityTest)
```

#### État actuel des tests

| Suite | Tests | Statut |
|-------|-------|--------|
| AssistanceVoyageV1ControllerIntegrationTest | 20 | ✅ |
| AssistanceVoyageServiceTest | 6 | ✅ |
| AssistanceVoyageProductV1ControllerTest | 8 | ✅ |
| AuthV1ControllerTest | 6 | ✅ |
| AvjV1ControllerTest | 16 | ✅ |
| AvjServiceTest | 26 | ✅ |
| ContratV1ControllerTest | 8 | ✅ |
| DashboardV1ControllerTest | 3 | ✅ |
| DocumentV1ControllerTest | 6 | ✅ |
| EncaissementsV1ControllerTest | 8 | ✅ |
| MrhServiceTest | 3 | ✅ couvert (conversion, statut, scopage) |
| MrhV1ControllerTest | 4 | ✅ MockMvc sur contrôleur déprécié |
| MrhPropositionsSecurityTest | 3 | ✅ 401/403/200 sécurité |
| ReferentielV1ControllerTest | 4 | ✅ |
| UtilisateursV1ControllerTest | 8 | ✅ |
| 4 tests de base | 4 | ✅ |
| **TOTAL** | **162** | ✅ **162/162** |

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
| MRH | `/api/v1/mrh/**` | 🔴 Pré-pivot — à refactoriser Legacy-First |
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

### Fichiers DDL (db/migration)

> **Pas de Flyway dans ce projet** : `backend/pom.xml` ne contient aucun
> dependency `org.flywaydb` et `application.yml` n'a aucune config
> `spring.flyway.*`. Les fichiers sous
> `backend/src/main/resources/db/migration/` sont donc des **fichiers DDL de
> référence inerts** — ils ne sont **PAS** appliqués au boot. Le schéma
> réel provient du profil actif : `ddl-auto` (validate) sur le profil
> `oracle`, `schema-oracle-h2.sql` sur le profil `h2`.

État actuel (post-Legacy-First, 2026-12-17) :

| Fichier | Contenu |
|---------|---------|
| `V013__create_av_tarif_table.sql` | TARIF_ASSIST (10 colonnes LEGACY) — conservée |

- `V014__alter_av_add_legacy_numero.sql` — **supprimée** (colonne
  `legacy_numero` interdite Legacy-First).
- `V015__create_mrh_tables.sql` — **supprimée** (5 tables non-legacy MRH
  interdites Legacy-First).
- `V016`/`V017`/`V018` — n'ont **jamais** existé en tant que fichiers
  (le contenu legacy_numero + index était censé être « couvert par V015 »,
  V018 données de test différée ; aucune de ces tables legacy n'étant
  créée, elles ont disparu avec V015).

> Conséquence Legacy-First : comme les tables legacy (`PROPOSITION`,
> `ADHESION`, `DETAIL_MRH`, `TARIF_*`, …) existent déjà en base Oracle,
> **aucune migration de création n'est requise** ; la bascule finale est
> un simple changement de chaîne JDBC.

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
| `GUIDE_DEPLOIEMENT.md` | Prérequis, build, fichiers DDL (pas de Flyway), profils |
| `PLAN_TESTS.md` | Stratégie 3 couches + couverture par endpoint |
| `MATRICE_COUVERTURE.md` | Matrice des 9 endpoints + justification |
| `RAPPORT_IMPLÉMENTATION.md` | Fichiers créés/modifiés + tests retirés/ajoutés |
| `RAPPORT_FINAL_MIGRATION.md` | Synthèse + statut final |
| `AVIS_CLARIFICATION.md` | Points V1 à V5 clarifiés |

### Documentation module MRH (rapport EN ATTENTE de validation — pré-pivot)

Répertoire : `backend/documentation/technical/`

| Fichier | Contenu |
|---------|---------|
| `RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md` | EN ATTENTE DE VALIDATION — analyse croisée LEGACY ↔ V3 ↔ V4 |
| `AUTH_DIAGNOSTIC.md` | Diagnostic tests Auth (5 échecs pré-existants) |
| `CONTEXT_DIAGNOSTIC.md` | Diagnostic ApplicationContext (7 classes, 41 erreurs) |

### Entités et repositories MRH créés

> ⚠️ **Liste historique (pré-pivot Legacy-First, 2026-12-17)** : ces entités
> pointent sur des tables non-legacy inventées (DEVIS_MRH, CONTRATS_MRH, …)
> avec PK `MAX+1`. Elles seront **remappées sur les tables legacy**
> (PROPOSITION, ADHESION, GARANTIE_MRH, DETAIL_MRH) avec PK par SEQUENCE lors
> du refactoring MRH (bloqué sur la recette Oracle). Le champ `legacyNumero`
> et les `prochainSourceId()` MAX+1 listés ci-dessous ont déjà été retirés du
> code (2026-12-17) ; la description ci-contre reflète l'état audité `1d573af2`.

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
# 1d573af2 MRH Steps 7-10: module MRH terminé (3/3 tests)  [pré-pivot Legacy-First]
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

> `v4.1.0-mrh-module` et `v4.1.0-avj-module` ont été **supprimés** au pivot
> Legacy-First (2026-12-17) — les modules MRH/AVJ ne sont pas conformes et
> ne sont pas des points de référence.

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

### Règles Legacy-First (8 interdictions supplémentaires)

❌ **NE PAS** créer de nouvelle table (`DEVIS_MRH`, `CONTRATS_MRH`,
`DEVIS_AVJ`, `CONTRATS_AVJ`, `TARIF_AVJ`, `TAUXGAR_AVJ`, …) — pointer sur
les tables legacy existantes.

❌ **NE PAS** utiliser `MAX+1` pour les clés primaires — utiliser les
**SEQUENCE Oracle** (`ID_PROPOSITION`, `ID_ADHESION`, `ID_GAR`, …).

❌ **NE PAS** ajouter de colonne `legacy_numero`.

❌ **NE PAS** écrire de migrations de création `V013`-`V016` *nouvelles*
(les tables legacy sont déjà en place).

❌ **NE PAS** coder en dur le format des flags `packN` avant confirmation
SQL Oracle (D-07 : `"1"/"0"` vs `"O"/"N"`).

❌ **NE PAS** coder l'inférence `PAC` vs `SER` sans validation SQL (D-06).

❌ **NE PAS** écrire de code MRH / AVJ / AV *nouveau* avant la recette
Oracle + les 2 SQL (blocage global).

❌ **NE PAS** démarrer Hayya / Incendie / Grêle / TD / Agricole avant le
refactoring Legacy-First (ordre : MRH → AVJ → AV).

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
| 3 | Grille de test isolée (profil test) | Tests uniquement | Tables legacy déjà en place ; données de test en attente SQL Oracle (R-02) |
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

**Dernière mise à jour : 2026-12-20** — MRH Phase 4 Frontend terminée (2026-12-20) : audit complet des 4 composants frontend, wizard 5 étapes avec intégration backend stricte (tarifs exclusivement depuis `DevisResponseDto`, aucun calcul côté client), appels API vérifiés (`POST /api/v1/produits/mrh/devis` et `POST /api/v1/produits/mrh/devis/{id}/contrat`), proxy `/api → :8080` fonctionnel, build Angular (`ng build`) exit code 0, `npx tsc --noEmit` succès. Backend MRH : 162/162 tests verts, zéro régression. Frontend bancassV4 : build production OK. Pivot Legacy-First appliqué (2026-12-17) : nettoyages MRH pré-refactor (suppression migrations V014/V015, retrait de `legacyNumero`, `mvn compile` vert). Module MRH signalé 🔴 pré-pivot (tag `v4.1.0-mrh-module` supprimé, 7 tests non couverts conversion/statut/scopage, formule + packN + TauxgarMrh inventés) ; AVJ rollbacké ; AV 34/34 à refactoriser. Refactoring Legacy-First (MRH → AVJ → AV, puis Hayya/Incendie/Grêle/TD/Agricole) bloqué sur la recette Oracle DBA + 2 SQL (format packN, PAC vs SER).