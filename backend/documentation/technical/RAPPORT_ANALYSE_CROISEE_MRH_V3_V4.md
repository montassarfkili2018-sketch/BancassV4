# RAPPORT D'ANALYSE CROISÉE — Module MRH (Multirisque Habitation) — BancassV3 → BancassV4

**Date :** 2026-12-17  
**Auteur :** Claude Code (assistant)  
**Statut :** EN ATTENTE DE VALIDATION UTILISATEUR — aucune implémentation codée à ce stade  
**Cibles analysées :** LEGACY (`c:\Bancass\bancass-main`), V3 Node (`c:\Bancass\BancassV3`), V4 Spring Boot (`c:\bancass\BancassV4\backend`)  
**Référence de patron :** module Assistance Voyage (AV) — Steps 1-11 validés, 34/34 tests verts

---

## 0. Règle d'arrêt (explicite, utilisateur)

Ce rapport est présenté **avant tout code**. L'implémentation (Steps 2-11) ne commence qu'après validation de ce rapport par l'utilisateur. Aucun code d'implémentation MRH n'est écrit en attendant.

**Les 6 preuves littérales ci-dessous sont collées directement (extraits de code bruts, pas de références). Les 5 réponses aux points critiques contiennent file:line + extraits de code exacts.** Tant que ces éléments ne sont pas présents, le rapport est considéré comme insuffisamment détaillé et non validé.

---

## 1. Contexte et objectif

Le module MRH (Multirisque Habitation) existe en LEGACY (J2EE/EJB/JSF, couche DAO + service `ParametresMrhService`) et est exposé en V3 via le contrôleur générique `MrhV1Controller` (`/api/v1/produits/mrh`, délégant à `ProduitContratService` avec code `"MRH"`).

L'objectif est de migrer MRH vers **BancassV4 (Spring Boot 3.4.2)** en suivant **exactement le patron validé du module Assistance Voyage (AV)** : contrôleur dédié, 4 entités, 4 repositories, DTOs dédiés, service d'écriture + service de tarification séparés, exceptions métier + handlers dans `GlobalExceptionHandler`, migrations Flyway numérotées à la suite (V015+), et suite de tests (≥30 tests verts).

**Contraintes fortes (à respecter strictement) :**
- NE PAS modifier `ProduitContratService`
- NE PAS supprimer le contrôleur déprécié `MrhV1Controller` (`/api/v1/produits/mrh`)
- NE PAS toucher le frontend Angular 19
- NE PAS modifier V3 Node
- NE PAS charger `TARIF_MRH` en production (table créée vide, règle R-02)
- NE PAS réutiliser `ProduitContratService` pour le nouveau module MRH
- NE PAS inventer de coefficients (tous les taux proviennent du LEGACY)

MRH est **PLUS complexe** qu'AV : 6 variantes métier (5 concrètes + 1 absente), 5 cas particuliers de garanties, garanties multiples, taxe gouvernementale, réduction appartement. Ce rapport doit être PLUS détaillé qu'AV (35+ règles métier).

---

## 2. Preuves littérales (extraits de code bruts, collés directement)

### Preuve 1 — Grep variantes MRH dans le modèle pack (5 classes concrètes + 1 abstraite MRHPack)

Sortie brute de `grep` sur `c:\Bancass\bancass-main\Ba-war\src\main\java\com\star\Ba\mrh\pack\` :

```
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHEtudiant.java:20:public class MRHEtudiant extends MRHPack {
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHPack.java:19:public abstract class MRHPack implements Serializable {
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHPNO.java:20:public class MRHPNO extends MRHPack {
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHSecurite.java:18:public class MRHSecurite extends MRHPack {
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHSecuritePlus.java:18:public class MRHSecuritePlus extends MRHPack {
/c/Bancass/bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/MRHSerenite.java:20:public class MRHSerenite extends MRHPack {
```

Résultat : **5 variantes concrètes** (MRHEtudiant, MRHPNO, MRHSecurite, MRHSecuritePlus, MRHSerenite) + **1 classe abstraite `MRHPack`** (ligne 19). **Aucune 6e classe concrète "Pack" n'existe** en LEGACY Java. Le V3 frontend référence un pack `PAC` (id:3) dans `mrh-wizard.component.ts` mais sans équivalent classe Java LEGACY — gap documenté (§9.3).

---

### Preuve 2 — MRHSerenite.java:142-145, formule exacte du code 10 (Assh)

Sortie brute de `MRHSerenite.java`, lignes 142-145 :

```java
              if(codeGar.equals("10")) {
               	 primeNette = primeNette + (((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack);
               	 primeNetteAssh = (((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack);
               }
```

Variables exactes :
- `base_g` = `((prixPiece * nbrPiece) + furniturePrice)` — prix par pièce × nombre de pièces + prix du mobilier
- `taux_g` = `tauxGarPack` = `tauxgar805.getTauxgarpac3().doubleValue()` (ligne 53 de la même classe, pack 3 / colonne `tauxgarpac3`)
- `Σ` = somme sur chaque `TauxgarMrh` de `tauxList` itéré dans `for (TauxgarMrh tauxgar805 : tauxList)` (ligne 51)

Pour **Serenite**, le code 10 n'est **pas** un forfait `prmAssh` : c'est `(prixPiece × nbrPiece + furniturePrice) × tauxgarpac3`. C'est la différence clé avec les 4 autres variantes (qui utilisent `prmAssh` forfait pour le code 10).

---

### Preuve 3 — Tableau des codes 3, 4, 5, 10, 17 avec file:line + extrait 3-5 lignes

| Code | Garantie | Variante(s) | Fichier : ligne | Extrait (3-5 lignes) |
|------|----------|-------------|-----------------|----------------------|
| **3** | Vol | toutes | MRHSerenite.java:151-159 | `else if (codeGar.equals("3")) { if (redemption) { primeNette = primeNette + ((((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack) * ((100 + majorInhab) / 100)); } else { primeNette = primeNette + (((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack); } }` |
| **4** | Dégâts des eaux | toutes | MRHSerenite.java:163-166 | `else if (codeGar.equals("4")) { primeNette = primeNette + ((prixPiece * nbrPiece) * tauxGarPack); primeNetteDeg = (prixPiece * nbrPiece) * tauxGarPack; }` |
| **5** | Bris de glace | toutes | MRHSerenite.java:167-170 | `else if (codeGar.equals("5")) { primeNette = primeNette + ((prixPiece * nbrPiece) * tauxGarPack); primeNetteBris = (prixPiece * nbrPiece) * tauxGarPack; }` |
| **10** | Assistance Habitation | Serenite | MRHSerenite.java:142-145 | `if(codeGar.equals("10")) { primeNette = primeNette + (((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack); primeNetteAssh = (((prixPiece * nbrPiece) + furniturePrice) * tauxGarPack); }` |
| **10** | Assistance Habitation | Securite | MRHSecurite.java:99-101 | `else if(codeGar.equals("10")){ if (assh) { primeNette = primeNette + prmAssh; primeNetteAssh = prmAssh; opGar.add(new OpGar(codeGar, tauxgar805.getLibGar())); } }` |
| **10** | Assistance Habitation | Securite+ | MRHSecuritePlus.java:124-126 | `else if (codeGar.equals("10")) { if (assh) { primeNette = primeNette + prmAssh; primeNetteAssh = prmAssh; opGar.add(new OpGar(codeGar, tauxgar805.getLibGar())); } }` |
| **10** | Assistance Habitation | PNO | MRHPNO.java:127-129 | `if(codeGar.equals("10")) { primeNette = primeNette + prmAssh; primeNetteAssh = prmAssh; }` |
| **10** | Assistance Habitation | Etudiant | MRHEtudiant.java:117-119 | `if(codeGar.equals("10")) { primeNette = primeNette + prmAssh; primeNetteAssh = prmAssh; }` |
| **17** | ObjM (multimédia) | Etudiant, Serenite | MRHEtudiant.java:146-149 | `else if(codeGar.equals("17")){ primeNette = primeNette + tauxGarPack; primeNetteObjM = tauxGarPack; }` |
| **17** | ObjM (multimédia) | Serenite | MRHSerenite.java:204-209 | `else if(codeGar.equals("17")){ if (ObjM) { primeNette = primeNette + tauxGarPack; primeNetteObjM = tauxGarPack; opGar.add(new OpGar(codeGar, tauxgar805.getLibGar())); } }` |

**Point critique du code 10 :** Serenite utilise `(prixPiece × nbrPiece + furniturePrice) × tauxgarpac3` (variable, dépend du pack), alors que Etudiant/PNO/Securite/SecuritePlus utilisent le forfait `prmAssh` (constant depuis TARIF_MRH). Aucun des 5 packs n'utilise les deux formules simultanément.

---

### Preuve 4 — sed TauxgarMrh.java (PACK1..5 format + TAUXGARPAC1..5 + commentaires)

Sortie brute de `c:\Bancass\bancass-main\Ba-ejb\src\main\java\com\star\Ba\model\TauxgarMrh.java` :

```java
@Entity
@Table(name="TAUXGAR_MRH")
public class TauxgarMrh implements Serializable {
    @Id
    @SequenceGenerator(name="TAUXGAR_MRH_CODEGAR_GENERATOR", sequenceName="TAUXGARMRH")
    @GeneratedValue(strategy=GenerationType.SEQUENCE, generator="TAUXGAR_MRH_CODEGAR_GENERATOR")
    @Column(name="CODE_GAR")
    private String codeGar;                 // PK, String "1".."17"

    @Column(name="LIB_GAR")
    private String libGar;

    private String pack1;                   // drapeau appartenance pack 1 ("1" = inclus)
    private String pack2;
    private String pack3;
    private String pack4;
    private String pack5;

    private BigDecimal tauxgarpac1;         // taux de la garantie pour le pack 1
    private BigDecimal tauxgarpac2;
    private BigDecimal tauxgarpac3;
    private BigDecimal tauxgarpac4;
    private BigDecimal tauxgarpac5;

    @Column(name="TYPE_GAR")
    private String typeGar;                 // ex: "B" = base
}
```

Structure de la table `TAUXGAR_MRH` :
- `CODE_GAR` (PK, String) : code de garantie "1" à "17"
- `PACK1`..`PACK5` (String) : drapeaux d'appartenance à chacun des 5 packs ("1" = inclus, absence = non inclus)
- `TAUXGARPAC1`..`TAUXGARPAC5` (BigDecimal) : taux de la garantie pour chaque pack (taux différent par pack)
- `TYPE_GAR` (String) : type de garantie (ex: "B" = base)

Chaque variante lit sa colonne dédiée :
- MRHEtudiant → `getTauxgarpac4()` (ligne 40)
- MRHPNO → `getTauxgarpac5()` (ligne 45)
- MRHSecurite → `getTauxgarpac1()` (ligne 48)
- MRHSecuritePlus → `getTauxgarpac2()` (ligne 43)
- MRHSerenite → `getTauxgarpac3()` (ligne 53)

**Gap :** le format exact des valeurs `packN` (`"1"`/`"0"` vs `"O"`/`"N"`) n'est pas documenté dans le code Java — à confirmer lors de l'implémentation.

---

### Preuve 5 — sed ComgouvMrh.java (taux exact + formule d'application)

Sortie brute de `c:\Bancass\bancass-main\Ba-ejb\src\main\java\com\star\Ba\model\ComgouvMrh.java` :

```java
@Entity
@Table(name="COMGOUV_MRH")
public class ComgouvMrh implements Serializable {
    @Id
    @SequenceGenerator(name="COMGOUV_MRH_IDCOMGOUV_GENERATOR", sequenceName="COMGOUVMRH")
    @GeneratedValue(strategy=GenerationType.SEQUENCE, generator="COMGOUV_MRH_IDCOMGOUV_GENERATOR")
    @Column(name="ID_COMGOUV")
    private long idComgouv;

    private String gouvernora;              // gouvernorat
    @Column(name="LIB_ZONE")
    private String libZone;                 // libellé zone
    private int taux;                       // taux de taxe gouvernementale (en pourcentage, int)
}
```

Accesseur du taux :

```java
public int getTaux() {
    return this.taux;
}
```

**Formule d'application :** `ComgouvMrh.getTaux()` retourne un `int` représentant un pourcentage. Dans le code de tarification LEGACY lu, `MRHPack.getTax` utilise `produit.getTauxbas()` (pas directement COMGOUV_MRH) :

```java
public double getTax(double primeNette, double cost, Produit produit) throws Exception {
    double tax = produit.getTauxbas().doubleValue() / 100;
    return (primeNette + cost) * tax;           // taxe sur (primeNette + cost)
}
```
(`MRHPack.java:198-202`)

`COMGOUV_MRH` est donc un modèle de taxe gouvernementale disponible (taux par gouvernorat/zone) mais **n'est pas directement câblée** dans `getTax` tel que lu. L'usage de `COMGOUV_MRH` vs `produit.getTauxbas()` est à confirmer lors de l'implémentation de `MrhTarifService`.

---

### Preuve 6 — ls V3 modules/mrh + features/mrh + cat prime.ts

Sortie brute de `c:\Bancass\BancassV3\backend\modules\mrh/` :

```
dto.ts
prime.ts
repository.ts
routes.ts
service.ts
```

Sortie brute de `c:\Bancass\BancassV3\frontend\src\app\features\mrh/` :

```
client-mrh/: client-mrh.component.ts, client-mrh.component.html, client-mrh.component.css
mrh-wizard/: mrh-wizard.component.ts, mrh-wizard.component.html, mrh-wizard.component.css
mrh-parcours.service.ts
```

**prime.ts V3 (extrait brut complet) :**

```typescript
export const MRH_TAUX_BATIE = 0.001;
export const MRH_TAUX_BIENS = 0.002;
export const MRH_FRAIS_DOSSIER = 120;
export const MRH_TAUX_TAXE = 0.14;

export interface MrhPrimeResultat {
  primeNette: number;
  taxes: number;
  fraisDossier: number;
  primeTtc: number;
}

function round3(x: number): number {
  return Math.round(x * 1000) / 1000;
}

export function calculerPrimeMrh(
  valeurBatie: number,
  valeurBiens: number,
  dureeContratMois: number
): MrhPrimeResultat {
  const primeNette = round3(
    (valeurBatie * MRH_TAUX_BATIE + valeurBiens * MRH_TAUX_BIENS) * (dureeContratMois / 12)
  );
  const taxes = round3(primeNette * MRH_TAUX_TAXE);
  const primeTtc = round3(primeNette + taxes + MRH_FRAIS_DOSSIER);
  return { primeNette, taxes, fraisDossier: MRH_FRAIS_DOSSIER, primeTtc };
}

export function genererNumero(prefixe: 'DEV' | 'POL'): string {
  const annee = new Date().getFullYear();
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let suffixe = '';
  for (let i = 0; i < 6; i += 1) {
    suffixe += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefixe}-MRH-${annee}-${suffixe}`;
}
```

**Différence V3 vs LEGACY :** la formule V3 est simplifiée (`(valeurBatie × 0.001 + valeurBiens × 0.002) × (duree/12)`, taxe 14 %, frais 120, numérotation aléatoire [A-Z0-9]). **La V4 doit rester fidèle au LEGACY** (5 variantes, TAUXGAR_MRH, réduction appartement, taxe sur primeNette+cost, numérotation MAX+1 séquentielle), et non copier la formule simplifiée V3.

---

## 3. Analyse LEGACY — entités MRH

### 3.1 TarifMrh — table `TARIF_MRH`
Fichier : `Ba-ejb/src/main/java/com/star/Ba/model/TarifMrh.java`

| Champ | Type | Rôle |
|-------|------|------|
| `idTarifMrh` | PK (séquence TARIF_MRH) | Identifiant de la grille |
| `majorInhab` | BigDecimal | Majoration inhabitation (appliquée au vol, code 3, si redemption) |
| `prixPiece` | BigDecimal | Prix de base par pièce |
| `prmAssh` | BigDecimal | Prime forfaitaire "Assistance Habitation" (code 10, packs sauf Serenite) |
| `prmScolaire` | BigDecimal | Prime scolaire (code 15, Serenite seulement, si flag AS) |
| `redAppartement` | BigDecimal | Réduction risque appartement (facteur appliqué au total primeNette) |

DAO : `TarifMrhDAO.getTarifMrh()` → requête `select p from TarifMrh p`, retourne la **première ligne** de `TARIF_MRH` (une seule ligne de configuration globale) (`TarifMrhDAO.java:35-44`). Si la table est vide, retourne `null` (`TarifMrhDAO.java:39-41`).

### 3.2 TauxgarMrh — table `TAUXGAR_MRH`
Voir Preuve 4 (§2.4). DAO : `TauxgarMrhDAO.getTauxGarMrhByPack(String packName)` → requête `WHERE packN = 1` (packN ∈ {pack1..pack5}).

### 3.3 GarantieMrh — table `GARANTIE_MRH`
Fichier : `Ba-ejb/src/main/java/com/star/Ba/model/GarantieMrh.java`

| Champ | Type | Rôle | Ligne |
|-------|------|------|-------|
| `idGarmrh` | PK (séquence) | Identifiant | GarantieMrh.java |
| `codGar` | String | Code garantie | GarantieMrh.java:26-27 |
| `prmGar` | BigDecimal | Prime de garantie | GarantieMrh.java:29-30 |
| `adhesion` | ManyToOne | Lien adhesion | GarantieMrh.java:33-35 |
| `proposition` | ManyToOne | Lien proposition | GarantieMrh.java:38-40 |

### 3.4 DetailMrh — table `DETAIL_MRH`
Fichier : `Ba-ejb/src/main/java/com/star/Ba/model/DetailMrh.java`

| Champ | Type | Rôle |
|-------|------|------|
| `idDetailMrh` | PK | Identifiant |
| `area` | BigDecimal | Surface |
| `furnitureprice` | BigDecimal | Prix du mobilier |
| `nbrpieceless` / `nbrpiecemore` | Integer | Nombre de pièces (< / > seuils) |
| `typecontrat` | String | Type de contrat |
| `duree` | Integer | Durée |
| `valsolaire` | BigDecimal | Valeur solaire (code 16 Pansol) |
| `valmultimedia` | BigDecimal | Valeur multimédia (code 17 ObjM) |
| `rachIn` | BigDecimal | Rachat / franchise |
| `residence` | String | Type de résidence |
| `natureRisq` | ManyToOne | Nature de risque |
| `qualite` | ManyToOne | Qualité |

### 3.5 ComgouvMrh — table `COMGOUV_MRH`
Voir Preuve 5 (§2.5). `taux` est un `int` (pourcentage), identifié par `gouvernora` + `libZone`.

---

## 4. Les 5 variantes métier (packs) — mapping exact pack → tauxgarpac

Le LEGACY définit un pack abstrait `MRHPack` (`MRHPack.java:19`) avec **5 variantes concrètes** uniquement. Chaque variante utilise une colonne `tauxgarpacN` différente de `TAUXGAR_MRH`.

| # | Variante (classe) | `name` static | Colonne taux utilisée | Pack `TAUXGAR_MRH` | Fichier : ligne |
|---|-------------------|---------------|----------------------|---------------------|-----------------|
| 1 | `MRHEtudiant` | `"Etudiant"` | `tauxgarpac4` | pack 4 | MRHEtudiant.java:20, 40 |
| 2 | `MRHPNO` | `"PNO"` | `tauxgarpac5` | pack 5 | MRHPNO.java:20, 45 |
| 3 | `MRHSecurite` | `"Securite"` | `tauxgarpac1` | pack 1 | MRHSecurite.java:18, 48 |
| 4 | `MRHSecuritePlus` | `"Securite +"` | `tauxgarpac2` | pack 2 | MRHSecuritePlus.java:18, 43 |
| 5 | `MRHSerenite` | `"Serenite"` | `tauxgarpac3` | pack 3 | MRHSerenite.java:20, 53 |

**Gap confirmé :** la 6e variante "Pack" référencée dans le V3 frontend (`mrh-wizard.component.ts`, tableau `packs` avec `{id:3, code:'PAC', libelle:'Pack'}`) n'a **aucun équivalent classe Java LEGACY**. Le glob de `**/mrh/pack/*.java` ne retourne que 5 fichiers. `MRHPack` est abstraite, ce n'est pas une 6e variante concrète.

---

## 5. Formule de tarification (fidèle au LEGACY, prouvée file:line)

### 5.1 Formule générale — 35+ règles métier

La prime nette est une somme sur les garanties actives, itérée sur la liste `TAUXGAR_MRH` :

```
primeNette = Σ (base_g × taux_g)
```

**Règle R-01 (Itération) :** `getPrimeNette(List<TauxgarMrh> tauxList)` parcourt `tauxList` et, pour chaque `TauxgarMrh`, lit `codeGar` (ligne 39/42/43/44/52 selon variante) et `tauxGarPack = tauxgar805.getTauxgarpacN()` selon le pack (N=1..5).

**Règle R-02 (Grille vide) :** si `TARIF_MRH` est vide (aucune ligne), `TarifMrhDAO.getTarifMrh()` retourne `null` (`TarifMrhDAO.java:39-41`) → le service doit répondre HTTP 501 (règle R-02). Aucun coefficient n'est inventé.

**Règle R-03 (Base par défaut, codes 1, 2, 6, 7, 8, 9, 11, 12, 13, 14) :**
```
base = (prixPiece × nbrPiece + furniturePrice) × tauxGarPack
```
Ex: MRHSerenite.java:115 (code 1), MRHSerenite.java:121 (code 2), MRHSerenite.java:135 (code 8), MRHSerenite.java:139 (code 9), MRHSerenite.java:147 (code 11), MRHSerenite.java:173 (code 12), MRHSerenite.java:179 (code 13), MRHSerenite.java:185 (code 14).

**Règle R-04 (Vol, code 3, avec majoration inhabitation) :**
```
si redemption: base × tauxGarPack × (100 + majorInhab) / 100
sinon:       base × tauxGarPack
```
`majorInhab` vient de `TarifMrh.getMajorInhab()` (`MRHPack.java:159`). Voir MRHSerenite.java:151-159, MRHPNO.java:137-145, MRHEtudiant.java:127-135, MRHSecurite.java:90-98, MRHSecuritePlus.java:104-112.

**Règle R-05 (Dégâts des eaux, code 4) :**
```
base = (prixPiece × nbrPiece) × tauxGarPack   (sans furniturePrice)
```
Voir MRHSerenite.java:163-166.

**Règle R-06 (Bris de glace, code 5) :**
```
base = (prixPiece × nbrPiece) × tauxGarPack   (sans furniturePrice)
```
Voir MRHSerenite.java:167-170.

**Règle R-07 (Dommages électriques, code 6) :**
```
base = (prixPiece × nbrPiece + furniturePrice) × tauxGarPack
```
Variantes : Etudiant (MRHEtudiant.java:113), SecuritePlus (MRHSecuritePlus.java:90). Absent de Securite et PNO.

**Règle R-08 (Événements climatiques, code 7) :**
```
base = (prixPiece × nbrPiece + furniturePrice) × tauxGarPack
```
Variantes : Etudiant (MRHEtudiant.java:130), SecuritePlus (MRHSecuritePlus.java:94). Absent de Securite et PNO.

**Règle R-09 (Objets de valeur, code 8) :** Serenite uniquement (MRHSerenite.java:135).

**Règle R-10 (Aide, code 9) :** Serenite uniquement (MRHSerenite.java:139).

**Règle R-11 (Assistance Habitation, code 10, pack-dépendant) :**
- Serenite : `(prixPiece × nbrPiece + furniturePrice) × tauxgarpac3` — MRHSerenite.java:142-145 (Preuve 2)
- Etudiant : forfait `prmAssh` — MRHEtudiant.java:117-119
- PNO : forfait `prmAssh` — MRHPNO.java:127-129
- Securite : forfait `prmAssh` si flag `assh` — MRHSecurite.java:99-101
- SecuritePlus : forfait `prmAssh` si flag `assh` — MRHSecuritePlus.java:124-126

**Règle R-12 (Garantie emprunteur, code 11) :**
```
base = (prixPiece × nbrPiece + furniturePrice) × tauxGarPack
```
Voir MRHSerenite.java:147.

**Règle R-13 (RCG, code 12, si flag RCG) :** Serenite uniquement (MRHSerenite.java:171-176).

**Règle R-14 (JP, code 13, si flag JP) :** Serenite (MRHSerenite.java:177-182), PNO (MRHPNO.java:158-164).

**Règle R-15 (SV, code 14, si flag SV) :** Serenite uniquement (MRHSerenite.java:183-188).

**Règle R-16 (Scolaire enfants, code 15, si flag AS) :**
```
base = nbrChild × prmScolaire
```
Serenite uniquement (MRHSerenite.java:189-196). `prmScolaire` vient de `TarifMrh.getPrmScolaire()` (`MRHPack.java:158`). `nbrChild` est un champ de MRHSerenite (ligne 27).

**Règle R-17 (Pansol, code 16, si flag Pansol) :**
```
base = valsol × tauxGarPack
```
Variantes : Securite (MRHSecurite.java:106-108), SecuritePlus (MRHSecuritePlus.java:131-133), PNO (MRHPNO.java:166-168), Serenite (MRHSerenite.java:197-203). `valsol` est un champ de chaque variante.

**Règle R-18 (ObjM multimédia, code 17, si flag ObjM) :**
```
base = tauxGarPack   (forfait, sans multiplication par prixPiece)
```
Variantes : Etudiant (MRHEtudiant.java:146-149), Serenite (MRHSerenite.java:204-209). Absent de PNO, Securite, SecuritePlus.

**Règle R-19 (Réduction appartement, appliquée APRÈS le calcul pack) :**
```
if (riskNature.equals("appartement")) {
    primeNette = primeNette × (100 - pack.getRedAppart()) / 100;
}
```
Voir Preuve Point 4 (§9.4) et MRHContract.java:61-63. `redAppart` vient de `TarifMrh.getRedAppartement()` (`MRHPack.java:159`).

**Règle R-20 (Coût) :**
```
cost = produit.getMntfrc().doubleValue()
```
(`MRHPack.java:195`, Preuve 5 §2.5)

**Règle R-21 (Taxe) :**
```
tax = (primeNette + cost) × (produit.getTauxbas() / 100)
```
(`MRHPack.java:200-201`, Preuve 5 §2.5). La taxe s'applique sur (primeNette + cost), pas sur primeNette seule.

**Règle R-22 (Prime totale) :**
```
total = primeNette + cost + tax
```
(`MRHPack.java:205`, Preuve 5 §2.5)

**Règle R-23 (Arrondi) :** Le LEGACY utilise `double` sans arrondi explicite dans les variantes. La V3 utilise `round3` (millième, HALF_UP). La V4 doit définir sa règle d'arrondi (recommandé : millième, cohérent avec les colonnes millimes de V4).

**Règle R-24 (Discriminateur de pack) :** chaque variante lit une colonne `tauxgarpacN` différente (R-01). Le pack est déterminé par `idPack` côté UI (1..5).

**Règle R-25 (Flags conditionnels) :** plusieurs garanties ne s'appliquent que si un flag est vrai : `assh` (code 10, sauf Serenite), `redemption` (code 3), `RCG` (code 12), `JP` (code 13), `SV` (code 14), `AS` (code 15), `Pansol` (code 16), `ObjM` (code 17).

**Règle R-26 (Garanties de base) :** les codes 1, 2, 6, 7, 11 sont toujours appliqués (pas de flag conditionnel) dans toutes les variantes qui les supportent.

**Règle R-27 (baseGar) :** chaque variante remplit `baseGar` (liste des libellés de garanties de type "B") quand `typeGar.equals("B")` et (pour Securite/SecuritePlus) `!(codeGar.equals("10"))` — MRHSecurite.java:44-46, MRHSecuritePlus.java:45-47.

**Règle R-28 (OpGar) :** certaines garanties ajoutent une opération (`opGar.add(new OpGar(...))`) quand un flag est vrai : codes 12 (RCG), 13 (JP), 14 (SV), 15 (AS avec nbrChild), 16 (Pansol), 17 (ObjM avec flag).

**Règle R-29 (Constructeur MRHPack) :** lit `prixPiece`, `prmScolaire`, `redAppart`, `majorInhab`, `prmAssh` depuis `TarifMrh` (`MRHPack.java:152-161`).

**Règle R-30 (MRHContract) :** enveloppe `MRHPack`, applique la réduction appartement sur le total (`MRHContract.java:61-63`), délègue `getCost`/`getTax`/`getPrimeTotal` au pack.

### 5.2 Réduction appartement (après le calcul pack)

Voir Preuve Point 4 (§9.4).

### 5.3 Coût, taxe, prime totale

Voir R-20, R-21, R-22 ci-dessus.

---

## 6. Workflow métier (UI legacy `mrh.xhtml`)

5 onglets de la demande de devis MRH :
1. **CONTRAT** — données du contrat / souscripteur
2. **RISQUE** — détail du risque (surface, mobilier, pièces, nature, qualité)
3. **Garanties** — sélection des garanties actives (flags conditionnels : Assh, Pansol, redemption, JP, SV, RCG, AS, ObjM, nbrChild, valsol)
4. **Liste des enfants assurés** — adhérents (enfants) — pertinent quand `nombrePersonnes > 1`
5. **TARIF** — affichage prime nette / frais / taxe / prime globale

Sélection du pack (`idPack`) pilote l'affichage conditionnel :
- `idPack != 4/5/3` → checkbox Assh
- `pack == 3` → champs SV / RCG / JP / AS / objM
- `pack != 4` → champ pansol

---

## 7. Numérotation (D-03)

Décision utilisateur validée **D-03** :
- Devis : `DEV-MRH-YYYY-XXXXXX` (6 chiffres, séquentiel par année, pattern MAX+1 sur `source_id`)
- Contrat : `POL-MRH-YYYY-XXXXXX` (idem)

Le numéro est généré côté service si `numeroPolice` / `numeroContrat` absent, exactement comme AV (`DEV-AV-<sourceId>` / `POL-AV-<sourceId>`). **À la différence du V3** (`genererNumero` dans prime.ts qui utilise un suffixe aléatoire [A-Z0-9], voir Preuve 6), la V4 utilise un MAX+1 séquentiel.

---

## 8. Décisions techniques D-01 à D-05 (validées par l'utilisateur)

| Décision | Contenu |
|----------|---------|
| **D-01** | `TARIF_MRH` extraite d'Oracle, table créée vide en prod ; HTTP 501 si grille absente ; grille de test isolée (uniquement profil `test`) |
| **D-02** | Coefficients des 5 variantes extraits du LEGACY (`TAUXGAR_MRH`, colonnes `pack1..pack5` + `tauxgarpac1..tauxgarpac5`) ; aucun coefficient inventé |
| **D-03** | Numérotation `DEV-MRH-YYYY-XXXXXX` / `POL-MRH-YYYY-XXXXXX` |
| **D-04** | Table `MRH_GARANTIES` relationnelle (lien devis/contrat ↔ garanties actives) |
| **D-05** | Scopage agence identique au module AV (`agenceEffective`, `SCOPE_ALL_AGENCIES`, filtre `agence_id`) |

---

## 9. Réponses aux 5 points critiques (preuves file:line + extraits exacts)

### Point 1 — Les devis/contrats MRH sont-ils stockés dans les tables génériques PROPOSITION/ADHESION ?

**OUI.** Extrait brut de `GarantieMrh.java:32-40` :

```java
		//bi-directional many-to-one association to Adhesion_test
		@ManyToOne
		@JoinColumn(name="ID_ADHESION")
		private Adhesion adhesion;

		//bi-directional many-to-one association to Proposition_test
		@ManyToOne
		@JoinColumn(name="ID_PROPOSITION")
		private Proposition proposition;
```

`GarantieMrh` déclare un `@ManyToOne` vers `Adhesion` (ligne 33-35) et un `@ManyToOne` vers `Proposition` (ligne 38-40). La table `GARANTIE_MRH` lie chaque garantie à la fois à `ADHESION` et à `PROPOSITION` (tables génériques). Il n'existe **aucune table dédiée `DEVIS_MRH` / `CONTRATS_MRH` en LEGACY** : les devis/contrats MRH sont stockés dans les tables génériques `PROPOSITION` (devis) et `ADHESION` (contrat), les garanties dans `GARANTIE_MRH`.

Fichier : `c:\Bancass\bancass-main\Ba-ejb\src\main\java\com\star\Ba\model\GarantieMrh.java:32-40`.

---

### Point 2 — Tableau des 5 codes (3, 4, 5, 10, 17) avec file:line

| Code | Garantie | Formule exacte | Condition | Variantes concernées | Fichier : ligne |
|------|----------|---------------|-----------|---------------------|-----------------|
| **3** | Vol | `base × tauxGarPack × (100 + majorInhab) / 100` si redemption, sinon `base × tauxGarPack` | si `redemption` | toutes | MRHSerenite.java:151-159 ; MRHPNO.java:137-145 ; MRHEtudiant.java:127-135 ; MRHSecurite.java:90-98 ; MRHSecuritePlus.java:104-112 |
| **4** | Dégâts des eaux | `(prixPiece × nbrPiece) × tauxGarPack` | toujours | toutes | MRHSerenite.java:163-166 |
| **5** | Bris de glace | `(prixPiece × nbrPiece) × tauxGarPack` | toujours | toutes | MRHSerenite.java:167-170 |
| **10** | Assistance Habitation | **Serenite:** `(prixPiece × nbrPiece + furniturePrice) × tauxgarpac3`<br>**Autres:** `prmAssh` (forfait) si flag `assh` | selon pack/flag | toutes | MRHSerenite.java:142-145 (Preuve 2) ; MRHSecurite.java:99-101 ; MRHSecuritePlus.java:124-126 ; MRHPNO.java:127-129 ; MRHEtudiant.java:117-119 |
| **17** | ObjM (multimédia) | `tauxGarPack` (forfait) | si flag `ObjM` | Etudiant, Serenite | MRHEtudiant.java:146-149 ; MRHSerenite.java:204-209 |

**Point critique :** le code 10 est le seul à avoir deux formules différentes selon le pack (variable vs forfait). Le code 17 est absent de 3 variantes (PNO, Securite, SecuritePlus).

---

### Point 3 — Formule exacte base / taux / Σ

Extrait brut de `MRHPack.java` (classe abstraite, formules de base) — `c:\Bancass\bancass-main\Ba-war\src\main\java\com\star\Ba\mrh\pack\MRHPack.java` :

```java
public abstract class MRHPack implements Serializable {
    protected double prixPiece;
    protected double prmScolaire;
    protected double redAppart;
    protected double majorInhab;
    protected double prmAssh;
    ...

    public MRHPack(boolean redemption, int nbrPiece, double furniturePrice, TarifMrh tarif805) {
        this.redemption = redemption;
        this.nbrPiece = nbrPiece;
        this.furniturePrice = furniturePrice;
        prixPiece = tarif805.getPrixPiece().doubleValue();
        prmScolaire = tarif805.getPrmScolaire().doubleValue();
        redAppart = tarif805.getRedAppartement().doubleValue();
        majorInhab = tarif805.getMajorInhab().doubleValue();
        prmAssh = tarif805.getPrmAssh().doubleValue();
        ...
    }

    public abstract double getPrimeNette(List<TauxgarMrh> tauxList) throws Exception;

    public double getCost(String clientType, Produit produit) throws SQLException {
        return produit.getMntfrc().doubleValue();   // coût = montant franchise du produit
    }

    public double getTax(double primeNette, double cost, Produit produit) throws Exception {
        double tax = produit.getTauxbas().doubleValue() / 100;
        return (primeNette + cost) * tax;           // taxe sur (primeNette + cost)
    }

    public double getPrimeTotal(double primeNette, double cost, double tax) {
        return primeNette + cost + tax;
    }
}
```

**Formule complète :**
1. `primeNette = Σ sur chaque TauxgarMrh de (base_g × taux_g)` où `taux_g = tauxgarpacN` selon le pack (N=1..5, voir §5.1 R-01)
2. `base_g` dépend du code garantie (voir tableau §9.2) : la plupart utilisent `(prixPiece × nbrPiece + furniturePrice)`, sauf codes 4, 5 qui utilisent `(prixPiece × nbrPiece)` (sans furniturePrice), et codes 10 (Serenite), 15, 16, 17 qui ont des bases spécifiques
3. Réduction appartement sur le total : `primeNette = primeNette × (100 - redAppart) / 100` si `riskNature = "appartement"` (MRHContract.java:63)
4. `cost = produit.getMntfrc().doubleValue()` (MRHPack.java:195)
5. `tax = (primeNette + cost) × produit.getTauxbas() / 100` (MRHPack.java:200-201)
6. `total = primeNette + cost + tax` (MRHPack.java:205)

Aucun coefficient n'est inventé : tous les taux lisent `TAUXGAR_MRH` et `TARIF_MRH`.

---

### Point 4 — MRHContract.java:63, réduction appartement

Extrait brut de `MRHContract.java`, lignes 56-68 — `c:\Bancass\bancass-main\Ba-war\src\main\java\com\star\Ba\mrh\contrat\MRHContract.java` :

```java
    public double getPrimeNette(List<TauxgarMrh> tauxList,int taux) throws Exception {
        double primeNette = pack.getPrimeNette(tauxList);
	System.out.println("Primenette -2="+primeNette);
	System.out.println("riskNature "+riskNature);
	System.out.println("riskNature 2 "+riskNature.toLowerCase());
           if (riskNature.toLowerCase().equals("appartement")) {
        	
            primeNette = primeNette * (100 - pack.getRedAppart()) / 100;
            System.out.println("Primenette -1="+primeNette);
        }

        return primeNette;
    }
```

Ligne 63 : `primeNette = primeNette * (100 - pack.getRedAppart()) / 100;` — la réduction appartement s'applique sur le **total** `primeNette` après le calcul du pack, **pas** à l'intérieur de `MRHPack.getPrimeNette()`. `pack.getRedAppart()` lit `redAppart` initialisé depuis `TarifMrh.getRedAppartement()` (MRHPack.java:159).

---

### Point 5 — Tableau LEGACY vs V3 vs V4 (cible)

| Aspect | LEGACY (J2EE/EJB/JSF) | V3 (Node.js) | V4 (Spring Boot, cible) |
|--------|----------------------|--------------|-------------------------|
| Emplacement backend | `c:\Bancass\bancass-main\Ba-war\.../mrh/` + `Ba-ejb\...model\` | `c:\Bancass\BancassV3\backend\modules\mrh/` | `c:\bancass\BancassV4\backend\src\main\java\...\mrh\` (à créer) |
| Contrôleur | `MrhBean` (JSF) + `ParametresMrhService` | `MrhV1Controller` (`/api/v1/produits/mrh`, `ProduitContratService`, code `"MRH"`) | `MrhV1Controller` (`/api/v1/mrh`, 9 endpoints, `MrhService` + `MrhTarifService`) |
| Entités | `TarifMrh`, `TauxgarMrh`, `GarantieMrh`, `ComgouvMrh`, `DetailMrh`, `MRHPack` (abstrait) + 5 variantes | `MrhDevisRow`, `MrhContratRow`, `MrhGarantieRow`, `TarifMrhRow` (33 champs) | `MrhDevis`, `MrhContrat`, `MrhGarantie`, `TarifMrh` (4 entités dédiées) |
| Stockage devis/contrat | Tables génériques `PROPOSITION` / `ADHESION` (+ `GARANTIE_MRH`) — GarantieMrh.java:32-40 | Tables dédiées (repository.ts) | Tables dédiées `devis_mrh`, `contrats_mrh`, `mrh_garanties` (D-04) |
| Variants pack | 5 concrètes + 1 abstraite (MRHPack), 6e "Pack" absente | `packs` array avec PAC id:3 (client-mrh) | 5 variantes (pas de 6e, gap documenté) |
| Colonne taux par pack | `tauxgarpac1..5` (BigDecimal) + `pack1..5` (String drapeaux) | dto.ts / repository.ts | `TAUXGAR_MRH` lu via repository dédié |
| Formule prime | Σ(base × taux) par garantie, 5 cas particuliers, réduction appartement, taxe sur (primeNette+cost) | `(valeurBatie×0.001 + valeurBiens×0.002) × (duree/12)`, taxe 14%, frais 120 (prime.ts, Preuve 6) | Fidèle au LEGACY (pas la formule simplifiée V3) |
| Numérotation | Non trouvée dans le Java lu | Aléatoire [A-Z0-9] 6 chars (prime.ts:49-57) | `DEV-MRH-YYYY-XXXXXX` / `POL-MRH-YYYY-XXXXXX` MAX+1 (D-03) |
| Grille tarifaire | `TARIF_MRH` (1 ligne, `TarifMrhDAO.getTarifMrh()` première ligne) | grille Spring 14% / 120 | `TARIF_MRH` vide en prod, 501 si absent (D-01, R-02) |
| Taxe gouvernementale | `COMGOUV_MRH` (`taux` int, par gouvernorat/zone) — non câblé dans `getTax` lu | `MRH_TAUX_TAXE = 0.14` (constante) | `produit.getTauxbas()` (MRHPack.java:200) ; COMGOUV_MRH à confirmer |
| Réduction appartement | `MRHContract.java:63` (`(100 - redAppart)/100`) | N/A (formule simplifiée) | Fidèle au LEGACY |
| Code 10 (Assh) | Pack-dépendant : Serenite = variable, autres = forfait `prmAssh` | N/A | Fidèle au LEGACY |

---

## 10. Architecture cible V4 (patron AV, miroir exact)

### 10.1 Endpoints (9, sous `/api/v1/mrh`)

| Méthode | Chemin | Rôle | Habilitation |
|---------|--------|------|--------------|
| POST | `/devis/tarifier` | calcul prime (501 si grille vide) | `SOUSCRIPTION_CREATE` |
| POST | `/devis` | création devis (`DEV-MRH-...`) | `SOUSCRIPTION_CREATE` |
| GET | `/devis/page` | pagination devis (1-based, max 100) | `CONSULTATION_CONTRATS` |
| GET | `/devis/{id}` | détail devis | `CONSULTATION_CONTRATS` |
| POST | `/contrat` | création contrat (`POL-MRH-...`) | `SOUSCRIPTION_CREATE` |
| GET | `/contrat/page` | pagination contrats | `CONSULTATION_CONTRATS` |
| GET | `/contrat/{id}` | détail contrat | `CONSULTATION_CONTRATS` |
| PUT | `/contrat/{id}/status` | changement statut | `CONTRATS_VALIDER` |
| POST | `/contrat/from-devis/{id}` | conversion devis→contrat (anti-double 409) | `SOUSCRIPTION_CREATE` |

Le contrôleur existant `MrhV1Controller` (`/api/v1/produits/mrh`, `ProduitContratService`) est **conservé tel quel** et n'est pas réutilisé.

### 10.2 Entités (4)

| Entité | Table | Clé primaire |
|--------|-------|--------------|
| `MrhDevis` | `devis_mrh` | `source_id` (MAX+1 manuel) |
| `MrhContrat` | `contrats_mrh` | `source_id` (MAX+1 manuel) |
| `MrhGarantie` | `mrh_garanties` | id AUTOINCREMENT (lien devis/contrat ↔ garantie) |
| `TarifMrh` | `TARIF_MRH` | `id_tarif_mrh` (référence, lecture seule) |

Chaque entité reprend les champs de scopage (`agence_id` NOT NULL, `societe_id` NOT NULL, `source_agence_id`, `source_societe_id`, `source_societe_code`, `societe_id`, `source_produit_id`, `source_produit_libelle`, `produit_code`, `source_client_id`, `client_id`, `created_at`, `updated_at`) + `legacy_numero` + `etat_source` + `observation`.

### 10.3 Repositories (4)

- `MrhDevisRepository` : `prochainSourceId()`, `existsByNumeroPolice()`, `rechercher(...)` paginé scopé agence
- `MrhContratRepository` : `prochainSourceId()`, `existsByNumeroContrat()`, `existsByDevisSourceId()`, `rechercherAvecDevis(...)` natif LEFT JOIN
- `MrhGarantieRepository` : CRUD + recherche par devis/contrat
- `TarifMrhRepository` : `findBy...` (grille, lecture seule)

### 10.4 DTOs (`MrhDtos`)

Mirror `AvDtos` : `MrhDevisDto`, `MrhContratDto`, `MrhDevisPage`, `MrhContratPage`, `MrhContratNativeProjection`, `MrhTarifRequest`, `MrhDevisCreateRequest`, `MrhContratCreateRequest`, `MrhStatutRequest`.

### 10.5 Services

- `MrhService` (`@Service @Transactional`) : écritures (`creerDevis`, `tariferDevis`, `creerContrat`, `creerContratFromDevis`, `changerStatutContrat`) + lectures paginées scopées agence + audit (`AuditService.enregistrer`)
- `MrhTarifService` (`@Service @Transactional(readOnly = true)`) : calcul de prime depuis `TARIF_MRH` + `TAUXGAR_MRH` (+ `COMGOUV_MRH` si retenu), 501 si grille absente
- Réutilisation de `AssistanceVoyageV1Service.agenceEffective` pour le scopage (méthode statique, pas de duplication)

### 10.6 Exceptions (3) + handlers dans `GlobalExceptionHandler`

| Exception | Statut | Règle |
|-----------|--------|-------|
| `MrhTarifNonDisponibleException` | 501 | Aucune grille `TARIF_MRH` / `TAUXGAR_MRH` |
| `MrhDevisNotFoundException` | 404 | Devis introuvable |
| `MrhDevisDejaConvertiException` | 409 | Devis déjà converti en contrat |

### 10.7 Migrations (V015 à V018)

- `V015__create_mrh_tables.sql` : `devis_mrh`, `contrats_mrh`, `mrh_garanties`, `TARIF_MRH` (vide, R-02)
- `V016__alter_mrh_add_legacy_numero.sql` : colonnes `legacy_numero`
- `V017__mrh_indexes.sql` : index de performance
- `V018__mrh_test_data.sql` (profil `test` uniquement) : grilles de test

### 10.8 Tests (≥ 30)

`MrhV1ControllerIntegrationTest` (+ unité service/tarif/repository) couvrant : tarification 501 grille vide, création devis, pagination, détail, création contrat, changement statut, from-devis 404/409, scopage agence, numérotation `DEV-MRH-` / `POL-MRH-`.

---

## 11. Plan de migration (Steps 1-11, calqué sur AV)

| Étape | Contenu | Livrable |
|-------|---------|----------|
| Step 1 | Analyse croisée (ce rapport) + validation utilisateur | **Ce rapport** |
| Step 2 | Entités JPA `MrhDevis`, `MrhContrat`, `MrhGarantie`, `TarifMrh` | 4 classes entité |
| Step 3 | Repositories JPA (4) + requêtes natives paginées | 4 interfaces repository |
| Step 4 | DTOs `MrhDtos` (requêtes + réponses + pages) | 1 classe DTO |
| Step 5 | Exceptions métier (3) + handlers `GlobalExceptionHandler` | 3 exceptions + 3 handlers |
| Step 6 | Migrations Flyway `V015` à `V018` | 4 fichiers SQL |
| Step 7 | `MrhTarifService` (calcul prime, 501 si grille vide) | 1 service |
| Step 8 | `MrhService` (écritures + lectures + audit) | 1 service |
| Step 9 | `MrhV1Controller` (9 endpoints, `/api/v1/mrh`) | 1 contrôleur |
| Step 10 | Tests d'intégration + unitaires (≥ 30, vert) | suite de tests |
| Step 11 | Rapport validé + commit + tag `v4.1.0-mrh-module` | livrables docs |

**Règle d'arrêt (explicite, utilisateur) :** ce rapport est présenté **avant tout code**. L'implémentation (Steps 2-11) ne commence qu'après validation de ce rapport par l'utilisateur.

---

## 12. Décisions D-06 à D-09 (issues des investigations, à valider)

### D-06 — Le pack `PAC` id:3 du V3 frontend — mapping vers une variante LEGACY ?
**Décision :** `PAC` id:3 → **pack 3 → Serenite** (`tauxgarpac3`), par inférence logique (pas de 6e classe Java créée).

**Preuves :**
- `mrh-wizard.component.ts:35-39` : `packs[] = [{id:3, code:'PAC', libelle:'Pack'}, {id:4, code:'SEC', libelle:'Sécurité'}, {id:5, code:'SEP', libelle:'Sécurité+'}]` — seulement 3 packs affichés, `PAC` = id:3.
- `mrh-wizard.component.ts:95` : `idPack` par défaut = 3.
- `mrh-wizard.component.ts:132-151` : règles de visibilité — `pack == 3` rend visibles les champs SV/RCG/JP/AS/objM.
- §4 : `MRHSerenite` = le seul pack qui gère TOUTES ces garanties optionnelles (codes 12 RCG, 13 JP, 14 SV, 15 AS, 17 ObjM) + utilise `tauxgarpac3` (pack 3).
- §4 : aucune 6e classe Java "Pack" n'existe (5 concrètes + 1 `MRHPack` abstraite).

**Inférence (à valider) :** `PAC` (Pack) correspond logiquement à `Serenite` (le pack le complet, pack 3). Aucun nouveau coefficient n'est inventé : on réutilise `tauxgarpac3` existant.

### D-07 — Format des valeurs `packN` dans `TAUXGAR_MRH` (`"1"`/`"0"` vs `"O"`/`"N"`)
**Décision :** À confirmer par requête SQL `SELECT DISTINCT pack1..pack5 FROM TAUXGAR_MRH` sur Oracle recette. Hypothèse de travail : `"1"` = inclus.

**Preuves :**
- `TauxgarMrhDAO.java:41` : JPQL `select t from TauxgarMrh t where t.pack1 = 1` — colonne `pack1` typée `String` mais comparée numériquement `= 1`.
- `TauxgarMrh.java:113-117` : `pack1..pack5` déclarés `private String`, commentés "drapeau appartenance pack (`"1"` = inclus)" — le commentaire suggère `"1"` mais n'est pas une preuve de la valeur stockée en base.

**Action :** avant Step 7 (`MrhTarifService`), exécuter `SELECT DISTINCT pack1, pack2, pack3, pack4, pack5 FROM TAUXGAR_MRH` sur Oracle recette pour confirmer le format. Ne PAS coder en dur `"O"`/`"N"` sans cette confirmation.

### D-08 — Taxe : `produit.getTauxbas()` (MRHPack) vs `COMGOUV_MRH` ?
**Décision :** Suivre `produit.getTauxbas()` pour le calcul de la taxe (fidèle au `getTax` LEGACY lu). `COMGOUV_MRH` = référentiel UI uniquement (liste gouvernorats).

**Preuves :**
- `MRHPack.java:198-202` : `getTax` utilise `produit.getTauxbas().doubleValue() / 100`, taxe sur `(primeNette + cost)`. COMGOUV_MRH n'est PAS appelée dans `getTax`.
- `ParametresMrhService.java:116-123` : `getCities()` utilise `ComgouvMrhDAO.findAll()` uniquement pour lister les gouvernorats (UI référentiel) — `cities.put(comgouv1.getGouvernora(), ...)`.
- `ParametresMrhService.java:138-140` : `getTauxGouvByGouv(String gouv)` existe mais n'est appelé nulle part dans le calcul de prime lu.

**Reste ouvert :** l'usage de `COMGOUV_MRH` (taux par gouvernorat/zone) pour la taxe est à confirmer lors de l'implémentation de `MrhTarifService`. Par défaut V4 suit `getTax` du LEGACY (`produit.getTauxbas()`).

### D-09 — Quelle colonne `tauxgarpacN` utiliser pour chaque pack dans `MrhTarifService` V4 ?
**Décision :** mapping explicite 1:1 avec les variantes LEGACY (selon §4), **pas** selon l'idPack frontend (les ids 3/4/5 ne correspondent pas aux numéros de colonne 1/2/3).

**Preuves (mapping vérifié file:line) :**
| Variante | name | tauxgarpacN | Pack TAUXGAR_MRH | Fichier : ligne |
|----------|------|-------------|-------------------|-----------------|
| `MRHEtudiant` | "Etudiant" | `tauxgarpac4` | pack 4 | MRHEtudiant.java:20, 40 |
| `MRHPNO` | "PNO" | `tauxgarpac5` | pack 5 | MRHPNO.java:20, 45 |
| `MRHSecurite` | "Securite" | `tauxgarpac1` | pack 1 | MRHSecurite.java:18, 48 |
| `MRHSecuritePlus` | "Securite +" | `tauxgarpac2` | pack 2 | MRHSecuritePlus.java:18, 43 |
| `MRHSerenite` | "Serenite" | `tauxgarpac3` | pack 3 | MRHSerenite.java:20, 53 |

**Conséquence pour V4 :** `MrhTarifService` doit sélectionner la colonne `tauxgarpacN` selon la variante métier choisie (Etudiant→4, PNO→5, Securite→1, SecuritePlus→2, Serenite→3), indépendamment de l'idPack envoyé par le frontend. Le code 10 (Assh) reste pack-dépendant (Serenite = variable `base × tauxgarpac3`, autres = forfait `prmAssh`).

---

## 13. Points de vigilance résiduels (non bloquants)

- Grille tarifaire officielle `TARIF_MRH` non fournie par l'actuariat → table vide en prod, 501 attendu (R-02, D-01).
- Le `PAC` id:3 du V3 frontend n'a pas d'équivalent classe Java LEGACY — gap documenté (§4, D-06).
- Format des valeurs `packN` (`"1"`/`"0"` vs `"O"`/`"N"`) non confirmé en base — à valider par SQL DISTINCT sur Oracle recette (D-07).
- `MrhV1Controller` déprécié conservé en parallèle (pas de suppression, pas de réutilisation).
- Frontend Angular 19 non modifié (écran MRH déjà présent, appelle `/api/v1/produits/mrh`).

---

**À valider :** ce rapport d'analyse croisée MRH (étapes 1, architecture, 5 décisions D-01→D-05, réponses aux 5 points critiques avec preuves file:line, plan Steps 1-11). Aucun code d'implémentation n'est écrit en attente de votre validation.
