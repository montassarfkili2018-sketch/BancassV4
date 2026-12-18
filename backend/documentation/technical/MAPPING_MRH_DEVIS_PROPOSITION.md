# MAPPING Legacy-First — `MrhDevis` (V4 `DEVIS_MRH`) → `PROPOSITION` (legacy Oracle)

> **Statut : SPÉCIFICATION PRÉ-REFactoring — NON VALIDÉ.**
> Ce document est le guide de champ du refactoring MRH Legacy-First. Il est
> **bloqué par `BLOCKED_UNTIL_DBA_SCRIPT.md`** (recette DBA Oracle + SQL 1/SQL 2).
> Chaque mapping est noté avec un **niveau de confiance** ; les cases 🔴/🟠
> restent ouvertes **jusqu'à confirmation DBA**. **Ne coder d'après ce document
> qu'après dégel.**

- **Décision** : Legacy-First (2026-12-17) — V4 pointe sur les tables legacy.
- **Source V4** : `com.bancassurance.v3.entity.MrhDevis` (table `DEVIS_MRH`, 30 champs).
- **Source legacy** : `bancass-main` → `Ba-ejb\...\com\star\Ba\model\Proposition.java`
  (table `PROPOSITION`, ~50 colonnes) + `schema-legacy-h2.sql`.
- **Règles Legacy-First appliquées** : PK par **SEQUENCE** (pas de MAX+1),
  colonnes legacy (pas de `legacy_numero` ni `source_*`), **tous les taux viennent
  du legacy** (aucun coefficient inventé), `TARIF_MRH` non chargé en prod (R-02).

---

## 1. Niveaux de confiance

| Badge | Sens |
|:-----:|------|
| 🟢 DIRECT | Correspondance sémantique claire, type compatible (peut exiger une conversion de type, cf. §5). |
| 🟠 INCERTAIN | Correspondance plausible mais à **confirmer DBA** (nom/décimal/unité). |
| 🔴 SANS ÉQUIVALENT | Champ V4 **absent** du legacy `PROPOSITION` → à **supprimer/repousser** au refactoring (règle Legacy-First : pas de colonnes inventées). |
| ⚪ NON UTILISÉ | Colonne legacy **non portée** par `MrhDevis` (portée par une autre entité legacy ou référencielle). |

---

## 2. Mapping champ par champ (`MrhDevis` → `PROPOSITION`)

| # | V4 `MrhDevis` (colonne `DEVIS_MRH`) | Legacy `PROPOSITION` | Confiance | Note |
|:-:|:---|:---|:---:|:---|
| 1 | `sourceId` (`SOURCE_ID`) | `ID_PROPOSITION` | 🟢 | PK. **V4 : MAX+1 manuel → Legacy : `SEQUENCE ID_PROPOSITION`**. Le refactoring passe en séquence. |
| 2 | `numeroDevis` (`NUMERO_DEVIS`) | `NPROPOSITION` | 🟢 | Numéro devis. Legacy `getNumeroProposition()` = `codeProduit` + 8 chiffres padding + `ID_PROPOSITION` (voir §5). |
| 3 | `clientId` (`CLIENT_ID`) | `ID_CLIENT` | 🟢 | FK → `CLIENT(ID_CLIENT)`. |
| 4 | `localisation` (`LOCALISATION`) | `ADRESSE` | 🟠 | Localisation du bien bâti ↔ `ADRESSE` (ou `LOCALITE`/`GOUVER`). **À confirmer DBA** (quelle colonne porte l'adresse du risque habitation). |
| 5 | `valeurBatie` (`VALEUR_BATIE`) | — | 🔴 | **Aucune colonne de valeur de bâti dans `PROPOSITION`.** Le legacy traite les valeurs dans `DETAIL_MRH` (`VALEUR_SOLAIRE`/`VALEUR_MULTIMEDIA`). **À confirmer DBA + mapper via `ID_DETAIL_MRH`.** |
| 6 | `valeurBiens` (`VALEUR_BIENS`) | — | 🔴 | Idem #5 : contenu/ameublement → `DETAIL_MRH`, pas `PROPOSITION`. |
| 7 | `dureeContratMois` (`DUREE_CONTRAT_MOIS`, Integer) | `DUREE` | 🟠 | Legacy `DUREE` est `VARCHAR2` (libellé durée), **pas un nombre de mois**. Conversion de sémantique **à confirmer DBA** (mois vs libellé). |
| 8 | `dateEffet` (`DATE_EFFET`, String) | `DAT_DEBUT` | 🟢 | Date d'effet. V4 String ↔ legacy `DATE` (conversion §5). |
| 9 | `dateEcheance` (`DATE_ECHEANCE`, String) | `DAT_FIN` | 🟢 | Date d'échéance/fin. |
| 10 | `ribBancaire` (`RIB_BANCAIRE`) | — | 🔴 | **Aucune colonne RIB dans `PROPOSITION`.** Prélevement/RIB géré ailleurs (module prélèvements legacy). **À confirmer DBA.** |
| 11 | `primeNette` (`PRIME_NETTE`) | `MT_PRIME` | 🟠 | Montant prime ↔ `MT_PRIME`. **À confirmer** (nette vs hors-taxe). |
| 12 | `taxes` (`TAXES`) | `TAXE` | 🟠 | Taxes ↔ `TAXE`. |
| 13 | `fraisDossier` (`FRAIS_DOSSIER`) | `COUT` ? | 🟠 | Frais de dossier ↔ `COUT` (ou `MAJORATION`). **À confirmer DBA** (lequel porte les frais de dossier). |
| 14 | `primeTtc` (`PRIME_TTC`) | `PRIMETOT` | 🟠 | Prime TTC ↔ `PRIMETOT`. **À confirmer DBA.** |
| 15 | `detailsJson` (`DETAILS_JSON`, CLOB) | `ID_DETAIL_MRH` | 🔴 | **Divergence structurelle** : V4 stocke le détail en **JSON CLOB** ; le legacy a une **table dédiée `DETAIL_MRH`** (FK `ID_DETAIL_MRH`). Le refactoring doit re-sérialiser le JSON → colonnes `DETAIL_MRH` (voir §4/§5). |
| 16 | `statut` (`STATUT`) | `ETAT` | 🟢 | Statut/état du devis. |
| 17 | `agenceId` (`AGENCE_ID`) | — | 🔴 | **Aucune colonne agence dans `PROPOSITION`.** Agence portée par `UTILISATEURS.ID_AGENCE`. **À confirmer DBA** (comment rattachement agence). |
| 18 | `societeId` (`SOCIETE_ID`) | — | 🔴 | **Aucune colonne société dans `PROPOSITION`.** Société portée via `CONVENTION`/`POLICE`/`AGENCE`. **À confirmer DBA.** |
| 19 | `produitCode` (`PRODUIT_CODE`) | `CODE_P` | 🟢 | Code produit. |
| 20 | `creeParUserId` (`CREE_PAR_USER_ID`) | `ID_UTILISATEURS` | 🟢 | Créateur ↔ utilisateur. |
| 21 | `createdAt` (`CREATED_AT`, String) | `DATE_CREATION` | 🟢 | Date création. |
| 22 | `updatedAt` (`UPDATED_AT`, String) | `DAT_MAJ` | 🟢 | Date de mise à jour. |
| 23 | `sourceAgenceId` (`SOURCE_AGENCE_ID`) | — | 🔴 | Champ de **scopage V4** — **interdit Legacy-First** (pas de colonne `source_*`). **À supprimer.** |
| 24 | `sourceSocieteId` (`SOURCE_SOCIETE_ID`) | — | 🔴 | Idem #23. **À supprimer.** |
| 25 | `sourceSocieteCode` (`SOURCE_SOCIETE_CODE`) | — | 🔴 | Idem. **À supprimer.** |
| 26 | `sourceProduitId` (`SOURCE_PRODUIT_ID`) | — | 🔴 | Idem. **À supprimer.** |
| 27 | `sourceProduitLibelle` (`SOURCE_PRODUIT_LIBELLE`) | — | 🔴 | Idem. **À supprimer.** |
| 28 | `sourceClientId` (`SOURCE_CLIENT_ID`) | — | 🔴 | Idem. Le client legacy se lit via `ID_CLIENT`. **À supprimer.** |
| 29 | `etatSource` (`ETAT_SOURCE`) | — | 🔴 | Champ de scopage V4 — **interdit Legacy-First**. **À supprimer.** |
| 30 | `observation` (`OBSERVATION`) | — | 🔴 | **Aucune colonne observation dans `PROPOSITION`.** **À confirmer DBA** (colonne d'observation legacy, éventuellement `COUVERTURE` — à valider). |

### Colonnes legacy `PROPOSITION` **non** portées par `MrhDevis` (⚪)

`CAPITAL`, `EFF_CAP`, `ECH_ANNUEL`, `DUR_PAIEMT`, `TAUX_INTER`, `TAUX_PRIME`,
`TAUX_REMIS`, `TAUX_SPRIM`, `MAJORATION`, `FRANCHISE`, `FRA_POLICE`, `POIDS`,
`TAILLE`, `NOMBRE_PERSONNE`, `DESTINATION`, `TEL`, `PERSONNE_PRV`, `LOCALITE`,
`GOUVER`, `CODE_P`*, `ID_PACK`, `ID_POLCREDIT`, `N_POLICE`, `TYPE_ABONNEMENT`,
`ID_GARPACK`, `ID_DETAIL_AVJ`, `ID_DETAIL_MRH`* — portées par d'autres entités
legacy (tarification `TARIF_MRH`/`TAUXGAR_MRH`, `DETAIL_MRH`, `GARANTIE_MRH`)
ou référentielles. *`CODE_P` et `ID_DETAIL_MRH` sont mappés via #19/#15.

> **Conclusion : aucun taux n'est inventé.** Les colonnes de taux
> (`TAUX_*`) restent **portées par le legacy** ; le moteur V4 les lit, ne les
> recalcule pas (règle « tous les taux viennent du legacy », §R-02 :
> `TARIF_MRH` non chargé en production).

---

## 3. Champs V4 **à supprimer** au refactoring (règle Legacy-First)

Les 8 champs de scopage/traçabilité V4 n'ont **aucun équivalent legacy** et
sont **interdits** par la décision Legacy-First (pas de `source_*`, pas de
`legacy_numero`) :

`sourceAgenceId`, `sourceSocieteId`, `sourceSocieteCode`, `sourceProduitId`,
`sourceProduitLibelle`, `sourceClientId`, `etatSource`, et (si confirmé) `observation`.

> Le legacy **ne porte pas** de champs de scopage : l'audit de la donnée est
> géré par le contexte session/`AuditService` (déjà le cas en V4), pas par des
> colonnes `source_*`. La conversion V4→legacy **supprime ces colonnes**.

---

## 4. Divergences structurelles (à traiter au refactoring)

1. **PK** : V4 `SOURCE_ID` (MAX+1 manuel) → legacy `ID_PROPOSITION`
   (**`SEQUENCE ID_PROPOSITION`**). Passer en séquence Oracle.
2. **Dates** : V4 String (`DATE_EFFET`/`DATE_ECHEANCE`/`CREATED_AT`/`UPDATED_AT`)
   → legacy `DATE` (`DAT_DEBUT`/`DAT_FIN`/`DATE_CREATION`/`DAT_MAJ`). Conversion
   de type au refactoring.
3. **Détail** : V4 `DETAILS_JSON` (CLOB) → legacy `DETAIL_MRH` (table dédiée,
   FK `ID_DETAIL_MRH`). Re-sérialisation JSON ↔ colonnes `DETAIL_MRH`
   (`AREA`, `FURNITUREPRICE`, `NBRPIECELESS/MORE`, `VALEUR_SOLAIRE`,
   `VALEUR_MULTIMEDIA`, `RACH_IN`, `RESIDENCE`, …).
4. **Valeurs de bâti/biens** : V4 `VALEUR_BATIE`/`VALEUR_BIENS` → legacy
   `DETAIL_MRH.VALEUR_SOLAIRE`/`VALEUR_MULTIMEDIA` (à confirmer DBA).
5. **RIB / Agence / Société / Observation** : absents de `PROPOSITION` legacy —
   **à confirmer DBA** (portés ailleurs dans le legacy).

---

## 5. Points ouverts **bloqués** (dépendent DBA / SQL 1-2)

- **D-07** — format des flags `PACK1..PACK5` de `TAUXGAR_MRH` (**SQL 1**) : ne PAS hardcoder.
- **D-06** — inférence PAC vs SER (**SQL 2**) : ne PAS inventer.
- **Recette DBA Oracle (§10)** : DDL réel de `PROPOSITION` (types/longueurs/decimal
  exacts, nom des séquences, `DETAIL_MRH`, `GARANTIE_MRH`, `TARIF_MRH`).
- **Confirmations DBA** (cases 🟠/🔴 ci-dessus) : adresse risque, frais dossier
  (`COUT` vs `MAJORATION`), prime nette/TTC, RIB, rattachement agence/société,
  observation, durée (mois vs libellé).

> ⚠️ `NPROPOSITION` legacy = `codeProduit` + 8 chiffres (`"00000000"` padding) +
> `ID_PROPOSITION` (méthode `getNumeroProposition()`). Le refactoring doit
> recaler le format `numeroDevis` V4 sur ce format legacy exact.

---

## 6. `TAUXGAR_MRH` — l'entité V4 confirme l'incompatibilité legacy

Comparaison `TauxgarMrh` V4 (`entity/TauxgarMrh.java`) vs legacy `TAUXGAR_MRH`
(bancass-main) :

| Aspect | V4 (inventé, pré-pivot) | Legacy Oracle | Verdict |
|:---|:---|:---|:---|
| PK | `ID` Long **IDENTITY** | `CODE_GAR` **VARCHAR** (+ séquence `TAUXGARMRH`) | 🔴 incompatible |
| Forme | **Normalisée** : 1 ligne par `PACK_CODE` × `CODE_GARANTIE` | **Large** : 1 ligne par garantie, flags `PACK1..PACK5` | 🔴 structure différente |
| Codes pack | `PACK_CODE` (VARCHAR2(10), unique avec `CODE_GARANTIE`) | `PACK1..5` (VARCHAR2, flags) → **D-07 : format à confirmer SQL 1** | 🔴 |
| Code garantie | `CODE_GARANTIE` Long | `CODE_GAR` String | 🔴 incompatible |
| Taux | `TAUX` unique (15,6) | `TAUXGARPAC1..5` (5 colonnes, 1 par pack) | 🔴 |
| Libellé | `LIBELLE_GARANTIE` (150) | `LIB_GAR` | 🟠 (renommer) |
| Type garantie | absent | `TYPE_GAR` | 🟠 (à ajouter) |
| Colonnes V4 absentes du legacy | `ORDRE_AFFICHAGE`, `ACTIF`, `CREATED_AT`, `UPDATED_AT` | — | 🔴 à supprimer |

**Conclusion** : au refactoring, `TauxgarMrh` doit être **réécrite en forme
large legacy** (1 ligne/garantie, flags `PACK1..5`, taux `TAUXGARPAC1..5`).
Le format des flags et la sémantique PAC/SER dépendent des résultats
**SQL 1** (`DISTINCT pack1..pack5`) et **SQL 2** (`COUNT(*) par pack_code`) —
**ne rien hardcoder** (D-07 / D-06).

### Anomalies connues (à nettoyer au refactoring, hors périmètre actuel)

- `MrhDevis` : javadoc encore « Conforme au schéma Flyway
  `V015__create_mrh_tables.sql` » + pattern MAX+1 — **stale** (V015 supprimée,
  plus de Flyway).
- `MrhTarifService` : formule + constantes V015 inventées (2 SQL packN /
  D-06 / D-07 non exécutées) — à rebrancher sur lecture legacy
  `TARIF_MRH`/`TAUXGAR_MRH` (grille Oracle officielle, §R-02).

---

## 7. Références

- `backend/src/main/resources/schema-legacy-h2.sql` — DDL H2 legacy (PROPOSITION §2).
- `backend/src/main/java/com/bancassurance/v3/entity/MrhDevis.java` — entité V4 source.
- `bancass-main\Ba-ejb\...\model\Proposition.java` — source legacy autoritative.
- `BLOCKED_UNTIL_DBA_SCRIPT.md` — feu rouge + 3 prérequis.
- `README.md` § « Stratégie Legacy-First ».

*Document pré-refactoring. À marquer **VALIDÉ** + commit + tag
`v4.2.0-mrh-legacy-first` **après** dégel DBA + SQL 1/2.*
