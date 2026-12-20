# LOT 3 — État de lieu & état d'avancement par module (V4)

> **Date** : 2026-12-20
> **Périmètre** : backend Spring Boot (controllers + services + tests) et frontend Angular (services + composants + routes)
> **Référence** : BancassV4 (BancassV4/backend + BancassV4/frontend)

---

## 1. Synthèse exécutive

| Indicateur | Valeur |
|---|---|
| Tests backend (Maven surefire) | **138 / 138 vert**, BUILD SUCCESS |
| Tests frontend (Karma/Jest) | **AUCUN runneure configuré** (0 .spec.ts, pas de test script dans package.json) |
| Git status | `M JwtService.java` (fix fallback secret JWT, non commité) ; `?? BASELINE_API_V4.md`, `?? LOT0_PROTECTION_PROJET_V4.md` (non trackés) |
| Profil DB par défaut | H2 in-memory Oracle mode (`ddl-auto:none`, `schema-legacy-h2.sql` + `data.sql`) |
| Règle Legacy-First | **Violation active** sur : AV (MAX+1 `prochainSourceId`), Produit (table `PRODUITS` ≠ `PRODUIT`), colonnes `MrhProposition/MrhContrat/MrhDetail` |
| Mail DBA | **ANNULÉ définitivement** (non à contacter) |

---

## 2. Matrice module par module

Légende :
- 🟢 = backend + frontend alignés, tests verts
- 🟡 = backend présent mais gaps contractuels (endpoints absents côté backend, ou violations Legacy-First)
- 🔴 = frontend présent mais backend **ABSENT** (appel 404 garanti)
- ⚪ = module gelé / en attente (grilles officielles)

| # | Module | Backend (path) | Endpoints V1 | Frontend (fichiers) | Statut | Notes |
|---|--------|---------------|--------------|---------------------|--------|-------|
| 1 | **Auth / Session** | `AuthV1Controller` `/api/v1/auth` | `POST /login` · `GET /me` · `POST /refresh` · `GET /bootstrap-status` | `auth.service.ts` · `login.component.ts` · `mot-de-passe*.component.ts` · `profil.component.ts` · `attente-agence.component.ts` | 🟡 | **ABSENT côté backend** : `POST /register` · `POST /unlock/request` · `POST /unlock/verify` · `POST /unlock/reset` · `PUT /profile` · `POST /password-change` · `POST /forgot-password` · `POST /api/auth/reessayer-agence` (v0) |
| 2 | **Clients** | `ClientV1Controller` `/api/v1/clients` | `GET /` (paginé) · `POST /` · `GET /par-piece/{identifiant}` | `client.service.ts` · `consultation.component.ts` · `av-client.component.ts` · `incendie-client.component.ts` · `tls-client.component.ts` | 🟢 | Aligné. Gaps mineurs : `ncompte`/`datNaiss` absents du DTO backend (documenté) |
| 3 | **Contrats (gestion)** | `ContratV1Controller` `/api/v1/contrats` | `GET /recherche` · `GET /consultation/contrats` · `POST /{id}/annulation` · `POST /finance/annulation` | `contrat.service.ts` · `gestion-contrats.component.ts` · `souscription.component.ts` | 🟡 | **ABSENT côté backend** : `POST /souscription` · `POST /projet` (appelés par `contrat.service.ts:118,126`) — frontend renvoie erreur 404 |
| 4 | **Consultation** | `ConsultationV1Controller` `/api/v1/consultation` | `GET /reglements` · `GET /historique` · `GET /contrats` | `consultation.component.ts` · `recherche-contrats.component.ts` | 🟢 | Aligné (filtres détaillés legacy absents, documenté) |
| 5 | **Dashboard** | `DashboardV1Controller` `/api/v1/dashboard` | `GET /` | `dashboard.component.ts` | 🟢 | Métiques + répartition produits + récents ; filtres/export legacy absents (non bloquant) |
| 6 | **Documents** | `DocumentV1Controller` `/api/v1/documents` | `GET /` (paginé) · `POST /` · `PATCH /{id}/validation` | `documents.component.ts` | 🟢 | Aligné |
| 7 | **Encaissements** | `EncaissementsV1Controller` `/api/v1/encaissements` | `POST /` · `POST /finance/encaissement` · `GET /` · `GET /statistiques` | `finance.component.ts` (partiel) | 🟢 | Aligné. Les routes `/api/v1/finance/encaissement` sont des alias |
| 8 | **Référentiels** | `ReferentielV1Controller` `/api/v1/referentiels` | `GET /` (agrégat) · `/professions` · `/types-rue` · `/localites` · `/polices` | Appelé par : `av-client` · `incendie-client` · `tls-client` · `td-souscription` · `bordereaux` · `consultation` | 🟢 | Agrégat `ReferentielsAggregated` construit par délégation au legacy — aucune donnée inventée |
| 9 | **Utilisateurs (Admin)** | `UtilisateursV1Controller` `/api/v1/admin/utilisateurs` | `GET /` · `POST /` · `PUT /{id}` · `PATCH /{id}/toggle-statut` | `administration.component.ts` (onglets utilisateurs/profils/agences/paramètres) | 🟡 | **ABSENT côté backend** : `GET/POST /societes` · `GET/POST /agences` · `GET/PATCH/POST /parametres` · `GET /overview` · `POST /cache/clear` (toutes appelées par `administration.component.ts:515-743`) |
| 10 | **MRH (Mutuelle Retraite Habitants)** | `MrhV1Controller` `/api/v1/produits/mrh` · `MrhController` `/api/v1/mrh/propositions` | `POST /devis` · `POST /devis/{devisId}/contrat` · `GET /devis` | `mrh.service.ts` · `mrh-parcours.service.ts` · `client-mrh.component.ts` · `mrh-wizard.component.ts` | 🟡 | Backend présent ; **violation Legacy-First** : colonnes `MrhProposition/MrhContrat/MrhDetail` non alignées legacy ; `MrhTarifService` formule + constantes V015 inventées ; audit complet (6 livrables doc) terminé — refactoring en attente grilles officielles |
| 11 | **Hayya** | `HayyaV1Controller` `/api/v1/produits/hayya` · `HayyaController` `/api/produits/hayya` | `POST /devis` · `POST /devis/{devisId}/contrat` · `GET /devis` | `hayya.service.ts` · `hayya.component.ts` · `hayya-devis.component.ts` · `hayya-souscription.component.ts` · `hayya-contrat.component.ts` | 🟡 | Backend présent (taux 0.14, frais 80, 11/11 tests V3) ; **gelé en attente grille officielle** ; violation Legacy-First : table `CONTRATS_HAYYA` (non legacy) |
| 12 | **AVJ (Avenir Jeunesse)** | `AvenirJeunesseV1Controller` `/api/v1/produits/avenir-jeunesse` · `AvenirJeunesseController` `/api/avj` | V1 : `POST /devis` · `POST /devis/{devisId}/contrat` · `GET /devis` ; Legacy `/api/avj` : 12 endpoints (devis, tarifier, contrat, adherents, contrats/{id}) | Frontend AVJ : pas de composants dédiés (géré via pattern MRH-like) | 🔴→🟡 | Commit `f43f13d5` **ROLLBACK** (annulé) ; tag `v4.1.0-avj-module` supprimé ; **à recréer Legacy-First** — tables `DEVIS_AVJ/CONTRATS_AVJ/GARANTIE_AVJ/TARIF_AVJ/TAUXGAR_AVJ` sont hors legacy (nouvelles tables interdites) |
| 13 | **Assistance Voyage (AV)** | `AssistanceVoyageV1Controller` `/api/v1/assistance-voyage` (9 endpoints) · `AssistanceVoyageProductV1Controller` `/api/v1/produits/assistance-voyage` (3) · `AssistanceVoyageController` `/api/produits/assistance-voyage` (3) | V1 : `POST /devis/tarifier` · `POST /devis` · `GET /devis/page` · `GET /devis/{id}` · `POST /contrat` · `GET /contrat/page` · `GET /contrat/{id}` · `PUT /contrat/{id}/status` · `POST /contrat/from-devis/{id}` | `assistance-voyage.service.ts` · `av-parcours.service.ts` · `av-client.component.ts` · `av-devis.component.ts` · `av-tarif.component.ts` | 🟡 | **3 méthodes ABSENTES backend** appelées par frontend : `encaissement()` · `imprimerDevis()` · `imprimerNotice()` ; **violation Legacy-First** : `DevisAssistanceVoyageRepository.prochainSourceId()` (MAX+1 au lieu de SEQUENCE) ; PDF factice (TODO R-08/P-01, P-02) |
| 14 | **Grêle** | **ABSENT** (`GreleController` n'existe pas) | — | `grele.service.ts` (`/api/v1/grele`) · `grele.component.ts` · `grele-devis.component.ts` · `grele-contrat.component.ts` · `grele-souscription.component.ts` | 🔴 | Backend complet ABSENT ; frontend scaffoldé (LOT Grele/TD frontend-only) ; prime non calculable sans grille ; **en attente grille officielle** |
| 15 | **TD (Tout Dommages)** | **ABSENT** (`TdController` n'existe pas) | — | `td.service.ts` (`/api/v1/td`) · `td.component.ts` · `td-devis.component.ts` · `td-contrat.component.ts` · `td-souscription.component.ts` | 🔴 | Backend complet ABSENT ; frontend scaffoldé ; prime TD volontairement non calculée (pas de grille) ; **en attente grille officielle** |
| 16 | **Incendie** | **ABSENT** (`IncendieController` n'existe pas) | — | `incendie.service.ts` (`/api/v1/incendie`) · `incendie-parcours.service.ts` · 5 composants (`incendie.component` · `incendie-devis` · `incendie-tarif-inc` · `incendie-aliment` · `incendie-contrat` · `incendie-client`) · `incendie-tarif-inc.component.ts` | 🔴 | Backend complet ABSENT ; écran tarif `/tarifs/incendie` appelé par `incendie-tarif-inc.component.ts` (501 grille absente, documenté) ; **en attente grille officielle + module backend** |
| 17 | **TLS (Téléphone)** | Pas de contrôleur dédié TLS trouvé | — | `tls-client.component.ts` · `tls-parcours.service.ts` | ⚪ | Frontend : étape 1 (client) uniquement ; backend TLS non développé ; **gelé** |
| 18 | **Prélèvements** | **ABSENT** (pas de `PrelevementsController`) | — | `prelevements.component.ts` (`/api/v1/prelevements/lots`, `/lots/preparer`) | 🔴 | LOT 11 V3 validé (11/11) ; backend V4 non développé ; PAIN.002/XML + éligibilité millimes à planifier |
| 19 | **Transferts** | Pas de contrôleur dédié | — | `transferts.component.ts` | ⚪ | Frontend-only ; backend non développé |
| 20 | **Bordereaux** | **ABSENT** (pas de `BordereauxController`) | — | `bordereaux.component.ts` (`/api/v1/bordereaux/imprimer` · `/referentiels` · `GET /api/v1/referentiels/societes`) | 🔴 | Legacy JasperReports vs PdfService par contratId — gap majeur documenté (ECRAN7_BORDEAUX_RAPPORT.md) |
| 21 | **Finance (annulations pack/police)** | **ABSENT** (pas de `FinanceController` pour pack-annulation) | — | `finance.component.ts` (`/api/v1/finance/adhesions-annulation` · `/pack-annulation/chercher` · `/pack-annulation/confirmer`) | 🔴 | Backend absent ; appel 404 garanti |
| 22 | **Architecture** | **ABSENT** (pas de `ArchitectureController`) | — | `administration.component.ts:743,750` (`/api/v1/architecture/file` · `/tree`) | 🔴 | Backend absent |
| 23 | **Administration (sociétés/agences/profils/paramètres)** | **ABSENT** en partie (voir ligne 9) | — | `administration.component.ts` · `configuration.component.ts` · `societes-tarifs.component.ts` | 🟡 | `GET /societes` · `/agences` · `/profils` · `/parametres` · `/overview` · `/cache/clear` tous absents du backend V4 |

---

## 3. Gaps critiques par module (action requise)

### 3.1 Auth (ligne 1)
| Endpoint absent | Frontend appelant | Impact |
|---|---|---|
| `POST /api/v1/auth/register` | `auth.service.ts:125` | Inscription impossible |
| `POST /api/v1/auth/unlock/request` | `auth.service.ts:129` | Déverrouillage absent |
| `POST /api/v1/auth/unlock/verify` | `auth.service.ts:133` | Vérification code absent |
| `POST /api/v1/auth/unlock/reset` | `auth.service.ts:137` | Reset par token absent |
| `PUT /api/v1/auth/profile` | `auth.service.ts:145` | Mise à jour profil impossible |
| `POST /api/v1/auth/password-change` | `auth.service.ts:153` | Changement mdp impossible |
| `POST /api/v1/auth/forgot-password` | `auth.service.ts:157` | Mdp oublié absent |
| `POST /api/auth/reessayer-agence` | `attente-agence.component.ts:128` | Réessai agence 404 |

### 3.2 Contrats (ligne 3)
| Endpoint absent | Frontend appelant | Impact |
|---|---|---|
| `POST /api/v1/contrats/souscription` | `contrat.service.ts:118` | Souscription directe 404 |
| `POST /api/v1/contrats/projet` | `contrat.service.ts:126` | Enregistrement projet 404 |

### 3.3 Administration (lignes 9, 23)
| Endpoint absent | Frontend appelant | Impact |
|---|---|---|
| `GET/POST /api/v1/admin/societes` | `administration.component.ts:515` | Liste sociétés 404 |
| `GET /api/v1/admin/profils` | `administration.component.ts:531` | Liste profils 404 |
| `GET/POST /api/v1/admin/agences` | `administration.component.ts:547,708` | Liste/CRUD agences 404 |
| `GET/PATCH/POST /api/v1/admin/parametres` | `administration.component.ts:553,726` · `configuration.component.ts:165,261` | Paramètres 404 |
| `GET /api/v1/admin/overview` | `administration.component.ts:104` · `consultation.component.ts:375` · `incendie-devis:222` · `societes-tarifs:212` | Vue d'ensemble 404 |
| `POST /api/v1/admin/cache/clear` | `configuration.component.ts:133` | Purge cache 404 |

### 3.4 Assistance Voyage (ligne 13)
| Endpoint absent | Frontend appelant | Impact |
|---|---|---|
| `POST /api/v1/assistance-voyage/encaissement` | `assistance-voyage.service.ts` (méthode `encaissement()`) | Encaissement AV 404 |
| `POST /api/v1/assistance-voyage/imprimer-devis` | `assistance-voyage.service.ts` (méthode `imprimerDevis()`) | PDF devis AV 404 (factice) |
| `POST /api/v1/assistance-voyage/imprimer-notice` | `assistance-voyage.service.ts` (méthode `imprimerNotice()`) | PDF notice AV 404 (factice) |
| — | — | **Violation Legacy-First** : `prochainSourceId()` = MAX+1 (devrait être `SEQ_DEVIS_ASSIST` SEQUENCE) |
| — | — | `imprimerDevis/imprimerNotice` = PDF factice (R-08/P-01, P-02) — à implémenter |

### 3.5 Modules entièrement absents du backend (lignes 14, 15, 16, 18, 20, 21, 22)
| Module | URL frontend | Comptage endpoints à créer |
|---|---|---|
| Grêle | `/api/v1/grele` | ≥ 6 (devis, contrats, tarifier, transformer) |
| TD | `/api/v1/td` | ≥ 6 (idem Grêle) |
| Incendie | `/api/v1/incendie` | ≥ 6 + `/api/v1/incendie/aliment` |
| Prélèvements | `/api/v1/prelevements/lots` · `/preparer` | ≥ 2 |
| Bordereaux | `/api/v1/bordereaux/imprimer` · `/referentiels` | ≥ 2 |
| Finance pack | `/api/v1/finance/adhesions-annulation` · `/pack-annulation/*` | ≥ 3 |
| Architecture | `/api/v1/architecture/file` · `/tree` | ≥ 2 |

**Total endpoints backend manquants : ≈ 30+**

---

## 4. Conformité Legacy-First

Règle (décision 2026-12-17) : pointer sur tables legacy (PROPOSITION, ADHESION, ASSURE, DETAIL_MRH, GARANTIE_MRH, DETAIL_AVJ, GARANTIE_AVJ, etc.) ; utiliser SEQUENCE Oracle (non MAX+1) ; mêmes noms de colonnes legacy ; pas de `legacy_numero` ; pas de V013-V016.

| Module | Statut | Violation |
|---|---|---|
| AV | 🔴 | `DevisAssistanceVoyageRepository.procheinSourceId()` = MAX+1 ; table `DEVIS_ASSISTANCE_VOYAGE` (nouvelle table) ; `CONTRATS_ASSISTANCE_VOYAGE` (nouvelle table) ; `legacy_numero` présent |
| MRH | 🔴 | Colonnes `MrhProposition/MrhContrat/MrhDetail` non alignées legacy ; formule + constantes `MrhTarifService` inventées (V015) ; table `DEVIS_MRH`/`CONTRATS_MRH` (V015) |
| AVJ | 🔴 | Commit `f43f13d5` rollback (nouvelles tables `DEVIS_AVJ/CONTRATS_AVJ/GARANTIE_AVJ/TARIF_AVJ/TAUXGAR_AVJ`) ; à recréer Legacy-First |
| Produit | 🔴 | Mismatch MAJEUR : table `PRODUITS` ≠ `PRODUIT` (legacy) ; colonnes non conformes |
| Hayya | ⚠️ | Table `CONTRATS_HAYYA` (non legacy) — gelé, à corriger |
| Grêle / TD / Incendie | ⚪ | Non développés — doivent être Legacy-First dès la création |

**Aucun module n'est conforme Legacy-First à ce jour.**

---

## 5. État des tests

### Backend (Maven surefire)
```
Tests run: 138, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```
19 fichiers de test couvrant : `AssistanceVoyageV1ControllerIntegrationTest` (8/8) · `MrhV1ControllerTest` · `HayyaV1ControllerTest` · `AvjV1ControllerTest` · `ContratV1ControllerTest` · `DashboardV1ControllerTest` · `DocumentV1ControllerTest` · `EncaissementsV1ControllerTest` · `ReferentielV1ControllerTest` · `UtilisateursV1ControllerTest` · `AuthV1ControllerTest` · `AssistanceVoyageServiceTest` · `MrhServiceTest` · `AvjServiceTest` · `EncaissementsServiceTest` · `OracleH2IntegrationTest` · `ClientJpaMappingH2IT` · `AssistanceVoyageProductV1ControllerTest` · `MrhPropositionsSecurityTest`

### Frontend (Karma/Jest)
**Aucun runneure configuré.** Zéro fichier `.spec.ts`. Pas de script `test` dans `package.json`. Pas d'architecte de test dans `angular.json`.
`tsc --noEmit` : EXIT 0 (compilation propre)
`ng build` : EXIT 0 (build VERT)

> Le « 87/87 » ou « 138/138 » cité dans les rapports précédents se réfère exclusivement aux tests **backend** (Maven), pas frontend.

---

## 6. Notes de sécurité

| Point | Détail | Action |
|---|---|---|
| `data.sql` ligne 2 | Hash BCrypt versionné **hardcodé** (mot de passe `admin`/`password`) | Remplacer par générateur aléatoire au démarrage (`data.sql` → `@PostConstruct`) |
| `JwtService.java` | Fix `WeakKeyException` (fallback `Jwts.SIG.HS256.key().build()` si `JWT_SECRET` null) | **Non commité** — à intégrer dans le prochain commit |
| CORS (`SecurityConfiguration:85`) | `source.registerCorsConfiguration("/api/**", config)` — vérifier list origins en prod | Audit en attente |
| Mail DBA | ANNULÉ définitivement — ne pas contacter | Règle figée |

---

## 7. Plan de correction recommandé

### Phase A — Backend gaps critiques (endpoints absents appelés par le frontend existant)
| Priorité | Tâche | Effort estimé |
|---|---|---|
| A1 | `AuthV1Controller` : ajouter `POST /register`, `POST /unlock/request|verify|reset`, `PUT /profile`, `POST /password-change`, `POST /forgot-password`, `POST /reessayer-agence` | Moyen (7 endpoints) |
| A2 | `ContratV1Controller` : ajouter `POST /souscription`, `POST /projet` | Faible (2 endpoints, logique existe dans legacy) |
| A3 | Nouveau `AdminV1Controller` : `GET/POST /societes`, `GET /profils`, `GET/POST /agences`, `GET/PATCH/POST /parametres`, `GET /overview`, `POST /cache/clear` | Moyen (8 endpoints) |
| A4 | Nouveau `PrelevementsV1Controller` : `GET /lots`, `POST /lots/preparer` | Moyen |
| A5 | Nouveau `BordereauxV1Controller` : `GET /imprimer`, `GET /referentiels` | Moyen |
| A6 | Nouveau `FinanceV1Controller` : `GET/POST /adhesions-annulation`, `POST /pack-annulation/chercher`, `POST /pack-annulation/confirmer` | Moyen |
| A7 | Nouveau `ArchitectureV1Controller` : `GET /file`, `GET /tree` | Faible |

### Phase B — Modules produit Legacy-First (création backend + refactoring)
| Priorité | Tâche | Dépendance |
|---|---|---|
| B1 | `GreleV1Controller` : `/api/v1/grele` (6 endpoints) — tables legacy uniquement | Grille officielle Grêle |
| B2 | `TdV1Controller` : `/api/v1/td` (6 endpoints) — tables legacy uniquement | Grille officielle TD |
| B3 | `IncendieV1Controller` : `/api/v1/incendie` (6 endpoints) — tables legacy uniquement | Grille officielle Incendie |
| B4 | Refactor AV → Legacy-First : `prochinSourceId` MAX+1 → SEQUENCE `SEQ_DEVIS_ASSIST` ; tables `DEVIS_ASSISTANCE_VOYAGE` → `PROPOSITION` (si existe) ou `DEVIS_ASSIST` (si legacy) ; suppression `legacy_numero` | Audit Legacy-First AV (à faire) |
| B5 | Refactor MRH → Legacy-First : colonnes alignées legacy ; `DEVIS_MRH` → `PROPOSITION` ; `CONTRATS_MRH` → `ADHESION` ; formule `MrhTarifService` à valider | Grille MRH officielle |
| B6 | Recréer AVJ Legacy-First (post-rollback) : `DETAIL_AVJ` + `GARANTIE_AVJ` + `PARAM_GARANTIE_AVJ` (séquences `ID_DETAIL_AVJ`, `ID_GARANTIE_AVJ`) | Tables legacy confirmées existantes |
| B7 | `AssistanceVoyageV1Controller` : ajouter `POST /encaissement`, `POST /imprimer-devis`, `POST /imprimer-notice` | R-08 (PDF réel) |

### Phase C — Tests frontend (Karma/Jest)
| Tâche | Effort |
|---|---|
| Configurer Karma + Jasmine (Angular 19 default) ou Jest + Jest-preset-angular | Moyen |
| Écrire au minimum les specs pour : `auth.service.ts` · `client.service.ts` · `contrat.service.ts` · `grele.service.ts` · `td.service.ts` · `incendie.service.ts` · `hayya.service.ts` · `assistance-voyage.service.ts` | Moyen |

### Phase D — Sécurité
| Tâche | Effort |
|---|---|
| Remplacer hash BCrypt hardcodé `data.sql` ligne 2 par hash aléatoire à démarrage | Faible |
| Commit `JwtService.java` (fix WeakKeyException) | Trivial |

---

## 8. Résumé par module — état d'avancement

| Module | Backend | Frontend | Tests | Legacy-First | Verdict |
|--------|---------|----------|-------|--------------|---------|
| Auth | 🟡 (7 endpoints absents) | 🟢 | 🟢 | 🟢 | Finaliser Phase A1 |
| Clients | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Contrats | 🟡 (2 endpoints absents) | 🟢 | 🟢 | 🟢 | Finaliser Phase A2 |
| Consultation | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Dashboard | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Documents | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Encaissements | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Référentiels | 🟢 | 🟢 | 🟢 | 🟢 | OK |
| Admin (utilisateurs) | 🟢 | 🟢 | 🟢 | 🟢 | OK (utilisateurs uniquement) |
| Admin (sociétés/agences/profils/paramètres) | 🔴 (8 endpoints absents) | 🟢 | 🔴 | 🟢 | Phase A3 |
| MRH | 🟡 (viol. Legacy-First) | 🟢 | 🟢 (11/11 V3) | 🔴 | Phase B5 |
| Hayya | 🟡 (gelé) | 🟢 | 🟢 (11/11 V3) | 🟡 | En attente grille |
| AVJ | 🔴 (rollback) | ⚪ | 🟢 (11/11 V3) | 🔴 | Phase B6 |
| Assistance Voyage | 🟡 (3 endpoints absents + violation) | 🟢 | 🟢 (34/34) | 🔴 | Phase B4 + B7 |
| Grêle | 🔴 (absent) | 🟢 | 🔴 | ⚪ | Phase B1 (grille requise) |
| TD | 🔴 (absent) | 🟢 | 🔴 | ⚪ | Phase B2 (grille requise) |
| Incendie | 🔴 (absent) | 🟢 | 🔴 | ⚪ | Phase B3 (grille requise) |
| TLS | ⚪ (non développé) | 🟢 (étape 1) | ⚪ | ⚪ | Gelé |
| Prélèvements | 🔴 (absent) | 🟢 | 🔴 | 🟢 | Phase A4 |
| Transferts | ⚪ (non développé) | 🟢 | ⚪ | ⚪ | Gelé |
| Bordereaux | 🔴 (absent) | 🟢 | 🔴 | 🟢 | Phase A5 |
| Finance pack | 🔴 (absent) | 🟢 | 🔴 | 🟢 | Phase A6 |
| Architecture | 🔴 (absent) | 🟢 | 🔴 | 🟢 | Phase A7 |

---

## 9. Prochaines étapes immédiantes

1. **Valider ce rapport** (état de lieu complet par module)
2. **Choisir une phase** (A, B, C ou D) pour démarrer
3. **Phase A** est la plus urgente : 30+ endpoints backend absents bloquent les écrans frontend existants
4. **Phase B** est bloquée sur grilles officielles (Grêle/TD/Incendie) sauf pour AV/MRH/AVJ (refactoring Legacy-First)
5. **Phase C** (tests frontend) peut démarrer indépendamment
6. **Phase D** (sécurité) est rapide et non bloquante

> **Attention** : Aucun commit, tag ou push ne sera effectué sans confirmation explicite de l'utilisateur.
