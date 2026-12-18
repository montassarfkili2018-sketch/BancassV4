# DATABASE_ARCHITECTURE_V4 — BancassV4

> Livrable 1/6 de l'audit base de données (2026-12-17). LECTURE SEULE — aucun fichier source modifié.
> Périmètre : `C:\bancass\BancassV4\backend` (Spring Boot 3.4.2, Java 17).

## 1. Vue d'ensemble

BancassV4 pointe sur **une base Oracle legacy existante** (décision Legacy-First, 2026-12-17).
Trois moteurs de base de données sont câblés, un seul est opérationnel chez le développeur :

| Moteur | Rôle | État local (vérifié 2026-12-17) |
|---|---|---|
| Oracle XE (ojdbc11) | Cible finale, tables legacy | 🔴 **Inaccessible** : port 1521 fermé, aucune variable `ORACLE_*` ni `SPRING_PROFILES_ACTIVE` définie, le profil par défaut est `oracle` → le backend ne démarre pas tel quel |
| H2 (mem, MODE=Oracle) | Dev/test, fidèle au DDL legacy | 🟢 Fonctionnel via profil `h2` (`schema-oracle-h2.sql` + `data.sql`) |
| SQLite (xerial 3.46.1.3 + dialect communautaire) | « Base V3 existante » | 🔴 **Piège silencieux** : fichier par défaut inexistant (voir §4) |

## 2. Profils Spring (`application.yml`)

| Profil | `ddl-auto` | Init SQL | JDBC |
|---|---|---|---|
| `oracle` (dÉFAUT) | `validate` | aucun | `jdbc:oracle:thin:@localhost:1521:XEPDB1` (surchargeable `ORACLE_*`) |
| `h2` | `none` | `sql.init.mode=always` → `schema-oracle-h2.sql` puis `data.sql` | `jdbc:h2:mem:bancassurance;MODE=Oracle;DB_CLOSE_DELAY=-1` |
| `sqlite` | `none` | `sql.init.mode=never` | `jdbc:sqlite:${BANCASS_DB_PATH:../database/bancassurance_v3.sqlite}` |

**Aucun Flyway ni Liquibase** dans `pom.xml`. Le dossier `db/migration/` (V013 seul, V014/V015 supprimés du working tree) est **inert** — aucun outil ne l'exécute.

## 3. Règles d'architecture Legacy-First (gel en vigueur)

- NE PAS créer de nouvelles tables (`DEVIS_MRH`, `CONTRATS_MRH`, `TARIF_MRH`, `TAUXGAR_MRH`, `DEVIS_AVJ`…).
- Utiliser les **séquences Oracle** (`ID_PROPOSITION`, `ID_ADHESION`, `ID_GAR`…) — pas de MAX+1.
- Mêmes noms de colonnes legacy (`ID_PROPOSITION`, `NPROPOSITION`, `MT_PRIME`…).
- Pas de `legacy_numero`, pas de V013–V016.
- Migration finale = **changer la string JDBC seulement** (pas d'ETL).
- **MODULES CONFORMES : AUCUN.** MRH (1d573af2), AV (34/34), AVJ (rollback f43f13d5) à refactorer dès le dégel DBA.
- 8 interdictions permanentes (notamment : ne pas charger TARIF_MRH/TARIF_ASSIST en production, pas de coefficient inventé, SELECT seul en prod).

## 4. SQLite — comportement critique (vérifié terrain)

- `C:\bancass\BancassV4\database\bancassurance_v3.sqlite` : **n'existe pas** (`database/` ne contient que `data.sql`, `schema-oracle-h2.sql`, `oracle/`).
- `mvn spring-boot:run` fork une JVM avec `user.dir = C:\bancass\BancassV4\backend\` (pom unique, pas de parent) → le défaut `../database/…` résout à `C:\bancass\BancassV4\database\bancassurance_v3.sqlite`.
- Driver xerial par défaut : `SQLITE_OPEN_READWRITE|CREATE` → **crée un fichier vide silencieusement** ; avec `ddl-auto: none` + `sql.init: never`, aucune table → toutes les requêtes JPA échouent (`no such table`).
- La base SQLite réelle existe en V3 : `C:\bancass\BancassV3\database\bancassurance_v3.sqlite` (680 000 octets) — mais son schéma est **V3**, non compatible avec le mapping JPA V4. **Aucune base SQLite valide pour V4 n'existe aujourd'hui.**
- Le commentaire d'intention dans `application.yml` (l. 68-71) pointe vers le chemin absolu V3 ; la valeur par défaut produit autre chose (voir DATABASE_REMEDIATION_V4.md, C1/C2).

## 5. État du DDL

| Script | Contenu | Statut |
|---|---|---|
| `schema-oracle-h2.sql` | 18 tables core + AV (2) + `TARIF_ASSIST` ; 16 séquences | Exécuté (profil h2). **6 tables des entités y sont ABSENTES** (MRH ×5, `adherents_assistance_voyage`) |
| `data.sql` | Seeds SOCIETES/AGENCES/PROFILS/UTILISATEURS (admin BCrypt de « password ») ; **pas de PRODUITS ni de TARIF_*** | Exécuté (profil h2). Non idempotent (séquences + UNIQUE) |
| `schema-legacy-h2.sql` | 24 tables legacy H2-validé (24/24) | **Orphelin** : non référencé par `application.yml` ni par aucun test. Livrable de recette DBA (§10) |
| `db/migration/V013` | `TARIF_ASSIST` (dupliqué dans schema-oracle-h2.sql) | Inert |
| `database/oracle/001…003_*.sql` | Recette Oracle (SELECT user_tables / création EXTERNAL_CONNECTORS / reconciliation) | Pour le DBA. ⚠️ 002 **crée des tables** → en tension avec la règle « pas de nouvelles tables », à faire valider par le DBA |

## 6. Chaîne d'authentification (résumé)

`POST /api/v1/auth/login` → `AuthV1Controller` → `AuthController` → `UserRepository.findByLoginIgnoreCase` (dérivée, `@EntityGraph`) → `BCryptPasswordEncoder(12)` (bean) → `JwtService` (HS256).
Pas de `UserDetailsService` métier, pas d'utilisateur in-memory ; le repository JPA est la seule source de vérité.
401 = utilisateur introuvable (l. 59-60) **ou** hash non conforme (l. 66-68) ; compte désactivé/bloqué = 403 (l. 62-64).
