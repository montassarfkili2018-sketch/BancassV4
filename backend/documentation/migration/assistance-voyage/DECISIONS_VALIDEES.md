# DECISIONS VALIDEES — Module Assistance Voyage (AV)

**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven + Angular 19)
**Source de vérité absolue :** LEGACY bancass-main (Java EE / EJB / JPA / Oracle)
**Référence intermédiaire :** BancassV3 (Node.js / Express / SQLite / Angular 17)
**Date :** 2026-12-16
**Statut :** VALIDÉ PAR L'UTILISATEUR — prêt pour implémentation (Step 3)

---

## 1. Décisions D-01 à D-06

| Décision | Valeur retenue | Justification courte |
|----------|----------------|----------------------|
| **D-01 Numérotation** | Conserver le schéma V3 : `DEV-AV-{YYYY}-{6 chiffres}` pour les devis, `POL-AV-{YYYY}-{6 chiffres}` pour les contrats | Cohérence inter-modules (V4 utilise déjà DEV-{code}-{year} / POL-{code}-{year} pour MRH, Incendie, etc.). Ajout d'un champ optionnel `LEGACY_NUMERO` (VARCHAR 50, nullable, non exposé en DTO) pour la traçabilité V3 → V4 → Oracle legacy. |
| **D-02 Grille tarifaire** | Créer la table `TARIF_ASSIST` (structure LEGACY exacte, vide en production) + grille de test isolée (profil `test` uniquement) + 501 si grille vide en prod | Respecte R-06 (pas de prime simulée sans grille). Données réelles fournies par l'actuariat via script SQL. Pas d'invention (R-02). |
| **D-03 Schéma de base V4** | Profils Oracle (production, cible finale) + H2 (tests d'intégration) + SQLite (compatibilité AV V1, temporaire) | L'architecture V4 est déjà multi-profil. Les entités AV doivent fonctionner sur Oracle et H2 (retirer/adapter le `@Profile("sqlite")`). Le profil SQLite est conservé jusqu'à l'extinction de V3, puis décommissionné. |
| **D-04 Deux XHTML absents** | NON VÉRIFIABLE (R-15) — `assureAssistant.xhtml` et `listeClientAssistant.xhtml` absents du dépôt legacy | Aucune invention. Les règles métier extraites du contrôleur JSF restent vérifiables. Recherche dans les backups à effectuer (V-06). |
| **D-05 Adhérents par défaut** | Reproduire le LEGACY : si `nombrePersonne == 1` et aucun adhérent explicite, créer automatiquement un adhérent depuis le client connecté | Règle métier explicite du LEGACY (AssistanceVoiyageController.java:292-303). Source de vérité = LEGACY (R-12). |
| **D-06 Calcul âge** | Reproduire le LEGACY exactement : `age = années_complètes + (mois_résiduels / 100.0)` si `mois_résiduels >= 1`, sinon `age = années_complètes` | Impacte la sélection de la tranche d'âge TLS (agemin < age <= agemax). Simplifier changerait le comportement métier (non conforme R-12). |

---

## 2. Points de vigilance V-01 à V-06

### V-01 — Stratégie multi-contrôleur AV (3 contrôleurs coexistent)

| Contrôleur | Path | Statut | Action |
|------------|------|--------|--------|
| `AssistanceVoyageProductV1Controller` (LOT 02) | `/api/v1/produits/assistance-voyage` (3 endpoints génériques) | À déprécier | Ajouter `@Deprecated` + log de redirection vers `/api/v1/assistance-voyage`. Conserver fonctionnel pendant la transition. |
| `AssistanceVoyageV1Controller` (lectures, profil `sqlite`) | `/api/v1/assistance-voyage` (4 lectures) | À fusionner | Fusionner `AssistanceVoyageV1Service` dans le nouveau `AssistanceVoyageService` (Oracle + H2 + SQLite). |
| Nouveau `AssistanceVoyageV1Controller` (à créer) | `/api/v1/assistance-voyage` (9 endpoints) | Canonique | Créé à la Step 7. Point d'entrée unique pour tous les appels AV du frontend Angular 19. |

**Ne pas supprimer** le contrôleur générique AV avant validation V4 (rollback possible).

### V-02 — Quittance : module Finance, pas AV

Le LEGACY génère une quittance (`getNumeroQuit`, format `YYYY` + 5 digits) dans le service AV. Dans V3, la quittance relève du module Finance (encaissements, transverse à tous les produits).

**Décision :** la quittance reste dans le module Finance. NE PAS implémenter `getNumeroQuit` ni de logique de quittance dans AV.

**Action :** documenter le gap dans `MATRICE_COUVERTURE.md`.

### V-03 — Séparation `AvTarifService` / `ProduitContratService`

`ProduitContratService` calcule des frais/taxes hardcodés (taxe 0.14, frais 50 pour AV, etc.) qui ne proviennent pas du LEGACY (la prime vient de `TARIF_ASSIST`, les frais de `police.fga`).

**Décision :** créer un `AvTarifService` séparé de `ProduitContratService` pour la tarification AV. NE PAS modifier `ProduitContratService` (utilisé par MRH, Incendie, etc.).

### V-04 — Méthodes stub retournant `null` dans le LEGACY

`AssistantVoiyageServiceImpl` contient plusieurs méthodes stub retournant `null` (ex. `findByIdentifiant`, `edit`, `create`, `saveOrUpdate`, `getAllTypeAbonnement`, etc.).

**Décision :** documenter chaque stub avec sa signature et son retour `null`. NE PAS reproduire les stubs en V4 (retour `null` = pas implémenté). Demander à l'utilisateur si ces méthodes sont utilisées dans les parcours actifs avant tout code.

### V-05 — Migration des données V3 (SQLite) → V4 (Oracle)

**Décision :** Strangler Fig. V3 continue de tourner pendant la migration V4. Les nouvelles données AV sont créées dans V4 (Oracle). Les anciennes données V3 restent dans SQLite (lecture seule). Script ETL `V3 → V4` à exécuter une fois V4 stable. Champ `LEGACY_NUMERO` (cf. D-01) pour tracer la correspondance.

**Action :** créer `scripts/migrate-av-v3-to-v4.sql` (à exécuter une fois V4 stable). Documenter dans `GUIDE_DEPLOIEMENT.md`.

### V-06 — XHTML absents et fonctionnalités adhérents

Les vues `assureAssistant.xhtml` et `listeClientAssistant.xhtml` sont absentes, mais la logique des adhérents est dans le contrôleur JSF (vérifiable).

**Décision :** créer les endpoints adhérents V4 (`GET /adherents/{contratId}`, `POST /adherents`, `DELETE /adherents/{id}`) même si la vue legacy est absente. La logique est contrôlée via le contrôleur JSF ; les vues sont documentées NON VÉRIFIABLE.

---

## 3. Règles absolues confirmées (R-01 à R-15)

| Règle | Contenu |
|-------|---------|
| R-01 | Pas de modification du schéma Oracle (legacy) |
| R-02 | Pas d'invention de règle métier |
| R-03 | Pas de modification du JWT |
| R-04 | Pas de suppression de route existante |
| R-05 | Pas d'auto-migration globale |
| R-06 | Pas de prime simulée sans grille → 501 si grille absente |
| R-07 | Toujours `@PreAuthorize` |
| R-08 | Toujours Jakarta Validation (`@Valid`, `@NotNull`, etc.) |
| R-09 | Toujours DTO, jamais entité exposée en API |
| R-10 | Toujours scopage agence (`agence_id` / `societe_id`) |
| R-11 | Toujours `AuditService` logging |
| R-12 | Toujours valider LEGACY avant comportement V3 |
| R-13 | Décisions techniques documentées, pas déduites |
| R-14 | Deux XHTML legacy absents → "NON VÉRIFIABLE" (règle 15) |
| R-15 | `assureAssistant.xhtml`, `listeClientAssistant.xhtml` absents → NON VÉRIFIABLE |

---

## 4. Feu vert conditionnel

✅ **FEU VERT conditionnel** pour passer aux Steps 3-10 sous réserve que :

- [ ] D-01 à D-06 appliquées dans le rapport (fait — ce document)
- [ ] V-01 à V-06 documentés et intégrés au plan (fait — ce document)
- [ ] `SPECIFICATION_TECHNIQUE.md` créé (stratégie multi-contrôleur, quittance, AvTarifService)
- [ ] Aucun code écrit avant le dernier GO de l'utilisateur
- [ ] Après validation : `mvn test` → 4/4 existants + nouveaux tests verts

**Prochaine action utilisateur :** valider ce document avant que l'agent ne commence à coder.

---

*Source de vérité : LEGACY bancass-main. Aucune divergence n'a été résolue unilatéralement.*