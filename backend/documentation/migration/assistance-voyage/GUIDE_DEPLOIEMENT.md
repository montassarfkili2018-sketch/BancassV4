# GUIDE DE DEPLOIEMENT — Module Assistance Voyage (AV)

**Module :** Assistance Voyage (AV)  
**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven)  
**Statut :** Livré — déploiement backend uniquement (frontend Angular 19 figé)

---

## 1. Prérequis

| Outil | Version | Usage |
|---|---|---|
| Java | 17 | Runtime Spring Boot |
| Maven | 3.9+ | Build et tests |
| Oracle | 11g/12c/19c | Base de données production (profil `oracle`) |
| H2 | embarquée | Tests (profil `h2`) |
| SQLite | optionnel | Compatibilité AVJ (profil `sqlite`) |

---

## 2. Build et tests

```bash
cd C:\bancass\BancassV4\backend

# Build uniquement
mvn clean compile

# Tests AV uniquement (recommandé pour validation AV)
mvn test -Dtest="*AssistanceVoyage*"

# Tests complets (tous modules) — peut échouer sur des tests pré-existants non AV
mvn clean test
```

**Résultat attendu AV :** 30 tests, 0 échec, 0 erreur, `BUILD SUCCESS`.

---

## 3. Migrations de base de données (Flyway)

Deux migrations versionnées sont appliquées automatiquement au démarrage (profils `oracle` / `h2`) :

| Migration | Fichier | Contenu |
|---|---|---|
| V013 | `db/migration/V013__create_av_tarif_table.sql` | Crée `TARIF_ASSIST` (10 colonnes, PK `ID_ASSIST`) |
| V014 | `db/migration/V014__alter_av_add_legacy_numero.sql` | Ajoute `legacy_numero VARCHAR2(50)` sur `DEVIS` et `CONTRATS` |

**Ordre d'application :** V013 puis V014 (respect de l'ordre versionné Flyway).

**Jeu d'essai (profil `test` uniquement) :** `src/test/resources/data/tarif-assist-test.sql`.

---

## 4. Profils de base de données

| Profil | `spring.profiles.active` | Base | DDL |
|---|---|---|---|
| Production (défaut) | `oracle` | Oracle | Flyway V013 + V014 |
| Tests | `h2` | H2 embarquée | Flyway V013 + V014 |
| Compatibilité AVJ | `sqlite` | SQLite | `ddl-auto: none` (SPECF AVJ-01) |

Exemple de lancement production :
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=oracle
```

Exemple de lancement tests :
```bash
mvn test -Dspring.profiles.active=h2
```

---

## 5. Configuration JWT (R-03)

Le service JWT et son secret ne sont **jamais modifiés** lors de cette migration. La propriété `bancassurance.jwt.secret` doit être configurée dans l'environnement production. En test, `JwtService` est mocké (`@MockBean`).

---

## 6. Endpoints exposés

Tous sous `/api/v1/assistance-voyage` :

```
POST   /devis/tarifier    (SOUSCRIPTION_CREATE)
POST   /devis             (SOUSCRIPTION_CREATE)
GET    /devis/page        (CONSULTATION_CONTRATS)
GET    /devis/{id}        (CONSULTATION_CONTRATS)
POST   /contrat           (SOUSCRIPTION_CREATE)
GET    /contrat/page      (CONSULTATION_CONTRATS)
GET    /contrat/{id}      (CONSULTATION_CONTRATS)
PUT    /contrat/{id}/status (CONTRATS_VALIDER)
POST   /contrat/from-devis/{id} (SOUSCRIPTION_CREATE)
```

---

## 7. Règles de déploiement (R)

- **R-01** : Pas de modification du schéma Oracle legacy.
- **R-04** : Aucune route existante supprimée (le contrôleur `@Deprecated` `AssistanceVoyageProductV1Controller` est conservé pour rétrocompatibilité).
- **R-06** : 501 si grille tarifaire absente — la table `TARIF_ASSIST` doit être peuplée en production pour que la tarification fonctionne.

---

## 8. Rollback

En cas de régression :
1. Revert des migrations Flyway V013/V014 (supprimer `TARIF_ASSIST` et la colonne `legacy_numero`).
2. Revert du code source AV (contrôleurs, service, DTOs, exceptions, tests).
3. Le contrôleur `@Deprecated` `AssistanceVoyageProductV1Controller` reste disponible comme fallback.

---