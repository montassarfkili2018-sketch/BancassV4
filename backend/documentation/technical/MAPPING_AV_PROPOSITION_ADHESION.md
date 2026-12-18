# MAPPING Legacy-First — AV `DevisAssistanceVoyage`/`ContratAssistanceVoyage` (V4) → `PROPOSITION`/`ADHESION` (legacy Oracle)

> **Statut : SPÉCIFICATION PRÉ-REFactoring — NON VALIDÉ.**
> Ce document décrit **comment** le module V4 Assistance Voyage (deux entités
> pré-pivot, tables `devis_assistance_voyage` et `contrats_assistance_voyage`) doit
> pointer vers les tables legacy `PROPOSITION` (devis) et `ADHESION` (contrat), en
> réutilisant les modèles `Ba-ejb/.../model/Proposition.java` et `Adhesion.java`.
> **Bloqué par `BLOCKED_UNTIL_DBA_SCRIPT.md`** (recette DBA §10 + SQL 1/SQL 2).
> **Ne coder d'après ce document qu'après dégel.**
>
> ⚠️ **Règle Legacy-First** : la colonne `legacy_numero` (présente dans les deux entités
> V4) est **interdite**. Le numéro legacy est **déré par getter**
> (`getNumeroProposition()` / `getNumeroAdhesion()` : codeProduit + padding + SEQUENCE),
> **non** stocké. **Supprimer `legacy_numero` des deux entités au refactoring.**
> ⚠️ AVJ et AV **partagent** `PROPOSITION`/`ADHESION` en legacy : la valeur
> `TYPE_ABONNEMENT` qui sépare les deux modules doit être confirmée DBA (§5, 🔴).

---

## 1. Niveaux de confiance

| Badge | Sens |
|:-----:|------|
| 🟢 DIRECT | Correspondance sémantique claire, type compatible (conversion éventuelle cf. §6). |
| 🟠 INCERTAIN | Correspondance à **confirmer DBA** (nom, type, référentiel). |
| 🔴 SANS ÉQUIVALENT | Champ V4 **absent** de `PROPOSITION`/`ADHESION` → pas de colonne inventée. |
| ⚪ NON UTILISÉ | Colonne legacy **non portée** par les entités V4 (référentielle ou autre module). |

## 2. Choix de table cible

| Entité V4 (pré-pivot) | Table legacy cible | PK legacy |
|---|---|---|
| `DevisAssistanceVoyage` (`devis_assistance_voyage`) | `PROPOSITION` | `ID_PROPOSITION` (SEQUENCE, allocationSize 1) |
| `ContratAssistanceVoyage` (`contrats_assistance_voyage`) | `ADHESION` | `ID_ADHESION` (SEQUENCE, allocationSize 1) |

Chaîne legacy : `PROPOSITION` → conversion → `ADHESION` (FK `ADHESION.NUM_PROPOSITION`
→ `PROPOSITION.ID_PROPOSITION`). Le lien « devis → contrat » V4 (`devis_source_id`)
recèle exactement cette FK.

## 3. `DevisAssistanceVoyage` → `PROPOSITION` (mapping champ par champ)

| # | V4 `DevisAssistanceVoyage` | Legacy `PROPOSITION` | Confiance | Note |
|:-:|---|---|:---:|---|
| 1 | `sourceId` (`SOURCE_ID`, MAX+1) | `ID_PROPOSITION` (SEQ) | 🟢 | 🔧 SEQUENCE `ID_PROPOSITION`, pas MAX+1. |
| 2 | `legacyNumero` | — | 🔴 | **À supprimer** — interdit Legacy-First (déré par getter). |
| 3 | `numeroPolice` | `N_POLICE` (FK → `POLICE`) / `NPROPOSITION` | 🟠 | Numéro de proposition ou de police : **à confirmer DBA.** |
| 4 | `typePiece` | — | 🔴 | **Aucune colonne** (type de pièce d'identité) → référentiel `CLIENT`/`ASSURE`. |
| 5 | `identifiant` | `CODE_P` ? / `CLIENT` | 🟠 | Pas de colonne directe : peut tenir dans le référentiel client. **À confirmer DBA.** |
| 6 | `nomClient` / `prenomClient` | — | 🔴 | Pas de colonnes nom/prenom sur `PROPOSITION` : legacy pointe le client par FK `ID_CLIENT` (table `CLIENT`) — dénormaliser au DTO. |
| 7 | `passeport` | — | 🔴 | `CLIENT` ou `ASSURE`. **À confirmer DBA.** |
| 8 | `dateNaissance` | — | 🔴 | idem `CLIENT`/`ASSURE`. |
| 9 | `sexe` | — | 🔴 | `ASSURE`. **À confirmer DBA.** |
| 10 | `profil` | `TYPE_ABONNEMENT` (FK) | 🟠 | La formule/profil legacy = type d'abonnement. ⚠️ **Valeur AV vs AVJ à confirmer DBA (🔴).** |
| 11 | `paysDestination` | `DESTINATION` | 🟢 | |
| 12 | `formule` | — | 🔴 | La formule est dans le référentiel tarifaire `TARIF_ASSIST`/`TARIF` (non chargé en prod, R-02) — **valider avec l'actuaire**, pas de colonne inventée. |
| 13 | `dateDepart` (String) | `DAT_DEBUT` (DATE) | 🟢 | ⚠️ conversion de type (§6). |
| 14 | `dateRetour` (String) | `DAT_FIN` (DATE) | 🟢 | ⚠️ conversion de type. |
| 15 | `dureeJours` (Integer) | `DUREE` (double) | 🟢 | ⚠️ conversion de type. |
| 16 | `capitalAssistance` (String) | `CAPITAL` (double) | 🟠 | ⚠️ conversion de type ; `CAPITAL` déjà complétée dans `schema-legacy-h2.sql`. |
| 17 | `primeTotale` (String) | `MT_PRIME` (Double) / `PRIMETOT` | 🟠 | Montant de prime (nette vs TTC : **à confirmer DBA**). |
| 18 | `etatSource` / `observation` | — | 🔴 | **À supprimer** — traçabilité interne V4, pas de cible legacy. |
| 19 | 8 colonnes scopage `source_*` | — | 🔴 | **À supprimer** (règle Legacy-First, §7). |
| 20 | `agenceId` / `societeId` | — | 🔴 | Pas de colonnes legacy (mono-tenant) — agence via `UTILISATEURS.ID_AGENCE`. **À confirmer DBA.** |
| 21 | `produitCode` | `CODE_P` | 🟢 | |
| 22 | `clientId` | `ID_CLIENT` (FK) | 🟢 | |
| 23 | `createdAt` (String) | `DATE_CREATION` (DATE) | 🟢 | ⚠️ conversion de type. |
| 24 | `updatedAt` (String) | `DAT_MAJ` (BigDecimal) | 🟢 | ⚠️ conversion de type. |
| 25 | `typeVoyage` | — | 🔴 | Référentiel ? **À confirmer DBA.** |
| 26 | `paysDestinationCodes` | — | 🔴 | Liste multi-valide — **pas de colonne legacy ici**, à confirmer (multi-table ?). |
| 27 | `nombreVoyageurs` / `nombrePersonnes` | `NOMBRE_PERSONNE` (BigDecimal) | 🟢 | ⚠️ conversion de type ; deux champs V4, une colonne legacy. |
| 28 | `zoneCouverture` | `COUVERTURE` (Double) ? / référentiel | 🟠 | **À confirmer DBA.** |
| 29 | `personneAPrevenir` | `PERSONNE_PRV` | 🟢 | |
| 30 | `telephone` | `TEL` | 🟢 | |

### Colonnes legacy `PROPOSITION` **non** portées par `DevisAssistanceVoyage` (⚪)

`EFF_CAP`, `MAJORATION`, `POIDS`, `TAILLE`, `TAUX_INTER`, `TAUX_PRIME`, `TAUX_REMIS`,
`TAUX_SPRIM`, `ECC_ANNUEL`/`ECH_ANNUEL`, `FRA_POLICE`, `DUR_PAIEMT`, `ID_UTILISATEURS`,
`GOUV`, `ADRESSE`, `REF_CREDIT`, `NUM_DECISION`, `FGA`, `SITUATION_RISQUE`,
`ID_POLCREDIT` (FK), `ID_PACK` (FK), `ID_GARPACK`/`notifie` (FK),
`ID_DETAIL_AVJ` (FK, **porte pour AVJ** — le module AV peut la laisser NULL, §5),
`ID_DETAIL_MRH` (FK), `IMPR`* (complétion `schema-legacy-h2.sql`).
**Aucun taux n'est inventé** : les colonnes `TAUX_*` restent portées par le legacy ;
le moteur V4 les lit, ne les recalcule pas (R-02 : `TARIF_ASSIST`/`TARIF_MRH` non
chargés en production).

## 4. `ContratAssistanceVoyage` → `ADHESION` (mapping champ par champ)

| # | V4 `ContratAssistanceVoyage` | Legacy `ADHESION` | Confiance | Note |
|:-:|---|---|:---:|---|
| 1 | `sourceId` (`SOURCE_ID`, MAX+1) | `ID_ADHESION` (SEQ) | 🟢 | 🔧 SEQUENCE `ID_ADHESION`. |
| 2 | `legacyNumero` | — | 🔴 | **À supprimer** (déré par `getNumeroAdhesion()`). |
| 3 | `numeroPolice` | `N_POLICE` (FK → `POLICE`) | 🟠 | **À confirmer DBA.** |
| 4 | `devisSourceId` | `NUM_PROPOSITION` (FK → `ID_PROPOSITION`) | 🟢 | Le devis = proposition ; FK legacy exacte. |
| 5 | `numeroContrat` | `NADHESION` | 🟠 | Numéro d'adhésion — cf. getter legacy (codeProduit + padding + `ID_ADHESION`). |
| 6 | `dateSouscription` (String) | `DATE_CREATION` (DATE) | 🟢 | ⚠️ conversion de type. |
| 7 | `dateDepart` (String) | `DAT_DEBUT` (DATE) | 🟢 | ⚠️ conversion de type. |
| 8 | `dateRetour` (String) | `DAT_FIN` (DATE) | 🟢 | ⚠️ conversion de type. |
| 9 | `primeTotale` (String) | `MT_PRIME` (Double) / `PRIMETOT` | 🟠 | **À confirmer DBA.** |
| 10 | `sourceClientId` / `etatSource` / `observation` | — | 🔴 | **À supprimer** (pas de cible legacy). |
| 11 | 8 colonnes scopage `source_*` | — | 🔴 | **À supprimer** (§7). |
| 12 | `agenceId` / `societeId` | — | 🔴 | Pas de colonnes legacy (mono-tenant). |
| 13 | `produitCode` | `CODE_P` | 🟢 | |
| 14 | `clientId` | `ID_CLIENT` (FK) | 🟢 | |
| 15 | `createdAt` (String) | `DATE_CREATION` (DATE) | 🟢 | ⚠️ conversion de type. |
| 16 | `updatedAt` (String) | `DAT_MAJ` (BigDecimal) | 🟢 | ⚠️ conversion de type. |
| 17 | `typeVoyage`, `paysDestinationCodes`, `nombreVoyageurs`, `nombrePersonnes`, `zoneCouverture`, `personneAPrevenir`, `telephone` | cf. §3 (mêmes colonnes legacy) | 🟠/🔴 | Mapping identique au devis : `NOMBRE_PERSONNE`, `PERSONNE_PRV`, `TEL`, `COUVERTURE` ?, gaps 🔴 `TYPE_VOYAGE`/`PAYS_DES_CODES`. |

## 5. 🔴 Gaps structurels — champs AV sans cible legacy

`type_piece`, `identifiant`, `passeport`, `date_naissance`, `sexe`, `formule`,
`type_voyage`, `pays_destination_codes`, `zone_couverture` : **aucune** colonne directe
sur `PROPOSITION`/`ADHESION`. En legacy, ces données vivent dans le référentiel
client/adhérent (`CLIENT`, `ASSURE`, `ADHERENT`) et/ou les tables tarif
`TARIF_ASSIST`/`TARIF` (non chargées en prod, R-02).
**Ne pas ré-inventer de colonnes** — confirmer le lieu de stockage DBA + actuaire.

## 6. Conversion de types (règle unique, réutilisable avec MRH)

- **Dates** : V4 `String` (`date_depart`/`date_retour`/`date_souscription`/
  `created_at`/`updated_at`) → legacy `DATE`/`BigDecimal`
  (`DAT_DEBUT`/`DAT_FIN`/`DATE_CREATION`/`DAT_MAJ`). Figer **un** format de
  conversion (locale ISO + fusion `DAT_MAJ` BigDecimal BOD) et le réutiliser MRH/AV.
- **Montants** : V4 `String` (`prime_totale`, `capital_assistance`) → legacy
  `Double`/`BigDecimal` (`MT_PRIME`, `PRIMETOT`, `CAPITAL`) : conversion
  numérique à l'entrée, pas de `String` persisté.
- **Durée** : V4 `Integer` (`duree_jours`) → legacy `double` (`DUREE`).
- **Effectifs** : V4 `Integer` (`nombre_voyageurs`/`nombre_personnes`) → legacy
  `BigDecimal` (`NOMBRE_PERSONNE`).

## 7. Points ouverts **bloqués** (dépendent DBA / SQL 1-2)

- 🔴 **`TYPE_ABONNEMENT` AV vs AVJ** : la recette doit donner la valeur qui sépare les
  deux modules sur `PROPOSITION`/`ADHESION` (sinon fusion AV/AVJ impossible à
  distinguer).
- ⚠️ **`ID_DETAIL_AVJ`** (FK sur `PROPOSITION`) : porte pour le futur refactoring AVJ ;
  le module AV peut la laisser NULL.
- 🔴 **`legacy_numero`** : à supprimer partout (interdit Legacy-First).
- ⚠️ **`N_POLICE` vs `NPROPOSITION`** (row 3 des §3/§4) : quel champ V4 porte le
  quel numéro — **à confirmer DBA.**
- **Recette DBA Oracle (§10)** : DDL réel de `PROPOSITION`/`ADHESION` + contenu des
  référentiels client/adherent + `TYPE_ABONNEMENT` (valeurs).
- **D-06/D-07** restent bloquées sur SQL 2 / SQL 1 (`TAUXGAR_MRH`) — sans impact
  direct AV mais même dégel DBA.

## 8. Références

- `backend/src/main/resources/schema-legacy-h2.sql` — DDL H2 legacy (`PROPOSITION` §1, `ADHESION` §2).
- `backend/src/main/java/com/bancassurance/v3/entity/DevisAssistanceVoyage.java` / `ContratAssistanceVoyage.java` — entités V4 source.
- `bancass-main\Ba-ejb\...\model\Proposition.java` / `Adhesion.java` — sources legacy autoritatives.
- `MAPPING_MRH_CONTRAT_ADHESION.md` — même cible `ADHESION` (côté MRH).
- `MAPPING_MRH_DEVIS_PROPOSITION.md` — même cible `PROPOSITION` (côté MRH).
- `BLOCKED_UNTIL_DBA_SCRIPT.md` — feu rouge + 3 prérequis.

*Document pré-refactoring. À marquer **VALIDÉ** + commit + tag
`v4.2.0-mrh-legacy-first` **après** dégel DBA + SQL 1/2
(l'ordre post-dégel est MRH → AVJ → AV : ce mapping se code **après** le MRH).*
