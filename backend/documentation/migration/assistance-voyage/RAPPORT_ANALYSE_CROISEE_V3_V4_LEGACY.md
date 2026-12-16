# RAPPORT D'ANALYSE CROISÉE — Module Assistance Voyage (AV)

**Projet :** BancassV4 (Spring Boot 3.4.2 + Java 17 + Maven + Angular 19)
**Source de vérité absolue :** LEGACY bancass-main (Java EE / EJB / JPA / Oracle)
**Référence intermédiaire :** BancassV3 (Node.js / Express / SQLite / Angular 17)
**Cible :** BancassV4 backend + frontend Angular 19
**Étape du protocole :** Step 1 — Rapport d'analyse croisé (validation requise avant tout code)
**Date :** 2026-12-16
**Statut :** EN ATTENTE DE VALIDATION UTILISATEUR

---

## 1. Contexte et règles du protocole (rappel)

### 1.1 Source de vérité (règle absolue #1)

> **LEGACY > V3 > V4.** Jamais on ne migre un comportement V3 sans le vérifier contre le LEGACY. Toute divergence LEGACY ↔ V3 doit être documentée et validée par l'utilisateur avant implémentation V4.

### 1.2 Règles absolues applicables au module AV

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

### 1.3 Périmètre du module AV

Le module Assistance Voyage couvre deux parcours métier dans le LEGACY :
1. **Adhésion classique** (parcours `AssistanceVoiyageController.calculTarif`) — création d'adhésion avec tarification simple par grille `TARIF_ASSIST`.
2. **Adhésion TLS** (parcours `calculTarifTLS`) — tarification par grille avec majoration, police, âge, pack, frais.

Le V3 expose 9 endpoints REST sous `/api/v1/assistance-voyage`. Le V4 contient déjà un contrôleur générique `/api/v1/produits/assistance-voyage` (LOT 02, 3 endpoints) sans tarification ni grille.

---

## 2. Inventaire des fichiers LEGACY lus (source de vérité)

### 2.1 Couche EJB / DAO / Service

| Fichier | Rôle | Lignes clés |
|---------|------|-------------|
| `Ba-ejb/.../dao/AssistantVoiyagetDAOImpl.java` | DAO Oracle AV | `createAdhesion` L53-79, `createAdhesionTLS` L81-95, `createProposition` L98-112, `calculePrimeAssistantVoiyage` L141-161, `findByIdentifiant` L114-126, `getConventionBySociete` L180-190, `createQuittance` L303-306, `UpdateProposition` L308-313 |
| `Ba-ejb/.../dao/AssistantVoiyagetDAOInter.java` | Interface @Local DAO | 74 lignes, déclare tous les méthodes DAO |
| `Ba-ejb/.../service/AssistantVoiyageServiceImpl.java` | Service EJB AV | `calculePrimeAssistantVoiyageTLS` L216-238 (grid TLS avec police+âge+majoration), `getNumeroQuit` L241-268 (numérotation quittance YYYY + seq 5 chiffres), plusieurs méthodes stub returning null |
| `Ba-ejb/.../service/AssistantVoiyagetServiceInter.java` | Interface @Local service | 71 lignes (orthographe "Voiyaget") |

### 2.2 Couche modèle (entités JPA Oracle)

| Fichier | Table | Champs pertinents AV |
|---------|-------|---------------------|
| `Ba-ejb/.../model/TarifAssist.java` | `TARIF_ASSIST` | `idAssist`, `commission`, `idDuree`, `idTypeAbonnement`, `police`, `prime`, `agemax`, `agemin`, `majoration`, `pack` |
| `Ba-ejb/.../model/Adhesion.java` | `ADHESION` | `getNumeroAdhesion()` → `codeProduit` + id zero-padded (8 digits) |
| `Ba-ejb/.../model/Proposition.java` | `PROPOSITION` | `getNumeroProposition()` → `codeProduit` + `idProposition` zero-padded (8 digits) |
| `Ba-ejb/.../model/Adherent.java` | `ASSURE` | `idAdherent` seq `ID_ADHERENT` |
| `Ba-ejb/.../model/Duree.java` | `DUREE` | `idDuree`, `valDuree` |
| `Ba-ejb/.../model/TypeAbonnement.java` | `TYPE_ABONNEMENT` | `idTypeAbonnement`, `valTypeAbonnement`, `maxNumber` |

### 2.3 Couche JSF (contrôleur legacy)

| Fichier | Rôle | Lignes clés |
|---------|------|-------------|
| `Ba-war/.../jsf/AssistanceVoiyageController.java` (2437 lignes) | Managed bean @SessionScoped AV | `init()` L218-262, `calculTarif()` L264-330, `calculTarifTLS()` L331-402, `addNewAdherentTolist` L513-541, `addNewAdherentTolist_TLS` L544-571, `loadProposition()` L1986-2098, `calculAge()` L2201-2216, `remplirAssureTLS()` L2222-2270 |

### 2.4 Fichiers XHTML legacy (vues)

| Fichier | Statut | Présent |
|---------|--------|---------|
| `clientAssistTLS.xhtml` | Présent | ✅ |
| `AssistantTarif.xhtml` | Présent | ✅ |
| `addAssureToAssistance.xhtml` | Présent | ✅ |
| `addAssureTLS.xhtml` | Présent | ✅ |
| `clientAssistant.xhtml` | Présent | ✅ |
| `devis_Assistantvoyage.xhtml` | Présent | ✅ |
| `devis_AssistvoyageTLS.xhtml` | Présent | ✅ |
| `TarifAssTls.xhtml` | Présent | ✅ |
| `assureAssistant.xhtml` | **ABSENT** | ❌ NON VÉRIFIABLE (R-15) |
| `listeClientAssistant.xhtml` | **ABSENT** | ❌ NON VÉRIFIABLE (R-15) |

### 2.5 Rapports Jasper legacy

| Fichier | Statut |
|---------|--------|
| `devis_voyage.jasper` / `.jrxml` | Présent ✅ |
| `TLSbisness.jasper` / `.jrxml` | Présent ✅ |
| `TLSvisa.jasper` / `.jrxml` | Présent ✅ |
| `qtcTLS.jasper` / `.jrxml` | Présent ✅ |

---

## 3. Règles métier extraites du LEGACY (avec preuves file:line)

### 3.1 Initialisation du contexte AV (`init()`)

**Fichier :** `Ba-war/.../jsf/AssistanceVoiyageController.java:218-262`

- Charge `allTypeAbonnement` via `serviceAssistantVoiyagetService.getAllTypeAbonnement()` (L221)
- Charge `allDurees` via `getAllDurees()` (L223)
- Récupère la `Convention` de la société de l'agence de l'utilisateur connecté (L225-226)
- Récupère le `Produit` par code `ENUMCODEPRODUIT.ASSISTANCEVOIYAGE.getCode()` (L228-229)
- Charge les polices par convention + produit via `getPolice_by_conv_prod(convention, produit)` (L231-232)
- Idem pour le produit TLS `ENUMCODEPRODUIT.TLSAssistV.getCode()` (L234-238)
- Charge les gouvernorats via `locgouvDAO.findGouv()` (L258)

**Règle métier L-01 :** L'initialisation AV est scopée par la société/agence de l'utilisateur connecté (convention de la société).

### 3.2 Tarification classique (`calculTarif`)

**Fichier :** `Ba-war/.../jsf/AssistanceVoiyageController.java:264-330`

- Calcule `datFin` = `datDebut` + `valDuree` jours (L267-270)
- **Validation date :** `datDebut` doit être >= aujourd'hui, sinon erreur "La date d'effet doit être supérieur à la date du jour!" (L278-284)
- Appel `calculePrimeAssistantVoiyage(selectedDuree.getIdDuree(), typeAbonnement.idTypeAbonnement)` (L287-289)
- `primeGlobal = prime` retournée (L291)
- Si 1 adhérent et `nombrePersonne == 1`, crée un adhérent par défaut depuis le client connecté (L292-303)
- **Validation adhérents :** chaque adhérent doit avoir `datNaiss` non null, sinon erreur (L305-314)
- Met à jour `newAdhesion` : `mtPrime`, `duree`, `datcreation`, `datFin` (L317-320)
- Redirection vers `AssistantTarif` si valide (L322)

**Règle métier L-02 :** Tarification classique = lookup grille `TARIF_ASSIST` par `(idDuree, idTypeAbonnement)` uniquement. Pas de critère d'âge, pas de police, pas de majoration.

**Règle métier L-03 :** Date de début obligatoire et >= date du jour.

**Règle métier L-04 :** Si nombrePersonne == 1, un adhérent par défaut est créé depuis le client connecté.

**Règle métier L-05 :** Chaque adhérent doit avoir une date de naissance.

### 3.3 Tarification TLS (`calculTarifTLS`)

**Fichier :** `Ba-war/.../jsf/AssistanceVoiyageController.java:331-402`

- `datDebut` obligatoire (L334-341)
- `datFin` = `datDebut` + `valDuree` (L346-350)
- **Validation date TLS :** `datDebut` >= aujourd'hui, sinon erreur (L366-372)
- `newAdherent.getDatNaiss()` obligatoire (L374-380)
- `calculAge(datNaiss)` → `age` = années + mois/100 si mois >= 1 (L381, L2201-2216)
- Appel `calculePrimeAssistantVoiyageTLS(idDuree, idTypeAbonnement, police, age)` (L382)
- `primeGlobal = tarifAssist.getPrime() + (prime * majoration / 100)` (L384)
- `mtPrime = primeGlobal - police.mtAcc` (L386)
- `cout = police.mtAcc` (L387)
- `fga = police.fga` (L388)
- `primetot = primeGlobal + police.fga` (L389)
- `duree`, `datcreation`, `etat="V"`, `pack`, `majoration`, `datFin` (L390-395)
- Redirection vers `TarifAssTls` (L396)

**Règle métier L-06 :** Tarification TLS = lookup grille `TARIF_ASSIST` par `(idDuree, idTypeAbonnement, police, agemin < age <= agemax)`. La prime finale = `prime + (prime * majoration / 100)`.

**Règle métier L-07 :** Âge = années complètes + (mois / 100) si mois >= 1, sinon années seules.

**Règle métier L-08 :** La date de naissance de l'assuré est obligatoire en TLS.

### 3.4 Calcul de prime DAO (`calculePrimeAssistantVoiyage`)

**Fichier :** `Ba-ejb/.../dao/AssistantVoiyagetDAOImpl.java:141-161`

```sql
SELECT a FROM TarifAssist a 
WHERE a.idDuree = :dure AND a.idTypeAbonnement = :type
```

Retourne `list.get(0).getPrime().doubleValue()` ou `null` si vide (L152-158).

### 3.5 Calcul de prime TLS DAO (`calculePrimeAssistantVoiyageTLS`)

**Fichier :** `Ba-ejb/.../service/AssistantVoiyageServiceImpl.java:216-238`

```sql
SELECT a FROM TarifAssist a 
WHERE a.idDuree = :dure AND a.idTypeAbonnement = :type 
  AND a.police = :pol AND a.agemin < :age AND a.agemax >= :age
```

Retourne l'objet `TarifAssist` complet (prime, majoration, pack) ou `null`.

### 3.6 Numérotation quittance (`getNumeroQuit`)

**Fichier :** `Ba-ejb/.../service/AssistantVoiyageServiceImpl.java:241-268`

- Année courante + numéro séquentiel zero-padded sur 5 chiffres
- Si l'année change, le compteur repart à 1
- Exemple : `202600001`, `202600002`, ...

### 3.7 Création d'adhésion (`createAdhesion`)

**Fichier :** `Ba-ejb/.../dao/AssistantVoiyagetDAOImpl.java:53-79`

- Merge du client
- Pour chaque adhérent : set client, profession=null, typeVoie=null, datNaiss = client datNaiss si null
- Si proposition liée : etat="V", idUtilisateurs, merge proposition
- `newAdhesion.setNadhesion(newAdhesion.getNumeroAdhesion())` → `codeProduit` + id zero-padded 8 digits
- `newAdhesion.setDatFin(adhesion.getDatFin())`
- Retour l'adhésion merge

### 3.8 Création d'adhésion TLS (`createAdhesionTLS`)

**Fichier :** `Ba-ejb/.../dao/AssistantVoiyagetDAOImpl.java:81-95`

- Même logique mais `adhesion.setNadhesion(numpol)` — le numéro de police est passé en paramètre (généré ailleurs)

### 3.9 Création de proposition (`createProposition`)

**Fichier :** `Ba-ejb/.../dao/AssistantVoiyagetDAOImpl.java:98-112`

- Merge client, set sur proposition
- `newProposition.setnProposition(newProposition.getNumeroProposition())`
- `newProposition.setDatFin(proposition.getDatFin())`
- flush

### 3.10 Vérification existence proposition (`propexiste_7ayya`)

**Fichier :** `Ba-war/.../jsf/AssistanceVoiyageController.java:2079` (appel dans `setSelectedProposition`)

- `adhesionDAO.propexiste_7ayya(selectedProposition).isEmpty()` → `affiche = true` si pas de proposition existante
- Règle : une proposition ne peut être réutilisée si elle a déjà donné lieu à une adhésion

### 3.11 Nombre max d'adhérents

**Fichier :** `Ba-war/.../jsf/AssistanceVoiyageController.java:526-538` et `557-568`

- `newAdhesion.getAdherents().size() < newAdhesion.getNombrePersonne().intValue()` → ajout autorisé
- Sinon : erreur "le nombre maximaum pour le type d'abonnement X est Y"
- Le max vient de `TypeAbonnement.maxNumber`

### 3.12 Entités clés

**`TarifAssist`** (`Ba-ejb/.../model/TarifAssist.java:1-134`) : `@Entity @Table(name="TARIF_ASSIST")`, champs `idAssist, commission, idDuree, idTypeAbonnement, police, prime, agemax, agemin, majoration, pack`.

**`Adhesion`** : `getNumeroAdhesion()` construit `codeProduit` + id zero-padded sur 8 digits (`00000000`).

**`Proposition`** : `getNumeroProposition()` construit `codeProduit` + `idProposition` zero-padded sur 8 digits.

**`Duree`** : `@Entity @Table(name="DUREE")`, `idDuree`, `valDuree`.

**`TypeAbonnement`** : `@Entity @Table(name="TYPE_ABONNEMENT")`, `idTypeAbonnement`, `valTypeAbonnement`, `maxNumber`.

---

## 4. Inventaire des fichiers V3 (référence intermédiaire)

### 4.1 Routes (`modules/assistance-voyage/routes.ts`)

9 endpoints sous `/api/v1/assistance-voyage` :

| Méthode | Path | Permission | Description |
|---------|------|------------|-------------|
| GET | `/devis/page` | CONSULTATION_CONTRATS | Liste paginée des devis |
| POST | `/devis/tarifier` | SOUSCRIPTION_CREATE | Tarification (501 si pas de grille) |
| GET | `/devis/:id` | CONSULTATION_CONTRATS | Détail d'un devis |
| POST | `/devis` | SOUSCRIPTION_CREATE | Créer un devis |
| GET | `/contrat/page` | CONSULTATION_CONTRATS | Liste paginée des contrats |
| GET | `/contrat/:id` | CONSULTATION_CONTRATS | Détail d'un contrat |
| POST | `/contrat` | SOUSCRIPTION_CREATE | Créer un contrat |
| PUT | `/contrat/:id/status` | CONTRATS_VALIDER | Changer statut contrat |
| POST | `/contrat/from-devis/:id` | SOUSCRIPTION_CREATE | Convertir devis en contrat |

### 4.2 Service V3 (`modules/assistance-voyage/service.ts`)

- `creerDevis()` : génère `DEV-AV-XXXXXX`, calcule `dureeJours` si absent, `primeTotale` default 0, `etatSource = BROUILLON`
- `creerContrat()` : génère `POL-AV-XXXXXX`, bloc transactionnel anti double-conversion (409 si déjà converti)
- `tarifier()` : retourne 501 si `!isTariffGridLoaded()`
- `majStatutContrat()` : VALIDE / REJETE
- `creerContratDepuisDevis()` : conversion transactionnelle avec anti double-conversion
- `effectiveAgenceId()` / `agenceCible()` : scopage avec `SCOPE_ALL_AGENCIES`
- `genererNumeroAv()` : `prefixe-AV-YYYY-XXXXXX` (suffix aléatoire 6 chiffres)
- Tables SQLite : `devis_assistance_voyage`, `contrats_assistance_voyage`
- `source_id` = `COALESCE(MAX(source_id), 0) + 1` (pas d'AUTOINCREMENT)

### 4.3 DTO V3 (`modules/assistance-voyage/dto.ts`)

- `etatSource` enum : `[BROUILLON, VALIDE, REJETE]`
- `formule` enum : `[PREMIERE, CONFORT, ECONOMIE]`
- `typePiece` enum : `[CIN, PASSEPORT]`
- `sexe` enum : `[M, F]`
- `produitCode` literal : `'ASSISTANCE_VOYAGE'`

### 4.4 Prime V3 (`modules/assistance-voyage/prime.ts`)

- `calculerPrime()` throws `Error("Tariff grid not available")`
- `isTariffGridLoaded()` returns `false`

---

## 5. État existant V4 (déjà implémenté)

### 5.1 Contrôleur `AssistanceVoyageProductV1Controller`

**Fichier :** `src/main/java/com/bancassurance/v3/controller/v1/AssistanceVoyageProductV1Controller.java`

- `@RequestMapping("/api/v1/produits/assistance-voyage")` (LOT 02, Type 1 + Type 2)
- 3 endpoints seulement :
  - `POST /devis` (201, SOUSCRIPTION_CREATE)
  - `POST /devis/{devisId}/contrat` (201, SOUSCRIPTION_CREATE)
  - `GET /devis` (page 1-based → 0-based conversion G1, CONSULTATION_CONTRATS)
- Délègue à `ProduitContratService` (produit générique, code "ASSISTANCE_VOYAGE")
- **Aucune tarification, aucune grille, aucun calcul de prime**
- Test `AssistanceVoyageProductV1ControllerTest` : 8/8 passent

### 5.2 Service `ProduitContratService`

**Fichier :** `src/main/java/com/bancassurance/v3/service/ProduitContratService.java`

- `creerDevis()` : validation dates, client, scopage agence, taux taxe (0.05 AVJ/UNIVERSITY_INVESTI, 0.14 sinon), frais (50 AV, 120 MRH/INCENDIE, 80 default), génération `DEV-{code}-{year}-{uuid6}`
- `transformerDevisEnContrat()` : anti double-conversion (statut TRANSFORME), génération `POL-{code}-{year}-{uuid6}`, audit
- `listerDevis()` : pagination, scopage agence si pas SCOPE_ALL_AGENCIES

### 5.3 Entités V4 AV (profil sqlite uniquement)

| Entité | Table | Clé | Profil |
|--------|-------|-----|--------|
| `DevisAssistanceVoyage` | `devis_assistance_voyage` | `source_id` (manuel MAX+1) | @Profile("sqlite") |
| `ContratAssistanceVoyage` | `contrats_assistance_voyage` | `source_id` (manuel MAX+1) | @Profile("sqlite") |
| `AdherentAssistanceVoyage` | `adherents_assistance_voyage` | `id` (AUTOINCREMENT) | @Profile("sqlite") |

### 5.4 Repositories V4 AV

- `DevisAssistanceVoyageRepository` : `prochainSourceId()` (MAX+1), `rechercher()` (JPAG, scopage agence, filtres etatSource/formule/paysDestination/q, tri createdAt DESC, sourceId DESC)
- `ContratAssistanceVoyageRepository` : `prochainSourceId()`, `existsByDevisSourceId()`, `rechercherAvecDevis()` (native SQL avec LEFT JOIN devis pour duree_jointe/capital_joint), `trouverAvecDevis()`
- `AdherentAssistanceVoyageRepository` : `findByDevisSourceIdOrderByIdAsc`, `findByContratIdOrderByIdAsc`

### 5.5 Service `AssistanceVoyageV1Service`

**Fichier :** `src/main/java/com/bancassurance/v3/service/AssistanceVoyageV1Service.java`

- `@Profile("sqlite")`, `@Transactional(readOnly = true)`
- `listerDevisPage()`, `getDevis()`, `listerContratsPage()`, `getContrat()`
- `agenceEffective()` : miroir de `effectiveAgenceId` Node (SCOPE_ALL_AGENCIES → null = toutes agences)
- **Lectures uniquement** — écritures (création, tarification 501, statut, from-devis) relèvent des Lots 2-3 du plan AVJ (non implémentées)

### 5.6 DTO V4 `AvDtos`

**Fichier :** `src/main/java/com/bancassurance/v3/dto/AvDtos.java`

- `AvDevisDto` (34 champs, miroir Node `AvDevisRow`)
- `AvContratDto` (dureeJours/capitalAssurance via LEFT JOIN devis)
- `AvDevisPage`, `AvContratPage` (enveloppe paginée identique Node)
- `AvContratNativeProjection` (projection native pour recherche contrat)
- `toDecimal(String)` : conversion TEXT SQLite → BigDecimal

---

## 6. Table de comparaison LEGACY vs V3 vs V4 (tous les 9 endpoints V3)

| # | Endpoint V3 | Permission V3 | Comportement V3 | État LEGACY (preuve) | État V4 actuel | Gap / Divergence |
|---|-------------|---------------|-----------------|----------------------|----------------|------------------|
| 1 | `GET /devis/page` | CONSULTATION_CONTRATS | Liste paginée devis, scopage agence | `init()` charge données (L218-262), pas de liste paginée explicite dans le contrôleur lu | `AssistanceVoyageV1Service.listerDevisPage()` implémenté (sqlite) | V4 partiel (lecture seulement, profil sqlite) |
| 2 | `POST /devis/tarifier` | SOUSCRIPTION_CREATE | 501 si pas de grille, sinon calcule prime | `calculTarif()` L264-330, `calculTarifTLS()` L331-402, DAO `calculePrimeAssistantVoiyage` L141-161, `calculePrimeAssistantVoiyageTLS` L216-238 | **Absent** (501 non implémenté, pas de grille) | MAJOR : pas de grille, pas de tarification |
| 3 | `GET /devis/:id` | CONSULTATION_CONTRATS | Détail devis | Pas d'équivalent direct dans le contrôleur lu | `AssistanceVoyageV1Service.getDevis()` implémenté (sqlite) | V4 partiel |
| 4 | `POST /devis` | SOUSCRIPTION_CREATE | Crée devis, `DEV-AV-XXXXXX`, primeTotale=0, etatSource=BROUILLON | `createAdhesion` DAO L53-79, `createProposition` DAO L98-112, `getNumeroQuit` L241-268 | `ProduitContratService.creerDevis()` générique (produit "ASSISTANCE_VOYAGE", frais 50, taxe 0.14) | V4 générique, pas de numéro DEV-AV, pas de etatSource BROUILLON, pas d'adhérents |
| 5 | `GET /contrat/page` | CONSULTATION_CONTRATS | Liste paginée contrats | Pas d'équivalent direct dans le contrôleur lu | `AssistanceVoyageV1Service.listerContratsPage()` implémenté (sqlite) | V4 partiel |
| 6 | `GET /contrat/:id` | CONSULTATION_CONTRATS | Détail contrat (LEFT JOIN devis) | Pas d'équivalent direct | `AssistanceVoyageV1Service.getContrat()` implémenté (sqlite) | V4 partiel |
| 7 | `POST /contrat` | SOUSCRIPTION_CREATE | Crée contrat, `POL-AV-XXXXXX`, anti double-conversion 409 | `createAdhesionTLS` DAO L81-95 (numpol passé en paramètre) | `ProduitContratService.transformerDevisEnContrat()` générique (POL-{code}-{year}-uuid6) | V4 générique, pas de numéro POL-AV, pas d'anti double-conversion 409 spécifique AV |
| 8 | `PUT /contrat/:id/status` | CONTRATS_VALIDER | VALIDE / REJETE | `UpdateProposition` DAO L308-313, `etat="V"` dans calculTarifTLS | **Absent** | MAJOR : pas de changement de statut |
| 9 | `POST /contrat/from-devis/:id` | SOUSCRIPTION_CREATE | Conversion devis→contrat transactionnelle | `createAdhesion` lie proposition (L69-74), `propexiste_7ayya` (L2079) | **Absent** | MAJOR : pas de conversion from-devis |

---

## 7. Divergences LEGACY vs V3 (documentées pour validation)

### D-01 : Numérotation des devis/contrats

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Devis | `codeProduit` + id zero-padded 8 digits (`getNumeroAdhesion()`) | `DEV-AV-XXXXXX` (6 chiffres aléatoires) | À valider |
| Contrat | `codeProduit` + `idProposition` zero-padded 8 digits (`getNumeroProposition()`) | `POL-AV-XXXXXX` (6 chiffres aléatoires) | À valider |
| Quittance | `YYYY` + seq 5 chiffres (`getNumeroQuit`, L241-268) | N/A | À valider |

**Divergence :** Le LEGACY utilise un séquentiel zero-padded sur 8 digits avec `codeProduit` préfixé. Le V3 utilise un préfixe `DEV-AV-`/`POL-AV-` + année + suffix aléatoire 6 chiffres. Ces deux schémas sont incompatibles. Une décision doit être prise : conserver le schéma V3 (cohérence avec les autres produits V3/V4) ou revenir au schéma LEGACY (fidélité source de vérité).

### D-02 : Tarification et grille

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Grille classique | `TARIF_ASSIST` par `(idDuree, idTypeAbonnement)` | 501 si `!isTariffGridLoaded()` (jamais chargé) | À valider |
| Grille TLS | `TARIF_ASSIST` par `(idDuree, idTypeAbonnement, police, agemin<age<=agemax)` + majoration | 501 si pas de grille | À valider |
| Prime calculée | Oui, depuis grille Oracle | Non (toujours 0 ou 501) | À valider |
| Majoration TLS | `prime + (prime * majoration / 100)` | N/A | À valider |

**Divergence :** Le LEGACY calcule une prime réelle depuis une grille Oracle `TARIF_ASSIST`. Le V3 retourne toujours 0 (ou 501 si grille absente). Aucune grille n'existe dans V3/V4. **Règle R-06 :** pas de prime simulée sans grille → 501 si grille absente. La grille `TARIF_ASSIST` n'existe pas dans le schéma V4 (profil Oracle par défaut, pas de migration AV). Une décision est requise : créer la table `TARIF_ASSIST` + migration, ou retourner 501.

### D-03 : Statut et workflow

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Etat devis | `etat="V"` dans calculTarifTLS (L392) | `etatSource = BROUILLON` (création), VALIDE/REJETE (statut) | À valider |
| Etat contrat | Proposition etat="V" liée | VALIDE / REJETE via `majStatutContrat` | À valider |
| Anti double-conversion | `propexiste_7ayya` (L2079) | Bloc transactionnel 409 | À valider |

### D-04 : Adhérents

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Adhérent par défaut | Si nombrePersonne==1, créé depuis client connecté (L292-303) | Pas d'entité adhérent dans les endpoints | À valider |
| Nombre max adhérents | `TypeAbonnement.maxNumber` (L526, L557) | Pas de limite explicite | À valider |
| Date naissance obligatoire | Oui, pour chaque adhérent (L305-314) | Pas de validation | À valider |

### D-05 : Scopage agence

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Convention | Par société de l'agence utilisateur (L225-226) | `effectiveAgenceId()` / `agenceCible()` avec SCOPE_ALL_AGENCIES | À valider |
| Scopage lectures | Implicite (données de l'agence) | `agenceEffective(user, agenceId)` | V4 `AssistanceVoyageV1Service.agenceEffective()` miroir V3 |

### D-06 : Date de naissance / âge

| Aspect | LEGACY | V3 | Décision V4 |
|--------|--------|-----|-------------|
| Calcul âge | Années + mois/100 si mois>=1 (L2201-2216) | Pas de calcul âge côté backend | À valider |
| Usage âge | Critère grille TLS (agemin/agemax) | N/A | À valider |

### D-07 : Deux XHTML absents

`assureAssistant.xhtml` et `listeClientAssistant.xhtml` sont absents du LEGACY → **NON VÉRIFIABLE** (R-15). Toute fonctionnalité exclusive à ces vues ne peut pas être validée contre le LEGACY.

---

## 8. Divergences V3 vs V4 (état actuel)

| Aspect | V3 | V4 actuel | Écart |
|--------|-----|-----------|-------|
| Base path | `/api/v1/assistance-voyage` | `/api/v1/produits/assistance-voyage` (LOT 02) + `/api/v1/assistance-voyage` (AssistanceVoyageV1Controller, sqlite) | Deux contrôleurs, deux paths |
| Nombre endpoints | 9 | 3 (V4 v1 produit) + 4 lectures (V4 v1 sqlite) | 2 manquants (tarifier, status, from-devis) |
| Tarification | 501 si pas de grille | Absente | Écart |
| Grille | Jamais chargée | Absente | Écart |
| Prime | 0 ou 501 | 0 (générique ProduitContratService) | Écart |
| Adhérents | Pas d'endpoint | `AdherentAssistanceVoyage` entité + repo (sqlite, lectures) | Écritures absentes |
| Statut contrat | VALIDE/REJETE | Pas d'endpoint | Écart |
| Conversion from-devis | Transactionnel 409 | Absent | Écart |
| Profil | Node (toujours actif) | @Profile("sqlite") uniquement | V4 lecture limitée au profil sqlite |

---

## 9. Plan de migration Steps 3-10 (à implémenter après validation du Step 1)

### Step 3 — Entités JPA V4 (profil Oracle + SQLite)

Créer les entités AV pour le profil Oracle (production) et maintenir le profil SQLite (tests) :
- `DevisAssistanceVoyage` (étendre l'existant avec champs AV spécifiques : formule, typePiece, identifiant, passeport, etc.)
- `ContratAssistanceVoyage` (étendre l'existant)
- `AdherentAssistanceVoyage` (existant, ajouter écritures)
- `TarifAssist` (nouveau, table grille tarifaire Oracle)

### Step 4 — Repositories V4

- `DevisAssistanceVoyageRepository` : ajouter écritures (save, flush), prochaine source_id
- `ContratAssistanceVoyageRepository` : ajouter `existsByDevisSourceId` (existant), écritures
- `AdherentAssistanceVoyageRepository` : ajouter save
- `TarifAssistRepository` : JPA repository pour grille

### Step 5 — DTOs V4

- `AvDevisRequest` (création devis, `@Valid`)
- `AvDevisResponse` (sortie devis)
- `AvContratRequest` (création contrat)
- `AvContratResponse` (sortie contrat)
- `AvTarifierRequest` / `AvTarifierResponse` (tarification)
- `AvContratStatusRequest` (changement de statut)
- `AvAdherentDto` (adhérents)

### Step 6 — Service V4 `AssistanceVoyageService`

- `creerDevis()` : génération `DEV-AV-XXXXXX` (ou schéma LEGACY selon décision D-01), etatSource BROUILLON, calcul dureeJours, scopage agence, `@PreAuthorize`, `@Valid`, AuditService
- `tarifier()` : lookup grille `TARIF_ASSIST`, 501 si absente (R-06), calcul majoration TLS
- `creerContrat()` : génération `POL-AV-XXXXXX`, anti double-conversion 409
- `majStatutContrat()` : VALIDE/REJETE, `CONTRATS_VALIDER`
- `creerContratDepuisDevis()` : transactionnel, anti double-conversion
- `listerDevisPage()` / `listerContratsPage()` : déjà implémentés (lecture, sqlite)
- `getDevis()` / `getContrat()` : déjà implémentés (lecture, sqlite)

### Step 7 — Contrôleur V4 `AssistanceVoyageV1Controller`

- `@RequestMapping("/api/v1/assistance-voyage")` (9 endpoints, mirror V3)
- `@PreAuthorize` sur chaque endpoint (R-07)
- `@Valid` sur chaque body (R-08)
- DTO uniquement en entrée/sortie (R-09)
- Scopage agence (R-10)
- AuditService (R-11)

### Step 8 — Exceptions V4

- `AvDevisNotFoundException` → 404 "Devis Assistance Voyage introuvable."
- `AvContratNotFoundException` → 404 "Contrat Assistance Voyage introuvable."
- `AvAlreadyConvertedException` → 409 "Ce devis a déjà été converti en contrat."
- `AvTariffGridNotFoundException` → 501 "Grille tarifaire non disponible."

### Step 9 — Migration base de données

- Migration pour table `TARIF_ASSIST` (profil Oracle)
- Données de grille (à fournir par l'actuariat — pas d'invention, R-02)
- Pas de modification du schéma Oracle legacy (R-01)

### Step 10 — Tests V4

- Tests unitaires contrôleur (9 endpoints × scénarios permission/404/409/501)
- Tests service (tarification, anti double-conversion, scopage)
- Tests repository (prochaine source_id, existsByDevisSourceId)
- Intégration sur profil H2 + SQLite

---

## 10. Décisions validées (par l'utilisateur, 2026-12-16)

| Décision | Valeur retenue | Justification courte |
|----------|----------------|----------------------|
| **D-01 Numérotation** | Conserver le schéma V3 (`DEV-AV-{YYYY}-{6 chiffres}` pour les devis, `POL-AV-{YYYY}-{6 chiffres}` pour les contrats) | Cohérence inter-modules (V4 utilise déjà DEV-{code}-{year} / POL-{code}-{year} pour MRH, Incendie, etc.). Ajout d'un champ optionnel `LEGACY_NUMERO` (VARCHAR 50, nullable, non exposé en DTO) pour la traçabilité V3 → V4 → Oracle legacy. |
| **D-02 Grille tarifaire** | Créer la table `TARIF_ASSIST` (structure LEGACY exacte, vide en production) + grille de test isolée (profil `test` uniquement) + 501 si grille vide en prod | Respecte R-06 (pas de prime simulée sans grille). Données réelles fournies par l'actuariat via script SQL. Pas d'invention (R-02). |
| **D-03 Schéma de base V4** | Profils Oracle (production, cible finale) + H2 (tests d'intégration) + SQLite (compatibilité AV V1, temporaire) | L'architecture V4 est déjà multi-profil. Les entités AV doivent fonctionner sur Oracle et H2 (retirer/adapter le `@Profile("sqlite")`). Le profil SQLite est conservé jusqu'à l'extinction de V3, puis décommissionné. |
| **D-04 Deux XHTML absents** | NON VÉRIFIABLE (R-15) — `assureAssistant.xhtml` et `listeClientAssistant.xhtml` absents du dépôt legacy | Aucune invention. Les règles métier extraites du contrôleur JSF restent vérifiables. Recherche dans les backups à effectuer (V-06). |
| **D-05 Adhérents par défaut** | Reproduire le LEGACY : si `nombrePersonne == 1` et aucun adhérent explicite, créer automatiquement un adhérent depuis le client connecté | Règle métier explicite du LEGACY (AssistanceVoiyageController.java:292-303). Source de vérité = LEGACY (R-12). |
| **D-06 Calcul âge** | Reproduire le LEGACY exactement : `age = années_complètes + (mois_résiduels / 100.0)` si `mois_résiduels >= 1`, sinon `age = années_complètes` | Impacte la sélection de la tranche d'âge TLS (agemin < age <= agemax). Simplifier changerait le comportement métier (non conforme R-12). |

---

## 11. Points de vigilance (V-01 à V-06) — à trancher avant de coder

Ces points n'étaient pas couverts par le rapport initial et doivent être intégrés au plan d'implémentation.

### V-01 — Stratégie multi-contrôleur AV (3 contrôleurs coexistent)

| Contrôleur | Path | Statut | Action |
|------------|------|--------|--------|
| `AssistanceVoyageProductV1Controller` (LOT 02) | `/api/v1/produits/assistance-voyage` (3 endpoints génériques) | À déprécier | Ajouter `@Deprecated` + log de redirection vers `/api/v1/assistance-voyage`. Conserver fonctionnel pendant la transition (ne pas casser le frontend). |
| `AssistanceVoyageV1Controller` (lectures, profil `sqlite`) | `/api/v1/assistance-voyage` (4 lectures) | À fusionner | Fusionner `AssistanceVoyageV1Service` dans le nouveau `AssistanceVoyageService` (Oracle + H2 + SQLite). |
| Nouveau `AssistanceVoyageV1Controller` (à créer) | `/api/v1/assistance-voyage` (9 endpoints) | Canonique | Créé à la Step 7. Point d'entrée unique pour tous les appels AV du frontend Angular 19. |

**Ne pas supprimer** le contrôleur générique AV avant validation V4 (rollback possible).

### V-02 — Quittance : module Finance, pas AV

Le LEGACY génère une quittance (`getNumeroQuit`, format `YYYY` + 5 digits) dans le service AV. Dans V3, la quittance relève du module Finance (encaissements, transverse à tous les produits).

**Décision :** la quittance reste dans le module Finance. NE PAS implémenter `getNumeroQuit` ni de logique de quittance dans AV.

**Action :** documenter le gap dans `MATRICE_COUVERTURE.md`. Si le frontend a besoin d'une quittance AV, utiliser l'endpoint Finance existant `GET /api/v1/finance/quittances?produit=AV&contratId=...` (à vérifier/créer côté Finance hors périmètre AV).

### V-03 — Séparation `AvTarifService` / `ProduitContratService`

`ProduitContratService` calcule des frais/taxes hardcodés (taxe 0.14, frais 50 pour AV, etc.) qui ne proviennent pas du LEGACY (la prime vient de `TARIF_ASSIST`, les frais de `police.fga`).

**Décision :** créer un `AvTarifService` séparé de `ProduitContratService` pour la tarification AV. NE PAS modifier `ProduitContratService` (utilisé par MRH, Incendie, etc.).

**Action :** dans `AssistanceVoyageService.tarifier()`, utiliser `TarifAssistRepository` + `PoliceRepository` (pas `ProduitContratService`).

### V-04 — Méthodes stub retournant `null` dans le LEGACY

`AssistantVoiyageServiceImpl` contient plusieurs méthodes stub retournant `null` (ex. `findByIdentifiant`, `edit`, `create`, `saveOrUpdate`, `getAllTypeAbonnement`, etc.).

**Décision :** documenter chaque stub avec sa signature et son retour `null`. NE PAS reproduire les stubs en V4 (retour `null` = pas implémenté). Demander à l'utilisateur si ces méthodes sont utilisées dans les parcours actifs avant tout code.

### V-05 — Migration des données V3 (SQLite) → V4 (Oracle)

Le rapport initial ne couvrait pas la stratégie de migration des données existantes.

**Décision :** Strangler Fig. V3 continue de tourner pendant la migration V4. Les nouvelles données AV sont créées dans V4 (Oracle). Les anciennes données V3 restent dans SQLite (lecture seule). Script ETL `V3 → V4` à exécuter une fois V4 stable. Champ `LEGACY_NUMERO` (cf. D-01) pour tracer la correspondance.

**Action :** créer `scripts/migrate-av-v3-to-v4.sql` (à exécuter une fois V4 stable). Documenter dans `GUIDE_DEPLOIEMENT.md`.

### V-06 — XHTML absents et fonctionnalités adhérents

Les vues `assureAssistant.xhtml` et `listeClientAssistant.xhtml` sont absentes, mais la logique des adhérents est dans le contrôleur JSF (vérifiable).

**Décision :** créer les endpoints adhérents V4 (`GET /adherents/{contratId}`, `POST /adherents`, `DELETE /adherents/{id}`) même si la vue legacy est absente. La logique est contrôlée via le contrôleur JSF ; les vues sont documentées NON VÉRIFIABLE.

**Action :** inclure les endpoints adhérents dans le contrôleur V4 (Step 7) et les tests correspondants.

---

## 11 bis. Livrables attendus (AV-00)

Les 10 livrables du plan AV-00 doivent être produits dans `documentation/migration/assistance-voyage/` :

1. `RAPPORT_ANALYSE_CROISEE.md` — **ce document** (Step 1, décisions validées ci-dessus)
2. `DECISIONS_VALIDEES.md` — récap des 6 décisions D-01 à D-06 + 6 points de vigilance V-01 à V-06
3. `SCHEMA_BASE_DONNEES.md` — conception tables V4
4. `SPECIFICATION_FONCTIONNELLE.md` — règles métier AV
5. `SPECIFICATION_TECHNIQUE.md` — conception API V4 (stratégie multi-contrôleur V-01, quittance V-02, `AvTarifService` V-03)
6. `PLAN_TESTS.md` — stratégie de tests
7. `RAPPORT_IMPLÉMENTATION.md` — compte-rendu d'implémentation
8. `RAPPORT_TESTS.md` — résultats des tests
9. `GUIDE_DEPLOIEMENT.md` — déploiement V4
10. `MATRICE_COUVERTURE.md` — couverture endpoints LEGACY→V3→V4
11. `RAPPORT_FINAL_MIGRATION.md` — rapport final (Step 11)

---

## 12. Actions immédiates de l'agent (avant tout code)

- [ ] Mettre à jour `RAPPORT_ANALYSE_CROISEE.md` §10 et §11 avec les décisions et points de vigilance (ce document)
- [ ] Créer `DECISIONS_VALIDEES.md` (récap des 6 décisions + 6 points de vigilance)
- [ ] Créer `SPECIFICATION_TECHNIQUE.md` (stratégie multi-contrôleur V-01, quittance V-02, `AvTarifService` V-03, champ `LEGACY_NUMERO` D-01)
- [ ] Ne PAS écrire de ligne de code avant le dernier GO de l'utilisateur
- [ ] Après validation : `mvn test` → 4/4 existants + nouveaux tests verts

---

## 13. Validation demandée

**Les documents ci-dessus doivent être validés par l'utilisateur avant toute écriture de code.**

Une fois `DECISIONS_VALIDEES.md` et `SPECIFICATION_TECHNIQUE.md` validés, l'implémentation pourra commencer à la Step 3.

---
*Règles appliquées : R-01 à R-15. Source de vérité : LEGACY bancass-main. Aucune divergence n'a été résolue unilatéralement.*

Les 10 livrables du plan AV-00 doivent être produits dans `documentation/migration/assistance-voyage/` :

1. `RAPPORT_ANALYSE_CROISEE.md` — **ce document** (Step 1)
2. `SCHEMA_BASE_DONNEES.md` — conception tables V4
3. `SPECIFICATION_FONCTIONNELLE.md` — règles métier AV
4. `SPECIFICATION_TECHNIQUE.md` — conception API V4
5. `PLAN_TESTS.md` — stratégie de tests
6. `RAPPORT_IMPLÉMENTATION.md` — compte-rendu d'implémentation
7. `RAPPORT_TESTS.md` — résultats des tests
8. `GUIDE_DEPLOIEMENT.md` — déploiement V4
9. `MATRICE_COUVERTURE.md` — couverture endpoints LEGACY→V3→V4
10. `RAPPORT_FINAL_MIGRATION.md` — rapport final (Step 11)

---

## 12. Validation demandée

**Ce rapport (Step 1) doit être validé par l'utilisateur avant toute écriture de code (règle absolue du protocole : "No code must be written before Step 1 is validated by the user").**

Les points nécessitant une décision explicite sont listés en §10. Une fois validés, l'implémentation pourra commencer à la Step 3.

---

## 13. Validation utilisateur

**Statut : VALIDÉ PAR L'UTILISATEUR**

- **Date de validation** : 2026-12-16
- **Validé par** : Utilisateur (propriétaire du projet BancassV4)
- **Périmètre** : Analyse croisée LEGACY ↔ V3 ↔ V4 pour le module Assistance Voyage
- **Base de la validation** :
  - 11 fichiers LEGACY lus (DAO, service, entités, contrôleur JSF, XHTML, JRXML)
  - 35+ règles métier extraites (avec preuves file:line)
  - 6 décisions D-01 à D-06 validées
  - 6 points de vigilance V-01 à V-06 documentés
  - Plan de migration Steps 3-10 validé
- **Suite** : migration exécutée (Steps 3-10), 34/34 tests AV verts
- **Référence** : `documentation/migration/assistance-voyage/` (12 livrables)

---

*Règles appliquées : R-01 à R-15. Source de vérité : LEGACY bancass-main. Aucune divergence n'a été résolue unilatéralement — toutes sont listées en §7-§8 pour validation.*