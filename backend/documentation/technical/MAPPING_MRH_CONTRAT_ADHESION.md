# MAPPING Legacy-First — `MrhContrat` (V4 `contrats_mrh`) → `ADHESION` (legacy Oracle)

> **Statut : SPÉCIFICATION PRÉ-REFactoring — NON VALIDÉ.**
> Ce document est le guide de champ du refactoring MRH Legacy-First (contrat côté).
> Il est **bloqué par `BLOCKED_UNTIL_DBA_SCRIPT.md`** (recette DBA Oracle + SQL 1/SQL 2).
> Chaque mapping porte un **niveau de confiance** ; les cases 🔴/🟠 restent ouvertes
> **jusqu'à confirmation DBA**. **Ne coder d'après ce document qu'après dégel.**

- **Décision** : Legacy-First (2026-12-17) — V4 pointe sur les tables legacy.
- **Source V4** : `com.bancassurance.v3.entity.MrhContrat` (table `contrats_mrh`, ~30 champs).
- **Source legacy** : `bancass-main` → `Ba-ejb\...\com\star\Ba\model\Adhesion.java`
  (table `ADHESION`) + `schema-legacy-h2.sql`.
- **Règles Legacy-First appliquées** : PK par **SEQUENCE** (pas de MAX+1), colonnes
  legacy (pas de `legacy_numero` ni `source_*`), **tous les taux viennent du legacy**
  (aucun coefficient inventé), `TARIF_MRH` non chargé en prod (R-02).

---

## 1. Niveaux de confiance

| Badge | Sens |
|:-----:|------|
| 🟢 DIRECT | Correspondance sémantique claire, type compatible (conversion éventuelle cf. §5). |
| 🟠 INCERTAIN | Correspondance plausible mais à **confirmer DBA** (nom/décimal/unité). |
| 🔴 SANS ÉQUIVALENT | Champ V4 **absent** du legacy `ADHESION` → **supprimer/repusher** (pas de colonne inventée). |
| ⚪ NON UTILISÉ | Colonne legacy **non portée** par `MrhContrat` (référentielle ou autre entité). |

---

## 2. Mapping champ par champ (`MrhContrat` → `ADHESION`)

| # | V4 `MrhContrat` (colonne) | Legacy `ADHESION` | Confiance | Note |
|:-:|:---|:---|:---:|:---|
| 1 | `sourceId` (`SOURCE_ID`) | `ID_ADHESION` | 🟢 | PK. **V4 : MAX+1 manuel → Legacy : `SEQUENCE ID_ADHESION`**. Passer en séquence. |
| 2 | `numeroPolice` (`NUMERO_POLICE`) | `N_POLICE` (FK → `POLICE`) | 🟠 | Le numéro legacy = `getNumeroAdhesion()` = codeProduit + padding `00000000` + `ID_ADHESION`. Recaler le format V4 (cf. §5). |
| 3 | `devisSourceId` (`DEVIS_SOURCE_ID`) | `NUM_PROPOSITION` (FK → `ID_PROPOSITION`) | 🟢 | Le devis MRH = une ligne `PROPOSITION` ; `ADHESION.NUM_PROPOSITION` porte le lien devis→contrat (conversion Prop→Adh en code legacy). |
| 4 | `clientId` (`CLIENT_ID`) | `ID_CLIENT` (FK → `CLIENT`) | 🟢 | |
| 5 | `localisation` (`LOCALISATION`) | `LOCALITE` | 🟠 | Legacy a aussi `GOUV` (gouvernorat) + `ADRESSE`. Quelle colonne porte l'adresse du risque habitation ? **À confirmer DBA.** |
| 6 | `valeurBatie` (`VALEUR_BATIE`) | — | 🔴 | **Aucune colonne valeur de bâti sur `ADHESION`.** Legacy : `DETAIL_MRH` (`AREA`, `VALEUR_SOLAIRE`) + `CAPITAL` + millimes `TAUXGAR_MRH`. **À confirmer DBA, mapper via `ID_DETAIL_MRH`.** |
| 7 | `valeurBiens` (`VALEUR_BIENS`) | — | 🔴 | Idem #6 → `DETAIL_MRH` (`FURNITUREPRICE`/`VALEUR_MULTIMEDIA`). |
| 8 | `dureeContratMois` (`DUREE_CONTRAT_MOIS`, Integer) | `DUREE` | 🟠 | Legacy `ADHESION.DUREE` est un `double` ; `DETAIL_MRH.DUREE` est du **texte**. Mois vs libellé : **à confirmer DBA.** |
| 9 | `dateEffet` (`DATE_EFFET`, String) | `DAT_DEBUT` (DATE) | 🟢 | ⚠️ conversion de type (§5). |
| 10 | `dateEcheance` (`DATE_ECHEANCE`, String) | `DAT_FIN` (DATE) | 🟢 | ⚠️ conversion de type. |
| 11 | `ribBancaire` (`RIB_BANCAIRE`) | — | 🔴 | **Aucune colonne RIB sur `ADHESION`.** Prélevement/RIB géré ailleurs (module prélèvements legacy). **À confirmer DBA.** |
| 12 | `primeNette` (`PRIME_NETTE`) | `MT_PRIME` | 🟠 | Montant prime (Double). Nette vs hors-taxe : **à confirmer DBA.** |
| 13 | `taxes` (`TAXES`) | `TAXE` | 🟠 | |
| 14 | `fraisDossier` (`FRAIS_DOSSIER`) | `FRA_POLICE` | 🟠 | Legacy `FRA_POLICE` est VARCHAR2 (« frais/franchise police »). **À confirmer DBA.** |
| 15 | `primeTtc` (`PRIME_TTC`) | `PRIMETOT` | 🟠 | Prime totale (Double). **À confirmer DBA.** |
| 16 | `montantEncaisse` (`MONTANT_ENCASSE`) | `COUT` ? | 🔴 | **Aucune colonne encaissement directe.** Legacy : `COUT` (BigDecimal) et/ou module Quittance. **À confirmer DBA.** |
| 17 | `statut` (`STATUT`) | `ETAT` | 🟢 | |
| 18 | `detailsJson` (`DETAILS_JSON`, CLOB/TEXT) | `ID_DETAIL_MRH` (FK) | 🔴 | **Divergence structurelle** : V4 = JSON CLOB ; legacy = table `DETAIL_MRH` dédiée. Re-sérialiser JSON → colonnes `DETAIL_MRH` (cf. `MAPPING_MRH_DETAIL_DETAIL_MRH.md`). |
| 19 | `agenceId` (`AGENCE_ID`) | — | 🔴 | **Aucune colonne agence sur `ADHESION`.** Legacy mono-tenant, agence via `UTILISATEURS.ID_AGENCE`. **À confirmer DBA.** |
| 20 | `societeId` (`SOCIETE_ID`) | — | 🔴 | Idem #19, via `CONVENTION`/`POLICE`/`AGENCE`. **À confirmer DBA.** |
| 21 | `produitCode` (`PRODUIT_CODE`) | `CODE_P` | 🟢 | |
| 22 | `creeParUserId` (`CREE_PAR_USER_ID`) | `ID_UTILISATEURS` | 🟢 | int legacy, `@ManyToOne Utilisateurs` sur la même FK. |
| 23 | `createdAt` (`CREATED_AT`, String) | `DATE_CREATION` (DATE) | 🟢 | ⚠️ conversion de type. |
| 24 | `updatedAt` (`UPDATED_AT`, String) | `DAT_MAJ` (BigDecimal) | 🟢 | Legacy `DAT_MAJ` est `BigDecimal` (horodatage BOD), ⚠️ conversion de type. |
| 25 | `sourceAgenceId` (`SOURCE_AGENCE_ID`) | — | 🔴 | Champ de scopage V4 — **interdit Legacy-First**. **À supprimer.** |
| 26 | `sourceSocieteId` (`SOURCE_SOCIETE_ID`) | — | 🔴 | Idem. **À supprimer.** |
| 27 | `sourceSocieteCode` (`SOURCE_SOCIETE_CODE`) | — | 🔴 | Idem. **À supprimer.** |
| 28 | `sourceProduitId` (`SOURCE_PRODUIT_ID`) | — | 🔴 | Idem. **À supprimer.** |
| 29 | `sourceProduitLibelle` (`SOURCE_PRODUIT_LIBELLE`) | — | 🔴 | Idem. **À supprimer.** |
| 30 | `sourceClientId` (`SOURCE_CLIENT_ID`) | — | 🔴 | Idem. Le client legacy se lit via `ID_CLIENT`. **À supprimer.** |
| 31 | `etatSource` (`ETAT_SOURCE`) | — | 🔴 | Champ de scopage V4 — **interdit Legacy-First**. **À supprimer.** |
| 32 | `observation` (`OBSERVATION`) | — | 🔴 | **Aucune colonne observation sur `ADHESION`.** **À confirmer DBA / à supprimer.** |

### Colonnes legacy `ADHESION` **non** portées par `MrhContrat` (⚪)

`EFF_CAP`, `MAJORATION`, `POIDS`, `TAILLE`, `TAUX_INTER`, `TAUX_PRIME`, `TAUX_REMIS`,
`TAUX_SPRIM`, `ECC_ANNUEL`/`ECH_ANNUEL`, `DUR_PAIEMT`, `DESTINATION`, `TEL`,
`PERSONNE_PRV`, `NOMBRE_PERSONNE`, `GOUV`, `ADRESSE`, `REF_CREDIT`, `NUM_DECISION`,
`FGA`, `COUVERTURE`, `SITUATION_RISQUE`, `CAPITAL`*, `IMPR`*, `TYPE_ABONNEMENT` (FK),
`ID_POLCREDIT` (FK), `ID_PACK` (FK), `ID_DETAIL_MRH` (FK), `ID_DETAIL_AVJ` (FK).
*`CAPITAL` et `IMPR` sont déjà présentes dans `schema-legacy-h2.sql` (complétion
2026-12-17, passe de vérification du modèle JPA).

> **Conclusion : aucun taux n'est inventé.** Les colonnes `TAUX_*` restent **portées
> par le legacy** ; le moteur V4 les lit, ne les recalcule pas (règle « tous les taux
> viennent du legacy », §R-02 : `TARIF_MRH` non chargé en production).

---

## 3. Champs V4 **à supprimer** au refactoring (règle Legacy-First)

Les 8 champs de scopage/traçabilité `source_*`/`etatSource`/`observation` n'ont
**aucun équivalent legacy** et sont **interdits** par la décision Legacy-First :

`sourceAgenceId`, `sourceSocieteId`, `sourceSocieteCode`, `sourceProduitId`,
`sourceProduitLibelle`, `sourceClientId`, `etatSource`, `observation`.

> Le legacy **ne porte pas** de champs de scopage : l'audit est géré par le contexte
> session/`AuditService` (déjà le cas en V4), pas par des colonnes `source_*`.
> La conversion V4→legacy **supprime ces colonnes**.

---

## 4. Divergences structurelles (à traiter au refactoring)

1. **PK** : V4 `SOURCE_ID` (MAX+1 manuel) → legacy `ID_ADHESION` (**`SEQUENCE ID_ADHESION`**).
2. **Dates** : V4 String (`DATE_EFFET`/`DATE_ECHEANCE`/`CREATED_AT`/`UPDATED_AT`)
   → legacy `DATE`/`BigDecimal` (`DAT_DEBUT`/`DAT_FIN`/`DATE_CREATION`/`DAT_MAJ`).
3. **Détail** : V4 `DETAILS_JSON` (CLOB) → legacy `DETAIL_MRH` (table dédiée, FK
   `ID_DETAIL_MRH`). Re-sérialisation JSON ↔ colonnes (cf. mapping dédié).
4. **Valeurs de bâti/biens** : V4 `VALEUR_BATIE`/`VALEUR_BIENS` → legacy `DETAIL_MRH`
   (`AREA`/`FURNITUREPRICE`) + `CAPITAL` (à confirmer DBA).
5. **RIB / Agence / Société / Observation** : absents de `ADHESION` legacy —
   **à confirmer DBA**.

---

## 5. Points ouverts **bloqués** (dépendent DBA / SQL 1-2)

- **D-07** — format des flags `PACK1..PACK5` de `TAUXGAR_MRH` (**SQL 1**) : ne PAS hardcoder.
- **D-06** — inférence PAC vs SER (**SQL 2**) : ne PAS inventer.
- **Recette DBA Oracle (§10)** : DDL réel de `ADHESION` (types/longueurs/décimal exacts,
  nom de la séquence, `DETAIL_MRH`, `GARANTIE_MRH`, `TAUXGAR_MRH`).
- **Confirmations DBA** (cases 🟠/🔴 ci-dessus) : adresse risque, frais dossier
  (`FRA_POLICE`), prime nette/TTC, RIB, montant encaissé (`COUT`), rattachement
  agence/société, observation, durée (mois vs libellé).

> ⚠️ `NADHESION` legacy = codeProduit + 8 chiffres (`"00000000"` padding) +
> `ID_ADHESION` (méthode `getNumeroAdhesion()`). Le refactoring doit recaler
> `numeroPolice` V4 sur ce format legacy exact.

---

## 6. Références

- `backend/src/main/resources/schema-legacy-h2.sql` — DDL H2 legacy (`ADHESION` §2).
- `backend/src/main/java/com/bancassurance/v3/entity/MrhContrat.java` — entité V4 source.
- `bancass-main\Ba-ejb\...\model\Adhesion.java` — source legacy autoritative.
- `MAPPING_MRH_DEVIS_PROPOSITION.md` — côté devis (même module).
- `MAPPING_MRH_DETAIL_DETAIL_MRH.md` / `MAPPING_MRH_GARANTIE_GARANTIE_MRH.md` — détail/garanties.
- `BLOCKED_UNTIL_DBA_SCRIPT.md` — feu rouge + 3 prérequis.
- `README.md` § « Stratégie Legacy-First ».

*Document pré-refactoring. À marquer **VALIDÉ** + commit + tag
`v4.2.0-mrh-legacy-first` **après** dégel DBA + SQL 1/2.*
