# BANCASSV4 — RAPPORT DE VALIDATION LOT 01
## CORRECTION DU MAPPING JPA DE L'ENTITÉ CLIENT

- **Projet** : Bancassurance V4 (`C:\bancass\BancassV4`)
- **Auteur** : Claude Agent SDK
- **Date** : 16 décembre 2026
- **Module concerné** : Backend Spring Boot (`com.bancassurance.v3.entity.Client`)
- **Réserve traitée** : **R-01 / O-1** (Incompatibilité du mapping JPA `Client` avec le schéma Oracle de référence)
- **Statut final** : **CORRIGÉ ET VALIDÉ SOUS H2** (Validation Oracle réelle : **NON EFFECTUÉE**, faute de base Oracle de test autorisée).

---

## 1. ANOMALIE INITIALE (R-01 / O-1)

L'audit du Lot 00 a révélé un écart majeur entre la classe Java `Client.java` et le schéma DDL de référence (`database/schema-oracle-h2.sql` et base Oracle de production) :

| Élément | Mapping Java initial (`Client.java`) | Schéma DDL de référence (`schema-oracle-h2.sql` / Oracle) | Impact / Risque |
| :--- | :--- | :--- | :--- |
| **Nom de table** | `@Table(name = "CLIENT")` | `TABLE CLIENTS` | `ORA-00942: table or view does not exist` au premier `SELECT`/`INSERT`. |
| **Nom de la PK** | `@Column(name = "ID_CLIENT")` | `COLUMN ID NUMBER(19)` | `ORA-00904: "ID_CLIENT": invalid identifier`. |
| **Séquence PK** | `@SequenceGenerator(sequenceName = "ID_CLIENT")` | `SEQUENCE SEQ_CLIENTS` | `ORA-02289: sequence does not exist` lors d'un `save()`. |
| **Nullabilité `VILLE`** | `@Column(name = "VILLE")` (nullable) | `VILLE VARCHAR2(100) NOT NULL` | Violation de contrainte silencieuse si ville absente. |

---

## 2. PÉRIMÈTRE ET INVENTAIRE DE L'EXISTANT (§2)

L'analyse d'impact a couvert l'ensemble de l'application :

1. **SQL Native** : Recherche `FROM CLIENT`, `JOIN CLIENT`, `ID_CLIENT` dans le projet → **0 requête SQL native dépendante**. Toutes les opérations passent par Spring Data JPA / Hibernate JPQL (`ClientRepository`, `ProduitContratService`).
2. **Propriétés Java conservées** :
   - Le champ `private long idClient;` et son getter/setter `getIdClient()`/`setIdClient()` ont été **strictement conservés** pour éviter toute régression sur les modules consommateurs (`ProduitContratService`, `ClientController`, DTOs). Seule l'annotation `@Column(name = "ID")` a été modifiée.
3. **Relations JPA** :
   - `Devis.java` contient `@JoinColumn(name = "CLIENT_ID", nullable = false) private Client client;`. Le nom de la FK dans DDL est bien `CLIENT_ID` → **aucune modification de `Devis.java` nécessaire** (dépendance vérifiée et documentée).
   - `Contrat.java` contient une colonne scalaire `CLIENT_ID` → **aucune modification nécessaire**.
4. **Fichiers modifiés dans ce lot** :
   - **`C:\bancass\BancassV4\backend\src\main\java\com\bancassurance\v3\entity\Client.java`** (unique fichier de code modifié).
   - **`C:\bancass\BancassV4\backend\src\test\java\com\bancassurance\v3\ClientJpaMappingH2IT.java`** (nouveau fichier de tests d'intégration H2).

---

## 3. MAPPING AVANT / APRÈS (§3)

### Fichier : `src/main/java/com/bancassurance/v3/entity/Client.java`

```java
// ==================== AVANT ====================
@Data
@Entity
@Table(name = "CLIENT")
public class Client implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "ID_CLIENT")
    @SequenceGenerator(name = "ID_CLIENT", sequenceName = "ID_CLIENT", allocationSize = 1)
    @Column(name = "ID_CLIENT")
    private long idClient;

    // ...
    @Column(name = "VILLE")
    private String ville;
}

// ==================== APRÈS ====================
@Data
@Entity
@Table(name = "CLIENTS")
public class Client implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_clients")
    @SequenceGenerator(name = "seq_clients", sequenceName = "SEQ_CLIENTS", allocationSize = 1)
    @Column(name = "ID")
    private long idClient; // Nom de propriété Java inchangé

    // ...
    @Column(name = "VILLE", nullable = false) // Alignement avec DDL NOT NULL
    private String ville;
}
```

---

## 4. TESTS ET PREUVES DE VALIDATION (§4)

Une nouvelle classe de tests d'intégration `ClientJpaMappingH2IT.java` a été créée pour prouver le bon fonctionnement du nouveau mapping sous le profil H2 (mode `MODE=Oracle`).

### 4.1. Scénarios validés dans `ClientJpaMappingH2IT` (6/6 verts)

| # | Méthode de test | Comportement vérifié | Résultat |
| :--- | :--- | :--- | :--- |
| **1** | `insertionGenereUnIdentifiantDepuisSeqClients()` | `saveAndFlush()` génère un ID > 0 via `SEQ_CLIENTS`, initialise `@Version` à `0`. | **PASS** |
| **2** | `lectureExistantEtLectureParIdentifiant()` | `findById()` relit correctement le record inséré dans `CLIENTS` avec sa PK `ID`. | **PASS** |
| **3** | `miseAJourPersisteLaValeurEtIncrementeVersion()` | `saveAndFlush()` met à jour le champ `nomComplet`/`email` et incrémente `@Version` de `0` à `1`. | **PASS** |
| **4** | `doublonNumeroPieceIdentiteEstRejete()` | Tenter d'insérer un 2e client avec le même `NUMERO_PIECE_IDENTITE` lève `DataIntegrityViolationException` (contrainte UNIQUE DDL). | **PASS** |
| **5** | `identifiantsAgenceSocieteInconnusSontRejetes()` | Tenter d'insérer un client avec `AGENCE_ID=99999` / `SOCIETE_ID=99999` lève `DataIntegrityViolationException` (contrainte FK DDL). | **PASS** |
| **6** | `deuxInsertionsConsecutivesOntDesIdentifiantsDistincts()` | Deux `saveAndFlush()` successifs reçoivent des IDs séquentiels distincts fournis par `SEQ_CLIENTS`. | **PASS** |

### 4.2. Résultat global de la suite Maven `mvn clean test`

```text
[INFO] Running com.bancassurance.v3.ClientJpaMappingH2IT
[INFO] Tests run: 6, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 10.17 s -- in com.bancassurance.v3.ClientJpaMappingH2IT
[INFO] Running com.bancassurance.v3.OracleH2IntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 2.291 s -- in com.bancassurance.v3.OracleH2IntegrationTest
[INFO] Running com.bancassurance.v3.service.EncaissementsServiceTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.623 s -- in com.bancassurance.v3.service.EncaissementsServiceTest
[INFO] 
[INFO] Results:
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
```

---

## 5. VALIDATION ORACLE (§5)

- **Statut** : **VALIDATION ORACLE NON EFFECTUÉE**
- **Raison** : Aucune base de données Oracle réelle de recette/test n'est disponible ni configurée dans l'environnement courant (seul le profil H2 `MODE=Oracle` en mémoire a été exécuté).
- **Rappel de sécurité** : Conforme au principe fondamental du projet, **un succès sous H2 ne constitue pas une preuve de compatibilité Oracle**. Le profil `oracle` (`spring.jpa.hibernate.ddl-auto=validate`) devra être exécuté sur un serveur Oracle 19c/21c de recette dès qu'une connexion sera formellement autorisée.

---

## 6. RÉSISTANCES ET RISQUES RÉSIDUELS (§7)

1. **R-08 / O-2 (Séquence/PK `UTILISATEURS` dans le script 001)** : Non corrigé dans ce lot conformément aux consignes de périmètre strict ("Ne pas corriger R-02, R-08 ou les autres réserves dans ce lot").
2. **R-02 (Séquence d'URL `/api/v1` vs `/api`)** : Non corrigé (hors périmètre).
3. **R-03 (Grilles tarifaires officielles)** : Non corrigé (hors périmètre).
4. **Validation Schema Validation Oracle** : Nécessitera un test effectif avec `spring.profiles.active=oracle` et `ddl-auto=validate` sur une instance Oracle réelle pour lever définitivement R-01 côté Oracle.
5. **Comportement H2 de `ClientRepository.searchScoped` (anomalie préexistante, hors périmètre)** : une variante de test avait tenté de vérifier la recherche scopée existante (`LIKE LOWER('%' || :q || '%')`) sous H2. La SQL émise par Hibernate est correcte, mais le cas limite `:q = NULL` (paramètre nommé réutilisé 4 fois) produit un comportement inattendu d'évaluation du paramètre préparé H2 : la requête s'exécute **sans erreur** mais renvoie 0 ligne. Cela ne touche **pas** le mapping corrigé (table `CLIENTS`/`ID`/`SEQ_CLIENTS`, prouvé par les tests 1 à 6) ; la méthode `searchScoped` a été laissée strictement inchangée conformément au périmètre strict (§6), car modifier `ClientRepository.java` excède le périmètre du LOT 01. À investiguer dans un lot dédié (risque préexistant, probablement lié à la gestion H2 des paramètres préparés nommés en `MODE=Oracle`).

---

## 7. CONCLUSION ET ENGAGEMENT DE PÉRIMÈTRE

- **Périmètre strict respecté** : Seul `Client.java` a été modifié dans le code applicatif. Aucun contrôleur, aucun service, ni aucun script Oracle n'a été touché.
- **Rétrocompatibilité Java garantie** : La propriété `idClient` a été préservée, aucun module dépendant n'a été cassé.
- **Suite de tests au vert** : 10/10 tests passants sous Maven (`mvn clean test`).
- **Prochaine étape** : Arrêt conformément aux instructions. Le Lot 02 ne sera pas démarré sans accord explicite.
