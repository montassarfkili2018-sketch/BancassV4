# DATABASE_REMEDIATION_V4 — BancassV4

> Livrable 6/6 (2026-12-17). Statut : **EN ATTENTE DE VALIDATION** — **AUCUNE correction appliquée** (gel Legacy-First).
> Compatible avec les 4 interdictions permanentes et la règle « pas de nouvelles tables, pas de MAX+1, pas de coefficient inventé ».
> Référence croisée : anomalies JPA-1..9 / R-1..R-4 / A-2.4 / A-3.3 d'`DATABASE_AUDIT_V4.md` ; gaps G1–G6 de `DATABASE_SCHEMA_MAPPING_V4.md`.

## 1. Tableau des corrections (format attendu)

| # | Correction | Fichier | Sévérité | Bloque le refactor MRH ? | Effort | Priorité |
|---|---|---|---|---|---|---|
| C1 | Défaut absolu de `BANCASS_DB_PATH` (chemin V3 ou désactivation) + **garde SQLite anti-base-vide** (`SqliteProfileGuard` : existence du fichier + `SELECT COUNT(*) FROM sqlite_master WHERE type='table'` = 0 → `IllegalStateException` au démarrage) | `application.yml:78` + nouveau `config/SqliteProfileGuard.java` (profil `sqlite` uniquement) | 🟠 (bug silencieux 🔴) | Non | 10 min | **AVANT dégel** (fix de fiabilité, sans effet sur le schéma) |
| C2 | « Basculer le profil h2 vers `schema-legacy-h2.sql` » — **NON recommandé tel quel** : le schéma legacy est **MRH+AV seul** (24 tables) et ne couvre ni `SOCIETES`/`AGENCES`/`PROFILS`/`UTILISATEURS`/`PRODUITS`/`CLIENT`/référentiels ni les 16 séquences H2 → la bascule casserait 7 des 94 tests (tous ceux qui chargent ces tables). → **Forme correcte** : au dégel, **fusionner** les tables legacy manquantes (MRH/AV) dans le schéma H2 actif **via le DDL legacy validé DBA** (recette §10), pas par branchement du fichier orphelin seul | `application.yml` (h2) + DDL DBA-validated | 🔴 | ✅ **Oui** (post-dégel, avec le refactor) | 1 h + recette DBA | **APRÈS dégel** |
| C3 | Réintégration du DDL MRH (5 tables) — tranchement : Option A `schema-oracle-h2.sql` (statu quo pré-pivot, DDL V015) **vs** Option B DDL legacy (`PROPOSITION`/`ADHESION`/`DETAIL_MRH`/`GARANTIE_MRH`/`TARIF_MRH` 5 col. / `TAUXGAR_MRH` PK `CODE_GAR`) avec pivot des 5 entités | `db/migration/V015` (recouvrable) ou `schema-legacy-h2.sql` | 🔴 | ✅ **Oui** — c'est le cœur du refactor | 2–3 h | **APRÈS dégel** (Option B imposée par Legacy-First ; interdiction 8 → `tarif-mrh-test.sql` 184 lignes remplacé par grilles officielles) |
| C4 | `data.sql` idempotente (MERGE INTO — supporté H2 MODE=Oracle) + seed minimal `PRODUITS` (sinon toute souscription H2 échoue en FK) | `data.sql` | 🟠 | Non | 15 min | **AVANT dégel** (dette pré-existante, sans effet Legacy-First) |
| C5 | Seeds orphelins : `tarif-assist-test.sql` (9 l.) **branché** dans l'IT AV futur (règle R-02 : jamais en prod) ; `tarif-mrh-test.sql` (184 l.) **réécrit post-dégel** sur le DDL legacy + grilles officielles — pas de suppression (contenu utile de référence des 6 variantes) | `src/test/resources/data/*` | 🟡 | Non | 5 min (brancher) / 1 h (réécrire, post-dégel) | Post-dégel |
| C6 | README court dans `db/migration/` : V013 inerte + dupliqué (TARIF_ASSIST déjà dans `schema-oracle-h2.sql:342-357`) ; V014 inerte + dupliquée (colonnes déjà l. 269/311) ; V015 supprimé sans remplacement (C3) ; profil `test` cité par les commentaires **inexistant** | `db/migration/README.md` | 🟡 | Non | 10 min | **AVANT dégel** (documentation) |
| C7 | IT de mapping JPA `MrhJpaMappingH2IT` + `AvJpaMappingH2IT` (modèle `ClientJpaMappingH2IT`) pour les 5 entités MRH + 3 AV, **avec** `@Sql` branchant les seeds ; exclusions de l'`AdherentAssistanceVoyage` H2 documentée | `src/test/java/…` | 🟠 | Non (dépend C2/C3) | 2 h | **APRÈS C2/C3** (post-dégel) |

### Corrections transverses des anomalies JPA (à intégrer au refactor, NON hors périmètre Legacy-First)

| # | Anomalie (ref. `DATABASE_AUDIT_V4.md`) | Action | Timing |
|---|---|---|---|
| J-1 | JPA-1 `Encaissement.contratId` String vs NUMBER(19) ; JPA-2 `DocumentPiece` idem | Passage `Long`/`Number` aligné sur le type legacy **à vérifier à la recette §10** (le type legacy réel est la source) | Avec le refactor Legacy-First |
| J-2 | JPA-3 `Utilisateur.idUtilisateurs` Integer + `UserRepository<Utilisateur, Integer>` | Idem — type legacy `UTILISATEURS` à confirmer DBA | Avec le refactor |
| J-3 | JPA-4 `TauxgarMrh` PK `id` NUMBER IDENTITY vs legacy `CODE_GAR` VARCHAR + UK `(PACK_CODE, CODE_GARANTIE)` | **Rewrite de l'entité** : PK `CODE_GAR`, clé composite, séquence/PK legacy — C3 | Post-dégel |
| J-4 | JPA-5 IDENTITY sur `MrhGarantie`/`TauxgarMrh`/`AdherentAssistanceVoyage` | → `@SequenceGenerator` (interdiction MAX+1) | Post-dégel |
| J-5 | JPA-6 `Contrat` double mapping `NUMERO_POLICE` + `id` sans `nullable=false` | Fix mapping | Post-dégel |
| J-6 | R-1 N+1 (`UserRepository.searchScoped` sans entity graph `agence.societe` ; `ContratRepository` client LAZY) | `@EntityGraph` ajout | Post-dégel, basse priorité |
| J-7 | R-2 `MrhTarifService` formule inventée (interdiction 8) | **Rewrite 100 % legacy** sur les grilles officielles (SQL 1/2 + expdp/impdp) — **le plus bloquant pour le MRH** | Post-dégel, avant validation MRH |

## 2. Séquencement par rapport au gel

```
MAINTENANT (gel intact, 0 code touché) :
  ├── rien à appliquer sur les schémas / entités / services
  └── le commit docs-only (5 mappings + mail DBA + BLOCKED + schema-legacy-h2.sql
      + PROMPT_REFACTOR_MRH + les 6 DATABASE_*_V4.md) est la seule action du repo

AVANT DÉGEL (fiabilité locale, sans effet Legacy-First) :
  C1 (BANCASS_DB_PATH + garde) → C4 (data.sql idempotente) → C6 (README migrations)

DÉGEL (recette DBA §10 + SQL 1/2 reçus) :
  C3 (DDL MRH legacy + pivot entités, avec J-1..J-5) → C2 (fusion DDL legacy dans le
  schéma h2 actif, validé DBA) → C5 (réécriture seed MRH sur grilles officielles)
  → J-7 (MrhTarifService sur formule legacy) → C7 (IT mapping MRH/AV)
  → bascule JDBC string (migration finale = string JDBC seulement, règle Legacy-First)
```

**Règle du plan** : les corrections 🔴 « bloque le refactor » (C2, C3, J-*) n'ont **aucun prérequis de dégel** exécuté ici ; elles sont documentées pour être appliquées **uniquement après** : (1) script expdp/impdp du DBA (§10), (2) `SELECT DISTINCT pack1..pack5 FROM TAUXGAR_MRH`, (3) `SELECT pack_code, COUNT(*) FROM TAUXGAR_MRH GROUP BY pack_code`, (4) confirmation existence `ADR_RISQUE`, (5) confirmation existence `pack_code`, (6) confirmation `TYPE_ABONNEMENT` AV vs AVJ.

## 3. Ce qui est explicitement EXCLU de ce plan (interdictions)

- ❌ Modification de `ProduitContratService` (interdiction 1).
- ❌ Suppression des contrôleurs `@Deprecated` `AssistanceVoyageProductV1Controller` / `MrhV1Controller` (interdiction 2) — leurs tests (8 + 4 + 20 = 32/94) continuent de passer sur l'API pré-pivot ; la suppression n'a lieu qu'au lot de nettoyage dédié, post-refactor.
- ❌ Tout changement frontend Angular 19 (interdiction 3).
- ❌ Tout sur V3 Node (interdiction 4).
- ❌ Chargement prod de `TARIF_MRH`/`TARIF_ASSIST` (interdiction 5) — C5 branche les seeds **test** uniquement.
- ❌ `getNumeroQuit` en AV (interdiction 7).
- ❌ Coefficient inventé — `tarif-mrh-test.sql` restera **non officiel** par design ; les grilles officielles viendront de la recette Oracle (interdiction 8).
- ⚠️ `oracle/002_readonly_source_inventory.sql` (crée 3 tables) : **gelé** tant que le DBA ne l'a pas tranché (A-2.4) — en tension avec la règle « pas de nouvelles tables ».
- ⚠️ Branchement seul de `schema-legacy-h2.sql` : **interdit** (collisions `UTILISATEURS`/`TARIF_ASSIST`/`TAUXGAR_MRH` avec `schema-oracle-h2.sql`) — la forme correcte est C2 (fusion sur DDL validé DBA).

## 4. Confirmation du gel

Aucun fichier source n'a été modifié par cet audit ni ce plan (0 écriture dans `src/`, `database/oracle/`, `application.yml`). Les 6 livrables `database/` sont documentaires uniquement. Le gel Legacy-First est **respecté et intact** : modules conformes = **AUCUN**, attente DBA = **ACTIVE**.

## 5. Statut

**EN ATTENTE DE VALIDATION** — en cohérence avec `DATABASE_TESTS_V4.md` §6. Critère de validité : les 6 prérequis DBA reçus → le séquençant §2 devient exécutable, tag `v4.2.0-mrh-legacy-first` réservé post-dégel.
