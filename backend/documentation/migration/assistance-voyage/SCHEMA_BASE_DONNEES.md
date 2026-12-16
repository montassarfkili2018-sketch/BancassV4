# SCHEMA BASE DE DONNEES — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Source de vérité :** LEGACY bancass-main (Java EE / Oracle) > V3 Node/Express > V4  
**Statut :** Livré — conforme SPECIFICATION_TECHNIQUE.md §7

---

## 1. Table TARIF_ASSIST (migration V013)

Création de la table tarifaire Assistance Voyage, miroir fidèle de `TarifAssist` (LEGACY).

```sql
CREATE TABLE TARIF_ASSIST (
    ID_ASSIST             NUMBER(19)      NOT NULL,
    COMMISSION            NUMBER(19, 2),
    ID_DUREE              NUMBER(19),
    ID_TYPE_ABONNEMENT    NUMBER(19),
    POLICE                VARCHAR2(50),
    PRIME                 NUMBER(19, 2),
    AGEMAX                NUMBER(19),
    AGEMIN                NUMBER(19),
    MAJORATION            NUMBER(19, 2),
    PACK                  VARCHAR2(50),
    CONSTRAINT PK_TARIF_ASSIST PRIMARY KEY (ID_ASSIST)
);
```

| Colonne | Type | Nullable | Signification LEGACY |
|---|---|---|---|
| ID_ASSIST | NUMBER(19) | NON (PK) | Identifiant de la grille |
| COMMISSION | NUMBER(19, 2) | OUI | Commission appliquée |
| ID_DUREE | NUMBER(19) | OUI | Référence durée |
| ID_TYPE_ABONNEMENT | NUMBER(19) | OUI | Type d'abonnement |
| POLICE | VARCHAR2(50) | OUI | Code police |
| PRIME | NUMBER(19, 2) | OUI | Prime de base |
| AGEMAX | NUMBER(19) | OUI | Âge maximum admissible |
| AGEMIN | NUMBER(19) | OUI | Âge minimum admissible |
| MAJORATION | NUMBER(19, 2) | OUI | Majoration tarifaire |
| PACK | VARCHAR2(50) | OUI | Code pack |

**Fichier :** `backend/src/main/resources/db/migration/V013__create_av_tarif_table.sql`

**Preuve de conformité V-C :** 10 colonnes exactement, fidèles à `TarifAssist` (LEGACY).

---

## 2. Colonne legacy_numero (migration V014)

Ajout de la colonne `legacy_numero` sur les tables `DEVIS` et `CONTRATS` pour la numérotation V3 (`DEV-AV-<id>` / `POL-AV-<id>`).

```sql
-- Sur DEVIS
ALTER TABLE DEVIS ADD (legacy_numero VARCHAR2(50));

-- Sur CONTRATS
ALTER TABLE CONTRATS ADD (legacy_numero VARCHAR2(50));
```

**Fichier :** `backend/src/main/resources/db/migration/V014__alter_av_add_legacy_numero.sql`

**Preuve de conformité V-B :** 2 ALTER TABLE, `VARCHAR2(50)`, sur DEVIS et CONTRATS.

---

## 3. Jeu d'essai tarifaire (profil `test`)

**Fichier :** `backend/src/test/resources/data/tarif-assist-test.sql`

Insertion de lignes de test pour le profil `test` (H2/SQLite), utilisées par `AssistanceVoyageServiceTest.calculerPrime_grillePresente_retournePrime` et `calculerPrime_grilleAbsente_retourne501`.

---

## 4. Tables existantes (non modifiées)

Les tables `DEVIS` et `CONTRATS` existent déjà dans `schema-oracle-h2.sql`. La migration V014 ne fait qu'ajouter `legacy_numero`. Aucun schéma Oracle legacy n'est modifié (règle R-01).

**Colonnes pertinentes DEVIS / CONTRATS :** `id`, `source_id`, `numero_police`, `legacy_numero`, `agence_id`, `societe_id`, `produit_id`, `client_id`, `etat_source`, `observation`, `created_at`, `updated_at`.

---

## 5. Profils de base de données

| Profil | Usage | DDL |
|---|---|---|
| `oracle` (défaut prod) | Production Oracle | Flyway V013 + V014 sur Oracle |
| `h2` | Tests unitaires/intégration | Flyway V013 + V014 sur H2 |
| `sqlite` | Compatibilité AVJ (Avenir Jeunesse) | DDL `ddl-auto: none` (SPECF AVJ-01) |

---

## 6. Règles de schéma (R)

- **R-01** : Pas de modification du schéma Oracle legacy.
- **R-06** : Pas de prime simulée sans grille → 501 si grille absente.
- **D-04** : `TARIF_ASSIST` vide + grille test + 501 si grille absente.
- **D-05** : `nombrePersonnes` par défaut 1 quand null.

---