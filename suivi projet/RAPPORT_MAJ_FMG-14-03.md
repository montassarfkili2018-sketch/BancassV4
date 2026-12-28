# RAPPORT_MAJ_FMG-14-03 — Mission FMG-14-03 : réévaluation et sélection d'un nouveau candidat frontend

## A. État

La mission FMG-14-03 a été exécutée du 27 au 28 décembre 2026. Objectif : réévaluer et sélectionner un nouveau candidat frontend capable de migrer depuis le système legacy JSF/PrimeFaces (bancass-main) vers Angular 19 / Spring Boot 3.4.2 / Java 21 (BancassV4), sans modification backend ni base de données (contrainte READ-ONLY).

**Conclusion** : aucun lot ne satisfait aux critères de migration. Le verdict final est `AUCUN LOT PRÊT POUR MIGRATION FRONTEND`.

## B. Inventaire

- **76 fichiers XHTML** (10 racine + 66 secondaire/section) sous legacy JSF/PrimeFaces
- **67 écrans fonctionnels** E-001..E-067
- **199 gabarits Jasper** (100 `.jasper` / 99 `.jrxml`)
- **145 fichiers Java** backend (32 contrôleurs, 1 entity `DocumentPiece`, 1 repository avec 4 queries)
- **33 classes de test** backend (16 v1 controller integration + 16 root controller unit + 1 sécurité)

**Candidats examinés** :
- E-048 (Bordereaux consultation) — seul partiellement présent (composant Angular 862 lignes, état "MIGRÉ NON TESTÉ")
- Lot A (Administration/Paramétrage) — bloqué par FMG-13
- TLS — bloqué par FMG-14-02
- Autres lots (Prélèvements, Pack Annulation, Avenants, E-061/E-062) — exclus par dépendances ou absence de valeur métier

## C. Candidats examinés

| Candidat | État | Score pondéré | Conditions éliminatoires | Verdict |
|----------|------|---------------|------------------------|---------|
| E-048 (Bordereaux consultation) | Composant Angular existant mais endpoints `/api/v1/bordereaux/*` absents, R4 active | 31/100 | R4 (PDF par période), D-11 (contradiction) | Non prêt |
| Lot A | Bloqué FMG-13 | 0/100 | FMG-13 (périmètre Administration) | Non prêt |
| TLS | Bloqué FMG-14-02 | 0/100 | FMG-14-02 (TLS) | Non prêt |

## D. Résultats backend

- **Contrôleur Document** (`/api/documents`) : 3 endpoints réels — GET lister (garde CONSULTATION_CONTRATS), POST déposerPiece (garde DOCUMENTS_UPLOAD), PATCH validerPiece (garde DOCUMENTS_VALIDATE).
- **Contrôleur V1** (`/api/v1/documents`) : délégation au bean DocumentController, mêmes 3 mappings, POST renomme `fichierDataUrl` → `contenuBase64`.
- **Zéro référence "bordereau"** dans les 145 fichiers Java backend.
- **Endpoints attendus par le composant** (`/api/v1/bordereaux/imprimer`, `/api/v1/bordereaux/referentiels`, `/api/v1/bordereaux/produits`) n'existent pas.
- **Entité DocumentPiece** : 11 champs, table DOCUMENTS, repository avec `findByAgenceIdOrderByIdDesc`, `findByContratIdOrderByIdDesc`, `countByStatut`, `@Query searchScoped`.
- **Gardes de sécurité** : CONSULTATION_CONTRATS, DOCUMENTS_UPLOAD, DOCUMENTS_VALIDATE présentes, gap D-11 sur ReferentielV1Controller (5 endpoints sans @PreAuthorize).
- **Réserve R4** : génération PDF par période société + dates indisponible.

## E. Résultats métier

- E-048 seul candidat partiellement présent : composant `bordereaux.component.ts` (862 lignes, 2 tabs BNA/Prod, filtres société/période, bouton Imprimer).
- Mais les appels HTTP réels (`/api/v1/bordereaux/*`) échouent systématiquement.
- Aucun test spécifique bordereaux (frontend ou backend).
- État composant : "MIGRÉ NON TESTÉ".
- Filtrage société/période fonctionne côté affichage mais pas via endpoint dédié.

## F. Résultats Oracle / H2 / JPA

- Entité `DocumentPiece` (`@Entity`, `@Table(name="DOCUMENTS")`) : 11 champs (id, contratId, typePiece, nomFichier, mimeType, tailleOctets, statutValidation, contenuBase64, commentaire, agenceId, uploadParUserId).
- Incohérence mineure : `typeDocument VARCHAR2(50)` dans CREATE TABLE vs `typePiece` dans l'entité.
- Repository `DocumentPieceRepository` avec 4 queries personnalisées (3 finders + searchScoped).
- Aucun écart bloquant Oracle-H2 identifié pour le périmètre documents ; les écarts D-12 (COD_SOCIET VARCHAR2 vs NUMBER) et D-13 (7 écarts schéma) sont présents mais hors périmètre E-048.
- Table `DOCUMENTS` existante, pas de table spécifique bordereaux.

## G. Sécurité et tests

- **Permissions effectives** : CONSULTATION_CONTRATS, DOCUMENTS_UPLOAD, DOCUMENTS_VALIDATE.
- **Garde d'accès par agence** : implémentée dans `DocumentController` (`AccessDeniedException` hors agence).
- **Contradiction D-11** :
  - Sécurité FMG-13-R1 : 5 endpoints sans `@PreAuthorize` sur `ReferentielV1Controller` (professions, types-rue, localites, polices, référentiels).
  - Règle métier FMG-14-01 : arbitrage sur l'annulation de Pack (décision antérieure).
  - Même numéro D-11 utilisé dans deux registres distincts, créant confusion.
- **Gap B-11** : 5 endpoints ReferentielV1Controller sans `@PreAuthorize` (non résolu).
- **Test counters** préservés : 273/273, 101/101, 169/169, 87/87, 266/266, 162/162 non modifiés.

## H. Comparaison chiffrée

| Critère | Poids | E-048 | Justification |
|---------|-------|-------|---------------|
| Backend / endpoints | 25 % | 1/5 | `/api/v1/bordereaux/*` absents, seul `GET /api/documents` (générique) |
| BDD / JPA / Oracle-H2 | 20 % | 2/5 | DocumentPiece existante, pas d'entité bordereaux, `typeDocument` vs `typePiece` |
| Règles métier | 20 % | 1/5 | R4 active, D-11 contradiction, pas de règle période |
| Maturité Angular | 15 % | 2/5 | Composant existant mais non testé, état MIGRÉ NON TESTÉ |
| Sécurité | 10 % | 2/5 | Gardes présentes, gap D-11 non résolu |
| Tests / recette | 10 % | 1/5 | 0 test spécifique, 33 tests backend sans "bordereau" |
| **Score total** | **100 %** | **31/100** | Seuil minimum 40 (VALIDÉ SOUS RÉSERVES), 60 (VALIDÉ POUR PRÉPARATION) |

**Verdict applicable** : `AUCUN LOT PRÊT POUR MIGRATION FRONTEND` (tous les lots sous le seuil ou remplissent conditions éliminatoires).

## I. Candidat sélectionné

**Aucun candidat sélectionné** pour la migration frontend. La décision FMG-14-03 porte sur le verdict `AUCUN LOT PRÊT POUR MIGRATION FRONTEND`.

**Motivation** :
- Aucun lot ne satisfait au seuil minimum §14.1 (score ≥ 40 pour "VALIDÉ SOUS RÉSERVES", ≥ 60 pour "VALIDÉ POUR PRÉPARATION").
- E-048 (seul candidat partiellement présent) marque 31/100, conditions éliminatoires R4 et D-11 actives.
- `/api/v1/bordereaux/*` endpoints totalement absents du backend (zéro "bordereau" sur 145 fichiers Java).
- Génération PDF par période couverte par réserve R4.
- Aucun autre lot ne présente un scénario alternatif (Lot A bloqué FMG-13, TLS bloqué FMG-14-02).
- Consigne finale du spec FMG-14-03 : "Si aucun candidat ne satisfait les critères, déclarer clairement qu'aucun lot n'est prêt."

## J. Livrables

Les 12 livrables requis §15, tous créés et référencés correctement :

1. `FMG_14_03_01_INVENTAIRE_CANDIDATS_LEGACY.md` — Phase 0 TERMINÉE
2. `FMG_14_03_02_MATRICE_LEGACY_ANGULAR.md` — Phase 1 TERMINÉE
3. `FMG_14_03_03_AUDIT_BACKEND_ENDPOINTS.md` — Phase 2
4. `FMG_14_03_04_AUDIT_JASPER_DOCUMENTS.md` — Phase 3
5. `FMG_14_03_05_AUDIT_REGLES_METIER.md` — Phase 5
6. `FMG_14_03_06_AUDIT_ORACLE_H2_JPA.md` — Phase 6
7. `FMG_14_03_07_AUDIT_SECURITE_PERMISSIONS.md` — Phase 7
8. `FMG_14_03_08_MATRICE_TESTS_PREUVES.md` — Phase 8
9. `FMG_14_03_09_REGISTRE_RISQUES_DEPENDANCES.md` — Phase 9
10. `FMG_14_03_10_MATRICE_COMPARATIVE.md` — matrice comparative (créé)
11. `FMG_14_03_11_DECISION_PROCHAIN_LOT.md` — décision prochain lot (créé)
12. `FMG_14_03_12_JOURNAL_EXECUTION.md` — journal d'exécution (créé)

**Rapport de mise à jour** `RAPPORT_MAJ_FMG-14-03.md` — présent document.

## K. Verdict final

`AUCUN LOT PRÊT POUR MIGRATION FRONTEND`

Justification : la matrice comparative (§14.1) attribue à E-048 un score pondéré de 31/100, en-deçà du seuil minimum (40 pour "VALIDÉ SOUS RÉSERVES"). Les conditions éliminatoires §13.2 sont actives (R4 PDF par période, D-11 contradiction). Aucun autre lot ne remplit les critères §14.2. La consigne finale du spec FMG-14-03 confirme : "Si aucun candidat ne satisfait les critères, déclarer clairement qu'aucun lot n'est prêt."

**Aucune migration frontend ne doit être engagée** pour le présent lot. Tout futur travail sur la consultation de bordereaux devra partir d'une nouvelle analyse avec création des endpoints requis et résolution de la réserve R4, dans le cadre d'un mandat distinct.

## L. Respect du périmètre (§14.2)

- ✅ Endpoint backend stable (`GET /api/documents`, 3 endpoints réels DocumentController)
- ✅ Entité JPA DocumentPiece (11 champs, repository avec queries)
- ✅ Règles de sécurité et gardes documentées
- ❌ Endpoints `/api/v1/bordereaux/*` absent (imprimer, referentiels, produits)
- ❌ Génération PDF par période couverte par R4
- ❌ Modèle métier spécifique aux bordereaux absent
- Non rempli : périmètre minimal non atteint par E-048

## M. Prochaine étape

Conformément à la consigne finale du spec FMG-14-03 :
> "FMG-14-03 est une mission de sélection et de décision, pas une mission d'implémentation."

Aucune action de migration frontend ni de développement backend ne doit être engagé dans le cadre de cette mission. Si un jour le besoin de consultation de bordereaux avec génération PDF par période se pose, une nouvelle analyse devra être menée avec :
1. Création des endpoints `/api/v1/bordereaux/imprimer`, `/api/v1/bordereaux/referentiels`, `/api/v1/bordereaux/produits`
2. Résolution de la réserve R4 (PDF par période société + dates)
3. Clariﬁcation de la contradiction D-11 (sécurité FMG-13-R1 vs règle métier FMG-14-01)
4. Nouvel examen FMG-14-03 dans le cadre d'un mandat distinct.

**Fin de la mission FMG-14-03.** Aucune modification code, base de données ou test n'a été effectuée (contrainte READ-ONLY respectée).