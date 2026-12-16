# BANCASSV4 — LOT 00 : AUDIT ET VALIDATION DU SOCLE TECHNIQUE

**Date** : 2026-12-16
**Périmètre** : `C:\bancass\BancassV4` (frontend Angular + backend Spring Boot + scripts base).
**Règle du lot** : mission en lecture seule — aucun code modifié. Les anomalies sont documentées ; les corrections relèvent d'un lot séparé après validation de ce rapport.
**Conclusion de l'audit** : **SOCLE VALIDÉ SOUS RÉSERVES** (détail en §9).

---

## 1. Architecture réelle constatée

| Couche | Technologie | Observations |
|---|---|---|
| Frontend | Angular 19.1, TypeScript 5.7.2, RxJS 7.8 | Build `@angular-devkit/build-angular:application` ; toutes les routes en lazy `loadComponent` (50 chunks) |
| Backend | Spring Boot 3.4.2, Java 17 (exécuté sous Java 21), Maven | Package `com.bancassurance.v3` (nom interne conservé depuis V3), 73 classes src (16 entités, 14 repositories, 6 services, 14 contrôleurs, 7 DTO, 2 tests) |
| ORM | Hibernate 6.6.5 / Spring Data JPA | `ddl-auto: validate` (oracle), `none` (h2 + sqlite) |
| Bases | Oracle (ojdbc11, profil par défaut) ; H2 2.3.232 MODE=Oracle (profil test) ; SQLite (profil `sqlite`, lecture AV V1 uniquement) | Identifiants uniquement par variables d'environnement (`ORACLE_HOST/PORT/SERVICE/USER/PASSWORD`, défauts vides ou localhost) |
| Sécurité | JJWT 0.12.6 (HMAC-SHA), Spring Security stateless, `@EnableMethodSecurity`, BCrypt | Secret JWT = variable `JWT_SECRET` avec valeur par défaut de développement ; CORS limité à `localhost:4200/4201` |
| API REST | Contrôleurs génériques sous `/api/*` (contrats, clients, encaissements, référentiels, auth, dashboard…) | Un seul contrôleurs sous `/api/v1/*` : `AssistanceVoyageV1Controller` (profil `sqlite`, 4 GET lecture) |
| Documentation base | `database/schema-oracle-h2.sql` (261 lignes, doublon dans `backend/src/main/resources`), `database/data.sql` (14 lignes), `database/oracle/001..003.sql` | Les scripts `database/*` ne sont JAMAIS exécutés par Spring en production (pas de `sql.init` sous le profil oracle) ; seul H2 charge le schéma+seed au démarrage |

### Contrats frontend ↔ backend (point central de l'audit)

- Le frontend appelle **exclusivement** `/api/v1/...` (proxy `ng` : `/api` → `http://localhost:8080`).
- Le backend Spring expose les routes métier sous **`/api/...`** (ex. `/api/clients`, `/api/contrats/recherche`, `/api/produits/assistance-voyage`, `/api/auth/...`).
- **Conséquence** : sauf pour les 4 GET `AssistanceVoyageV1Controller` (profil `sqlite` uniquement), **aucun endpoint Spring ne répond à un appel frontend `/api/v1/*` en profil `oracle` ou `h2`** → 404. C'est la réserve R-02 (§7).

---

## 2. Résultat Mission 1 — Audit Angular (compilation réelle)

**Commande exécutée** : `npx ng build` dans `frontend/` — **EXIT 0**, 4,651 s.

- **0 erreur, 0 avertissement** de compilation.
- Budget : initial **353,33 kB** (< budget warning 500 kB, transfer 99,19 kB) ; 50 chunks lazy dont `av-client` 22,36 kB, `av-devis` 28,23 kB, `av-tarif` 26,31 kB.
- Sortie : `frontend/dist/frontend`.
- Routes : 100 % lazy ; garde `authGuard` + `permissionGuard` ; intercepteurs HTTP + gestion d'erreurs centralisée (`getApiErrorMessage`).
- Parcours AV : 3 pages `/assistance-voyage/{client,devis,tarif}`, état de parcours conservé en `sessionStorage` (clé `av_parcours`, survit à F5, aucune valeur fictive injectée).
- Observations frontend (non bloquantes, documentées) :
  - `av-client` : la recherche client n'appelle **aucun API** (message local « service de recherche non branché ») ; `typeVoies` contient un placeholder durci `{code:"test",libelle:"test"}` (référentiels backend absents).
  - `av-devis` : liste `polices` vide (référentiel absent) ; `onTarifier` gère le 501 / prime absente avec le contrat explicite « grille officielle en attente (Réserve R2), aucune prime simulée ».
  - `av-tarif` : `saveContrat`, `encaissement`, `imprimerDevis`, `imprimerNotice` pointent vers des endpoints **absents du backend** ; les erreurs HTTP sont surfacées, jamais remplacées par un faux succès. L'encaissement est réservé à la société `002707PPM000` (contrainte métier frontend).
  - Auth : `/me` attendu au shape `{ user: ... }` alors que Spring renvoie le DTO directement ; routes auth `register/unlock*/profile/password-change/forgot-password` appelées par le frontend mais **absentes du backend**.

---

## 3. Résultat Mission 2 — Audit Spring (tests Maven réels)

**Commande exécutée** : `mvn -q test` (profil `h2`) — **EXIT 0**.

| Test | Classe | Résultat réel |
|---|---|---|
| 1 | `OracleH2IntegrationTest` (IT, profil h2, contexte Spring complet) | 1/1 OK — vérifie que `/api/contrats/recherche` et `/api/admin/utilisateurs` renvoient 403 sans authentification |
| 3 | `EncaissementsServiceTest` (unitaire, mocks) | 3/3 OK — logique d'encaissement (quittance, idempotence) |
| **Total** | | **4/4 verts, 0 échec, 0 erreur, 0 skip** |

Avertissements non fatals observés dans le log de test (ne PAS corriger dans ce lot) : `HHH90000025` (dialecte H2 explicite), avertissements byte-buddy/Mockito self-attach (Java 21), « generated security password … development use only » (conteneur de test).

Constat structurel :
- `pom.xml` : Spring Boot 3.4.2 parent, Java 17, drivers runtime `ojdbc11` + `H2` + `sqlite-jdbc 3.46.1.3` ; surefire inclut explicitement `**/*IT.java`.
- Architecture : contrôleurs fins + services + repositories ; `GlobalExceptionHandler` normalise les erreurs (`ApiErrorResponse`, pas de fuite de stacktrace, 400/403/404/409/500).
- `ProduitContratService.creerDevis` : prime **fournie par le client** (`primeNette`), taxes hardcodées (14 % AV, 5 % AVJ/université), frais hardcodés (50,00 AV ; 120,00 MRH/Incendie ; 80,00 défaut), échelle 3 HALF_UP ; numéros `DEV-`/`POL-` = préfixe produit + UUID(6). **Aucune grille tarifaire officielle dans le dépôt.**

---

## 4. Résultat Mission 3 — Audit Oracle (configuration, sans contact DB)

**Aucun mot de passe ni secret n'a été affiché ni écrit dans ce rapport. Aucune modification de la base réelle n'a été effectuée.**

| Élément | Constat |
|---|---|
| Driver | `oracle-database (ojdbc11)` runtime — compatible Oracle 19c/21c/23ai |
| URL JDBC | `jdbc:oracle:thin:@//${ORACLE_HOST:localhost}:${ORACLE_PORT:1521}/${ORACLE_SERVICE:XEPDB1}` |
| Identifiants | `${ORACLE_USER:BANCASSURANCE_V3}` / `${ORACLE_PASSWORD:}` (vide par défaut, uniquement via environnement) — aucun secret dans les fichiers du dépôt |
| Pool | Hikari par défaut sous le profil oracle (seul le profil sqlite restreint le pool à max 1) |
| DDL | `ddl-auto: validate` — Spring **vérifie** le mapping JPA contre la vraie base, ne crée rien |
| Génération d'IDs | Séquences `SEQ_*` (`DEFAULT SEQ_X.NEXTVAL`), allocationSize 1 ; `@GeneratedValue(SEQUENCE)` sur les entités génériques |
| Scripts | `database/oracle/001` (DDL connecteurs externes, à exécuter une fois sur Oracle), `002` (inventaire lecture seule de la source legacy), `003` (rapprochement lecture seule de la cible) |

### Anomalies JPA ↔ schéma Oracle (bloquantes pour le profil oracle)

| Réf | Anomalie | Impact |
|---|---|---|
| **O-1** | `Client.java` : `@Table(name = "CLIENT")`, séquence `ID_CLIENT`, colonne `ID_CLIENT` — alors que le schéma cible (Oracle et `schema-oracle-h2.sql`) définit la table **`CLIENTS`** avec PK **`ID`** et séquence **`SEQ_CLIENTS`** | Le `validate` du profil oracle **échouera au démarrage** sur cette entité ; le CRUD `Client` (GET/POST `/api/clients`) est cassé sur tous les profils (table `CLIENT` inexistante) |
| **O-2** | `001_external_connectors.sql` : `FK_EXT_CONNECTOR_USER ... REFERENCES UTILISATEURS(ID)` (l. 24 et 47) — la PK réelle est **`ID_UTILISATEURS`** | Le script **échouera à l'exécution** sur Oracle réel |
| **O-3** | Les tables `devis_assistance_voyage`, `contrats_assistance_voyage`, `adherents_assistance_voyage` (entités `@Profile("sqlite")`) n'ont **pas d'équivalent Oracle** dans le dépôt | La consultation AV V1 n'existe qu'en SQLite ; il n'y a pas de chemin Oracle documenté pour ces tables |

### Validité de la vraie base

**Non validée** : aucun accès à la base Oracle n'a été effectué ni requis dans ce lot. Le mapping `validate` (dont l'échec probable O-1) n'a donc pas pu être exécuté. *Un test H2 vert ne constitue pas une preuve de compatibilité Oracle.*

---

## 5. Résultat Mission 4 — Audit H2

| Élément | Constat |
|---|---|
| Démarrage | `jdbc:h2:mem:bancassurance;MODE=Oracle;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1` ; contexte Spring demarré en ~9,8 s dans l'IT |
| Chargement | `sql.init: always` → `schema-oracle-h2.sql` (261 lignes) + `data.sql` (seed admin/agence/profil, BCrypt « password » de développement documenté) ; `ddl-auto: none` |
| Compatibilité | `MODE=Oracle` émule VARCHAR2, CLOB, séquences ; le DDL du schéma est compatible H2-Oracle |
| Console | H2 console activée (`/h2-console`) — **usage développement uniquement**, à désactiver en production (le profil h2 ne doit jamais être le profil de production) |
| Couverture réelle | Les 4 tests verts couvrent : contexte + garde auth (IT) + logique de service (unitaires, mocks). **Aucun test ne fait de DML sur H2** : le schéma est chargé mais rarement écrit ; l'anomalie O-1 (`CLIENT` vs `CLIENTS`) y est donc **latente** — elle ne se manifeste qu'au premier `save/find` d'un `Client` |

**Limite (impérative)** : un test H2 réussi ne prouve **rien** sur Oracle (dialecte, typage `NUMBER(15,3)`, séquences réelles, contraintes, performances, `VALIDATE` JPA). La validation Oracle reste à réaliser sur la base réelle avec compte en lecture si nécessaire.

---

## 6. Résultat Mission 5 — Parcours Assistance Voyage (matrice 9 étapes)

Légende : **F** = frontend fonctionnel · **E** = endpoint present · **B** = backend fonctionnel · **O** = Oracle validé · **T** = test present.

| # | Étape | F | E | B | O | T | Constat |
|---|---|---|---|---|---|---|---|
| 1 | Recherche client | ✗ (message local « non branché ») | △ `/api/clients` (générique, `q`+page, `CONSULTATION_CONTRATS`) — pas appelé par la page AV, pas de `/api/v1` | △ (et cassé par O-1) | ✗ | ✗ | La page AV n'appelle aucun API ; le endpoint générique existe mais son entité est cassée (O-1) |
| 2 | Sélection / saisie client | ✔ (validation + `sessionStorage`) | n/a | n/a | n/a | ✗ | `av_parcours` survit à F5, aucune valeur fictive |
| 3 | Création devis | ✔ (payload complet) | ✗ (`POST /api/v1/assistance-voyage/devis` **absent** sous oracle/h2 ; le générique `/api/produits/assistance-voyage/devis` exige `clientId` FK + `primeNette` fournis — shape différent) | △ (générique seulement, prime fournie par le client) | ✗ | ✗ | 404 surfacé en production ; aucun flux AV v1 d'écriture ne correspond |
| 4 | Conservation données | ✔ | n/a | n/a | n/a | ✗ | `sessionStorage` fonctionnel, contrat explicite |
| 5 | Tarification | ✔ (contrat 501/R2 : « aucune prime affichée ni simulée ») | ✗ (`POST .../devis/tarifier` absent) | ✗ | ✗ | ✗ | **NON fonctionnel** — grille tarifaire officielle absente du dépôt (Réservation R2). Constats non déclarés fonctionnels |
| 6 | Garanties | △ (`polices` vide — référentiel absent ; couvertures 30 000 / 50 000 durcies) | ✗ (référentiels polices absents) | ✗ | ✗ | ✗ | Documenté, aucune donnée fictive |
| 7 | Souscription (validation proposition) | ✔ (refus si `primeTotale == null`) | ✗ (`POST .../contrat` absent ; `from-devis` et `status` absents) | △ (transformation générique devis→contrat existe, chemin différent) | ✗ | ✗ | 404 surfacé |
| 8 | Enregistrement Oracle | ✗ | ✗ | ✗ | ✗ | ✗ | Chemin d'écriture AV inexistants → rien à valider en base ; non exécuté |
| 9 | Consultation | ✔ (pages listées) | ✔ 4 GET `AssistanceVoyageV1Controller` (`/devis/page`, `/devis/{id}`, `/contrat/page`, `/contrat/{id}`) | △ (lecture seule, **profil `sqlite` uniquement**, permission `CONSULTATION_CONTRATS`, pagination 1-based) | ✗ (tables AV non présentes en Oracle, O-3) | ✗ | Lecture AV n'existe qu'en SQLite ; le profil `sqlite` pointe vers une base inexistante en V4 (R-06) |

**Points supplémentaires** : `encaissement` (réservé `002707PPM000`), `imprimerDevis`, `imprimerNotice` : endpoints ABSENTS, erreurs surfacées, jamais de faux succès — comportement conforme au contrat frontend.

---

## 7. Problèmes bloquants

| Réf | Problème | Périmètre | Action requise (lot ultérieur) |
|---|---|---|---|
| **R-01** | Anomalie O-1 : entité `Client` (table `CLIENT`, seq `ID_CLIENT`) vs schéma (`CLIENTS`, seq `SEQ_CLIENTS`) | Backend + profils oracle/h2/sqlite | Aligner l'entité sur le schéma cible, puis relancer `mvn test` + `validate` sur Oracle |
| **R-02** | Décalage systématique `/api/v1/*` (frontend) vs `/api/*` (backend) — aucun endpoint AV v1 écriture/tarification sous oracle/h2 | Frontend + backend | Décider du contrat API v1 (nouveau sous-routier partagé ou alignement frontend), exécuté par lot |
| **R-03** | Grille tarifaire officielle absente → **calcul tarifaire NON fonctionnel** (Réservation R2) ; taxes/frais hardcodés en attendant | Backend (tarification) | Fournir la grille officielle par produit avant toute déclaration de fonctionnalité |
| **R-04** | Compatibilité Oracle non vérifiée (pas de test `validate` sur la vraie base ; H2 ≠ Oracle) | Base + profil oracle | Exécution `ddl-auto: validate` sur Oracle réelle (compte lecture si nécessaire) après R-01 |
| **R-05** | Auth : `register`, `unlock/*`, `profile`, `password-change`, `forgot-password` absents du backend ; shape `/me` différent (`{user:...}` attendu vs DTO direct) | Frontend + backend | Implémenter les routes ou retirer les appels frontend ; harmoniser le shape `/me` |
| **R-06** | Profil `sqlite` : chemin relatif `../database/bancassurance_v3.sqlite` résolu dans V4 — la base n'existe pas à cet endroit ; le profil est donc inopérant sans `BANCASS_DB_PATH` | Configuration | Décider : créer une base SQLite de V4, fixer `BANCASS_DB_PATH`, ou retirer le profil |
| **R-07** | Sécurité : secret JWT par défaut de développement (`change-me-...`) ; seed `admin` / « password » (BCrypt) dans `data.sql` ; H2 console exposée sous h2 | Config + prod | Secret par environnement obligatoire, seed de production distinct, console H2 hors prod |
| **R-08** | Anomalie O-2 : `001_external_connectors.sql` référence `UTILISATEURS(ID)` au lieu de `ID_UTILISATEURS` | Script Oracle | Corriger les 2 FK du script avant exécution sur Oracle |
| **R-09** | `av-client` : `typeVoies` placeholder `{code:"test"}`, référentiels (rues, gouvernorats, polices) absents ; codes `typeDoc` AV (CIN/Passeport/CarteSejour) vs pattern de création client générique (`CIN|PASSEPORT|RC`) | Frontend + référentiels | Brancher sur les référentiels backend ou documenter l'absence ; harmoniser les codes |

---

## 8. Risques techniques

1. **Silence des 404** : avec le décalage R-02, l'utilisateur voit des erreurs 404 plutôt que des fonctionnalités cassées de façon détectable — le risque est un « socle qui compile mais ne s'utilise pas ». Les composants frontend surfacent correctement les erreurs (bon contrat), mais le socle n'offre aucun flux AV complet sur Oracle.
2. **Latence des anomalies de schéma** : O-1 ne se manifeste qu'au premier accès `Client` (le `validate` oracle détecte au démarrage, H2 reste silencieux) — les tests actuels ne couvrent pas ce chemin.
3. **Sécurité** : le défaut du secret JWT et le seed admin/password sont acceptables uniquement en développement ; un déploiement qui oublierait `JWT_SECRET` utiliserait le secret public par défaut.
4. **Tarification** : toute décision de livraison du module AV doit attendre la grille officielle (R-03) ; les hardcodés actuels (14 %, 50,00) sont des valeurs provisoires documentées, **pas** des règles métier.
5. **Profil sqlite orphelin** : le seul contrôleur `/api/v1` (AV V1) ne peut pas démarrer dans V4 sans base — ce lot AV V1 n'a pas de support de données dans le nouveau dépôt (R-06).
6. **Scripts DDL legacy (002/003)** : scripts SQL*Plus (`SET PAGESIZE`, `EXIT`) — à exécuter avec `sqlplus`, pas via Spring ; aucun test ne les couvre.

---

## 9. Actions requises et conclusion

### Séquence recommandée (lots ultérieurs, après validation de ce rapport)

1. **LOT 01** — Corriger R-01 (entité `Client`) et R-08 (FK du script 001) ; exécuter le `validate` JPA sur la base Oracle réelle → lever R-04.
2. **LOT 02** — Décider le contrat API v1 (R-02) et implémenter les endpoints AV v1 écriture/tarification (sous réserve R-03).
3. **LOT 03** — Auth : implémenter les routes manquantes ou retirer les appels frontend (R-05) ; durcir la configuration de production (R-07).
4. **LOT 04** — Base SQLite de V4 ou retrait du profil (R-06) ; référentiels (R-09).
5. **LOT 05** — Grille tarifaire officielle (R-03) + tests E2E du parcours AV sur Oracle.

### Réserves du socle

Le socle compile (Angular EXIT 0, 0 avertissement), les tests Maven sont verts (4/4 réels), la base H2 démarre et se charge, la structure sécurité (JWT stateless, permissions par profil) est en place et homogène, et aucun secret n'est versionné dans le dépôt. **Cependant** : le mapping JPA↔schéma présente une anomalie bloquante (R-01), le contrat d'API frontend↔backend est décalé (R-02), la tarification n'est pas fonctionnelle sans grille officielle (R-03), et la compatibilité Oracle n'est pas validée (R-04, R-08, R-06).

> **Conclusion LOT 00 : SOCLE VALIDÉ SOUS RÉSERVES** — réserves R-01 à R-09 (§7). Aucune correction n'a été apportée dans ce lot ; toutes les réserves sont documentées et prêtes à être traitées par lot dédié.
