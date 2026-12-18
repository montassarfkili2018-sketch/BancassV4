# DATABASE_TESTS_V4 — BancassV4

> Livrable 5/6 (2026-12-17). Statut : **EN ATTENTE DE VALIDATION**. LECTURE SEULE.
> Cohérent avec `DATABASE_AUDIT_V4.md` (Phases 12) et `DATABASE_SCHEMA_MAPPING_V4.md` §1.

## 1. Mécanique d'exécution

- Surefire (`pom.xml:118-133`) inclut explicitement `**/*IT.java` — « le test sqlite AVJ ne passe pas silencieusement » (commentaire du pom).
- **Aucun** `@DataJpaTest`, **aucun** `@Sql`, **aucun** `application-test.yml`, **aucun** Testcontainers. Le profil `test` invoqué par les commentaires V013/V015 **n'existe pas**.
- H2 : base **mémoire** re-sémantiquée par contexte Spring → l'init non idempotente de `data.sql` est inoffensive en test (une seule exécution par contexte).

## 2. Inventaire par classe

| Classe | Type | Base réelle ? | Accès DB | Statut |
|---|---|---|---|---|
| `OracleH2IntegrationTest` | `@SpringBootTest` + MockMvc, `@ActiveProfiles("h2")` | **H2 mem réelle** (`bancassurance`) | Non — 2 GET attendus 401/403 (rejet sécurité en amont du repository) | 🟢 Ne casse pas malgré tables manquantes |
| `ClientJpaMappingH2IT` | `@SpringBootTest` IT | **H2 mem réelle** (`bancassurance_lot01` dédiée) | **Oui** — mapping JPA réel `Client`/`Agence`/`Societe` (SEQ_CLIENTS, `@Version`, UNIQUE, FK) | 🟢 Seul vrai test de mapping JPA |
| 10 × `controller/v1/*Test` (Auth, Contrat, Dashboard, Document, Encaissements, Mrh, Referentiel, Utilisateurs, AssistanceVoyageProduct, AssistanceVoyageV1) | `@WebMvcTest` + `@Import(SecurityConfiguration)` + `@MockBean` | **Aucune** (slice MVC sans DataSource) | Non — tout mocké, `@WithMockUser`/token injecté | 🟢 Décoratif `@ActiveProfiles("h2")` (aucun schéma chargé) |
| `AssistanceVoyageServiceTest` | Mockito pur | Aucune | Non | 🟢 Couvre le **501 grille absente** (mock) |
| `MrhServiceTest` | Mockito pur | Aucune | Non | 🟢 3 tests (4 MockMvc sur le contrôleur déprécié en sus, total 7) ; 501 grille absente (mock) |
| `EncaissementsServiceTest` | Mockito pur | Aucune | Non | 🟢 — |

**Exécution de référence (2026-12-17, `mvn test` EXIT=0) — 94 tests, 15 classes, 0 échec** :

| Classe | Tests | Type |
|---|---|---|
| `ClientJpaMappingH2IT` | 6 | H2 réelle |
| `OracleH2IntegrationTest` | 1 | H2 réelle (rejet 401/403, pas d'accès base) |
| `AssistanceVoyageProductV1ControllerTest` | 8 | mocké |
| `AssistanceVoyageV1ControllerIntegrationTest` | 20 | mocké |
| `AuthV1ControllerTest` | 6 | mocké |
| `ContratV1ControllerTest` | 8 | mocké |
| `DashboardV1ControllerTest` | 3 | mocké |
| `DocumentV1ControllerTest` | 6 | mocké |
| `EncaissementsV1ControllerTest` | 8 | mocké |
| `MrhV1ControllerTest` | 4 | mocké |
| `ReferentielV1ControllerTest` | 4 | mocké |
| `UtilisateursV1ControllerTest` | 8 | mocké |
| `AssistanceVoyageServiceTest` | 6 | Mockito pur |
| `EncaissementsServiceTest` | 3 | Mockito pur |
| `MrhServiceTest` | 3 | Mockito pur |
| **Total** | **94** | 7 H2 réelle · 66 mockés · 21 Mockito pur (0 échec) |

## 3. Seeds orphelins (Clarification 2 — prouvée)

| Fichier | Contenu | Référencé ? | Tableau concerné | Recommandation |
|---|---|---|---|---|
| `src/test/resources/data/tarif-assist-test.sql` (9 lignes) | 2 INSERT `TARIF_ASSIST` (grille classique + pack PREMIUM TLS001) | **Non** — ni `@Sql`, ni config, ni `application-test.yml` (profil inexistant) | `TARIF_ASSIST` (pré-pivot, mais cette table **existe aussi** en legacy) | Conserver, **brancher** dans un futur IT AV (règle R-02 : jamais chargé en prod) |
| `src/test/resources/data/tarif-mrh-test.sql` (184 lignes) | Seeds `TARIF_MRH` (6 variantes ETU/PNO/PAC/SEC/SEP/SER) + `TAUXGAR_MRH` | **Non** — idem | `TARIF_MRH` / `TAUXGAR_MRH` **pré-pivot** (colonnes `libelle`, options incendie/vol/dégât-eau/bris-glace, valeurs « TEST non-officielles ») | 🔴 **À réécrire post-dégel** sur le DDL legacy (5 colonnes `TARIF_MRH`, PK `CODE_GAR` VARCHAR `TAUXGAR_MRH`) — interdiction 8 : pas de coefficient inventé → les valeurs TEST seront remplacées par les grilles officielles Oracle (SQL 1/2 + expdp/impdp) |

## 4. Gaps de couverture

1. **Aucun IT de mapping JPA** pour `MrhDevis`, `MrhContrat`, `MrhGarantie`, `TarifMrh`, `TauxgarMrh`, `DevisAssistanceVoyage`, `ContratAssistanceVoyage`, `AdherentAssistanceVoyage`, `TarifAssist` — les 6 tables MRH/AV-adherents sont **absentes de `schema-oracle-h2.sql`** (Clarification 1 : H4 **infirmé**, voir §5), donc un IT naîtrait inerte tant que le DDL n'existe nulle part. → À créer **post-refactoring Legacy-First** (cf `DATABASE_REMEDIATION_V4.md`, C7).
2. Le 501 « grille absente » n'est couvert qu'au niveau mock, jamais de bout en bout H2 avec seed.
3. `AdherentAssistanceVoyage` (documentée « profil sqlite uniquement ») : hors H2 ; à exclure de `spring.jpa` hors profil sqlite ou à documenter.

## 5. Réponses aux 4 clarifications (preuves littérales)

### a) H4 — « schema-oracle-h2.sql contient-il les tables MRH pré-pivot ? »

```
grep -iE "CREATE TABLE.*(MRH|ASSISTANCE)" backend/src/main/resources/schema-oracle-h2.sql
→ 267:CREATE TABLE DEVIS_ASSISTANCE_VOYAGE (
→ 309:CREATE TABLE CONTRATS_ASSISTANCE_VOYAGE (
```

**Résultat : H4 INFIRMÉ.** `schema-oracle-h2.sql` contient **les tables AV** (2) mais **aucune table MRH** (`DEVIS_MRH`, `contrats_mrh`, `mrh_garanties`, `TARIF_MRH`, `TAUXGAR_MRH` y sont **absentes** — V015 supprimé, jamais réintégré, cf Phase 7 de `DATABASE_AUDIT_V4.md`). Le schéma H2 n'est donc pas « pré-pivot MRH », il est **incomplet MRH** : le module MRH n'a **aucune DDL exécutable** aujourd'hui ni en H2 ni en legacy. Les 94 tests passent mais **n'atteignent jamais les tables MRH** (aucun test ne les charge) — la « fausse sécurité » du §7 du message d'audit ne s'applique pas en l'état, car les tests MRH sont en Mockito pur.

### b) Seeds orphelins → §3 ci-dessus.

### c) `data.sql` idempotente — pré-existant, non causé par les suppressions

Preuve : `data.sql:4-14` = 4 INSERT (SOCIETES → AGENCES → PROFILS → UTILISATEURS) avec `SEQ_*.NEXTVAL` + contraintes UNIQUE (`CODE='BAP'`, `LOGIN='admin'`, `MAIL='admin@bap.ma'`). **Statut : non idempotente mais pré-existant et inoffensif en H2 mem** (une exécution unique par contexte, `DB_CLOSE_DELAY=-1`). Devient **bloquant uniquement** si le seed est rejoué sur une base **fichier** (H2 file ou SQLite). Fix proposé (non appliqué) : `MERGE INTO` (supporté par H2 MODE=Oracle) — cf `DATABASE_REMEDIATION_V4.md` C4.

### d) `BANCASS_DB_PATH` + garde SQLite

```
grep -A 3 "BANCASS_DB_PATH" application.yml
→ url: "jdbc:sqlite:${BANCASS_DB_PATH:../database/bancassurance_v3.sqlite}"   # l. 78
```

- Le défaut est **RELATIF** (`../database/…`), résolu par le `user.dir` du fork Maven = `backend/` → cible `C:\bancass\BancassV4\database\bancassurance_v3.sqlite` **inexistante** → xerial crée une base vide silencieusement (règle « fichier vide créé en dérogation »).
- **La garde anti-base-vide n'existe PAS** : grep `@PostConstruct|ApplicationRunner|DataInitializer|afterPropertiesSet` dans `src/main/java` = **zéro occurrence** (phase 10, C-5 de `DATABASE_AUDIT_V4.md`). Bug silencieux confirmé. → C1/C2 de `DATABASE_REMEDIATION_V4.md`.

## 6. Statut des livrables et cohérence

- Les 4 premiers livrables (`DATABASE_ARCHITECTURE`, `DATABASE_AUDIT`, `DATABASE_CONFIGURATION`, `DATABASE_SCHEMA_MAPPING`) sont **inchangés** par ce livrable ; aucune contradiction.
- Ce livrable est **EN ATTENTE DE VALIDATION** (pas « VALIDÉ ») : l'exécution `mvn test` de confirmation chiffrée est en cours ; les anomalies P0 de mapping (JPA-1..3) sont documentées mais non corrigées (gel).
