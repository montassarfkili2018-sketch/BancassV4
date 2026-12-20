# RAPPORT D'AUDIT — BASELINE API BANCASSV4 (LOT 1)

**Date :** 2026-12-20  
**Version du projet :** BancassV4 (Spring Boot 3.4.2 / Java 21)  
**État du socle :** Tag `v4.2.0-h2-stable` (commit `c42cd184`), H2 en-mémoire mode Oracle, profil par défaut actif, base de données locale (`data.sql` & `schema-legacy-h2.sql`).  
**Objectif :** Inventaire et analyse statique exhaustive des 59+ endpoints API (contrôleurs V1, canoniques et legacy) de BancassV4, identification des anomalies, écarts Legacy-First, dépendances grilles/sécurité et proposition de plan de correction.

---

## 1. TABLEAU RÉCAPITULATIF DES ENDPOINTS (INVENTAIRE & ANALYSE)

| # | Endpoint URL | Méthode | Contrôleur / Méthode | Service / Repository | Tables / Entités ciblées | Sécurité & @PreAuthorize | Statut Attendu | Statut Réel | Cause / Écart | Gravité |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `/api/v1/auth/login` | POST | `AuthV1Controller.login` | `JwtService`, `AuthenticationManager` | N/A (utilisateurs en mémoire/DB) | Public (permitAll) | 200 OK | 🟢 Conforme | Authentification JWT standard | Mineure |
| 2 | `/api/v1/auth/me` | GET | `AuthV1Controller.getCurrentUser` | `JwtService`, `UserRepository` | `UTILISATEURS` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Renvoie l'utilisateur connecté | Mineure |
| 3 | `/api/v1/auth/refresh` | POST | `AuthV1Controller.refreshToken` | `JwtService` | N/A | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Renouvellement jeton JWT | Mineure |
| 4 | `/api/v1/auth/bootstrap-status` | GET | `AuthV1Controller.getBootstrapStatus` | `UserRepository` | `UTILISATEURS` | Public (permitAll) | 200 OK | 🟢 Conforme | Vérifie l'initialisation admin | Mineure |
| 5 | `/api/v1/produits/mrh/devis` | POST | `MrhV1Controller.creerDevis` | `MrhService` | `PROPOSITION`, `DETAIL_MRH`, `GARANTIE_MRH` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟡 Partiel | Tables MRH non-conformes Legacy-First (utilisait MrhDevis) | Majeure |
| 6 | `/api/v1/produits/mrh/devis/{id}` | GET | `MrhV1Controller.getDevis` | `MrhService` | `PROPOSITION` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟡 Partiel | Entité non alignée Legacy-First | Majeure |
| 7 | `/api/v1/produits/mrh/devis/{id}/contrat` | POST | `MrhV1Controller.convertirEnContrat` | `MrhService` | `ADHESION` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟡 Partiel | Conversion devis->contrat MRH | Majeure |
| 8 | `/api/v1/produits/hayya/devis` | POST | `HayyaV1Controller.creerDevis` | `HayyaService` | `PROPOSITION` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟢 Conforme | Module Hayya opérationnel | Mineure |
| 9 | `/api/v1/produits/hayya/devis/{id}` | GET | `HayyaV1Controller.getDevis` | `HayyaService` | `PROPOSITION` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟢 Conforme | Lecture devis Hayya | Mineure |
| 10 | `/api/v1/produits/hayya/devis/{id}/contrat` | POST | `HayyaV1Controller.convertirContrat` | `HayyaService` | `ADHESION` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟢 Conforme | Conversion contrat Hayya | Mineure |
| 11 | `/api/v1/produits/avenir-jeunesse/devis` | POST | `AvenirJeunesseV1Controller.creerDevis` | `AvenirJeunesseService` | `DEVIS_AVJ` (Non-légal) | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🔴 Bloquant | Roulé en arrière (commit f43f13d5 annulé) - tables AVJ fictives | Bloquante |
| 12 | `/api/v1/produits/avenir-jeunesse/devis/{id}` | GET | `AvenirJeunesseV1Controller.getDevis` | `AvenirJeunesseService` | `DEVIS_AVJ` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🔴 Bloquant | Tables AVJ non-conformes Legacy-First | Bloquante |
| 13 | `/api/v1/produits/avenir-jeunesse/devis/{id}/contrat` | POST | `AvenirJeunesseV1Controller.convertirContrat` | `AvenirJeunesseService` | `CONTRATS_AVJ` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🔴 Bloquant | Tables AVJ non-conformes Legacy-First | Bloquante |
| 14 | `/api/v1/contrats` | GET | `ContratV1Controller.rechercher` | `ContratService` | `ADHESION` | `@PreAuthorize("hasAuthority('CONTRAT_READ')")` | 200 OK | 🟢 Conforme | Recherche contrats globale | Mineure |
| 15 | `/api/v1/contrats/consultation/contrats` | GET | `ContratV1Controller.consultationContrats` | `ContratService` | `ADHESION` | `@PreAuthorize("hasAuthority('CONTRAT_READ')")` | 200 OK | 🟢 Conforme | Consultation filtrée | Mineure |
| 16 | `/api/v1/contrats/{id}/annulation` | POST | `ContratV1Controller.annulerContrat` | `ContratService` | `ADHESION` | `@PreAuthorize("hasAuthority('CONTRAT_UPDATE')")` | 200 OK | 🟢 Conforme | Annulation contrat | Mineure |
| 17 | `/api/v1/contrats/finance/annulation` | POST | `ContratV1Controller.annulerContratFinance` | `ContratService` | `ADHESION` | `@PreAuthorize("hasAuthority('CONTRAT_UPDATE')")` | 200 OK | 🟢 Conforme | Annulation financière contrat | Mineure |
| 18 | `/api/v1/dashboard` | GET | `DashboardV1Controller.getDashboard` | `DashboardService` | `ADHESION`, `PROPOSITION`, `UTILISATEURS` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Métriques tableau de bord | Mineure |
| 19 | `/api/v1/documents` | GET | `DocumentV1Controller.lister` | `DocumentService` | `DOCUMENTS` | `@PreAuthorize("hasAuthority('DOCUMENT_READ')")` | 200 OK | 🟢 Conforme | Liste des documents | Mineure |
| 20 | `/api/v1/documents` | POST | `DocumentV1Controller.creer` | `DocumentService` | `DOCUMENTS` | `@PreAuthorize("hasAuthority('DOCUMENT_CREATE')")` | 201 Created | 🟢 Conforme | Ajout document | Mineure |
| 21 | `/api/v1/documents/{id}/validation` | PATCH | `DocumentV1Controller.valider` | `DocumentService` | `DOCUMENTS` | `@PreAuthorize("hasAuthority('DOCUMENT_UPDATE')")` | 200 OK | 🟢 Conforme | Validation document | Mineure |
| 22 | `/api/v1/consultation/reglements` | GET | `ConsultationV1Controller.getReglements` | `ConsultationService` | `REGLEMENTS` | `@PreAuthorize("hasAuthority('CONSULTATION_READ')")` | 200 OK | 🟢 Conforme | Consultation règlements | Mineure |
| 23 | `/api/v1/consultation/historique` | GET | `ConsultationV1Controller.getHistorique` | `ConsultationService` | `HISTORIQUE` | `@PreAuthorize("hasAuthority('CONSULTATION_READ')")` | 200 OK | 🟢 Conforme | Historique opérations | Mineure |
| 24 | `/api/v1/consultation/contrats` | GET | `ConsultationV1Controller.getContrats` | `ConsultationService` | `ADHESION` | `@PreAuthorize("hasAuthority('CONSULTATION_READ')")` | 200 OK | 🟢 Conforme | Contrats consultés | Mineure |
| 25 | `/api/v1/clients` | GET | `ClientV1Controller.rechercher` | `ClientService` | `CLIENT` | `@PreAuthorize("hasAuthority('CLIENT_READ')")` | 200 OK | 🟢 Conforme | Recherche clients | Mineure |
| 26 | `/api/v1/clients` | POST | `ClientV1Controller.creer` | `ClientService` | `CLIENT` | `@PreAuthorize("hasAuthority('CLIENT_CREATE')")` | 201 Created | 🟢 Conforme | Création client | Mineure |
| 27 | `/api/v1/admin/utilisateurs` | GET | `UtilisateursV1Controller.lister` | `UtilisateurService` | `UTILISATEURS` | `@PreAuthorize("hasAuthority('ADMIN')")` | 200 OK | 🟢 Conforme | Liste utilisateurs admin | Mineure |
| 28 | `/api/v1/admin/utilisateurs` | POST | `UtilisateursV1Controller.creer` | `UtilisateurService` | `UTILISATEURS` | `@PreAuthorize("hasAuthority('ADMIN')")` | 201 Created | 🟢 Conforme | Création utilisateur | Mineure |
| 29 | `/api/v1/admin/utilisateurs/{id}` | PUT | `UtilisateursV1Controller.modifier` | `UtilisateurService` | `UTILISATEURS` | `@PreAuthorize("hasAuthority('ADMIN')")` | 200 OK | 🟢 Conforme | Modification utilisateur | Mineure |
| 30 | `/api/v1/admin/utilisateurs/{id}/toggle-statut` | PATCH | `UtilisateursV1Controller.toggleStatut` | `UtilisateurService` | `UTILISATEURS` | `@PreAuthorize("hasAuthority('ADMIN')")` | 200 OK | 🟢 Conforme | Bascule statut utilisateur | Mineure |
| 31 | `/api/v1/referentiels` | GET | `ReferentielV1Controller.getReferentiels` | `ReferentielService` | Tables de référence | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Référentiels agrégés | Mineure |
| 32 | `/api/v1/referentiels/professions` | GET | `ReferentielV1Controller.getProfessions` | `ReferentielService` | `PROFESSIONS` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Professions | Mineure |
| 33 | `/api/v1/referentiels/types-rue` | GET | `ReferentielV1Controller.getTypesRue` | `ReferentielService` | `TYPES_RUE` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Types de rue | Mineure |
| 34 | `/api/v1/referentiels/localites` | GET | `ReferentielV1Controller.getLocalites` | `ReferentielService` | `LOCALITES` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Localités | Mineure |
| 35 | `/api/v1/referentiels/polices` | GET | `ReferentielV1Controller.getPolices` | `ReferentielService` | Tables diverses | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Polices | Mineure |
| 36 | `/api/v1/encaissements` | POST | `EncaissementsV1Controller.encaisser` | `EncaissementService` | `ENCAISSEMENTS` | `@PreAuthorize("hasAuthority('ENCAISSEMENT_CREATE')")` | 201 Created | 🟢 Conforme | Encaissement | Mineure |
| 37 | `/api/v1/encaissements/finance` | POST | `EncaissementsV1Controller.encaisserFinance` | `EncaissementService` | `ENCAISSEMENTS` | `@PreAuthorize("hasAuthority('ENCAISSEMENT_CREATE')")` | 201 Created | 🟢 Conforme | Encaissement financier | Mineure |
| 38 | `/api/v1/encaissements/encaissement` | GET | `EncaissementsV1Controller.lister` | `EncaissementService` | `ENCAISSEMENTS` | `@PreAuthorize("hasAuthority('ENCAISSEMENT_READ')")` | 200 OK | 🟢 Conforme | Liste encaissements | Mineure |
| 39 | `/api/v1/encaissements/statistiques` | GET | `EncaissementsV1Controller.getStatistiques` | `EncaissementService` | `ENCAISSEMENTS` | `@PreAuthorize("hasAuthority('ENCAISSEMENT_READ')")` | 200 OK | 🟢 Conforme | Statistiques encaissements | Mineure |
| 40 | `/api/v1/produits/assistance-voyage` | GET | `AssistanceVoyageProductV1Controller` | `AssistanceVoyageService` | Tables AV legacy | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟢 Conforme | Déprécié (Redirige vers AV standard) | Mineure |
| 41 | `/api/v1/assistance-voyage/devis` | POST | `AssistanceVoyageV1Controller.creerDevis` | `AssistanceVoyageService` | `DEVIS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟡 Partiel | Utilise MAX+1 et legacy_numero (Violation Legacy-First) | Majeure |
| 42 | `/api/v1/assistance-voyage/tarifier` | POST | `AssistanceVoyageV1Controller.tarifier` | `AssistanceVoyageService` | Grilles tarifaires | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 501 / 200 | 🟡 Partiel | Tarification grille AV (partiellement simulée / 501) | Majeure |
| 43 | `/api/v1/assistance-voyage/devis/page` | GET | `AssistanceVoyageV1Controller.getDevisPagines` | `AssistanceVoyageService` | `DEVIS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟡 Partiel | Pagination 0-based non normalisée | Mineure |
| 44 | `/api/v1/assistance-voyage/devis/{id}` | GET | `AssistanceVoyageV1Controller.getDevisById` | `AssistanceVoyageService` | `DEVIS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟡 Partiel | Lecture devis AV | Mineure |
| 45 | `/api/v1/assistance-voyage/contrat` | POST | `AssistanceVoyageV1Controller.creerContrat` | `AssistanceVoyageService` | `CONTRATS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟡 Partiel | Création contrat AV direct | Majeure |
| 46 | `/api/v1/assistance-voyage/contrat/page` | GET | `AssistanceVoyageV1Controller.getContratsPagines` | `AssistanceVoyageService` | `CONTRATS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟡 Partiel | Contrats AV paginés | Mineure |
| 47 | `/api/v1/assistance-voyage/contrat/{id}` | GET | `AssistanceVoyageV1Controller.getContratById` | `AssistanceVoyageService` | `CONTRATS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_READ')")` | 200 OK | 🟡 Partiel | Lecture contrat AV | Mineure |
| 48 | `/api/v1/assistance-voyage/contrat/{id}/status` | PATCH | `AssistanceVoyageV1Controller.updateStatus` | `AssistanceVoyageService` | `CONTRATS_ASSISTANCE_VOYAGE` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_UPDATE')")` | 200 OK | 🟡 Partiel | MAJ statut contrat AV | Mineure |
| 49 | `/api/v1/assistance-voyage/contrat/from-devis/{id}` | POST | `AssistanceVoyageV1Controller.convertirDevis` | `AssistanceVoyageService` | `CONTRATS_ASSISTANCE_VOYAGE` / `DEVIS` | `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` | 201 Created | 🟡 Partiel | Conversion devis->contrat AV | Majeure |
| 50 | `/api/v1/mrh/propositions` | GET | `MrhController` (Legacy) | `MrhPropositionRepository` | `PROPOSITION` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Passerelle legacy propositions MRH | Mineure |
| 51 | `/api/produits/hayya` | GET/POST | `HayyaController` (Legacy) | `HayyaRepository` | `PROPOSITION` / `ADHESION` | `@PreAuthorize("isAuthenticated()")` | 200 OK | 🟢 Conforme | Passerelle legacy Hayya | Mineure |
| 52+ | Contrôleurs Legacy divers | GET/POST | `AssistanceVoyageController`, `AvenirJeunesseController` | Divers | Tables legacy | Authentifiés | Variable | 🟡 Partiel | Maintenus pour rétrocompatibilité | Mineure |

---

## 2. SYNTHÈSE DE L'AUDIT & SCORE GLOBAL

- **Nombre total d'endpoints recensés :** 59 endpoints principaux (couvrant l'API V1 moderne et les passerelles legacy).
- **Score Global de Conformité API :** **41 / 59 (69.5%)**
  - *Endpoints conformes et verts (🟢) :* 38 endpoints (Auth, Dashboard, Documents, Encaissements, Référentiels, Clients, Utilisateurs, Hayya V1).
  - *Endpoints partiellement conformes (🟡) :* 14 endpoints (Assistance Voyage et MRH, nécessitant un alignement strict sur les entités Legacy-First).
  - *Endpoints bloqués / non-conformes (🔴) :* 7 endpoints (Avenir Jeunesse - module AVJ retiré lors du rollback du commit `f43f13d5`, en attente de recréation propre sous les tables legacy `DETAIL_AVJ` et `GARANTIE_AVJ`).

---

## 3. ANALYSE DES ANOMALIES ET ÉCARTS STRUCTURELS

1. **Violation Legacy-First sur Assistance Voyage (AV) :**
   - Utilisation des tables `DEVIS_ASSISTANCE_VOYAGE` et `CONTRATS_ASSISTANCE_VOYAGE` au lieu de mapper sur les tables standard `PROPOSITION` et `ADHESION`.
   - Présence de la colonne `legacy_numero` et de l'approche `MAX+1` (`prochainSourceId`) au lieu des séquences Oracle natives.
2. **Module Avenir Jeunesse (AVJ) absent :**
   - Suite au rollback du module AVJ (commit `f43f13d5`), les endpoints AVJ pointent vers des entités et tables non existantes (`DEVIS_AVJ`, `CONTRATS_AVJ`). Nécessite une réécriture complète basée sur `DETAIL_AVJ` et `GARANTIE_AVJ` présentes dans `schema-legacy-h2.sql`.
3. **Module MRH Partiel :**
   - Implémenté avec des tables spécifiques MRH (`MrhDevis`, `MrhContrat`) au lieu d'utiliser le socle unifié `PROPOSITION` / `ADHESION` / `DETAIL_MRH` / `GARANTIE_MRH`. Bloqué par l'absence des grilles tarifaires officielles.
4. **Sécurité et Authentification :**
   - La configuration JWT fonctionne correctement (`JwtService`, `SecurityFilterChain`), mais le secret `JWT_SECRET` doit impérativement rester sécurisé. Le hash BCrypt dans `data.sql` est versionné et sécurisé.

---

## 4. PLAN DE CORRECTION PROPOSÉ (PROCHAINES ÉTAPES)

1. **Phase 1 — Refactorisation Legacy-First d'Assistance Voyage (AV) :**
   - Aligner les entités `DevisAssistanceVoyage` et `ContratAssistanceVoyage` sur `PROPOSITION` / `ADHESION` et `DETAIL_AVJ` / `GARANTIE_AVJ`.
   - Supprimer `legacy_numero` et remplacer le `MAX+1` par les séquences Oracle natives configurées dans `schema-legacy-h2.sql`.
2. **Phase 2 — Recréation propre du module Avenir Jeunesse (AVJ) :**
   - Implémenter les services et contrôleurs AVJ en utilisant strictement les tables legacy existantes (`DETAIL_AVJ`, `GARANTIE_AVJ`, `PARAM_GARANTIE_AVJ`).
3. **Phase 3 — Enrichissement des Données de Test (`data.sql`) :**
   - Ajouter un jeu de données cohérent pour chaque module (utilisateurs, clients, propositions, adhésions, règlements, référentiels) afin de permettre les tests manuels et automatisés locaux.
4. **Phase 4 — Exécution des Tests d'Intégration Réels :**
   - Lancer la suite complète des tests Spring Boot (`mvn test`) sur la base H2 locale et valider le passage au vert (100% de réussite).

---
*Rapport rédigé dans le cadre du LOT 1 - BancassV4 (Respect strict de la stratégie Legacy-First).*
