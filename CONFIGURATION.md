# CONFIGURATION — BancassV4

## Profils Spring (ordre recommandé)

| Profil | Base | Usage | Commande |
|---|---|---|---|
| **`h2`** | H2 mémoire MODE=Oracle | **Dev / local / tests** (défaut) | `mvn spring-boot:run` |
| `test` | H2 + grilles isolées | CI (`mvn test`) | `mvn clean test` |
| `oracle` | Oracle 19c/21c | **Production** (plus tard) | `SPRING_PROFILES_ACTIVE=oracle mvn spring-boot:run` |
| `sqlite` | SQLite V3 | Compatibilité V3 (legacy, optionnel) | `SPRING_PROFILES_ACTIVE=sqlite mvn ...` |

**Défaut recommandé : `h2`** (surchargeable via `SPRING_PROFILES_ACTIVE`).

## Backend Spring (port 8080)

### Variables H2 (dev/test)
Rien à configurer. Base en mémoire, schémas chargés automatiquement.

### Variables Oracle (production — plus tard)

| Variable | Défaut | Usage |
|---|---|---|
| `ORACLE_HOST` | `localhost` | Hôte de la base Oracle |
| `ORACLE_PORT` | `1521` | Port |
| `ORACLE_SERVICE` | `XEPDB1` | Service (nom PDB) |
| `ORACLE_USER` | `BANCASSURANCE_V3` | Utilisateur de la base |
| `ORACLE_PASSWORD` | **aucun défaut** | Mot de passe — **obligatoire**, jamais stocké dans le dépôt |

URL Oracle : `jdbc:oracle:thin:@//${ORACLE_HOST}:${ORACLE_PORT}/${ORACLE_SERVICE}`
Le profil oracle utilise `ddl-auto: validate` : Hibernate **ne crée ni ne modifie** de table, il se contente de vérifier le schéma.

### Variables JWT (toutes bases)

| Variable | Défaut | Usage |
|---|---|---|
| `JWT_SECRET` | **aucun défaut** | Clé HMAC JWT (≥ 256 bits). **Aucun défaut dans le code (fail-fast).** |

Génération :
```bash
# Windows PowerShell
$env:JWT_SECRET = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Max 256 }))
```

## Schémas H2 (2 fichiers chargés ensemble)

- `database/schema-oracle-h2.sql` : tables génériques (PRODUIT, POLICE, CLIENT, UTILISATEURS, PROFIL, AGENCE, SOCIETE, CONVENTION, TYPE_ABONNEMENT, DUREE, PACK)
- `database/schema-legacy-h2.sql` : tables legacy (PROPOSITION, ADHESION, ASSURE, DETAIL_MRH, GARANTIE_MRH, TAUXGAR_MRH, TARIF_MRH, DETAIL_AVJ, GARANTIE_AVJ, PARAM_GARANTIE_AVJ, DETAILS_EV_GARANTIE_AVJ, TARIF_ASSIST, etc.)

Chargés par `spring.sql.init.schema-locations` (ordre : générique → legacy).

## Stratégie Legacy-First

V4 ne crée aucune nouvelle table. Les entités JPA pointent directement sur les tables Oracle legacy (`PROPOSITION`, `ADHESION`, etc.). La migration finale se fait par simple changement de la string JDBC.

## Profil `test` (CI + tests unitaires)

- **Base** : H2 en mémoire (`MODE=Oracle`)
- **Schéma** : `schema-oracle-h2.sql` + `schema-legacy-h2.sql`
- **Data** : `data.sql` + `tarif-*-test.sql` (seeds isolés, `@ActiveProfiles("test")`)
- **Déclenchement** : `mvn clean test` (138/138 tests verts)

## Profil `sqlite` (legacy V3 — optionnel)

⚠️ **Ce profil n'est PAS dans le scope Legacy-First.** Il permet de se connecter à la base V3 (`C:/Bancass/BancassV3/database/bancassurance_v3.sqlite`) pour des tests de compatibilité ponctuels.
Variable : `BANCASS_DB_PATH`.

CORS : origines autorisées `http://localhost:4200` et `http://localhost:4201`.

## Frontend Angular (port 4200)

- `ng serve` active `proxy.conf.json` : `/api` → `http://localhost:8080` (Spring).
- En production, `configuration/nginx.conf` fait le même aiguillage.

## Règles de sécurité

- Aucun secret (mot de passe, clé JWT, token) n'est stocké dans les fichiers du projet.
- `JWT_SECRET` obligatoire (fail-fast).
- Aucune donnée Oracle n'est exportée ; les tests de non-régression s'appuient sur le profil h2 ou sur des données de test dédiées — **jamais de test destructif sur une base Oracle réelle**.

