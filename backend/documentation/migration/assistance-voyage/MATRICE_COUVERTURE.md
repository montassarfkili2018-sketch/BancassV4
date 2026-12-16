# MATRICE COUVERTURE — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Statut :** Livré — 100 % des endpoints AV couverts par les tests

---

## 1. Couverture des endpoints AV

| # | Endpoint | Méthode | Permission | Tests | Couverture |
|---|---|---|---|---|---|
| 1 | `/devis/tarifier` | POST | SOUSCRIPTION_CREATE | Service + Intégration | ✅ 100 % |
| 2 | `/devis` | POST | SOUSCRIPTION_CREATE | Intégration (3 cas) | ✅ 100 % |
| 3 | `/devis/page` | GET | CONSULTATION_CONTRATS | Intégration (3 cas) | ✅ 100 % |
| 4 | `/devis/{id}` | GET | CONSULTATION_CONTRATS | Intégration (2 cas) | ✅ 100 % |
| 5 | `/contrat` | POST | SOUSCRIPTION_CREATE | Intégration (3 cas) | ✅ 100 % |
| 6 | `/contrat/page` | GET | CONSULTATION_CONTRATS | Intégration (2 cas) | ✅ 100 % |
| 7 | `/contrat/{id}` | GET | CONSULTATION_CONTRATS | Intégration (2 cas) | ✅ 100 % |
| 8 | `/contrat/{id}/status` | PUT | CONTRATS_VALIDER | Intégration (2 cas) | ✅ 100 % |
| 9 | `/contrat/from-devis/{id}` | POST | SOUSCRIPTION_CREATE | Intégration (3 cas) | ✅ 100 % |

**9 endpoints / 9 couverts = 100 % de couverture fonctionnelle AV.**

---

## 2. Couverture globale du projet (contexte)

Le rapport de comparaison V3 vs V4 estime la couverture globale des endpoints à **≈ 62 %** (tous modules confondus : contrats, finance, prélèvements, référentiels, assistance voyage, etc.).

Le module Assistance Voyage est à **100 %** de couverture de ses propres endpoints, ce qui le place au-dessus de la moyenne projet.

**Justification du ≈ 62 % global :** Plusieurs modules V4 n'ont pas encore d'équivalent backend complet (scaffolds frontend-only sans backend : Grêle, TD, Agricole ; modules dont les routes backend sont absentes surfacant des erreurs). Le dénominateur global inclut ces endpoints sans implémentation, ce qui mécanique ment abaisse le pourcentage. Le module AV, lui, est entièrement implémenté et testé.

---

## 3. Couverture par classe de test

| Classe | Tests | Échecs | Erreurs | Statut |
|---|---|---|---|---|
| `AssistanceVoyageServiceTest` | 6 | 0 | 0 | ✅ |
| `AssistanceVoyageV1ControllerIntegrationTest` | 16 | 0 | 0 | ✅ |
| `AssistanceVoyageProductV1ControllerTest` | 8 | 0 | 0 | ✅ |
| **Total AV** | **30** | **0** | **0** | ✅ **BUILD SUCCESS** |

---

## 4. Couverture des règles métier (R-01 à R-12, D-01 à D-06)

| Règle / Décision | Couvert par | Statut |
|---|---|---|
| R-01 pas modif Oracle legacy | Migration V013/V014 uniquement | ✅ |
| R-02 pas d'invention règle métier | Validation LEGACY (SPECIFICATION_TECHNIQUE) | ✅ |
| R-03 JWT non modifié | JwtService mocké, jamais altéré | ✅ |
| R-04 aucune route supprimée | `@Deprecated` conservé, pas de suppression | ✅ |
| R-05 pas d'auto-migration globale | Module AV seul, sur validation | ✅ |
| R-06 501 si grille absente | `calculerPrime_grilleAbsente_retourne501` | ✅ |
| R-07 @PreAuthorize | Tous les endpoints testés 403 sans permission | ✅ |
| R-08 @Valid | DTO d'entrée sur POST/PUT | ✅ |
| R-09 DTO pas entité | `AvDevisDto` / `AvContratDto` en sortie | ✅ |
| R-10 scopage agence | `UserPrincipal.agenceId` dans tous les tests | ✅ |
| R-11 AuditService | `verify(auditService).enregistrer` (10 params) | ✅ |
| R-12 valider LEGACY avant V3 | Spécification alignée LEGACY | ✅ |
| D-01 numérotation DEV-AV/POL-AV | `creerDevis_genereDEV_AV` | ✅ |
| D-02 TARIF_ASSIST vide + grille test + 501 | Données test + test 501 | ✅ |
| D-03 profils Oracle/H2/SQLite | `application-*.properties`, `schema-oracle-h2.sql` | ✅ |
| D-04 XHTML LEGACY non vérifiable | Documenté comme écart | ✅ (écart connu) |
| D-05 nombrePersonnes = 1 par défaut | `creerDevis_nombrePersonnes1_genereAdherentParDefaut` | ✅ |
| D-06 âge années + mois/100 | `calculAge_30ans6mois_retourne_30_06` | ✅ |

---