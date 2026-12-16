# SPECIFICATION TECHNIQUE — Module Assistance Voyage (AV) — BancassV4

**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven + Angular 19)
**Source de vérité absolue :** LEGACY bancass-main (Java EE / EJB / JPA / Oracle)
**Référence intermédiaire :** BancassV3 (Node.js / Express / SQLite / Angular 17)
**Date :** 2026-12-16
**Statut :** EN ATTENTE DE VALIDATION — pas de code avant validation

---

## 1. Architecture cible (après implémentation)

### 1.1 Stratégie multi-contrôleur (V-01)

Trois contrôleurs AV coexistent en V4. Le nouveau contrôleur devient le point d'entrée canonique.

| Contrôleur | Path | Statut | Endpoints |
|------------|------|--------|-----------|
| `AssistanceVoyageProductV1Controller` (LOT 02, existant) | `/api/v1/produits/assistance-voyage` | `@Deprecated` — conserver pour rétrocompat | `POST /devis`, `POST /devis/{devisId}/contrat`, `GET /devis` |
| `AssistanceVoyageV1Controller` (lectures sqlite, existant) | `/api/v1/assistance-voyage` | À fusionner | `GET /devis/page`, `GET /devis/{id}`, `GET /contrat/page`, `GET /contrat/{id}` |
| **Nouveau `AssistanceVoyageV1Controller`** (Step 7) | **`/api/v1/assistance-voyage`** | **Canonique** | **9 endpoints V3** |

**Règle :** le frontend Angular 19 pointe sur `/api/v1/assistance-voyage` (canonique). L'ancien path `/api/v1/produits/assistance-voyage` reste fonctionnel pendant la transition (pas de suppression de route, R-04).

### 1.2 Séparation des services (V-03)

- `ProduitContratService` : inchangé, utilisé par MRH, Incendie, etc. NE PAS modifier.
- `AvTarifService` (nouveau, Step 6) : tarification AV uniquement, utilise `TarifAssistRepository` + `PoliceRepository`.
- `AssistanceVoyageService` (nouveau, fusion de `AssistanceVoyageV1Service`) : écritures + lectures, `@Profile` Oracle + H2 + SQLite.

### 1.3 Quittance (V-02)

La quittance reste dans le module Finance. NE PAS implémenter `getNumeroQuit` dans AV.

---

## 2. Conception des entités JPA (Step 3)

Les entités doivent fonctionner sur **Oracle (profil par défaut, production)** et **H2 (tests)**. Le profil `sqlite` est conservé pour la compatibilité AV V1.

### 2.1 `DevisAssistanceVoyage` (table `DEVIS_ASSISTANCE_VOYAGE`)

| Champ | Type | Nullable | Commentaire |
|-------|------|----------|-------------|
| `source_id` | NUMBER(19) | NO | PK manuelle (MAX+1) |
| `numero_police` | VARCHAR2(50) | NO | Unique, format `DEV-AV-{YYYY}-{6 chiffres}` |
| `legacy_numero` | VARCHAR2(50) | YES | Traçabilité V3 → Oracle legacy (D-01) |
| `agence_id` | NUMBER(19) | NO | Scopage agence (R-10) |
| `societe_id` | NUMBER(19) | NO | Scopage société (R-10) |
| `client_id` | NUMBER(19) | NO | Client connecté |
| `date_debut` | DATE | NO | >= date du jour (L-03) |
| `date_fin` | DATE | NO | date_debut + duree_jours |
| `duree_jours` | NUMBER(19) | NO | Calculée |
| `duree_id` | NUMBER(19) | NO | Référence DUREE |
| `type_abonnement_id` | NUMBER(19) | NO | Référence TYPE_ABONNEMENT |
| `nombre_personne` | NUMBER(19) | NO | Nombre d'adhérents |
| `prime_totale` | NUMBER(19,2) | NO | Default 0 (L-02) |
| `etat_source` | VARCHAR2(20) | NO | `BROUILLON`, `VALIDE`, `REJETE` |
| `date_creation` | TIMESTAMP | NO | |
| `date_modification` | TIMESTAMP | YES | |

### 2.2 `ContratAssistanceVoyage` (table `CONTRATS_ASSISTANCE_VOYAGE`)

| Champ | Type | Nullable | Commentaire |
|-------|------|----------|-------------|
| `source_id` | NUMBER(19) | NO | PK manuelle (MAX+1) |
| `numero_contrat` | VARCHAR2(50) | NO | Unique, format `POL-AV-{YYYY}-{6 chiffres}` |
| `legacy_numero` | VARCHAR2(50) | YES | Traçabilité V3 → Oracle legacy (D-01) |
| `devis_source_id` | NUMBER(19) | YES | FK vers DEVIS_ASSISTANCE_VOYAGE |
| `agence_id` | NUMBER(19) | NO | Scopage agence (R-10) |
| `societe_id` | NUMBER(19) | NO | Scopage société (R-10) |
| `client_id` | NUMBER(19) | NO | Client connecté |
| `date_debut` | DATE | NO | |
| `date_fin` | DATE | NO | |
| `prime_totale` | NUMBER(19,2) | NO | |
| `etat` | VARCHAR2(20) | NO | `BROUILLON`, `VALIDE`, `REJETE` |
| `date_creation` | TIMESTAMP | NO | |
| `date_modification` | TIMESTAMP | YES | |

### 2.3 `AdherentAssistanceVoyage` (table `ADHERENTS_ASSISTANCE_VOYAGE`)

| Champ | Type | Nullable | Commentaire |
|-------|------|----------|-------------|
| `id` | NUMBER(19) | NO | PK AUTOINCREMENT |
| `devis_source_id` | NUMBER(19) | YES | FK vers DEVIS_ASSISTANCE_VOYAGE |
| `contrat_id` | NUMBER(19) | YES | FK vers CONTRATS_ASSISTANCE_VOYAGE |
| `nom` | VARCHAR2(100) | NO | |
| `prenom` | VARCHAR2(100) | NO | |
| `date_naissance` | DATE | NO | Obligatoire (L-05) |
| `type_piece` | VARCHAR2(20) | NO | `CIN`, `PASSEPORT` |
| `numero_piece` | VARCHAR2(50) | NO | |
| `sexe` | VARCHAR2(1) | NO | `M`, `F` |
| `profession` | VARCHAR2(100) | YES | |
| `age_calcule` | NUMBER(5,2) | YES | Calcul D-06 |

### 2.4 `TarifAssist` (table `TARIF_ASSIST` — nouvelle)

| Champ | Type | Nullable | Commentaire |
|-------|------|----------|-------------|
| `id_assist` | NUMBER(19) | NO | PK |
| `commission` | NUMBER(19,2) | YES | |
| `id_duree` | NUMBER(19) | NO | Référence DUREE |
| `id_type_abonnement` | NUMBER(19) | NO | Référence TYPE_ABONNEMENT |
| `police` | VARCHAR2(50) | YES | Pour grille TLS |
| `prime` | NUMBER(19,2) | NO | Prime de base |
| `agemax` | NUMBER(19) | YES | Pour grille TLS |
| `agemin` | NUMBER(19) | YES | Pour grille TLS |
| `majoration` | NUMBER(19,2) | YES | Pour grille TLS |
| `pack` | VARCHAR2(50) | YES | Pour grille TLS |

**Règle R-02 :** la table est créée vide. Aucune donnée n'est injectée par le développeur. Les données réelles sont fournies par l'actuariat.

---

## 3. Conception des DTO (Step 5)

Toujours DTO, jamais entité exposée en API (R-09).

### 3.1 `AvDevisRequest` (entrée POST /devis)

```java
public record AvDevisRequest(
    @NotNull Long agenceId,
    @NotNull Long clientId,
    @NotNull LocalDate dateDebut,
    @NotNull Long dureeId,
    @NotNull Long typeAbonnementId,
    @NotNull Integer nombrePersonne,
    @NotNull String formule, // PREMIERE, CONFORT, ECONOMIE
    @NotNull String typePiece, // CIN, PASSEPORT
    @NotNull String numeroPiece,
    @NotNull String sexe, // M, F
    @NotNull LocalDate dateNaissance,
    String profession,
    Boolean adherentParDefaut // si true et nombrePersonne==1 → adhérent auto (D-05)
)
```

### 3.2 `AvDevisResponse` (sortie POST /devis, GET /devis/:id)

```java
public record AvDevisResponse(
    Long sourceId,
    String numeroPolice, // DEV-AV-{YYYY}-{6 chiffres}
    String legacyNumero, // optionnel (D-01)
    Long agenceId,
    Long clientId,
    LocalDate dateDebut,
    LocalDate dateFin,
    Integer dureeJours,
    Long dureeId,
    Long typeAbonnementId,
    Integer nombrePersonne,
    BigDecimal primeTotale,
    String etatSource, // BROUILLON, VALIDE, REJETE
    LocalDateTime dateCreation,
    List<AvAdherentDto> adherents
)
```

### 3.3 `AvContratRequest` (entrée POST /contrat)

```java
public record AvContratRequest(
    @NotNull Long devisId, // source_id du devis
    @NotNull Long agenceId,
    @NotNull Long clientId
)
```

### 3.4 `AvContratResponse` (sortie POST /contrat, GET /contrat/:id)

```java
public record AvContratResponse(
    Long sourceId,
    String numeroContrat, // POL-AV-{YYYY}-{6 chiffres}
    String legacyNumero, // optionnel (D-01)
    Long devisSourceId,
    Long agenceId,
    Long clientId,
    LocalDate dateDebut,
    LocalDate dateFin,
    BigDecimal primeTotale,
    String etat, // BROUILLON, VALIDE, REJETE
    Integer dureeJours, // via LEFT JOIN devis
    BigDecimal capitalAssurance, // via LEFT JOIN devis
    LocalDateTime dateCreation,
    List<AvAdherentDto> adherents
)
```

### 3.5 `AvTarifierRequest` / `AvTarifierResponse` (entrée/sortie POST /devis/tarifier)

```java
public record AvTarifierRequest(
    @NotNull Long dureeId,
    @NotNull Long typeAbonnementId,
    @NotNull String police, // pour TLS
    @NotNull LocalDate dateNaissance // pour calcul âge TLS
)

public record AvTarifierResponse(
    BigDecimal prime,
    BigDecimal majoration, // pour TLS
    BigDecimal primeFinale, // prime + (prime * majoration / 100)
    String pack,
    Boolean grilleDisponible // false → 501
)
```

### 3.6 `AvContratStatusRequest` (entrée PUT /contrat/:id/status)

```java
public record AvContratStatusRequest(
    @NotNull String etat // VALIDE, REJETE
)
```

### 3.7 `AvAdherentDto`

```java
public record AvAdherentDto(
    Long id,
    String nom,
    String prenom,
    LocalDate dateNaissance,
    String typePiece, // CIN, PASSEPORT
    String numeroPiece,
    String sexe, // M, F
    String profession,
    BigDecimal ageCalcule // D-06
)
```

### 3.8 Pages paginées

`AvDevisPage` et `AvContratPage` : enveloppes paginées identiques au V3 (content, page, pageSize, totalElements, totalPages).

---

## 4. Conception du service (Step 6)

### 4.1 `AssistanceVoyageService` (@Service, @Transactional, Oracle + H2 + SQLite)

| Méthode | Permission | Description |
|---------|------------|-------------|
| `creerDevis(AvDevisRequest, user)` | SOUSCRIPTION_CREATE | Génère `DEV-AV-{YYYY}-{6 chiffres}`, etatSource=BROUILLON, calcul dureeJours, adhérent auto si nombrePersonne==1 (D-05), audit |
| `tarifier(AvTarifierRequest, user)` | SOUSCRIPTION_CREATE | Lookup `TARIF_ASSIST`, 501 si vide (R-06), calcul majoration TLS (L-06), âge D-06 |
| `creerContrat(AvContratRequest, user)` | SOUSCRIPTION_CREATE | Génère `POL-AV-{YYYY}-{6 chiffres}`, anti double-conversion 409 |
| `majStatutContrat(Long id, AvContratStatusRequest, user)` | CONTRATS_VALIDER | VALIDE / REJETE |
| `creerContratDepuisDevis(Long devisId, user)` | SOUSCRIPTION_CREATE | Conversion transactionnelle, anti double-conversion 409 |
| `listerDevisPage(...)` | CONSULTATION_CONTRATS | Déjà implémenté (lecture) |
| `getDevis(Long id)` | CONSULTATION_CONTRATS | Déjà implémenté (lecture) |
| `listerContratsPage(...)` | CONSULTATION_CONTRATS | Déjà implémenté (lecture) |
| `getContrat(Long id)` | CONSULTATION_CONTRATS | Déjà implémenté (lecture) |

### 4.2 `AvTarifService` (@Service, @Transactional(readOnly=true))

| Méthode | Description |
|---------|-------------|
| `calculerPrime(Long dureeId, Long typeAbonnementId)` | Lookup grille classique `(idDuree, idTypeAbonnement)` |
| `calculerPrimeTLS(Long dureeId, Long typeAbonnementId, String police, BigDecimal age)` | Lookup grille TLS `(idDuree, idTypeAbonnement, police, agemin < age <= agemax)` |
| `estGrilleChargee()` | Vérifie si `TARIF_ASSIST` contient des lignes |

### 4.3 Calcul d'âge (D-06)

Utilitaire `AgeCalculator.calculAge(LocalDate dateNaissance, LocalDate dateReference)` :

```java
Period period = Period.between(dateNaissance, dateReference);
int years = period.getYears();
int months = period.getMonths();
if (months >= 1) {
    return BigDecimal.valueOf(years).add(BigDecimal.valueOf(months).divide(BigDecimal.valueOf(100)));
}
return BigDecimal.valueOf(years);
```

### 4.4 Numérotation (D-01)

- `genererNumeroDevis()` : `DEV-AV-{YYYY}-{6 chiffres}` (séquentiel ou aléatoire, cohérent avec V3)
- `genererNumeroContrat()` : `POL-AV-{YYYY}-{6 chiffres}`
- Champ `legacy_numero` : nullable, non exposé en DTO, rempli uniquement lors de migration V3 → V4

### 4.5 Adhérent par défaut (D-05)

Dans `creerDevis()` : si `nombrePersonne == 1` et aucun adhérent explicite, créer un adhérent depuis le client connecté (nom, prénom, dateNaissance, typePiece, numeroPiece, sexe).

---

## 5. Conception du contrôleur (Step 7)

### 5.1 `AssistanceVoyageV1Controller` (@RequestMapping("/api/v1/assistance-voyage"))

| # | Méthode | Path | Permission | Body | Réponse |
|---|---------|------|------------|------|---------|
| 1 | GET | `/devis/page` | CONSULTATION_CONTRATS | Query params | `AvDevisPage` |
| 2 | POST | `/devis/tarifier` | SOUSCRIPTION_CREATE | `AvTarifierRequest` | `AvTarifierResponse` (ou 501) |
| 3 | GET | `/devis/{id}` | CONSULTATION_CONTRATS | — | `AvDevisResponse` (ou 404) |
| 4 | POST | `/devis` | SOUSCRIPTION_CREATE | `AvDevisRequest` | `AvDevisResponse` (201) |
| 5 | GET | `/contrat/page` | CONSULTATION_CONTRATS | Query params | `AvContratPage` |
| 6 | GET | `/contrat/{id}` | CONSULTATION_CONTRATS | — | `AvContratResponse` (ou 404) |
| 7 | POST | `/contrat` | SOUSCRIPTION_CREATE | `AvContratRequest` | `AvContratResponse` (201) |
| 8 | PUT | `/contrat/{id}/status` | CONTRATS_VALIDER | `AvContratStatusRequest` | `AvContratResponse` |
| 9 | POST | `/contrat/from-devis/{id}` | SOUSCRIPTION_CREATE | — | `AvContratResponse` (201 ou 409) |

### 5.2 Règles appliquées sur chaque endpoint

- `@PreAuthorize` (R-07)
- `@Valid` sur les bodies (R-08)
- DTO uniquement en entrée/sortie (R-09)
- Scopage agence (R-10)
- `AuditService` logging (R-11)

### 5.3 Contrôleur déprécié

`AssistanceVoyageProductV1Controller` : ajouter `@Deprecated` + log `"use /api/v1/assistance-voyage instead"`. Conserver fonctionnel.

---

## 6. Conception des exceptions (Step 8)

| Exception | Code HTTP | Message |
|-----------|-----------|---------|
| `AvDevisNotFoundException` | 404 | "Devis Assistance Voyage introuvable." |
| `AvContratNotFoundException` | 404 | "Contrat Assistance Voyage introuvable." |
| `AvAlreadyConvertedException` | 409 | "Ce devis a déjà été converti en contrat." |
| `AvTariffGridNotFoundException` | 501 | "Grille tarifaire non disponible." |
| `AvInvalidDateException` | 400 | "La date d'effet doit être supérieure à la date du jour." |

---

## 7. Migration base de données (Step 9)

### 7.1 Migration `V013__create_av_tarif_table.sql` (profil Oracle)

```sql
CREATE TABLE TARIF_ASSIST (
    id_assist NUMBER(19) PRIMARY KEY,
    commission NUMBER(19,2),
    id_duree NUMBER(19) NOT NULL,
    id_type_abonnement NUMBER(19) NOT NULL,
    police VARCHAR2(50),
    prime NUMBER(19,2) NOT NULL,
    agemax NUMBER(19),
    agemin NUMBER(19),
    majoration NUMBER(19,2),
    pack VARCHAR2(50)
);
```

**Règle R-02 :** aucune donnée n'est insérée. La table est créée vide.

### 7.2 Champ `LEGACY_NUMERO` (D-01)

Ajouter dans les tables `DEVIS_ASSISTANCE_VOYAGE` et `CONTRATS_ASSISTANCE_VOYAGE` :

```sql
ALTER TABLE DEVIS_ASSISTANCE_VOYAGE ADD (legacy_numero VARCHAR2(50));
ALTER TABLE CONTRATS_ASSISTANCE_VOYAGE ADD (legacy_numero VARCHAR2(50));
```

### 7.3 Grille de test (profil `test` uniquement)

Fichier `src/test/resources/data/tarif-assist-test.sql` :

```sql
INSERT INTO TARIF_ASSIST (id_assist, commission, id_duree, id_type_abonnement, police, prime, agemax, agemin, majoration, pack)
VALUES (1, 0, 1, 1, NULL, 100.00, NULL, NULL, NULL, NULL); -- TEST
```

**Préfixé `TEST_`** pour éviter toute confusion. Chargé uniquement sur le profil `test`. Jamais en production.

---

## 8. Tests obligatoires (Step 10)

| Test | Description | Décision liée |
|------|-------------|---------------|
| `calculAge_30ans6mois_retourne_30_06()` | AgeCalculator avec 6 mois résiduels | D-06 |
| `calculAge_30ans0mois_retourne_30()` | AgeCalculator sans mois résiduels | D-06 |
| `calculAge_0an1mois_retourne_0_01()` | AgeCalculator moins d'un an | D-06 |
| `creerDevis_nombrePersonnes1_genereAdherentParDefaut()` | Adhérent auto créé | D-05 |
| `tarifier_grilleAbsente_retourne501()` | Table TARIF_ASSIST vide → 501 | D-02 |
| `tarifier_grilleTestPresente_retournePrime()` | Profil test, grille chargée → prime | D-02 |
| `creerDevis_genereNumeroDEV_AV()` | Format DEV-AV-{YYYY}-{6 chiffres} | D-01 |
| `creerDevis_genereLegacyNumeroNull()` | legacy_numero null par défaut | D-01 |
| `creerContrat_antiDoubleConversion_409()` | Déjà converti → 409 | V3 comportement |
| `listerDevis_scopageAgence()` | Uniquement agence de l'utilisateur | R-10 |

---

## 9. Déploiement (hors périmètre code)

Voir `GUIDE_DEPLOIEMENT.md` (livrable 8).

---

## 10. Validation demandée

**Ce document (SPECIFICATION_TECHNIQUE.md) doit être validé par l'utilisateur avant toute écriture de code.**

Une fois validé, avec `DECISIONS_VALIDEES.md` et le rapport `RAPPORT_ANALYSE_CROISEE.md` déjà mis à jour, l'implémentation pourra commencer à la Step 3.

---
*Règles appliquées : R-01 à R-15. Source de vérité : LEGACY bancass-main. Aucune divergence n'a été résolue unilatéralement.*