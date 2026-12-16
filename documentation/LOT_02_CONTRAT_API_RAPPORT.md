# BANCASSV4 — LOT 02 : AUDIT ET HARMONISATION DU CONTRAT API ANGULAR / SPRING BOOT

**Réf. mission :** résolution de la réserve **R-02** de `ETAT_INITIAL_BANCASSV4.md` — décalage
systématique `/api/v1/*` (frontend Angular) vs `/api/*` (backend Spring), hors un seul
contrôleur AV v1 (profil `sqlite`).

**Statut :** audit en lecture seule terminé. **Aucune ligne de code modifiée.**
Le présent document + plan de correction est soumis à validation **avant** toute
modification de code (exigence fin de mission).

**Contraintes appliquées (périmètre) :**
- Ne pas modifier Oracle. / Ne pas modifier les règles tarifaires. / Ne pas modifier les autres
  modules métier. / Ne pas modifier JWT dans ce lot. / Ne pas supprimer les routes existantes.
  / Ne pas effectuer de migration globale automatique.
- **Le calcul tarifaire reste BLOQUÉ tant que la grille officielle n'est pas disponible.
  Ne pas inventer de tarifs.** Les endpoints de tarification sont documentés ici mais non
  implémentés / non simulés.

---

## 1. MATRICE COMPLÈTE ANGULAR ↔ SPRING

### 1.1 Constat structurel (cause racine R-02)

- Le frontend Angular est câblé de façon uniforme sur le préfixe **`/api/v1/*`** (une seule
  exception : `attente-agence.component.ts` appelle `POST /api/auth/reessayer-agence` **sans**
  `v1`).
- Le backend Spring n'expose **que `/api/*`** pour tous les domaines, **sauf**
  `AssistanceVoyageV1Controller` qui sert **`/api/v1/assistance-voyage`** mais **uniquement
  sous le profil `sqlite`** (4 GET lecture). Sous `oracle` (défaut) et `h2`, ce contrôleur
  n'est pas instantié → les appels AV v1 retournent **404**.
- Conséquence : en production (oracle) et en dev local (h2), la quasi-totalité des appels
  Angular `/api/v1/*` ne correspond à aucune route Spring → **404 systématiques**.
- Le proxy de dev Angular renvoie `/api` → `http://localhost:8080` ; il ne corrige **pas** le
  préfixe `v1`.

### 1.2 État de l'authentification et du CORS (à préserver)

- `SecurityConfiguration` : stateless JWT, CSRF off, CORS explicite sur `/api/**`
  (origines `http://localhost:4200,4201`), `X-Idempotency-Key` autorisé.
- Routes publiques : `GET /api/auth/login`, `GET /api/auth/bootstrap-status`
  (login = POST réel), `/actuator/health`, + `/h2-console/**` sous `h2`.
- **Tout le reste exige une session authentifiée** (`anyRequest().authenticated()`), puis
  chaque méthode de contrôleur est protégée par `@PreAuthorize("hasAuthority('...')")`.
- `GlobalExceptionHandler` normalise toutes les erreurs en **`ApiErrorResponse`** :
  `{ status, error, message, path, timestamp, details[] }` — aucun stacktrace. Codes :
  400 (validation / `IllegalArgumentException`), 403 (`AccessDeniedException`),
  404 (`EntityNotFoundException`), 409 (`IllegalStateException` / intégrité / verrou
  optimiste), 401/403 (`ResponseStatusException`), 500 (sinon).
- Ce comportement **doit rester identique** : le lot 02 n'ouvre ni ne referme aucune route.

### 1.3 Matrice par domaine

Légende statut :
- **OK** = URL/methode/permission compatibles (après ajout du préfixe `v1`).
- **URL** = même sémantique, l'URL Spring diffère du path appelé (à aligner).
- **FORME** = l'URL existerait mais l'enveloppe/réponse attendue côté Angular diffère.
- **ABSENT** = aucune route Spring ne correspond au path appelé.
- **BLOQUE** = fonction non implémentable sans grille officielle (tarification).

| # | Domaine | Appel Angular (méthode + path) | Route Spring réelle | Statut | Détail / écart |
|---|---------|--------------------------------|--------------------|--------|----------------|
| **AUTH** | | | | | |
| A1 | auth | `POST /api/v1/auth/login` | `POST /api/auth/login` | OK* | Réponse `AuthResponse{token,tokenType,user}` identique. *préfixe v1 manquant |
| A2 | auth | `GET /api/v1/auth/me` | `GET /api/auth/me` | FORME | Spring renvoie **`UserSessionDto` brut** ; Angular attend **`{ user }`** (R-05) |
| A3 | auth | `POST /api/v1/auth/refresh` | `POST /api/auth/refresh` | OK | `AuthResponse` |
| A4 | auth | `GET /api/v1/auth/bootstrap-status` | `GET /api/auth/bootstrap-status` | OK | `{needsAdminSetup}` |
| A5 | auth | `POST /api/v1/auth/register` | — | ABSENT | Aucune route Spring (R-05) |
| A6 | auth | `POST /api/v1/auth/unlock/request` | — | ABSENT | |
| A7 | auth | `POST /api/v1/auth/unlock/verify` | — | ABSENT | |
| A8 | auth | `POST /api/v1/auth/unlock/reset` | — | ABSENT | |
| A9 | auth | `PUT /api/v1/auth/profile` | — | ABSENT | |
| A10 | auth | `POST /api/v1/auth/password-change` | — | ABSENT | |
| A11 | auth | `POST /api/v1/auth/forgot-password` | — | ABSENT | |
| A12 | auth | `POST /api/v1/auth/bootstrap-admin` | — | ABSENT | |
| A13 | auth | `POST /api/auth/reessayer-agence` *(sans v1)* | — | ABSENT | **path incohérent** (seul non-v1) + aucune route Spring |
| **CLIENTS** | | | | | |
| C1 | clients | `GET /api/v1/clients` (params `limit`,`q`) | `GET /api/clients` (params `q`,`agenceId`,`page`,`size`) | FORME+URL | Spring : `PageResponse{content,page,size,totalElements,totalPages}` ; Angular : **`{clients[]}`**. Pagination différente (`limit` vs `page/size`). |
| C2 | clients | `POST /api/v1/clients` | `POST /api/clients` | FORME | Spring : `ClientDto` brut (201) ; Angular : **`{client}`**. Payload `ClientCreateRequest` compatible (typePiece `CIN\|PASSEPORT\|RC`). |
| **CONTRATS** | | | | |
| T1 | contrats | `POST /api/v1/contrats/souscription` | — | ABSENT | Spring a `/api/produits/{x}/devis/{id}/contrat` mais pas `/contrats/souscription` |
| T2 | contrats | `POST /api/v1/contrats/projet` | — | ABSENT | |
| T3 | contrats | `POST /api/v1/contrats/{id}/annuler` | `POST /api/contrats/{id}/annulation` | URL | path diffère (`annuler` vs `annulation`) ; `motif` compatible |
| T4 | contrats | `GET /api/v1/consultation/contrats` (`limit`/`offset`) | `GET /api/contrats/consultation/contrats` (`page`/`size`) | URL+FORME | alias Spring sous `/api/contrats/*` ; Spring `PageResponse` vs Angular `ContratPage{items,totalItems,limit,offset}` |
| T5 | contrats | `GET /api/v1/clients` (`q`) → recherche client | `GET /api/clients` | FORME | renvoie `PageResponse` alors qu'Angular attend `ContratDto[]`/liste |
| **ASSISTANCE VOYAGE** (voir §5) | | | | | |
| **PRODUITS (hayya/mrh/avenir-jeunesse)** | | | | | |
| P1 | hayya | `POST /api/v1/hayya/devis` | `POST /api/produits/hayya/devis` | FORME | Spring `DevisResponseDto` (201) ; Angular `{devis}` (enveloppe) |
| P2 | hayya | `GET /api/v1/hayya/devis` | `GET /api/produits/hayya/devis` (`page`/`size`) | FORME | Spring `PageResponse` ; Angular `{items,totalItems,limit,offset}` |
| P3 | hayya | `GET /api/v1/hayya/devis/{id}` | — | ABSENT | Spring ne expose pas de détail devis par id (produits) |
| P4 | hayya | `POST /api/v1/hayya/devis/{id}/transformer` | `POST /api/produits/hayya/devis/{devisId}/contrat` | URL+FORME | path diffère ; Angular `{contrat}` vs Spring `ContratResponseDto` |
| P5 | hayya | `GET /api/v1/hayya/contrats` | — | ABSENT | pas de liste contrats par produit Spring |
| P6 | hayya | `GET /api/v1/hayya/contrats/{id}` | — | ABSENT | |
| P7 | mrh | `POST /api/v1/mrh/devis` | `POST /api/produits/mrh/devis` | FORME | idem P1 |
| P8 | avenir-jeunesse | (pas d'appel FE direct identifié en v1) | `POST/GET /api/produits/avenir-jeunesse/*` | — | présent Spring, appelé via générique ? à confirmer |
| **INCENDIE** | | | | | |
| I1 | incendie | `POST /api/v1/incendie/devis` | — | **ABSENT (domaine entier)** | **Aucun contrôleur `/api/produits/incendie` ni `/api/incendie`** |
| I2 | incendie | `POST /api/v1/incendie/devis/tarifier` | — | ABSENT / BLOQUÉ | grille Incendie officielle absente |
| I3 | incendie | `GET /api/v1/incendie/devis/{id}`, `/devis/page`, `/contrat*` | — | ABSENT | |
| **GRELE / TD** | | | | | |
| G1 | grele | `POST/GET /api/v1/grele/devis`, `/devis/{id}`, `/devis/{id}/transformer`, `/contrats`, `/contrats/{id}` | — | ABSENT (domaine entier) | |
| D1 | td | `POST/GET /api/v1/td/devis`, … | — | ABSENT (domaine entier) | |
| **BORDEREAUX** | | | | | |
| B1 | bordereaux | `GET /api/v1/bordereaux/referentiels` | — | ABSENT | |
| B2 | bordereaux | `GET /api/v1/bordereaux/produits?profil=` | — | ABSENT | |
| B3 | bordereaux | `GET /api/v1/bordereaux/imprimer` | — | ABSENT | |
| **FINANCE** | | | | | |
| F1 | finance | `GET /api/v1/finance/adhesions-annulation` | — | ABSENT | |
| F2 | finance | `POST /api/v1/finance/adhesions-annulation` | — | ABSENT | |
| F3 | finance | `POST /api/v1/finance/pack-annulation/chercher` | — | ABSENT | |
| F4 | finance | `POST /api/v1/finance/pack-annulation/confirmer` | — | ABSENT | |
| F5 | finance | `POST /api/v1/finance/annulation` | `POST /api/finance/annulation` (alias) | OK* | payload `{contratId,motif,rembourser}` = `AnnulationFinanceRequest` |
| F6 | finance | `POST /api/v1/finance/encaissement` (+`X-Idempotency-Key`) | `POST /api/finance/encaissement` (alias) | OK* | `EncaissementRequest` → `EncaissementDto` |
| **ENCAISSEMENTS (générique)** | | | | | |
| E1 | encaissements | (liste/statistiques via `/api/v1/consultation/reglements`) | `GET /api/encaissements`, `/statistiques` | OK* | Spring `/api/encaissements` ; Angular passe par `/consultation/reglements` (§ci-dessous) |
| **CONSULTATION** | | | | | |
| X1 | consultation | `GET /api/v1/consultation/reglements` | `GET /api/consultation/reglements` | FORME | Spring `PageResponse<EncaissementDto>` ; Angular `{reglements[],totalItems}` |
| X2 | consultation | `GET /api/v1/consultation/historique` | `GET /api/consultation/historique` | FORME | Spring `PageResponse<HistoriqueOperation>` ; Angular `{historique[],totalItems}` |
| **DOCUMENTS** | | | | | |
| D9 | documents | `GET /api/v1/documents` (`limit`,`offset`) | `GET /api/documents` (`limit`,`offset`) | FORME | Spring `PageResponse<DocumentPiece>` ; Angular `{documents[],totalItems}` |
| D10 | documents | `POST /api/v1/documents` | `POST /api/documents` | OK* | `DocumentPiece` (upload) |
| D11 | documents | `PATCH /api/v1/documents/{id}/validation` | `PATCH /api/documents/{id}/validation` | OK* | `{statutValidation,commentaire}` |
| **DASHBOARD** | | | | | |
| DA1 | dashboard | `GET /api/v1/dashboard` | `GET /api/dashboard` | OK* | `DashboardMetrics` aligné sur `DashboardData` |
| **REFERENTIELS** | | | | | |
| R1 | referentiels | `GET /api/v1/referentiels` (**agrégé** professions+typesRue+localites) | `GET /api/referentiels/professions` / `/types-rue` / `/localites` (séparés) | URL+FORME | Spring n'a **pas** l'agrégat ni le path unique appelé |
| R2 | referentiels | `GET /api/v1/referentiels/societes` | — | ABSENT | pas de `/referentiels/societes` Spring |
| **ADMIN** | | | | | |
| AD1 | admin | `GET /api/v1/admin/overview` | — | ABSENT | appelé par administration, configuration, consultation, societes-tarifs, incendie-devis/tarif |
| AD2 | admin | `POST /api/v1/admin/utilisateurs` | `POST /api/admin/utilisateurs` | OK* | `UserCreateRequest` → `UserDto` |
| AD3 | admin | `GET (liste utilisateurs)` | `GET /api/admin/utilisateurs` | OK* | `PageResponse<UserDto>` |
| AD4 | admin | `PATCH /api/v1/admin/users/{id}/toggle` | `PATCH /api/admin/utilisateurs/{id}/toggle-statut` | URL | path diffère (`users` vs `utilisateurs`, `toggle` vs `toggle-statut`) |
| AD5 | admin | `PUT /api/admin/utilisateurs/{id}` | `PUT /api/admin/utilisateurs/{id}` | OK* | présent Spring (non appelé FE identifié) |
| AD6 | admin | `PATCH /api/v1/admin/profils/{id}` | — | ABSENT | |
| AD7 | admin | `POST /api/v1/admin/agences` | — | ABSENT | |
| AD8 | admin | `PATCH /api/v1/admin/parametres` (+POST) | — | ABSENT | |
| AD9 | admin | `POST /api/v1/admin/cache/clear` | — | ABSENT | |
| AD10 | admin | `GET /api/v1/architecture/file`, `/architecture/tree` | — | ABSENT | |
| **CONNECTEURS** | | | | | |
| CN1 | admin/connecteurs | CRUD `GET/POST /api/v1/admin/connecteurs`, `PUT/DELETE /{id}`, `POST /{id}/dupliquer`, `PATCH /{id}/activation`, endpoints (POST/PUT/DELETE), `POST /{id}/test`, test endpoint, `POST /connecteurs-console/.../appel`, `GET /{id}/historique` | — | ABSENT (domaine entier) | aucun contrôleur Spring |
| **PRELEVEMENTS** | | | | | |
| PR1 | prelevements | `GET /api/v1/prelevements/lots`, `GET /{id}`, `POST /lots/preparer`, `POST /importer-rejets` | — | ABSENT (domaine entier) | |
| **MRH (souscription FE)** | | | | | |
| M1 | mrh | `POST /api/v1/mrh/devis` | `POST /api/produits/mrh/devis` | FORME | idem P7 |

> `OK*` = compatible sémantiquement ; seule l'absence du préfixe `v1` empêche la résolution
> sous oracle/h2. Les lignes `ABSENT`/`URL`/`FORME` détaillées alimentent les §3/§4/§6.

### 1.4 Résumé chiffré

- **Routes Spring réelles exposées (hors v1) :** auth (4), clients (2), produits AV/MRH/HAYYA/AVJ
  (9), contrats (4 dont 2 alias finance/consultation), consultation (3), encaissements (4),
  documents (3), dashboard (1), referentiels (3), admin utilisateurs (4) ≈ **~37 routes**.
- **Celles réellement versionnées `v1` :** 4 GET AV (profil `sqlite` uniquement).
- **Appels Angular distincts `/api/v1/*` audités : ~70**, dont **~35 sans correspondance
  Spring** (ABSENT) couvrant les domaines entiers **incendie, grêle, td, bordereaux,
  prelevements, connecteurs**, et les routes admin/finance/auth étendues.

---

## 2. CONTRAT API CIBLE (convention `/api/v1/`)

Adopter un **préfixe versionné unique `/api/v1/`** partagé par tous les domaines, sans
réécrire les règles métier (les services/répo existants restent les implémentations).

### 2.1 Convention d'URLs

```
/api/v1/auth/...
/api/v1/clients
/api/v1/contrats/...
/api/v1/assistance-voyage/...
/api/v1/incendie/...
/api/v1/mrh/...
/api/v1/hayya/...
/api/v1/avenir-jeunesse/...
/api/v1/finance/...
/api/v1/admin/...
/api/v1/referentiels
```

### 2.2 Convention HTTP

| Verbe | Sémantique |
|-------|------------|
| GET   | consultation uniquement (aucun effet de bord) |
| POST  | création / traitement (devis, souscription, encaissement, annulation, upload) |
| PUT/PATCH | modification (profil, statut, validation) |
| DELETE | suppression **uniquement** si la suppression métier est autorisée (connecteurs) |

### 2.3 Convention de pagination (à harmoniser — aujourd'hui incohérente)

Deux styles coexistent côté Spring (`page/size` 0-based pour clients/contrats/consultation ;
`limit/offset` pour documents ; `page/pageSize` 1-based pour AV v1) et côté Angular
(`limit/offset` contrats ; `page/pageSize` AV ; `limit/offset` documents).

**Règle cible : un seul contrat.** Proposé (à valider) :
- Paramètres : `page` (1-based) + `pageSize` (défaut 20, max 100).
- Enveloppe page : `{ items: [...], totalItems, page, pageSize, totalPages }`.

⚠️ Changement de pagination = changement d'enveloppe de réponse → **risque de régression
frontend sur chaque écran paginé**. C'est une décision de contrat à trancher explicitement
(voir §8 R-PA-G1).

### 2.4 Convention d'enveloppes de réponse

Deux écoles observées :
- **bare-object** (AV v1 Node-compatible : `AvDevisDto`, `AvDevisPage`, …) — le champ est la
  racine du JSON.
- **enveloppé** (Angular attend `{client}`, `{clients[]}`, `{reglements[]}` pour certains).

**Règle cible (à valider) : choisir UN modèle global** (recommandation : **bare-object**
fidèle au contrat AV v1 existant et au Node legacy, et adapter les attentes Angular), pour
éviter le double-maintenance. La décision exacte est un point de §8.

### 2.5 Convention d'erreurs (déjà en place — à conserver)

`ApiErrorResponse{ status, error, message, path, timestamp, details[] }` via
`GlobalExceptionHandler`. Les nouveaux contrôleurs `v1` **doivent** réutiliser ce handler
(ils y sont soumis par défaut, `@RestControllerAdvice` global). **Aucun** nouveau code ne
doit contourner ce format.

### 2.6 Éléments **hors périmètre** de ce lot
- **Tarification** (AV step 5, Incendie) : **restent non fonctionnels** — bloqués par
  l'absence de grille officielle (R-03). On documente les contrats attendus (§5/§4) sans
  implémenter le calcul, **sans inventer de tarifs**.
- **JWT** : inchangé (mêmes claims, même filtrage).
- **Oracle** : inchangé (pas de DDL, pas de migration).
- **Suppression de routes** : interdite → les routes `/api/*` actuelles sont **préserver**.

---

## 3. ROUTES EXISTANTES À PRÉSERVER (pas de suppression)

Conformément au périmètre, **aucune route existante n'est supprimée**. Le lot 02 **ajoute**
des contrôleurs/sous-routiers versionnés `/api/v1/*` qui **réutilisent les mêmes
services/répertoires** (`ProduitContratService`, `ContratService`, `EncaissementsService`,
`ClientRepository`, `UserRepository`, `AssistanceVoyageV1Service`, …). Les routes
non-versionnées `/api/*` restent servies (back-compat) jusqu'à validation de la v1.

Liste à conserver intacte (référencée ci-dessus §1.3) : les ~37 routes Spring + les 4 routes
AV v1 (sqlite). Le plan de migration (§6) décrit la **coexistence** et la **suspension des
suppressions** tant que la v1 n'est pas validée.

---

## 4. ROUTES NOUVELLES À CRÉER (sous `/api/v1/`)

### 4.1 Nouvelles routes à exposer (mapping de domaines déjà existants, renommage v1)

Ces routes **existeraient déjà** en sémantique ; il suffit de les re-publier sous `/api/v1/*`
en réutilisant le service (aucune logique métier nouvelle) :

| Nouvelle route v1 | Réutilise (service/répo existant) | Note |
|-------------------|------------------------------------|------|
| `POST/GET /api/v1/auth/login` · `/me` · `/refresh` · `/bootstrap-status` | `AuthController` | **harmoniser `/me`** (§6) pour le format `{user}` attendu si choix enveloppé |
| `GET/POST /api/v1/clients` | `ClientController` | harmoniser pagination + enveloppe |
| `GET/POST /api/v1/contrats/...` (recherche, annulation) | `ContratController` | renommer `annulation`→`annuler` **sans retirer l'ancienne** |
| `GET /api/v1/consultation/{reglements,historique,contrats}` | `ConsultationController` | harmoniser enveloppe |
| `POST/GET /api/v1/finance/encaissement` · `/finance/annulation` | `EncaissementsController` + alias | les aliases v1 |
| `GET/POST/PATCH /api/v1/documents...` | `DocumentController` | |
| `GET /api/v1/dashboard` | `DashboardController` | |
| `GET /api/v1/referentiels` (agrégé) + `/referentiels/societes` | `ReferentielController` + `Societe` repo | **nouvelle route agrégée** |
| `GET/POST/PUT/PATCH /api/v1/admin/utilisateurs` (+`toggle-statut`) | `UserController` | renommer vers `users/{id}/toggle` si choix target |
| produits : `POST/GET /api/v1/{mrh,hayya,avenir-jeunesse}/devis(+/{id}/contrat)` | `ProduitContratService` | |

### 4.2 Nouvelles routes **ABSENTES** du backend (à développer — hors ce lot si non validé)

Ces domaines n'ont **aucun** contrôleur Spring. Le lot 02 les **documente** ; leur
implémentation n'est pas réalisée ici (à part la partie AV v1 lecture déjà présente) car
elles impliquent des modules métier non créés ou des grilles absentes :

- **Incendie** (`/api/v1/incendie/*`) — domaine entier absent ; tarification BLOQUÉE (grille).
- **Grêle** (`/api/v1/grele/*`), **TD** (`/api/v1/td/*`) — absents.
- **Bordereaux** (`/api/v1/bordereaux/*`).
- **Prelevements** (`/api/v1/prelevements/*`).
- **Connecteurs** (`/api/v1/admin/connecteurs/*`) + console.
- **Admin étendu** : `/admin/overview`, `/admin/profils/{id}`, `/admin/agences`,
  `/admin/parametres`, `/admin/cache/clear`, `/architecture/{file,tree}`.
- **Finance étendu** : `/finance/adhesions-annulation`, `/finance/pack-annulation/{chercher,confirmer}`.
- **Auth étendu** : `/register`, `/unlock/*`, `/profile`, `/password-change`,
  `/forgot-password`, `/bootstrap-admin`, `/reessayer-agence`.

> Ces items figurent aussi dans le rapport LOT 00. Ils sont **hors périmètre de code** du
> lot 02 : seuls les **contrats** (URL, méthode, DTO, permission, code HTTP) sont définis ici,
> sans implémentation ni simulation.

---

## 5. ASSISTANCE VOYAGE — CONTRATS PRÉCIS

Écran AV (9 étapes). État actuel Spring : `AssistanceVoyageV1Controller` (4 GET, profil
`sqlite`) + `AssistanceVoyageController` (`/api/produits/assistance-voyage` : POST devis,
POST devis/{id}/contrat, GET devis — profil oracle/h2). Les contrats cible `/api/v1/...` :

| # | Fonction AV | Contrat cible (méthode + URL + DTO + permission) | État / disposition |
|---|-------------|---------------------------------------------------|--------------------|
| 1 | **Rechercher client** | `GET /api/v1/clients?q=...&page=1&pageSize=20` → `PageResponse<ClientDto>` | `CONSULTATION_CONTRATS` — déjà existant (renommage v1 + harmonisation) |
| 2 | **Créer devis** | `POST /api/v1/assistance-voyage/devis` → `AvDevisDto` (201) | `SOUSCRIPTION_CREATE` — **nouvelle route v1 écriture** (à développer ; réutilise la création devis AV ; **ne simule pas la prime**) |
| 3 | **Consulter devis** | `GET /api/v1/assistance-voyage/devis/{id}` → `AvDevisDto` (404 si absent) | `CONSULTATION_CONTRATS` — **déjà existant (sqlite)** ; à rendre dispo oracle/h2 |
| 4 | **Liste devis** | `GET /api/v1/assistance-voyage/devis/page` → `AvDevisPage` | `CONSULTATION_CONTRATS` — déjà existant (sqlite) |
| 5 | **Tarification** | `POST /api/v1/assistance-voyage/devis/tarifier` → `{ primeTotale }` | **BLOQUÉ** — grille officielle absente (R-03). Contrat documenté, **non implémenté, pas de simulation**. Garde 501 à prévoir côté FE (R1). |
| 6 | **Consulter garanties / référentiels** | `GET /api/v1/referentiels` (agrégé) ; garanties AV = référentiels produits | `authenticated` — **nouvelle route agrégée** ; ne simule pas de grille |
| 7 | **Souscription** (devis→contrat) | `POST /api/v1/assistance-voyage/contrat/from-devis/{devisId}` → `{ message, numeroPolice, ... }` | `SOUSCRIPTION_CREATE` — correspond à `POST .../devis/{id}/contrat` existant (produits) ; à publier en v1 |
| 8 | **Consulter contrats** | `GET /api/v1/assistance-voyage/contrat/page` → `AvContratPage` ; `GET /contrat/{id}` → `AvContratDto` | `CONSULTATION_CONTRATS` — déjà existants (sqlite) |
| 9 | **Encaissement** | `POST /api/v1/assistance-voyage/encaissement` (ou `/api/v1/finance/encaissement`) → `EncaissementDto` (201) | `FINANCE_ENCAISSEMENT` — le service existe (`EncaissementsService`) ; le path AV `/encaissement` à publier |
| 10 | **Imprimer devis + notice** | `POST /api/v1/assistance-voyage/devis/imprimer` ; `POST .../notice/imprimer` | **ABSENT Spring** — documenté, à développer (gén. PDF) ; **pas de simulation** |

**Endpoints AV absents (documentés, non simulés) :** écriture devis v1 (2), tarifier (5),
statut contrat (`PUT /contrat/{id}/status` — ABSENT), from-devis v1 (7), encaissement AV (9),
imprimer devis/notice (10). Sous oracle/h2, **aucun** endpoint AV écriture/tarification
n'existe (c'est précisément R-02).

---

## 6. MODIFICATIONS PROPOSÉES (PLAN DE MIGRATION — aucun code écrit)

Principe directeur : **coexistence**, **aucune suppression**, **réutilisation des services**.

### 6.1 Stratégie « sous-routier versionné partagé »

Créer une couche de contrôleurs `v1` qui expose `/api/v1/*` en **déléguant** aux
services/répertoires existants, **sans** toucher la logique métier. Deux modalités par route :
- **Type 1 — Renommage v1 (faible risque)** : même sémantique, même service ; publier
  l'URL sous `/api/v1` (ex : dashboard, clients, contrats, consultation, encaissements,
  documents, produits mrh/hayya/avj, admin utilisateurs). Les routes `/api/*` actuelles
  restent. → **régression limitée**.
- **Type 2 — Harmonisation de forme (moyen risque)** : aligner l'enveloppe de réponse sur le
  contrat cible (pagination §2.3, enveloppe §2.4, `/me`). Affecte les écrans paginés et
  l'auth. → **doit être tranché + testé** (voir §7).
- **Type 3 — Nouvelles routes absentes (haut risque, hors périmètre de code)** : domaines
  entiers (incendie, grêle, td, bordereaux, prelevements, connecteurs, admin/finance/auth
  étendus). **Documentées seulement**, non implémentées ici.

### 6.2 Appelés frontend à adapter (sans changer l'URL cible `/api/v1`)

- `auth.service.ts` : `GET /me` attend `{user}` — si le contrat cible = enveloppé, soit
  Spring enveloppe, soit Angular lit le DTO brut. **Décision unique** (§8 R-PA-G1).
- `client.service.ts` / `contrat.service.ts` / `documents` / `consultation` : passer du
  couple `limit/offset` à `page/pageSize` si le contrat cible §2.3 est retenu.
- `external-connector`, `bordereaux`, `prelevements`, `grele`, `td`, `incendie` : restent
  **non fonctionnels** tant que le Type 3 n'est pas implémenté ; le FE doit continuer à
  surfer les 404 via `getApiErrorMessage` (jamais de faux succès).
- `attente-agence.component.ts` : corriger le seul path non-v1 (`/api/auth/reessayer-agence`).

### 6.3 Risques de régression identifiés
1. **Pagination** (le plus sensible) : tout changement `limit/offset`↔`page/pageSize` casse
   les écrans paginés si FE/BE ne sont pas changés **ensemble**.
2. **Enveloppe `/me` et `clients`** : l'auth persist (R-05) dépend de la forme `/me`.
3. **Coexistence v1 + non-v1** : deux préfixes servent les mêmes services → garantir pas de
   double-binding Spring (mêmes `@RequestMapping` dédupliqués par préfixe) et pas de
   conflit de beans.
4. **Profil `sqlite`** : les 4 GET AV v1 n'existent que sous `sqlite`. Les publier sous
   `oracle`/`h2` exige que le service (`AssistanceVoyageV1Service`) soit actif partout ou
   qu'un équivalent soit branché — à vérifier sans toucher au schéma Oracle.
5. **Permissions** : chaque nouvelle route v1 **doit** reprendre exactement le
   `@PreAuthorize` du service cible (pas d'élargissement d'habilitation).

---

## 7. TESTS À EXÉCUTER (plan)

Règle du lot : **« un contrôleur qui existe ne vaut pas un endpoint fonctionnel. »**

### 7.1 Tests Spring (MockMvc / `@WebMvcTest` ou IT)
Pour **chaque** route v1 publiée (Type 1 + 2) :
- URL + méthode résolues (2xx attendu) ; **404** attendu pour les ABSENT (verrouille le
  contrat : on prouve l'absence, pas un faux vert).
- **Permission** : appel sans token → 401 ; token sans l'autorité → 403 ; autorité correcte → 2xx.
- **Format d'erreur** : payload invalide → 400 avec `ApiErrorResponse` (details non vides) ;
  ressource absente → 404.
- **Pagination** : `page/pageSize` bornes (défaut 20, max 100), `totalItems`/`totalPages` cohérents.
- **Idempotence** : `POST /finance/encaissement` avec `X-Idempotency-Key` identique → 1 écriture.
- **Coexistence** : `/api/*` (ancien) et `/api/v1/*` (nouveau) répondent tous deux.
- Profil : exécuter sous `h2` ; **ne PAS conclure oracle** sur H2 (contrainte).

### 7.2 Tests Angular
- Vérifier les **URLs exactes** et **structures de réponse** attendues de chaque service
  (match contre les DTOs cible §2).
- Les domaines ABSENT (incendie/grêle/td/bordereaux/prelevements/connecteurs) : affirmer
  que le composant **surfe** l'erreur (404 → `getApiErrorMessage`), **pas** un succès.
- Auth : persistance `/me` et refresh cohérents avec le format retenu (§2.4).
- Pagination : chaque écran lit les champs du contrat cible §2.3.

### 7.3 Grille de non-régression
- `mvn test` (suite existante, ~10/10) doit rester verte.
- `npm test` (suite FE) + `build:frontend` verts.
- Toute route ABSENT reste **explicitement** testée en 404 (pas de vert masqué).

---

## 8. RISQUES ET DÉPENDANCES

### 8.1 Décisions de contrat à trancher **avant** codage (bloquantes)

- **R-PA-G1 — Pagination cible.** Retenir `page/pageSize` (1-based, `items/totalItems/
  page/pageSize/totalPages`) et l'appliquer **symétriquement** FE + BE, **ou** conserver les
  styles actuels par écran. *Impact : tous les écrans paginés.*
- **R-PA-G2 — Enveloppe de réponse.** Modèle **bare-object** (fidèle AV v1/Node, recommandé)
  vs **enveloppé** (`{client}`, `{clients[]}`, …). *Impact : auth `/me`, clients,
  consultation, documents, produits.*
- **R-PA-G3 — Portée de ce lot.** (a) **Type 1 + 2 seulement** (renommer/aligner ce qui
  existe), laissant Type 3 (domaines absents) documentés mais non codés ; ou (b) inclure
  certains Type 3. *Recommandation : (a), conformément au périmètre « ne pas modifier les
  autres modules métier ».*

### 8.2 Dépendances / risques
- **Grille tarifaire officielle absente (R-03)** : la tarification AV/Incendie reste
  **non fonctionnelle**. Le lot 02 **n'invente aucun tarif** et ne déclare aucune fonction
  de calcul opérationnelle.
- **Oracle** : aucune validation de route v1 n'est conclue sur H2 (contrainte). Le passage
  `oracle` de `AssistanceVoyageV1Service` (actuellement `sqlite`) doit être validé sans
  toucher au schéma.
- **Profil `sqlite`** : le chemin DB `../database/bancassurance_v3.sqlite` est absent dans
  V4 (R-06) — hors lot 02 mais à ne pas aggraver.
- **Coexistence double-préfixe** : risque de double-binding/beans si les contrôleurs v1
  dupliquent mal les mappings (à contrôler au build, §6.3.3).
- **Permissions** : tout nouvel endpoint v1 reprend le `@PreAuthorize` cible — aucun
  élargissement d'habilitation (exigence sécurité du lot 00).
- **R-05** : forme de `/me` et auth étendu (register/unlock/profile/…) — traités par
  R-PA-G2 ; l'auth étendu reste **ABSENT** tant que non codé.

### 8.3 Hors périmètre explicite
Oracle, règles tarifaires, autres modules métier, JWT, migrations globales automatiques,
suppression de routes — tous **inchangés** dans ce lot.

---

## 9. CONCLUSION & DEMANDE DE VALIDATION

L'audit en lecture seule est complet (matrice §1, contrat cible §2, AV §5). **Aucune
modification de code n'a été effectuée.** Pour passer à l'implémentation, il faut valider :
1. Les 3 décisions de contrat **R-PA-G1/G2/G3** (pagination, enveloppe, portée).
2. L'ordre d'exécution proposé : **Type 1 (renommage v1, faible risque) → Type 2
   (harmonisation de forme) → tests §7**, en gardant toutes les routes `/api/*` actuelles.
3. Le traitement des **ABSENT** : documentés (ce rapport) ; codés uniquement si
   explicitement inclus dans R-PA-G3(b) — par défaut **non inclus**.

**En attente de validation avant toute modification de code.**
