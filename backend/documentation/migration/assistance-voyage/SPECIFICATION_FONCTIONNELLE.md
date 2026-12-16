# SPECIFICATION FONCTIONNELLE — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Frontend :** Angular 19 (NE DOIT PAS ÊTRE MODIFIÉ)  
**Source de vérité :** LEGACY > V3 > V4  
**Statut :** Livré — conforme SPECIFICATION_TECHNIQUE.md

---

## 1. Périmètre fonctionnel

Le module Assistance Voyage couvre le cycle de vie complet d'un contrat d'assistance voyage :

1. **Tarification** d'un devis (calcul de prime via grille tarifaire)
2. **Création de devis** (numérotation DEV-AV-<id>)
3. **Consultation paginée** de devis
4. **Détail d'un devis** par ID
5. **Souscription / création de contrat** (numérotation POL-AV-<id>)
6. **Consultation paginée** de contrats
7. **Détail d'un contrat** par ID
8. **Changement de statut** de contrat
9. **Conversion d'un devis en contrat**

---

## 2. Endpoints API

Tous les endpoints sont montés sous `/api/v1/assistance-voyage` dans `backend/app.ts` équivalent Spring.

| Méthode | Endpoint | Permission | Statut | Description |
|---|---|---|---|---|
| POST | `/devis/tarifier` | SOUSCRIPTION_CREATE | 200 / 501 | Tarification d'un devis (501 si grille absente) |
| POST | `/devis` | SOUSCRIPTION_CREATE | 201 | Création de devis (numérotation DEV-AV) |
| GET | `/devis/page` | CONSULTATION_CONTRATS | 200 | Liste paginée de devis |
| GET | `/devis/{id}` | CONSULTATION_CONTRATS | 200 / 404 | Détail d'un devis |
| POST | `/contrat` | SOUSCRIPTION_CREATE | 201 | Création de contrat |
| GET | `/contrat/page` | CONSULTATION_CONTRATS | 200 | Liste paginée de contrats |
| GET | `/contrat/{id}` | CONSULTATION_CONTRATS | 200 / 404 | Détail d'un contrat |
| PUT | `/contrat/{id}/status` | CONTRATS_VALIDER | 200 | Changement de statut |
| POST | `/contrat/from-devis/{id}` | SOUSCRIPTION_CREATE | 201 / 409 | Conversion devis → contrat (409 si déjà converti) |

**Total : 9 endpoints.**

---

## 3. DTO (jamais d'entité exposée en API — R-09)

Tous les échanges se font via DTO du package `com.bancassurance.v3.dto.AvDtos` :

- `AvDevisDto` — 35 champs (sortie devis)
- `AvContratDto` — 29 champs (sortie contrat)
- `AvContratNativeProjection` — 31 champs (projection LEFT JOIN)
- `AvDevisCreateRequest` — 35 champs (entrée création devis)
- `AvContratCreateRequest` — 26 champs (entrée création contrat)
- `AvTarifRequest` — 4 champs (entrée tarification)
- `AvDevisPage` / `AvContratPage` — pagination

---

## 4. Règles métier

| Règle | Code | Description |
|---|---|---|
| R-01 | Pas de modification schéma Oracle legacy | Le schéma Oracle existant n'est jamais altéré |
| R-02 | Pas d'invention de règle métier | Toute règle est validée contre LEGACY avant implémentation V4 |
| R-03 | JWT non modifié | Le service JWT et son secret ne sont jamais modifiés |
| R-04 | Aucune route supprimée | Les routes existantes sont conservées (rétrocompatibilité) |
| R-05 | Pas d'auto-migration globale | Chaque module est migré individuellement, sur validation |
| R-06 | 501 si grille absente | `TarifNonDisponibleException` → HTTP 501 si aucune grille TARIF_ASSIST |
| R-07 | @PreAuthorize systématique | Chaque endpoint protégé par @PreAuthorize avec la bonne permission |
| R-08 | @Valid systématique | Jakarta Validation sur chaque DTO d'entrée |
| R-09 | DTO, jamais entité exposée | Les entités JPA ne sortent jamais de l'API |
| R-10 | Scopage agence | Chaque opération est scopée à l'agence de l'utilisateur connecté |
| R-11 | AuditService | Chaque action métier loggée via `auditService.enregistrer` (10 params) |
| R-12 | Valider LEGACY avant V3 | Le comportement LEGACY prime sur V3 en cas de divergence |

---

## 5. Décisions validées (D-01 à D-06)

| Décision | Contenu |
|---|---|
| D-01 | Numérotation V3 : `DEV-AV-<id>` pour devis, `POL-AV-<id>` pour contrats, colonne `legacy_numero` |
| D-02 | `TARIF_ASSIST` vide en prod + grille de test + 501 si grille absente |
| D-03 | Profils Oracle (prod) + H2 (tests) + SQLite (compatibilité AVJ) |
| D-04 | XHTML LEGACY non vérifiable fonctionnellement (pas d'exécutable) — documenté comme écart |
| D-05 | Adhérent par défaut : `nombrePersonnes = 1` quand null |
| D-06 | Âge = années + mois/100 si mois >= 1 (règle AgeCalculator) |

---

## 6. Exceptions

| Exception | HTTP | Quand |
|---|---|---|
| `TarifNonDisponibleException` | 501 | Aucune grille TARIF_ASSIST pour la durée/type demandé |
| `DevisNotFoundException` | 404 | Devis introuvable |
| `DevisDejaConvertiException` | 409 | Le devis a déjà été converti en contrat |

Toutes étendues `ResponseStatusException`.

---

## 7. Audit

Signature : `auditService.enregistrer(Long userId, String userNom, String profilCode, Long agenceId, String agenceLibelle, String module, String action, String entiteType, String entiteRef, String details)` — 10 paramètres (preuve V-A).

Appel systématique dans `AssistanceVoyageService` pour : création devis, création contrat, changement statut, conversion devis→contrat, tarification (grille absente : pas d'audit).

---