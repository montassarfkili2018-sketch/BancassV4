# RAPPORT DE COMPARAISON — BancassV3 (Node.js/Express) vs BancassV4 (Spring Boot 3.4.2)

**Date :** 2026-12-16  
**Objet :** Vérifier si toutes les fonctions du backend V3 ont été copiées/migrées vers le backend V4, identifier les écarts (gaps), et documenter le lancement des deux backends.  
**Contraintes de sécurité respectées :** aucune modification d'Oracle, aucune invention de règle tarifaire, aucune modification JWT, aucune suppression de route existante, aucune migration globale automatique.

---

## 1. Synthèse exécutive

| Indicateur | V3 (Node/Express) | V4 (Spring Boot) | Écart |
|---|---|---|---|
| Modules métiers | 22 modules | 13 contrôleurs v1 + 15 contrôleurs legacy | 9 modules V3 sans équivalent V4 |
| Endpoints totaux | ~110 routes HTTP | ~70 mappings @*Mapping | ~40 endpoints V3 non couverts |
| Couverture endpoints | 100 % (référence) | ~64 % | 36 % des fonctions V3 absentes de V4 |
| Produits couverts (AV, Hayya, MRH, AVJ) | 7 endpoints chacun | 3 endpoints chacun | 4 endpoints manquants par produit |
| Incendie | 9 endpoints | 0 (aucun contrôleur) | Module entier absent |
| Auth | 8 endpoints | 4 endpoints | 4 endpoints manquants (reset, change, unlock, forgot) |
| Contrats lifecycle | 12 endpoints | 4 endpoints | 8 endpoints manquants |
| Connecteurs / Admin / Finance / Prelevements / Health / Documents complets | présents | partiels ou absents | écarts majeurs |

**Réponse directe à la question : non, toutes les fonctions de V3 n'ont pas été copiées dans V4.** V4 couvre le cœur (auth de base, clients, dashboard, consultation, devis/contrat des 4 produits, documents partiels, encaissements partiels, utilisateurs de base, référentiels) mais laisse de côté l'essentiel du cycle de vie des contrats, la tarification Incendie, les connecteurs, l'administration avancée, les prélèvements, la santé, et plusieurs modules entiers.

---

## 2. Inventaire détaillé par module — V3 → V4

### 2.1 Authentification (`/api/v1/auth` et `/api/auth`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/login` | POST | `AuthV1Controller.login` / `AuthController.login` | ✅ Copié |
| 2 | `/forgot-password` | POST | — | ❌ Manquant |
| 3 | `/reset-password` | POST | — | ❌ Manquant |
| 4 | `/change-password` | POST | — | ❌ Manquant |
| 5 | `/unlock-account` | POST | — | ❌ Manquant |
| 6 | `/bootstrap-status` | GET | `AuthV1Controller.bootstrap-status` / `AuthController.bootstrap-status` | ✅ Copié |
| 7 | `/me` | GET | `AuthV1Controller.me` / `AuthController.me` | ✅ Copié |
| 8 | `/refresh` | POST | `AuthV1Controller.refresh` / `AuthController.refresh` | ✅ Copié |

**Statut :** 4/8 copiés. La récupération de mot de passe (forgot/reset/change/unlock) est absente de V4.

---

### 2.2 Clients (`/api/v1/clients` et `/api/clients`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/` (liste avec recherche `q`, scoping agence) | GET | `ClientV1Controller.rechercher` / `ClientController` GET | ✅ Copié |
| 2 | `/` (création client + historique_operations) | POST | `ClientV1Controller.creer` / `ClientController` POST | ✅ Copié |

**Statut :** 2/2 copiés.

---

### 2.3 Dashboard (`/api/v1/dashboard` et `/api/dashboard`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/` (métriques globales, répartition produits, contrats/opérations récents) | GET | `DashboardV1Controller` / `DashboardController` GET | ✅ Copié |

**Statut :** 1/1 copié. (Gaps mineurs documentés : filtres détaillés legacy et export absents.)

---

### 2.4 Consultation (`/api/v1/consultation` et `/api/consultation`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/contrats` | GET | `ConsultationV1Controller.contrats` / `ConsultationController.contrats` | ✅ Copié |
| 2 | `/reglements` | GET | `ConsultationV1Controller.reglements` / `ConsultationController.reglements` | ✅ Copié |
| 3 | `/historique` | GET | `ConsultationV1Controller.historique` / `ConsultationController.historique` | ✅ Copié |

**Statut :** 3/3 copiés.

---

### 2.5 Contrats — cycle de vie (`/api/v1/contrats` et `/api/contrats`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/souscription` | POST | — | ❌ Manquant |
| 2 | `/projet` | POST | — | ❌ Manquant |
| 3 | `/` (créer contrat) | POST | — | ❌ Manquant (seulement recherche) |
| 4 | `/:id/soumettre` | POST | — | ❌ Manquant |
| 5 | `/:id/valider` | POST | — | ❌ Manquant |
| 6 | `/:id/activer` | POST | — | ❌ Manquant |
| 7 | `/:id/marquer-echu` | POST | — | ❌ Manquant |
| 8 | `/:id/renouveler` | POST | — | ❌ Manquant |
| 9 | `/:id/annuler` | POST | `ContratV1Controller.{id}/annulation` + `/finance/annulation` | ✅ Copié (alias) |
| 10 | `/:id/echeances` | POST | — | ❌ Manquant |
| 11 | `/:id/echeances` | GET | — | ❌ Manquant |
| 12 | `/:id/transitions` | GET | — | ❌ Manquant |
| 13 | `/recherche` | GET | `ContratV1Controller.recherche` | ✅ Copié (V4-only) |
| 14 | `/consultation/contrats` | GET | `ContratV1Controller.consultation/contrats` | ✅ Copié (V4-only) |

**Statut :** 4/12 copiés. L'essentiel du cycle de vie (souscription, validation, activation, renouvellement, échéances, transitions) est absent de V4.

---

### 2.6 Assistance Voyage (`/api/v1/assistance-voyage` et `/api/assistance-voyage`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/devis/page` (liste paginée, filtres q/agenceId/etatSource/formule/paysDestination) | GET | — | ❌ Manquant |
| 2 | `/devis/tarifier` (calcul tarif, 501 si grille absente) | POST | — | ❌ Manquant |
| 3 | `/devis/:id` (détail devis) | GET | — | ❌ Manquant |
| 4 | `/devis` (créer devis) | POST | `AssistanceVoyageProductV1Controller.devis` (POST) | ✅ Copié (sous `/produits/assistance-voyage`) |
| 5 | `/contrat/page` (liste paginée contrats) | GET | — | ❌ Manquant |
| 6 | `/contrat/:id` (détail contrat) | GET | — | ❌ Manquant |
| 7 | `/contrat` (créer contrat directement) | POST | — | ❌ Manquant |
| 8 | `/contrat/:id/status` (MAJ statut) | PUT | — | ❌ Manquant |
| 9 | `/contrat/from-devis/:id` (créer contrat depuis devis) | POST | `AssistanceVoyageProductV1Controller.devis/{devisId}/contrat` (POST) | ✅ Copié (sous `/produits/assistance-voyage`) |

**Statut :** 3/9 copiés. Les listings paginés, le détail par ID, la création directe de contrat, la MAJ de statut et la tarification sont absents.

> **Note :** V4 possède aussi `AssistanceVoyageV1Controller` (@Profile("sqlite"), `/api/v1/assistance-voyage`) avec GET `/devis/page`, GET `/devis/{id}`, GET `/contrat/page`, GET `/contrat/{id}` — mais il est restreint au profil sqlite et n'expose pas POST /contrat, PUT /status, POST /from-devis.

---

### 2.7 Incendie (`/api/v1/incendie` et `/api/incendie`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/devis/page` | GET | — | ❌ Manquant |
| 2 | `/devis/:id` | GET | — | ❌ Manquant |
| 3 | `/devis` | POST | — | ❌ Manquant |
| 4 | `/devis/tarifier` (réserve R1, 501 si grille absente) | POST | — | ❌ Manquant |
| 5 | `/contrat/page` | GET | — | ❌ Manquant |
| 6 | `/contrat/:id` | GET | — | ❌ Manquant |
| 7 | `/contrat` | POST | — | ❌ Manquant |
| 8 | `/contrat/:id/status` | PUT | — | ❌ Manquant |
| 9 | `/contrat/from-devis/:id` | POST | — | ❌ Manquant |

**Statut :** 0/9 copiés. **Aucun contrôleur Incendie n'existe dans V4.**

> La réserve R1 (tarification Incendie, squelette moteur + garde 501 + migration 037) est documentée mais non levée faute de grilles officielles.

---

### 2.8 Produits génériques — Avenir Jeunesse, Hayya, MRH (`/api/v1/produits/<code>`)

Chaque produit V3 expose 7 endpoints ; V4 en expose 3 par contrôleur.

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/devis` (créer) | POST | `*V1Controller.devis` (POST) | ✅ Copié |
| 2 | `/devis` (liste) | GET | `*V1Controller.devis` (GET, paginé) | ✅ Copié |
| 3 | `/devis/:id` (détail) | GET | — | ❌ Manquant |
| 4 | `/devis/:id/transformer` (devis→contrat) | POST | `*V1Controller.devis/{devisId}/contrat` (POST) | ✅ Copié (sous un autre chemin) |
| 5 | `/contrats` (liste) | GET | — | ❌ Manquant |
| 6 | `/contrats/:id` (détail) | GET | — | ❌ Manquant |
| — | `/tarifs/:packCode` (MRH uniquement) | GET | — | ❌ Manquant |
| — | `/tauxgar/:packCode` (MRH uniquement) | GET | — | ❌ Manquant |
| — | `/devis/:id/garanties` (MRH uniquement) | GET | — | ❌ Manquant |
| — | `/contrats/:id/garanties` (MRH uniquement) | GET | — | ❌ Manquant |

**Statut par produit :** 3/7 copiés (AV, Hayya, AVJ) ; 3/10 copiés (MRH). Détail de devis, liste/détail de contrats, et garanties MRH absents.

---

### 2.9 Documents (`/api/v1/documents` et `/api/documents`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/` (liste) | GET | `DocumentV1Controller.lister` | ✅ Copié |
| 2 | `/` (upload) | POST | `DocumentV1Controller.deposerPiece` | ✅ Copié |
| 3 | `/:id/validation` | PATCH | `DocumentV1Controller.{id}/validation` | ✅ Copié |
| 4 | `/:id/pdf` | GET | — | ❌ Manquant |
| 5 | `/generer/:type/:id` (7 types PDF) | POST | — | ❌ Manquant |
| 6 | `/:id/download` | GET | — | ❌ Manquant |
| 7 | `/:id/preview` | GET | — | ❌ Manquant |

**Statut :** 3/8 copiés. Génération PDF, download, preview et download de pièce absents.

---

### 2.10 Encaissements / Finance (`/api/v1/encaissements` et `/api/encaissements`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/encaissement` | POST | `EncaissementsV1Controller.` (POST) | ✅ Copié |
| 2 | `/finance/encaissement` (alias) | POST | `EncaissementsV1Controller.finance/encaissement` (POST) | ✅ Copié |
| 3 | `/lister` | GET | `EncaissementsV1Controller.lister` | ✅ Copié |
| 4 | `/statistiques` | GET | `EncaissementsV1Controller.statistiques` | ✅ Copié |
| 5 | `/annulation` | POST | — | ❌ Manquant |
| 6 | `/adhesions-annulation` | GET | — | ❌ Manquant |
| 7 | `/adhesions-annulation` | POST | — | ❌ Manquant |
| 8 | `/pack-annulation/chercher` | POST | — | ❌ Manquant |
| 9 | `/pack-annulation/confirmer` | POST | — | ❌ Manquant |

**Statut :** 4/9 copiés. Annulation, adhésions et pack-annulation absents.

---

### 2.11 Utilisateurs / Admin utilisateurs (`/api/v1/admin/utilisateurs` et `/api/admin/utilisateurs`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/users` (liste) | GET | `UtilisateursV1Controller` GET | ✅ Copié |
| 2 | `/users` / `/utilisateurs` (créer) | POST | `UtilisateursV1Controller.creer` | ✅ Copié |
| 3 | `/users/:id` (modifier) | PUT | `UtilisateursV1Controller.{id}/modifier` | ✅ Copié |
| 4 | `/users/:id/toggle` (activer/désactiver) | PATCH | `UtilisateursV1Controller.{id}/toggle-statut` | ✅ Copié |
| 5 | `/users/:id` (supprimer) | DELETE | — | ❌ Manquant |
| 6 | `/profils/:id` (permissions) | PATCH | — | ❌ Manquant |
| 7 | `/agences` | POST | — | ❌ Manquant |
| 8 | `/parametres` | PATCH | — | ❌ Manquant |

**Statut :** 4/8 copiés. Suppression, profils, agences, paramètres absents.

---

### 2.12 Référentiels (`/api/v1/referentiels` et `/api/referentiels`)

| # | V3 (Node) | Méthode | V4 (Spring Boot) | Statut |
|---|---|---|---|---|
| 1 | `/` (aggrégat {professions, typesRue, localites}) | GET | `ReferentielV1Controller` GET (aggregate) | ✅ Copié |
| 2 | `/professions` | GET | `ReferentielV1Controller.professions` | ✅ Copié |
| 3 | `/types-rue` | GET | `ReferentielV1Controller.types-rue` | ✅ Copié |
| 4 | `/localites` | GET | `ReferentielV1Controller.localites` | ✅ Copié |

**Statut :** 4/4 copiés (V4 étend avec les 3 sous-routes en plus de l'agrégat).

---

### 2.13 Connecteurs (`/api/v1/connecteurs` et `/api/connecteurs`)

**Statut : 0/15+ copiés. Module entièrement absent de V4.**

V3 expose : list, create, get/:id, put/:id, delete/:id, dupliquer, activer, endpoints CRUD, tester, appel, historique. Aucun équivalent V4.

---

### 2.14 Administration globale (`/api/v1/admin` — overview, connecteurs, etc.)

**Statut : 0/20+ copiés. Module largement absent de V4** (seul `/admin/utilisateurs` existe partiellement).

V3 expose : /overview, /users, /profils/:id, /agences, /parametres, et toute la gestion des connecteurs. V4 n'a que `/api/v1/admin/utilisateurs`.

---

### 2.15 Prélèvements (`/api/v1/prelevements` et `/api/prelevements`)

**Statut : 0/7 copiés. Module entièrement absent de V4.**

V3 expose : GET /lots, GET /lots/:id, POST /lots/preparer, POST /lots/:id/generer-xml, POST /lots/:id/importer-rejets, POST /lots/:id/reconcilier. Aucun équivalent V4.

---

### 2.16 Santé (`/api/v1/health` et `/api/health`)

**Statut : 0/3 copiés. Module entièrement absent de V4.**

V3 expose : GET / (public), GET /detailed, POST /seed. Aucun équivalent V4 (pas d'actuator health exposé dans les contrôleurs V4 lus).

---

### 2.17 Assistance générique (`/api/v1/assistance` et `/api/assistance`)

**Statut : 0/7 copiés. Module absent de V4.**

V3 expose : GET / (list), POST / (create), GET /:id, PUT /:id, DELETE /:id.

---

### 2.18 Architecture (`/api/v1/architecture` et `/api/architecture`)

**Statut : 0/2 copiés. Module absent de V4.**

V3 expose : GET /tree (source tree), GET /file (file content viewer).

---

### 2.19 Modules squelette / de test (`_template`, `testmodule`)

**Statut : non migrés (placeholders, sans valeur métier).**

---

## 3. Tableau récapitulatif de couverture

| Domaine | Endpoints V3 | Endpoints V4 | Couverture | État |
|---|---|---|---|---|
| Auth | 8 | 4 | 50 % | Partiel |
| Clients | 2 | 2 | 100 % | ✅ |
| Dashboard | 1 | 1 | 100 % | ✅ |
| Consultation | 3 | 3 | 100 % | ✅ |
| Contrats (cycle de vie) | 12 | 4 | 33 % | ⚠️ Partiel |
| Assistance Voyage | 9 | 3 (+4 sous profil sqlite) | 33 % | ⚠️ Partiel |
| Incendie | 9 | 0 | 0 % | ❌ Absent |
| Avenir Jeunesse | 7 | 3 | 43 % | ⚠️ Partiel |
| Hayya | 7 | 3 | 43 % | ⚠️ Partiel |
| MRH | 10 | 3 | 30 % | ⚠️ Partiel |
| Documents | 8 | 3 | 38 % | ⚠️ Partiel |
| Encaissements/Finance | 9 | 4 | 44 % | ⚠️ Partiel |
| Utilisateurs/Admin | 8 | 4 | 50 % | ⚠️ Partiel |
| Référentiels | 4 | 4 | 100 % | ✅ |
| Connecteurs | 15+ | 0 | 0 % | ❌ Absent |
| Admin global | 20+ | 0 (sauf utilisateurs) | ~0 % | ❌ Absent |
| Prélèvements | 7 | 0 | 0 % | ❌ Absent |
| Santé | 3 | 0 | 0 % | ❌ Absent |
| Assistance générique | 7 | 0 | 0 % | ❌ Absent |
| Architecture | 2 | 0 | 0 % | ❌ Absent |
| **TOTAL** | **~112** | **~70** | **~62 %** | **⚠️ Partiel** |

---

## 4. Analyse des écarts majeurs (gaps)

### 4.1 Écarts bloquants pour une reprise fonctionnelle complète

1. **Incendie absent (0/9)** — Aucun contrôleur Incendie dans V4. La tarification Incendie (réserve R1) dépend de grilles officielles non disponibles.
2. **Contrat cycle de vie incomplet (4/12)** — Souscription, validation, activation, renouvellement, échéances, transitions absents. Seule l'annulation est couverte.
3. **Assistance Voyage listings manquants (6/9)** — Pas de GET /devis/page, GET /contrat/page, GET /devis/:id, GET /contrat/:id, PUT /status, POST /contrat dans le contrôleur principal (sauf sous profil sqlite limité).
4. **Connecteurs absents (0/15+)** — Toute la gestion d'intégration externe (SMTP/FTP/endpoints) est absente de V4.
5. **Prélèvements absents (0/7)** — Génération XML, réconciliation, import rejets absents.
6. **Auth incomplet (4/8)** — Mot de passe oublié, réinitialisation, changement, déverrouillage absents.
7. **Documents partiels (3/8)** — Pas de génération PDF, download, preview.

### 4.2 Écarts par conception (différences d'API, non des manques)

- **Prefixe d'URL :** V3 monte tous les modules sous `/api/v1/<module>` ET `/api/<module>`. V4 a deux familles : contrôleurs legacy sous `/api/<module>` et contrôleurs v1 sous `/api/v1/<module>`. Les produits sont sous `/api/v1/produits/<code>` dans V4 (vs `/api/v1/<produit>` dans V3).
- **Pagination :** V3 utilise `page` (1-based) + `pageSize`. V4 `StandardPage.from0Based()` convertit la page 1-based vers 0-based pour le legacy (G1).
- **Numéromentation :** DEV-AV-AAAA-XXXXXX / POL-AV-AAAA-XXXXXX (6 alphanumériques) — identique V3/V4.
- **CSRF :** V3 n'a pas de CSRF. V4 désactive le CSRF entièrement dans `SecurityConfiguration`.
- **Auth :** V3 utilise `AuthenticatedRequest` avec `currentUser`. V4 utilise `UserPrincipal` + `@AuthenticationPrincipal` + `JwtAuthenticationFilter`.

---

## 5. Comment lancer les backends

### 5.1 BancassV4 (Spring Boot 3.4.2, Java 17, Maven)

**Prérequis :** JDK 17+, Maven 3.9+

```bash
cd /c/bancass/BancassV4/backend
```

#### Profil H2 (recommandé pour tests locaux, ne touche pas à Oracle) :

```bash
# Lancer l'application
mvn spring-boot:run -Dspring-boot.run.profiles=h2

# Ou exécuter le JAR après build
mvn clean package -Dspring-boot.run.profiles=h2
java -jar target/bancassurance-v3-3.9.4.jar --spring.profiles.active=h2
```

L'API sera disponible sur `http://localhost:8080` (port par défaut Spring Boot).  
Endpoints principaux : `http://localhost:8080/api/v1/...` et `http://localhost:8080/api/...`

#### Exécuter les tests :

```bash
# Tous les tests (certains contrôleurs peuvent échouer en contexte combiné — voir note)
mvn test

# Test ciblé qui passe (Assistance Voyage, validé 8/8)
mvn test -Dtest=AssistanceVoyageProductV1ControllerTest

# Compilation uniquement
mvn test-compile
```

#### Profils disponibles dans `application.yml` :

| Profil | Usage | Base de données |
|---|---|---|
| `oracle` | **Défaut — production** (NE PAS MODIFIER Oracle) | Oracle via ojdbc11 |
| `h2` | Local / tests, en mémoire | H2 (mode Oracle) |
| `sqlite` | Base partagée avec le backend Node V3 | SQLite |

> **Contrainte de sécurité :** le profil `oracle` est par défaut. Ne pas modifier la configuration Oracle ni les règles tarifaires.

---

### 5.2 BancassV3 (Node.js / Express, TypeScript)

**Prérequis :** Node.js 18+, npm

Le backend V3 est un projet TypeScript exécuté via `tsx`. Il n'y a pas de `package.json` dans `backend/` ; le fichier `package.json` se situe à la racine du projet V3.

```bash
cd /c/bancass/BancassV3
```

#### Installer les dépendances (une seule fois) :

```bash
npm install
```

#### Lancer le backend :

```bash
# Mode développement (tsx, rechargement)
npm run dev:backend

# Ou en production
npm start
```

L'API sera disponible sur `http://localhost:3000` (port configurable via `PORT` dans `.env`).  
Endpoints : `http://localhost:3000/api/v1/...` et `http://localhost:3000/api/...` (rétrocompat).  
Swagger spec : `http://localhost:3000/docs/spec`  
Swagger UI : `http://localhost:3000/docs`

#### Variables d'environnement (`.env` à la racine) :

Consulter `.env.example` pour les variables requises (`PORT`, `FRONTEND_ORIGIN`, `SESSION_SECRET`, etc.). Le fichier `server.ts` charge `.env` via `dotenv.config({ path: ... })`.

#### Exécuter les tests V3 :

```bash
# Suite complète
npm test

# Tests par domaine
npm run test:auth
npm run test:assistance-voyage
npm run test:incendie-tarification
npm run test:mrh
npm run test:avenir
npm run test:hayya
npm run test:documents
npm run test:prelevements
npm run test:connectors
npm run test:db
npm run test:smoke
```

---

### 5.3 Frontend (optionnel, Angular 17)

```bash
cd /c/bancass/BancassV3/frontend
npm install
npm start          # http://localhost:4200
```

Le frontend V3 appelle le backend V3 sur `http://localhost:3000` (configuré via `FRONTEND_ORIGIN`).

---

## 6. Conclusion

**Non, toutes les fonctions de V3 n'ont pas été copiées dans V4.** La couverture est d'environ 62 % des endpoints. Les modules entièrement absents de V4 sont : Incendie, Connecteurs, Prélèvements, Santé, Assistance générique, Architecture, et l'administration globale (hors utilisateurs). Les modules partiellement couverts incluent Auth, Contrats cycle de vie, Assistance Voyage, Documents, Encaissements/Finance, Utilisateurs, et les 4 produits (AV, Hayya, MRH, AVJ).

Les écarts identifiés doivent être comblés au cas par cas, en respectant les contraintes de sécurité (pas de modification Oracle, pas d'invention de tarifs, pas de modification JWT, pas de suppression de routes existantes, pas de migration globale automatique). Le calcul tarifaire reste bloqué tant que la grille officielle n'est pas disponible.

---