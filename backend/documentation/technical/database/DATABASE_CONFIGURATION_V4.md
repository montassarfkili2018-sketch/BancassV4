# DATABASE_CONFIGURATION_V4 — BancassV4

> Livrable 3/6 (2026-12-17). État des lieux + configuration cible. LECTURE SEULE — rien n'est appliqué.

## 1. Configuration actuelle (`backend/src/main/resources/application.yml`)

### 1.1 Profils

| Profil | `ddl-auto` | SQL init | JDBC (défaut) |
|---|---|---|---|
| `oracle` (**défaut**, l. 12) | `validate` | aucun | `jdbc:oracle:thin:@${ORACLE_HOST:localhost}:${ORACLE_PORT:1521}/${ORACLE_DB:XEPDB1}` (utilisateur `ORACLE_USER`/`ORACLE_PASSWORD`) |
| `h2` | `none` | `always` → `schema-oracle-h2.sql` + `data.sql` | `jdbc:h2:mem:bancassurance;MODE=Oracle;DB_CLOSE_DELAY=-1` |
| `sqlite` | `none` | `never` | `jdbc:sqlite:${BANCASS_DB_PATH:../database/bancassurance_v3.sqlite}` (Hikari `max-pool-size: 1`) |

- `hibernate-community-dialects` fournit le `SQLiteDialect` ; H2/Oracle utilisent les dialects natifs.
- H2 : `h2-console` exposé (profil h2), `spring.sql.init.mode=always` (l. 46-50).

### 1.2 Jeton

- `bancassurance.jwt.secret` = `${JWT_SECRET:change-me-in-production-min-256-bits-secret-key}` (l. 23) → défaut **47 octets = 376 bits ≥ 256 bits** : démarrage OK (JJWT HS256 via `Keys.hmacShaKeyFor`, `JwtService.java:24`), mais littéral prévisible.

### 1.3 Sécurité Spring (`SecurityConfiguration`)

- `PasswordEncoder` = bean `BCryptPasswordEncoder(12)` (l. 89-92).
- STATELESS, CSRF off ; `permitAll` : `/api/auth/login`, `/api/auth/bootstrap-status`, `/api/v1/auth/login`, `/api/v1/auth/bootstrap-status`, `/actuator/health`, `/h2-console/**` (profil h2) ; `anyRequest().authenticated()` + 401 entry point.

## 2. Variables d'environnement — état local (vérifié 2026-12-17) et cible

| Variable | État local | Cible dev | Cible prod |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | non définie → **défaut `oracle`** 🔴 (Oracle absent) | `h2` | `oracle` |
| `ORACLE_HOST` / `ORACLE_PORT` / `ORACLE_DB` / `ORACLE_USER` / `ORACLE_PASSWORD` | non définies | n/a | variables réelles (jamais de valeur en dur dans le repo) |
| `JWT_SECRET` | non définie → défaut du code 🟠 | aléatoire ≥ 32 octets (ou accepter le défaut dev, documenté) | **obligatoire**, aléatoire ≥ 32 octets, hors repo/.env commité |
| `BANCASS_DB_PATH` | non définie → défaut relatif cassé 🔴 (voir §3) | chemin absolu de la base **valide** (cf C1) ou désactiver le profil | n/a (profil prod = oracle) |

Règle de protection : `JWT_SECRET` ≥ 256 bits, jamais la valeur par défaut en production. Prod = **SELECT seul**, jamais UPDATE/DELETE.

## 3. Le défaut SQLite — détail de la casse

- Résolution réelle : `mvn spring-boot:run` depuis `backend/` → fork JVM avec `user.dir = C:\bancass\BancassV4\backend` → défaut `../database/bancassurance_v3.sqlite` = `C:\bancass\BancassV4\database\bancassurance_v3.sqlite` → **fichier inexistant**.
- xerial ouvre en `CREATE|READWRITE` → fichier vide créé silencieusement.
- `ddl-auto: none` + `sql.init.mode: never` → aucune table n'est créée.
- Conséquence : **aucune exception au démarrage** ; chaque requête JPA échoue ensuite (`no such table`). C'est exactement le piège que la règle interdit (« fichier vide créé en dérogation »).
- Dérive d'intention : le commentaire `application.yml` l. 68-71 pointe vers `C:/Bancass/BancassV3/database/bancassurance_v3.sqlite` (V3) ; la valeur par défaut ne produit pas cela.

## 4. Configuration cible (après corrections C1–C2, DATABASE_REMEDIATION_V4.md)

1. `application.yml:78` : défaut absolu aligné sur l'intention — `C:/Bancass/BancassV3/database/bancassurance_v3.sqlite` (surchargeable par `BANCASS_DB_PATH`), **ou** défaut désactivé (valeur vide + échec dur) si le profil sqlite n'est plus considéré légitime.
2. Garde de démarrage `SqliteProfileGuard` (nouveau bean, profil `sqlite` uniquement) : existence du fichier + `SELECT COUNT(*) FROM sqlite_master WHERE type='table'` ; si 0 → `IllegalStateException` au démarrage.
3. Dev local recommandé : `SPRING_PROFILES_ACTIVE=h2` (profil fiable, base mem re-créée par contexte).
4. Prod : `SPRING_PROFILES_ACTIVE=oracle` + variables `ORACLE_*` + `JWT_SECRET` aléatoire ; `ddl-auto: validate` **dès lors que le pivot Legacy-First est terminé** (aujourd'hui il casserait, cf DATABASE_AUDIT_V4.md A-2.3).

## 5. Incompatibilité à ne PAS corriger maintenant (gel Legacy-First)

- `schema-legacy-h2.sql` **n'est pas à brancher** : collision de définitions avec `schema-oracle-h2.sql` (`UTILISATEURS`, `TARIF_ASSIST`, `TAUXGAR_MRH` : séquences vs IDENTITY, PK `CODE_GAR` VARCHAR vs `id` NUMBER, `SOCIETE` PK `COD_SOCIET` VARCHAR vs `SOCIETES` PK numérique). Il n'est référencé nulle part aujourd'hui — c'est volontaire, il attend le dégel DBA §10.
- Aucune nouvelle table, aucune migration V01x, pas de `legacy_numero`, pas de coefficient inventé.
