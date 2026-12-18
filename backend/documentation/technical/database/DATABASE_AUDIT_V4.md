# DATABASE_AUDIT_V4 — BancassV4

> Livrable 2/6 (2026-12-17). 14 phases, lecture seule. Sévérité : 🔴 bloquant · 🟠 majeur · 🟡 mineur · ⚪ informationnel.

## Phase 1 — Inventaire

- Pom unique : `backend/pom.xml` (Java 17, Maven 3.10.1). Déps DB : `ojdbc11` (runtime), `com.h2database:h2` (runtime), `org.xerial:sqlite-jdbc:3.46.1.3` (runtime), `hibernate-community-dialects` (dialect SQLite), jjwt 0.12.6.
- **Aucun Flyway/Liquibase.** `db/migration/` : V013 seul, V014/V015 supprimés du working tree (récupérables `git show HEAD:`). Tous inerts.
- Scripts DDL : `schema-oracle-h2.sql` (exécuté en h2), `schema-legacy-h2.sql` (orphan), `data.sql` (exécuté en h2), `database/oracle/001–003_*.sql` (recette DBA).
- Tests : surefire inclut `**/*IT.java`. Inventaire complet dans DATABASE_TESTS_V4.md.

## Phase 2 — Oracle

| n° | Constat | Sév. |
|---|---|---|
| A-2.1 | Port 1521 fermé (test terrain 2026-12-17) + aucune variable `ORACLE_JDBC`/`ORACLE_DB` → le profil défaut `oracle` ne peut pas démarrer | 🔴 |
| A-2.2 | Le 401 au login s'explique ici : base Oracle inexistante → `admin` introuvable (`AuthController` l. 59-60), pas un bug du hash | 🔴 |
| A-2.3 | `ddl-auto: validate` casserait massivement dès dégel : les entités V4 mappent des colonnes inconnues du legacy (`source_*`, `etat_source`, `observation`, `legacy_numero`, `TAUX_TAXE`) et des noms de table hétérogènes (`SOCIETES` vs `SOCIETE`, …) — voir JPA-§ | 🔴 |
| A-2.4 | `002_readonly_source_inventory.sql` **crée** `EXTERNAL_CONNECTORS`/`_ENDPOINTS`/`_HISTORY` → conflit avec la règle Legacy-First « pas de nouvelles tables » ; à faire trancher par le DBA avant exécution | 🟠 |
| A-2.5 | `001_external_connectors.sql` = lecture (SELECT `user_tables`/`user_tab_columns`/`user_constraints` sur 14 tables legacy) : conforme au « SELECT seul en prod » | ⚪ |

## Phase 3 — H2

| n° | Constat | Sév. |
|---|---|---|
| A-3.1 | Le profil `h2` est le seul réellement exploitable : `sql.init.mode=always` + `DB_CLOSE_DELAY=-1`. La base mem est re-sémantiquée par contexte Spring → l'insertion `data.sql` non idempotente n'explosera pas intra-test | ⚪ |
| A-3.2 | `h2-console` permis (`SecurityConfiguration` l. 55-59, profil h2 seulement) — acceptable dev, à fermer en préprod | 🟡 |
| A-3.3 | 6 tables mappées par les entités V4 sont absentes de `schema-oracle-h2.sql` : `DEVIS_MRH`, `contrats_mrh`, `mrh_garanties`, `TARIF_MRH`, `TAUXGAR_MRH`, `adherents_assistance_voyage` → tout accès JPA réel à ces tables en h2 échouerait (aujourd'hui aucun test n'y touche) | 🟠 |
| A-3.4 | `PRODUITS` et `TARIF_ASSIST` seedées **vides** : comportement 501 « grille absente » par design (tests unitaires le couvrent) ; `PRODUITS` vide bloque toute souscription complète en H2 | 🟡 |
| A-3.5 | `data.sql` non idempotent : `SEQ_*.NEXTVAL` + contraintes UNIQUE (`CODE='BAP'`, `LOGIN='admin'`) → 2ᵉ exécution sur base **fichier** = échec dur de l'init | 🟡 |

## Phase 4 — SQLite

| n° | Constat | Sév. |
|---|---|---|
| A-4.1 | **Piège silencieux confirmé** : défaut `BANCASS_DB_PATH` résout à un fichier inexistant (`C:\bancass\BancassV4\database\bancassurance_v3.sqlite`) ; xerial crée silencieusement une base vide ; `ddl-auto: none` + `sql.init: never` → app inutilisable sans erreur au démarrage | 🔴 |
| A-4.2 | Chemin relatif doublement fragile : CWD de `mvn -f` (racine) vs `user.dir` du fork (`backend/`) | 🔴 |
| A-4.3 | La base V3 réelle existe (680 Ko) mais son schéma (migrations 001–030 Node) n'est pas le schéma V4 → pointer `BANCASS_DB_PATH` vers V3 casserait le mapping JPA | 🟠 |
| A-4.4 | `AdherentAssistanceVoyage` documentée « profil sqlite uniquement » : sa table n'existe ni en H2 ni dans le DDL V4 | 🟡 |

## Phase 5 — Entités JPA (25 examinées)

| n° | Constat | Emplacement | Sév. |
|---|---|---|---|
| JPA-1 | `Encaissement.contratId` **String** vs `NUMBER(19)` | `entity/Encaissement.java:29` | 🔴 |
| JPA-2 | `DocumentPiece.contratId` **String** vs `NUMBER(19)` | `entity/DocumentPiece.java:17` | 🔴 |
| JPA-3 | `Utilisateur.idUtilisateurs` **Integer** vs `NUMBER(19)` + `UserRepository<Utilisateur, Integer>` | `entity/Utilisateur.java:17`, `repository/UserRepository.java:13` | 🔴 |
| JPA-4 | `TauxgarMrh` PK `id` **NUMBER IDENTITY** vs legacy `CODE_GAR` VARCHAR (PK + clé unique PACK_CODE+CODE_GARANTIE) | `entity/TauxgarMrh.java:27-35` | 🔴 |
| JPA-5 | `@GeneratedValue(IDENTITY)` sur `MrhGarantie` (l. 18), `TauxgarMrh` (l. 27), `AdherentAssistanceVoyage` (l. 18) — anti-pattern vs SEQUENCE legacy | divers | 🟠 |
| JPA-6 | `Contrat` mappe `NUMERO_POLICE` deux fois (`numeroPolice` + `nPolice`, l. 27-28) ; `id` sans `nullable=false` | `entity/Contrat.java:15,27-28` | 🟠 |
| JPA-7 | 18/25 entités alignées avec `schema-oracle-h2.sql` ; 7/25 pointent des tables absentes (cf A-3.3) | — | 🟠 |
| JPA-8 | Table `PARAMETRES` orpheline (créée H2, aucune entité) | `schema-oracle-h2.sql` | ⚪ |
| JPA-9 | `getNumeroProposition()/getNumeroAdhesion()` = codeProduit + zéro-padded + ID **dérivé, non stocké** — cohérent avec « pas de legacy_numero » mais doit survivre au pivot Legacy-First (ID de la séquence, pas MAX+1) | services | ⚪ |

## Phase 6 — Repositories / services

| n° | Constat | Sév. |
|---|---|---|
| R-1 | `UserRepository.searchScoped` sans entity graph sur `agence.societe` (N+1 potentiel) ; `ContratRepository` sans entity graph sur `client` LAZY | 🟡 |
| R-2 | `MrhTarifService` **invente** une formule + constantes (2 SQL packN/D-06/D-07 jamais exécutées) → violation de l'interdiction 8 (pas de coefficient inventé, taux 100 % legacy) — à réécrire sur la formule legacy | 🔴 |
| R-3 | `MrhDevis`/`MrhContrat` toujours mappés `DEVIS_MRH`/`contrats_mrh` (tables non legacy) malgré suppression de `legacyNumero` → pivot Legacy-First non fait (conforme au gel) | 🟠 |
| R-4 | `UserRepository` = seule source d'auth ; `UserService.creer()` encode via le bean BCrypt(12) — cohérent | ⚪ |

## Phase 7 — SQL / migrations

- `V013` **inert et dupliqué** (`TARIF_ASSIST` déjà dans `schema-oracle-h2.sql:342-357` avec index). Il cite un profil `test` inexistant.
- `V014` **inert et dupliqué** (les `legacy_numero` existaient déjà, l. 269/311 de schema-oracle-h2.sql) — sa suppression du working tree est cohérente.
- `V015` **supprimé sans remplacement** : les 5 tables MRH n'existent dans **aucun** DDL exécutable (H2 ni legacy) → le module MRH a perdu sa source de vérité DDL (cf R-3).
- `tarif-assist-test.sql` / `tarif-mrh-test.sql` (`src/test/resources/data/`) : **orphelins** — jamais branchés par un `@Sql`, un profil ou une config.

## Phase 8 — Auth / login (401)

- Chemin complet vérifié : `AuthV1Controller.login` (l. 36-39) → `AuthController` (l. 57-88) → `UserRepository.findByLoginIgnoreCase` (l. 13-15) → `passwordEncoder.matches` (l. 66-68) → `JwtService.generateToken`.
- `permitAll` : `/api/v1/auth/login`, `/api/v1/auth/bootstrap-status`, `/actuator/health`, `/h2-console/**` (profil h2). 401 vient de la **logique métier**, pas d'un filtre.
- Hypothèses classées : (1) profil défaut `oracle` → admin absent (confirme A-2.2) ; (2) `data.sql` non exécuté ; (3) hash BCrypt de « password » inexact ; (4) casse/espaces (peu probable, `trim()`+`IgnoreCase` l. 59).
- `JWT_SECRET` non défini → défaut du code 47 octets (376 bits ≥ 256, **littéral prévisible**) : OK dev, bloquant prod.
- Pas de self-service (inscription / reset / déblocage) : admin-only via `UserController` + `ADMIN_UTILISATEURS`.

## Phase 9 — API / frontend (point DB uniquement)

- Les 10 contrôleurs `@WebMvcTest` mockent tout (aucun accès base réel en test) ; les gaps API (ex. impression bordereaux par période, `POST /api/auth/reessayer-agence` absent) sont déjà documentés ailleurs (ECRAN7, LOT14.5 A1) — hors périmètre DB.

## Phase 10 — Fiabilité configuration

| n° | Constat | Sév. |
|---|---|---|
| C-1 | `SPRING_PROFILES_ACTIVE` non définie → défaut `oracle` sur une machine sans Oracle = app non démarable « par défaut » | 🔴 |
| C-2 | `JWT_SECRET` non définie (voir §8) | 🟠 |
| C-3 | `BANCASS_DB_PATH` non définie → piège A-4.1 | 🔴 |
| C-4 | `HikariPool max-pool-size: 1` en sqlite (choix assumé, driver file unique) | ⚪ |
| C-5 | Aucun `@PostConstruct`/`ApplicationRunner`/`DataInitializer` : **zéro écriture Java au démarrage** ; seules écritures = init SQL (h2) + création du fichier SQLite vide (pire cas) | ⚪ |
| C-6 | `oracle/002` crée des tables (A-2.4) | 🟠 |

## Phase 11 — Corrections autorisées (état)

Aucune correction appliquée : le **gel Legacy-First** reste en vigueur (aucun module conforme ; attente recette DBA §10 + SQL 1/2). Les corrections de ce rapport (DATABASE_REMEDIATION_V4.md) sont **propres au câblage local** (H2/SQLite/env) et compatibles avec le gel : elles ne créent aucune table legacy, ne touchent pas `ProduitContratService`, pas les contrôleurs `@Deprecated`, pas le frontend, pas V3, et n'inventent aucun taux.

## Phase 12 — Tests

Inventaire complet et gaps dans DATABASE_TESTS_V4.md. Points clés : aucun test existant ne casse faute de tables MRH/AV (les seuls `@SpringBootTest` n'y accèdent pas) ; **aucun** IT de mapping JPA MRH/AV ; `tarif-*-test.sql` orphelins ; `OracleH2IntegrationTest` ne fait que des 401/403 (pas d'accès base).

## Phase 13 — Observabilité

- `/actuator/health` `permitAll` (conforme à CONFIGURATION.md) ; aucun endpoint DB dédié.
- À prévoir (non appliqué) : log du profil actif + `sql.init` au démarrage, garde C2 (DATABASE_REMEDIATION_V4.md) qui rend le piège SQLite **visible** (échec dur plutôt que base vide).

## Phase 14 — Documentation

Les 6 livrables `database/` : architecture (ce dossier), audit (ce fichier), configuration, mapping schéma, tests, remediation. Les 5 mappings Legacy-First (MRH ×4, AV ×1) + `MAIL_DBA_RECETTE_ORACLE.md` + `schema-legacy-h2.sql` restent à `../` (hors périmètre de ce rapport).

## Synthèse des 10 points de vigilance

1. 🔴 Backend non démarable par défaut (profil `oracle` sans Oracle) — lever avec `-Dspring.profiles.active=h2` pour dev.
2. 🔴 401 login = admin absent (A-2.2), pas un bug du hash en priorité.
3. 🔴 Piège SQLite : fichier vide créé silencieusement (A-4.1) → fix C1/C2.
4. 🔴 3 anomalies P0 de mapping JPA (types) : `Encaissement.contratId`/`DocumentPiece.contratId` String, `Utilisateur.id` Integer (JPA-1..3).
5. 🔴 `MrhTarifService` formule inventée (R-2) — à réécrire 100 % legacy au dégel.
6. 🟠 6 tables absentes de `schema-oracle-h2.sql` (A-3.3) ; V015 supprimé sans remplacement (Phase 7).
7. 🟠 `JWT_SECRET` au littéral par défaut (C-2).
8. 🟠 `oracle/002` crée des tables vs règle Legacy-First (A-2.4).
9. 🟡 `data.sql` non idempotente (A-3.5) ; `PRODUITS` vide (A-3.4).
10. ⚪ `schema-legacy-h2.sql` orphelin — ne doit **pas** être branché avant le dégel DBA (collisions de définition avec `schema-oracle-h2.sql` : `UTILISATEURS`, `TARIF_ASSIST`, `TAUXGAR_MRH`).
