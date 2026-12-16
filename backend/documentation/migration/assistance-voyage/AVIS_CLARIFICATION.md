# AVIS_CLARIFICATION — Points de vigilance V2 à V5 avant Step 7

## V2 — État réel de Step 6b : EN COURS (à finaliser)

`AssistanceVoyageService` n'existe pas encore. Il sera créé dans ce fichier avec les 4 méthodes obligatoires :
- `creerDevis`
- `tariferDevis` (délègue à `AvTarifService.calculerPrime`)
- `creerContrat`
- `creerContratFromDevis`

Chaque méthode appellera `AuditService.enregistrer(...)`.

## V3 — Syntaxe @PreAuthorize retenue

Standard Spring Security : `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` sur les méthodes d'écriture (POST /devis, POST /contrat, POST /contrat/from-devis). Le scoping agence est fait dans le service via `AssistanceVoyageV1Service.agenceEffective(user, agenceId)` (cohérence existante V4), pas de `PermissionEvaluator` custom. L'annotation sera ajoutée au contrôleur (Step 7), pas dans le service.

## V4 — Signature exacte de AuditService

`AuditService.enregistrer` (déjà vérifié dans AuditService.java:19-43) :

```java
public void enregistrer(
    Long userId,          // utilisateur
    String userNom,       // nom utilisateur
    String profilCode,    // profil
    Long agenceId,        // agence
    String agenceLibelle, // libellé agence
    String module,        // "ASSISTANCE_VOYAGE"
    String action,        // ex. "CREER_DEVIS"
    String entiteType,    // ex. "DEVIS"
    String entiteRef,     // ex. numeroPolice
    String details        // JSON ou texte libre
)
```

## V5 — Migrations Flyway V013/V014 : NON créées

Le dossier `src/main/resources/db/migration/` n'existe pas. Le schéma est géré directement via `schema-oracle-h2.sql` (compatible Oracle 19c/21c & H2, utilisé pour les tests et le développement). Ce fichier a été modifié pour ajouter les tables AV et `legacy_numero` — ce n'est PAS le schéma Oracle de production (le schéma prod est géré séparément, R-01 respecté). Aucune migration Flyway V013/V014 n'est ajoutée (pas de dossier Flyway dans le projet).

---

**Décision** : pas de dossier Flyway ; `schema-oracle-h2.sql` est la source de vérité H2/test. `@PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")` standard. `AuditService.enregistrer` confirmé.
