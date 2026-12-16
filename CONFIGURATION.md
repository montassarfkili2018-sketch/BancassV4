# CONFIGURATION — BancassV4

## Backend Spring (port 8080)

Profil actif par défaut : **oracle** (surchargeable via `SPRING_PROFILES_ACTIVE`).

| Variable | Défaut | Usage |
|---|---|---|
| `ORACLE_HOST` | `localhost` | Hôte de la base Oracle |
| `ORACLE_PORT` | `1521` | Port |
| `ORACLE_SERVICE` | `XEPDB1` | Service (nom PDB) |
| `ORACLE_USER` | `BANCASSURANCE_V3` | Utilisateur de la base |
| `ORACLE_PASSWORD` | *(vide)* | Mot de passe — **obligatoire**, jamais stocké dans le dépôt |
| `JWT_SECRET` | *placeholder* | Clé HMAC JWT — **remplacer impérativement** en production (≥ 256 bits) |
| `SPRING_PROFILES_ACTIVE` | `oracle` | `h2` = base en mémoire Oracle-mode (dev/local) |

URL Oracle : `jdbc:oracle:thin:@//${ORACLE_HOST}:${ORACLE_PORT}/${ORACLE_SERVICE}`
Le profil oracle utilise `ddl-auto: validate` : Hibernate **ne crée ni ne modifie**
de table, il se contente de vérifier le schéma. Le DDL de référence est
`database/schema-oracle-h2.sql` (tables génériques ; AV modélisé dans DEVIS/CONTRATS
avec `PRODUIT_CODE='ASSISTANCE_VOYAGE'`).

CORS : origines autorisées `http://localhost:4200` et `http://localhost:4201`.

## Frontend Angular (port 4200)

- `ng serve` active `proxy.conf.json` : `/api` → `http://localhost:8080` (Spring).
- En production, `configuration/nginx.conf` fait le même aiguillage.

## Règles de sécurité

- Aucun secret (mot de passe, clé JWT, token) n'est stocké dans les fichiers du projet.
- Aucune donnée Oracle n'est exportée ; les tests de non-régression s'appuient
  sur le profil h2 ou sur des données de test dédiées — **jamais de test
  destructif sur une base Oracle réelle**.
