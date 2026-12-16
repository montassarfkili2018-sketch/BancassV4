-- ============================================================================
-- Migration V013 : Création de la table TARIF_ASSIST (tarification Assistance Voyage)
-- Profil Oracle / H2 — 10 colonnes fidèles au schéma LEGACY TarifAssist
-- ============================================================================

CREATE TABLE TARIF_ASSIST (
    id_assist NUMBER(19) PRIMARY KEY,
    commission NUMBER(19,2),
    id_duree NUMBER(19) NOT NULL,
    id_type_abonnement NUMBER(19) NOT NULL,
    police VARCHAR2(50),
    prime NUMBER(19,2) NOT NULL,
    agemax NUMBER(19),
    agemin NUMBER(19),
    majoration NUMBER(19,2),
    pack VARCHAR2(50)
);

-- Index pour performance recherche par durée + type abonnement
CREATE INDEX IDX_TARIF_ASSIST_DUREE_TYPE ON TARIF_ASSIST(ID_DUREE, ID_TYPE_ABONNEMENT);

-- Règle R-02 : AUCUNE DONNÉE n'est insérée ici.
-- La table est créée VIDE en production (profil oracle/h2).
-- Les données de test sont chargées UNIQUEMENT via src/test/resources/data/tarif-assist-test.sql
-- sur le profil 'test' (jamais en production).