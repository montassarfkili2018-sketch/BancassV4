# DRAFT MAIL → DBA : Recette Oracle BANCASS_RECETTE (Legacy-First V4)

> **STATUT : Brouillon PRÊT À ENVOYER — à personnaliser (nom du DBA, instance, date de fenêtre) par Montassar.**
>
> Généré 2026-12-17 par l'agent. **Ce mail est le seul point de contact du DBA avec le
> projet ; aucune instruction d'exécution ne doit être dérivée d'autre part.**
> Ne JAMAIS écrire dans la prod (pas d'UPDATE/DELETE/DDL sur le schéma legacy).
> Ce que le DBA fait : créer un schéma de recette + exporter le MÉTADATA de la prod
> legacy + répondre aux 2 SQL de tarification. Rien d'autre.

---

## Objet

**Bancassurance V4 — Recette Oracle : création du schéma BANCASS_RECETTE +
export métadata + 2 requêtes TAUXGAR_MRH**

## Corps du mail (copier-coller)

Bonjour [NOM DBA],

Dans le cadre de la migration du système bancassurance legacy (J2EE/Oracle) vers
BancassV4 (Spring Boot), nous avons besoin d'une **recette de métadata** du schéma
Oracle de production, afin de valider notre schéma de test H2 (MODE=Oracle) **avant**
tout développement. La base Oracle est confidentielle : tout travail se fait sur une
**copie de métadata**, jamais avec écriture dans la production.

### 1. Créer le schéma de recette (métadata uniquement)

```sql
-- côté prod (owner)
CREATE USER BANCASS_RECETTE IDENTIFIED BY <mot_de_passe>
DEFAULT TABLESPACE USERS;
GRANT CREATE SESSION TO BANCASS_RECETTE;

-- Export MÉTADATA_ONLY du schéma legacy (aucune donnée)
expdp <owner_legacy>/<pwd> DIRECTORY=<data_pump_dir> \
     SCHEMAS=<owner_legacy> SCHEMA_ONLY=METADATA_ONLY \
     DUMPFILE=recette_legacy_meta.dmp FILEDECOMPRESS=yes

-- Import dans le nouveau schéma (remap)
impdp BANCASS_RECETTE/<pwd> DIRECTORY=<data_pump_dir> \
     DUMPFILE=recette_legacy_meta.dmp \
     REMAP_SCHEMA=<owner_legacy>:BANCASS_RECETTE;

-- Vérification (~72 tables attendues côté legacy)
SELECT COUNT(*) FROM BANCASS_RECETTE.all_tables
WHERE owner = 'BANCASS_RECETTE';
```

Le schéma legacy contient ~72 tables (dont PROPOSITION, ADHESION, ASSURE/ADHERENT,
DETAIL_MRH, GARANTIE_MRH, TAUXGAR_MRH, TARIF_MRH, TARIF_ASSIST, CLIENT, UTILISATEURS,
POLICE, PACK…). Le compte exact sortira de la vérification ci-dessus ; **merci de
nous communiquer ce nombre**.

### 2. Inventaire read-only (script fourni, SELECT uniquement)

Exécuter dans SQL*Plus, connecté à **BANCASS_RECETTE** :
`database/oracle/002_readonly_source_inventory.sql` — il liste :
1. toutes les tables du schéma (liste à renvoyer),
2. colonnes (type, longueur, nullable) d'un jeu de 14 tables cibles
   (CLIENT, ADHESION, ADHERENT, POLICE, QUITTANCE, CONVENTION, PROPOSITION,
   UTILISATEURS, PROFIL, AGENCE, SOCIETE, PRODUIT, PRODCONV, AMORTISSEMENT),
3. contraintes de ces tables.

Aucun DDL/DML : le script est strictement SELECT.

> Note : `001_external_connectors.sql` (DDL) et `003_target_reconciliation.sql`
> concernent le schéma cible V4 et ne sont **pas** exécutés dans cette recette.

### 3. Deux requêtes de tarification MRH (à renvoyer, en SELECT, avec résultats)

```sql
-- SQL 1 — format des flags PACK1..PACK5 (décision D-07 : aucune valeur ne doit
-- être gélée/inventée côté code tant que ce résultat n'est pas reçu)
SELECT DISTINCT pack1, pack2, pack3, pack4, pack5
FROM BANCASS_RECETTE.TAUXGAR_MRH;

-- SQL 2 — répartition PAC vs SÉRIE (décision D-06)
SELECT pack_code, COUNT(*) FROM BANCASS_RECETTE.TAUXGAR_MRH
GROUP BY pack_code ORDER BY 1;
```

**⚠️ Point à trancher avec vous : la colonne `pack_code` n'existe PAS dans le
modèle JPA legacy que nous avons audité** (table `TAUXGAR_MRH` : PK `CODE_GAR`
VARCHAR, champs `LIB_GAR`, `TYPE_GAR`, `PACK1..5`, `TAUXGARPAC1..5`). Si la
production porte réellement une colonne `pack_code`, c'est une divergence à
nous signaler ; sinon, pourriez-vous exécuter la variante :

```sql
SELECT TYPE_GAR, COUNT(*) FROM BANCASS_RECETTE.TAUXGAR_MRH
GROUP BY TYPE_GAR ORDER BY 1;
-- et/ou variante sur CODE_GAR si c'est le bon axe de regroupement
```

Le résultat des deux variantes possibles (TYPE_GAR et CODE_GAR) serait le bienvenu,
nous trancherons avec l'actuariat.

**Vérifications complémentaires du schéma legacy (à confirmer par le DBA, SELECT uniquement) :**

| # | Objet à confirmer | Requête de vérification |
|---|-------------------|------------------------|
| 4 | Existence de la table `ADR_RISQUE` | `SELECT COUNT(*) FROM BANCASS_RECETTE.ADR_RISQUE` |
| 6 | Colonne `TYPE_ABONNEMENT` sur les tables AV/AVJ | `SELECT column_name FROM all_tab_columns WHERE owner='BANCASS_RECETTE' AND table_name IN ('DETAIL_AVJ','GARANTIE_AVJ','DETAILS_EV_GARANTIE_AVJ') AND column_name = 'TYPE_ABONNEMENT'` |

### 4. Ce que nous attendons de vous (livrables)

| # | Livrable | Format |
|---|----------|--------|
| 1 | Nombre de tables du schéma legacy + liste des 72 (ou nombre réel) | SQL*Plus log |
| 2 | Sortie de `002_readonly_source_inventory.sql` (colonnes + contraintes) | SQL*Plus log |
| 3 | Résultat SQL 1 (flags PACK) | résultat de requête |
| 4 | Résultat SQL 2 (PAC vs SÉRIE) + clarification colonne `pack_code` | résultat de requête |
| 5 | Confirmation que `BANCASS_RECETTE` est en lecture seule pour nous (pas de GRANT DML) | mail |

### 5. Cadre & sécurité

- **Aucune écriture** dans le schéma de production : pas d'UPDATE/DELETE,
  pas de DDL sur `<owner_legacy>`.
- Le schéma `BANCASS_RECETTE` n'a besoin que du droit `CREATE SESSION` ;
  aucun GRANT sur les tables legacy (la recette est une COPIE de métadata,
  pas un pointage en direct sur la prod).
- Les dumps et logs sont **confidentiels** : retour par canal sécurisé
  uniquement, pas par mail en clair les résultats de la SQL 1/2 s'ils
  contiennent des taux commerciaux — à votre appréciation.
- Fenêtre proposée : [DATE] — la recette est statique (métadata), aucun
  impact service.

Merci.
Montassar

---

## Suivi interne (ne pas envoyer)

- À réception des 5 livrables :
  1. comparer le nombre/la liste des tables avec `schema-legacy-h2.sql`
     (24 tables MRH+AV pour l'instant, périmètre du schéma H2) et le
     `MAPPING_MRH_DEVIS_PROPOSITION.md` ;
  2. verrouiller D-06/D-07 avec les résultats SQL 1 & 2 ;
  3. lever le STOP dans `BLOCKED_UNTIL_DBA_SCRIPT.md` et lancer
     `PROMPT_REFACTOR_MRH_LEGACY_FIRST.md` (tag prévu `v4.2.0-mrh-legacy-first`).
- Si le DBA signale l'existence de `pack_code` en prod : réviser
  `TauxgarMrh` (modèle JPA) avant le refactor MRH.
