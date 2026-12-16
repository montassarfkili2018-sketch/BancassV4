-- ============================================================================
-- Migration V014 : Ajout du champ LEGACY_NUMERO sur DEVIS et CONTRATS AV
-- Décision D-01 : conservation du numéro legacy (V3 DEV-AV/POL-AV) pour traçabilité
-- ============================================================================

-- DEVIS_ASSISTANCE_VOYAGE : legacy_numero pour numéro V3 (DEV-AV-{YYYY}-{6chiffres})
ALTER TABLE DEVIS_ASSISTANCE_VOYAGE ADD (legacy_numero VARCHAR2(50));

-- CONTRATS_ASSISTANCE_VOYAGE : legacy_numero pour numéro V3 (POL-AV-{YYYY}-{6chiffres})
ALTER TABLE CONTRATS_ASSISTANCE_VOYAGE ADD (legacy_numero VARCHAR2(50));

-- Note : Les colonnes legacy_numero existaient déjà dans schema-oracle-h2.sql
-- Cette migration les ajoute explicitement pour traçabilité Flyway
-- et pour les environnements qui n'auraient pas appliqué le schéma complet.