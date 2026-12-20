-- ============================================================================
-- FIXTURE H2 — TARIF_MRH + TAUXGAR_MRH au DDL legacy (schema-legacy-h2.sql)
-- D-MRH-10 : réécriture en place de l'orphan pré-pivot (format SQLite avec
-- pack_code ETU/PNO/PAC/SEC/SEP/SER incompatible legacy — purge D-MRH-6).
--
-- ⚠️ Données SYNTHÉTIQUES de test — JAMAIS officielles (§3.3 du prompt
-- maître : ne jamais présenter ces valeurs comme des tarifs officiels).
-- La grille officielle MRH = 1 ligne TARIF_MRH + 85 valeurs TAUXGAR_MRH
-- (17 codes garantie × 5 packs), prérequis actuariel absent (BLOQUÉ PAR
-- RÈGLE MÉTIER MANQUANTE, MRH_ANALYSE_LEGACY.md §1.2 / D-MRH-3).
-- Ce fichier sert UNIQUEMENT à la couverture des tests (démontrer le
-- chemin 200/501 de MrhTarifService) — cf. MRH_TEST_REPORT.md.
--
-- Format legacy : PK CODE_GAR littérale (VARCHAR), flags PACK1..PACK5
-- (OUI/NON), taux TAUXGARPAC1..5 par code garantie. La table legacy
-- TARIF_MRH n'a PAS de colonne pack_code (preuve §2.2.1 du mapping).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1 ligne TARIF_MRH — paramètres forfaitaires de base (valeurs fixture)
-- ----------------------------------------------------------------------------
INSERT INTO TARIF_MRH (ID_TARIF_MRH, MAJOR_INHAB, PRIX_PIECE, PRM_ASSH, PRM_SCOLAIRE, RED_APPARTEMENT)
VALUES (TARIF_MRH.NEXTVAL, 0.10, 5.0, 25.0, 10.0, 0.05);

-- ----------------------------------------------------------------------------
-- 17 lignes TAUXGAR_MRH — un par code garantie legacy (MRH_ANALYSE_LEGACY §1.2)
-- Codes (ordre 1–17) : RCV(1) INC(2) VOL(3) DEG(4) BRG(5) DELE(6) CLIM(7)
-- OBJV(8) AIDE(9) ASSH(10) GEMP(11) RCG(12) JP(13) SV(14) AS(15) PSOL(16) OBJM(17)
-- Flags PACK1..PACK5 fixture : croissant (PACK1 = 8 garanties, PACK5 = 17)
-- Taux fixture : tauxGarPack(i, k) = i × k × 0.0001 (synthétique, jamais officiel)
-- ----------------------------------------------------------------------------
INSERT INTO TAUXGAR_MRH (CODE_GAR, LIB_GAR, TYPE_GAR, PACK1, PACK2, PACK3, PACK4, PACK5, TAUXGARPAC1, TAUXGARPAC2, TAUXGARPAC3, TAUXGARPAC4, TAUXGARPAC5) VALUES
('RCV',  'Responsabilité Civile Vie Privée', 'RESPONSABILITE', 'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0001, 0.0002, 0.0003, 0.0004, 0.0005),
('INC',  'Incendie',                         'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0002, 0.0004, 0.0006, 0.0008, 0.0010),
('VOL',  'Vol',                                'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0003, 0.0006, 0.0009, 0.0012, 0.0015),
('DEG',  'Dégât des eaux',                     'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0004, 0.0008, 0.0012, 0.0016, 0.0020),
('BRG',  'Bris de glace',                      'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0005, 0.0010, 0.0015, 0.0020, 0.0025),
('DELE', 'Dommages Électriques',               'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0006, 0.0012, 0.0018, 0.0024, 0.0030),
('CLIM', 'Événements Climatiques',             'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0007, 0.0014, 0.0021, 0.0028, 0.0035),
('OBJV', 'Objets de Valeur',                   'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'OUI', 0.0008, 0.0016, 0.0024, 0.0032, 0.0040),
('AIDE', 'Aide en cas de sinistre',            'DOMMAGES',       'OUI', 'OUI', 'OUI', 'OUI', 'NON', 0.0009, 0.0018, 0.0027, 0.0036, 0.0045),
('ASSH', 'Assistance Habitation',              'RESPONSABILITE', 'OUI', 'OUI', 'OUI', 'OUI', 'NON', 0.0010, 0.0020, 0.0030, 0.0040, 0.0050),
('GEMP', 'Garantie Emprunt',                   'RESPONSABILITE', 'OUI', 'OUI', 'OUI', 'NON', 'NON', 0.0011, 0.0022, 0.0033, 0.0044, 0.0055),
('RCG',  'Responsabilité Civile Globale',      'RESPONSABILITE', 'OUI', 'OUI', 'NON', 'NON', 'NON', 0.0012, 0.0024, 0.0036, 0.0048, 0.0060),
('JP',   'Protection Juridique',               'RESPONSABILITE', 'OUI', 'NON', 'NON', 'NON', 'NON', 0.0013, 0.0026, 0.0039, 0.0052, 0.0065),
('SV',   'Surveillance Vol',                   'DOMMAGES',       'NON', 'OUI', 'OUI', 'NON', 'NON', 0.0014, 0.0028, 0.0042, 0.0056, 0.0070),
('AS',   'Assurance Scolaire',                 'RESPONSABILITE', 'NON', 'OUI', 'NON', 'OUI', 'NON', 0.0015, 0.0030, 0.0045, 0.0060, 0.0075),
('PSOL', 'Protections Solaires',               'DOMMAGES',       'NON', 'NON', 'OUI', 'OUI', 'OUI', 0.0016, 0.0032, 0.0048, 0.0064, 0.0080),
('OBJM', 'Objets Multiples',                   'DOMMAGES',       'NON', 'NON', 'OUI', 'NON', 'OUI', 0.0017, 0.0034, 0.0051, 0.0068, 0.0085);

-- Fin de la fixture H2 (17 lignes TAUXGAR_MRH = 85 valeurs pack, jamais officielles).
