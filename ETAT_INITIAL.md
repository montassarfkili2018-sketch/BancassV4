# ÉTAT INITIAL — BancassV4 (16/12/2026)

État constaté de la copie initiale, sans aucune modification du code métier
depuis BancassV3 (hors configuration : proxy, profil par défaut, exclusion
d'artefacts — détails au §5).

## 1. Frontend

- Angular **^19.1.0**, TypeScript **^5.7.2**, `npm ci` reproductible (lock copié).
- **Compilation `ng build` : VERT** (bundle complet, budget initial < 500 kB).
- Routes 100 % lazy (`loadComponent`), gardes `authGuard` + `permissionGuard`,
  intercepteur JWT (Bearer + refresh 401 + retry + mémorisation URL visée).
- Parcours AV 3 pages routées : `/assistance-voyage/client|devis|tarif`
  (`av-client`, `av-devis`, `av-tarif`), conservation inter-étapes et F5 via
  `AvParcoursService` (`sessionStorage`, clé `av_parcours`).
- **Ancienne génération AV** (`assistance-voyage.component.ts` +
  `assistance-voyage-devis/contrat.component.*`) : non référencée par aucune
  route ni template (preuve : recherche exhaustive), **exclue** de V4.

## 2. Backend

- Spring Boot **3.4.2**, Java **17**, Maven ; **`mvn compile` : EXIT 0**.
- **`mvn test` : 4/4 verts** (OracleH2IntegrationTest 1, EncaissementsServiceTest 3).
- Profils : `oracle` (par défaut, `ddl-auto: validate`), `h2` (dev local),
  `sqlite` (hérité de V3, classes AVJ-01 — inutilisable sous oracle, voir §4).
- Sécurité : JWT HMAC-SHA256 (JJWT 0.12.6, TTL 12 h), claims
  `uid/profil/agenceId/permissions[]`, `@EnableMethodSecurity`, stateless.

## 3. Oracle

- Configuration par variables d'environnement uniquement (§CONFIGURATION.md) ;
  **aucun secret copié**, aucun mot de passe dans le dépôt.
- `schema-oracle-h2.sql` = schéma de référence générique (SOCIETES, AGENCES,
  CLIENTS, DEVIS, CONTRATS, ENCAISSEMENTS, QUITTANCES, DOCUMENTS, …) :
  **aucune table AV dédiée** ; AV = lignes DEVIS/CONTRATS `PRODUIT_CODE='ASSISTANCE_VOYAGE'`.
- **Non vérifié : le schéma de la base Oracle réelle** (aucune connexion
  tentée). `ddl-auto: validate` échouera au démarrage si le schéma réel
  diffère de la référence.

## 4. Parcours AV — état réel (ne pas déclarer fonctionnel sur la seule présence de code)

| Étape | État |
|---|---|
| Recherche / sélection client | **OK frontend** ; `/api/v1/clients` existe en Node, **pas de contrôleur `/api/v1/clients` en Spring** → à rebrancher sur `/api/clients` (Spring) |
| Création devis AV (saisie) | **OK frontend** ; écriture Spring = `/api/produits/assistance-voyage/devis` (contrat différent du `POST /api/v1/assistance-voyage/devis` appelé par le service frontend → **à adapter**) |
| Tarif AV officiel | **NON opérationnel** : aucune grille officielle dans le dépôt ; le service Spring prend la prime fournie par le client + 14 % taxe et 50,00 frais codés en dur (`ProduitContratService`) — **ce n'est pas un tarif officiel AV** (jamais inventé ici) |
| Sauvegarde / consultation devis-contrat | Lecture v1 (4 GET) existe **uniquement en profil sqlite** (`@Profile("sqlite")`), donc inactive sous oracle ; le contrôleur générique Spring ne couvre que 1 GET paginé 0-based de forme `PageResponse`, incompatible avec le contrat bare-object 1-based du frontend |
| Authentification Angular→Spring | **Non établie** : le frontend appelle `/api/v1/auth/*` (login, me, refresh, bootstrap-admin, register, unlock, profile, password-change, forgot-password) ; Spring n'expose que `/api/auth/login|me|refresh|bootstrap-status`, avec une forme `/me` différente (DTO direct vs `{user}`). Les endpoints register/unlock/profile/password-change n'ont **aucune implémentation Spring**. Les jetons Node sont invalides côté Spring (re-login requis) |
| Écrans register/unlock/profile/password-change | **Non fonctionnels sous Spring** (signalés, non masqués) |

**Conclusion AV** : le parcours de consultation et de saisie est préservé côté
frontend ; la fonctionnalité de bout en bout AV sous profil oracle n'est **pas
validée** tant que (a) le contrat d'API frontend↔Spring AV n'est pas aligné,
(b) l'alignement auth n'est pas fait, et (c) une grille tarifaire officielle
AV n'est pas fournie. Aucun de ces trois points n'est résolu par la copie.

## 5. Adaptations de configuration appliquées dans V4 (déclarées)

1. `frontend/proxy.conf.json` : `/api` → `http://localhost:8080` (Spring), au lieu de `:3000` (Node).
2. `backend/.../application.yml` : profil actif par défaut `${SPRING_PROFILES_ACTIVE:oracle}` au lieu de `h2`.
3. Exclusion du test `AssistanceVoyageV1SqliteIT` (dépend d'une copie SQLite hors périmètre V4 ; le périmètre est Oracle/h2).
4. Exclusion de l'ancienne génération AV morte (preuve §1).
5. Ajout de `shared/` (types TS référencés par le mapping `@shared/*`) et de `configuration/nginx.conf`.

## 6. Exclusions volontaires de BancassV3

`backend/` Node (interdit par la mission), `webapp/` JSF legacy, prototype
React (`src/` racine + vite), `database/*.sqlite` + migrations numérotées
SQLite (001–037, dont 023 AV), `.git`, `node_modules/`, `dist/`, `.angular/`,
`target/`, ZIP, journaux, `sepa_exports/`, documentation et rapports anciens,
`.env` et secrets.

## 7. Non validé / problèmes ouverts

- Schéma Oracle réel non vérifié (§3) ; démarrage `oracle` = à tester avec vos variables.
- Contrats AV frontend↔Spring divergents (§4) ; alignement à planifier.
- Auth : endpoints manquants côté Spring (§4) ; alignement à planifier.
- Pas de dépôt Git initialisé dans V4 (conforme à la mission, en attente de votre accord).
- **BancassV3 n'a subi aucune modification pendant cette mission** (lecture seule ;
  les éditions de cette copie n'ont concerné que `C:\bancass\BancassV4`).
