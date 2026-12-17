-- ============================================================================
-- Données de test pour TARIF_MRH + TAUXGAR_MRH — profil 'test' UNIQUEMENT
-- Préfixé TEST_ pour éviter toute confusion avec les données de production
-- ============================================================================

-- TARIF_MRH : 6 variantes (structure uniquement, valeurs TEST non-officielles)
-- ETU = Étudiant, PNO = Propriétaire Non Occupant, PAC = Pack,
-- SEC = Sécurité, SEP = Sécurité+, SER = Sérénité

INSERT INTO TARIF_MRH (
    id_tarif_mrh, pack_code, libelle,
    option_incendie, option_vol, option_degat_eau, option_bris_glace, option_assistance,
    prix_piece, major_inhab, prm_assh, prm_scolaire, red_appartement,
    coef_non_occupant, coef_etudiant,
    valeur_batie_min, valeur_batie_max, valeur_biens_min, valeur_biens_max,
    surface_min, surface_max, duree_min_mois, duree_max_mois,
    actif, created_at, updated_at
) VALUES
(1, 'ETU', 'MRH — Étudiant', 1, 0, 1, 0, 1,
 0.001, 0.002, 15.000, 10.000, 10.000,
 1.0, 0.8,
 50000, 200000, 10000, 50000,
 20, 100, 12, 36, 1,
 datetime('now'), datetime('now')),

(2, 'PNO', 'MRH — Propriétaire Non Occupant', 1, 1, 1, 0, 0,
 0.001, 0.002, 20.000, 0.000, 0.000,
 1.2, 1.0,
 100000, 500000, 20000, 100000,
 50, 300, 12, 36, 1,
 datetime('now'), datetime('now')),

(3, 'PAC', 'MRH — Pack', 1, 1, 1, 1, 0,
 0.001, 0.002, 0.000, 0.000, 15.000,
 1.0, 1.0,
 80000, 300000, 15000, 80000,
 30, 200, 12, 36, 1,
 datetime('now'), datetime('now')),

(4, 'SEC', 'MRH — Sécurité', 1, 1, 1, 1, 1,
 0.001, 0.002, 0.000, 0.000, 20.000,
 1.0, 1.0,
 100000, 400000, 20000, 100000,
 40, 250, 12, 36, 1,
 datetime('now'), datetime('now')),

(5, 'SEP', 'MRH — Sécurité+', 1, 1, 1, 1, 1,
 0.001, 0.002, 0.000, 0.000, 25.000,
 1.0, 1.0,
 150000, 600000, 30000, 150000,
 60, 350, 12, 36, 1,
 datetime('now'), datetime('now')),

(6, 'SER', 'MRH — Sérénité', 1, 1, 1, 1, 1,
 0.001, 0.002, 0.000, 0.000, 30.000,
 1.0, 1.0,
 200000, 800000, 50000, 200000,
 80, 500, 12, 36, 1,
 datetime('now'), datetime('now'));

-- TAUXGAR_MRH : 17 garanties × 6 packs = 102 lignes (valeurs TEST à 0.001)
-- Mapping codes garantie (legacy Java TauxgarMrh) :
-- 1=RC, 2=INCENDIE, 3=VOL, 4=DEG_ELEC, 5=BRIS_GLACE, 6=DOM_ELEC,
-- 7=EVEN_CLIM, 8=OBJ_VAL, 9=AIDE, 10=ASS_H, 11=GEMP, 12=RCG,
-- 13=JP, 14=SV, 15=AS, 16=PANSOL, 17=OBJ_M

-- ETU : 5 garanties actives (RC, Incendie, DegElec, Aide, AssH)
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('ETU', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('ETU', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('ETU', 3, 'VOL', 0.0, 3, 0, datetime('now'), datetime('now')),
('ETU', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('ETU', 5, 'BRIS_GLACE', 0.0, 5, 0, datetime('now'), datetime('now')),
('ETU', 6, 'DOM_ELEC', 0.0, 6, 0, datetime('now'), datetime('now')),
('ETU', 7, 'EVEN_CLIM', 0.0, 7, 0, datetime('now'), datetime('now')),
('ETU', 8, 'OBJ_VAL', 0.0, 8, 0, datetime('now'), datetime('now')),
('ETU', 9, 'AIDE', 0.001, 9, 1, datetime('now'), datetime('now')),
('ETU', 10, 'ASS_H', 0.001, 10, 1, datetime('now'), datetime('now')),
('ETU', 11, 'GEMP', 0.0, 11, 0, datetime('now'), datetime('now')),
('ETU', 12, 'RCG', 0.0, 12, 0, datetime('now'), datetime('now')),
('ETU', 13, 'JP', 0.0, 13, 0, datetime('now'), datetime('now')),
('ETU', 14, 'SV', 0.0, 14, 0, datetime('now'), datetime('now')),
('ETU', 15, 'AS', 0.0, 15, 0, datetime('now'), datetime('now')),
('ETU', 16, 'PANSOL', 0.0, 16, 0, datetime('now'), datetime('now')),
('ETU', 17, 'OBJ_M', 0.0, 17, 0, datetime('now'), datetime('now'));

-- PNO : 6 garanties actives (RC, Incendie, Vol, DegElec, DomElec, EvenClim)
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('PNO', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('PNO', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('PNO', 3, 'VOL', 0.001, 3, 1, datetime('now'), datetime('now')),
('PNO', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('PNO', 5, 'BRIS_GLACE', 0.0, 5, 0, datetime('now'), datetime('now')),
('PNO', 6, 'DOM_ELEC', 0.001, 6, 1, datetime('now'), datetime('now')),
('PNO', 7, 'EVEN_CLIM', 0.001, 7, 1, datetime('now'), datetime('now')),
('PNO', 8, 'OBJ_VAL', 0.0, 8, 0, datetime('now'), datetime('now')),
('PNO', 9, 'AIDE', 0.0, 9, 0, datetime('now'), datetime('now')),
('PNO', 10, 'ASS_H', 0.0, 10, 0, datetime('now'), datetime('now')),
('PNO', 11, 'GEMP', 0.0, 11, 0, datetime('now'), datetime('now')),
('PNO', 12, 'RCG', 0.0, 12, 0, datetime('now'), datetime('now')),
('PNO', 13, 'JP', 0.0, 13, 0, datetime('now'), datetime('now')),
('PNO', 14, 'SV', 0.0, 14, 0, datetime('now'), datetime('now')),
('PNO', 15, 'AS', 0.0, 15, 0, datetime('now'), datetime('now')),
('PNO', 16, 'PANSOL', 0.0, 16, 0, datetime('now'), datetime('now')),
('PNO', 17, 'OBJ_M', 0.0, 17, 0, datetime('now'), datetime('now'));

-- PAC : 8 garanties actives
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('PAC', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('PAC', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('PAC', 3, 'VOL', 0.001, 3, 1, datetime('now'), datetime('now')),
('PAC', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('PAC', 5, 'BRIS_GLACE', 0.001, 5, 1, datetime('now'), datetime('now')),
('PAC', 6, 'DOM_ELEC', 0.001, 6, 1, datetime('now'), datetime('now')),
('PAC', 7, 'EVEN_CLIM', 0.001, 7, 1, datetime('now'), datetime('now')),
('PAC', 8, 'OBJ_VAL', 0.001, 8, 1, datetime('now'), datetime('now')),
('PAC', 9, 'AIDE', 0.0, 9, 0, datetime('now'), datetime('now')),
('PAC', 10, 'ASS_H', 0.0, 10, 0, datetime('now'), datetime('now')),
('PAC', 11, 'GEMP', 0.0, 11, 0, datetime('now'), datetime('now')),
('PAC', 12, 'RCG', 0.0, 12, 0, datetime('now'), datetime('now')),
('PAC', 13, 'JP', 0.0, 13, 0, datetime('now'), datetime('now')),
('PAC', 14, 'SV', 0.0, 14, 0, datetime('now'), datetime('now')),
('PAC', 15, 'AS', 0.0, 15, 0, datetime('now'), datetime('now')),
('PAC', 16, 'PANSOL', 0.0, 16, 0, datetime('now'), datetime('now')),
('PAC', 17, 'OBJ_M', 0.0, 17, 0, datetime('now'), datetime('now'));

-- SEC : 12 garanties actives
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('SEC', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('SEC', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('SEC', 3, 'VOL', 0.001, 3, 1, datetime('now'), datetime('now')),
('SEC', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('SEC', 5, 'BRIS_GLACE', 0.001, 5, 1, datetime('now'), datetime('now')),
('SEC', 6, 'DOM_ELEC', 0.001, 6, 1, datetime('now'), datetime('now')),
('SEC', 7, 'EVEN_CLIM', 0.001, 7, 1, datetime('now'), datetime('now')),
('SEC', 8, 'OBJ_VAL', 0.001, 8, 1, datetime('now'), datetime('now')),
('SEC', 9, 'AIDE', 0.001, 9, 1, datetime('now'), datetime('now')),
('SEC', 10, 'ASS_H', 0.001, 10, 1, datetime('now'), datetime('now')),
('SEC', 11, 'GEMP', 0.001, 11, 1, datetime('now'), datetime('now')),
('SEC', 12, 'RCG', 0.001, 12, 1, datetime('now'), datetime('now')),
('SEC', 13, 'JP', 0.0, 13, 0, datetime('now'), datetime('now')),
('SEC', 14, 'SV', 0.0, 14, 0, datetime('now'), datetime('now')),
('SEC', 15, 'AS', 0.0, 15, 0, datetime('now'), datetime('now')),
('SEC', 16, 'PANSOL', 0.0, 16, 0, datetime('now'), datetime('now')),
('SEC', 17, 'OBJ_M', 0.0, 17, 0, datetime('now'), datetime('now'));

-- SEP : 15 garanties actives
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('SEP', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('SEP', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('SEP', 3, 'VOL', 0.001, 3, 1, datetime('now'), datetime('now')),
('SEP', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('SEP', 5, 'BRIS_GLACE', 0.001, 5, 1, datetime('now'), datetime('now')),
('SEP', 6, 'DOM_ELEC', 0.001, 6, 1, datetime('now'), datetime('now')),
('SEP', 7, 'EVEN_CLIM', 0.001, 7, 1, datetime('now'), datetime('now')),
('SEP', 8, 'OBJ_VAL', 0.001, 8, 1, datetime('now'), datetime('now')),
('SEP', 9, 'AIDE', 0.001, 9, 1, datetime('now'), datetime('now')),
('SEP', 10, 'ASS_H', 0.001, 10, 1, datetime('now'), datetime('now')),
('SEP', 11, 'GEMP', 0.001, 11, 1, datetime('now'), datetime('now')),
('SEP', 12, 'RCG', 0.001, 12, 1, datetime('now'), datetime('now')),
('SEP', 13, 'JP', 0.001, 13, 1, datetime('now'), datetime('now')),
('SEP', 14, 'SV', 0.001, 14, 1, datetime('now'), datetime('now')),
('SEP', 15, 'AS', 0.001, 15, 1, datetime('now'), datetime('now')),
('SEP', 16, 'PANSOL', 0.0, 16, 0, datetime('now'), datetime('now')),
('SEP', 17, 'OBJ_M', 0.0, 17, 0, datetime('now'), datetime('now'));

-- SER : 17 garanties actives (toutes)
INSERT INTO TAUXGAR_MRH (pack_code, code_garantie, libelle_garantie, taux, ordre_affichage, actif, created_at, updated_at) VALUES
('SER', 1, 'RC', 0.001, 1, 1, datetime('now'), datetime('now')),
('SER', 2, 'INCENDIE', 0.001, 2, 1, datetime('now'), datetime('now')),
('SER', 3, 'VOL', 0.001, 3, 1, datetime('now'), datetime('now')),
('SER', 4, 'DEG_ELEC', 0.001, 4, 1, datetime('now'), datetime('now')),
('SER', 5, 'BRIS_GLACE', 0.001, 5, 1, datetime('now'), datetime('now')),
('SER', 6, 'DOM_ELEC', 0.001, 6, 1, datetime('now'), datetime('now')),
('SER', 7, 'EVEN_CLIM', 0.001, 7, 1, datetime('now'), datetime('now')),
('SER', 8, 'OBJ_VAL', 0.001, 8, 1, datetime('now'), datetime('now')),
('SER', 9, 'AIDE', 0.001, 9, 1, datetime('now'), datetime('now')),
('SER', 10, 'ASS_H', 0.001, 10, 1, datetime('now'), datetime('now')),
('SER', 11, 'GEMP', 0.001, 11, 1, datetime('now'), datetime('now')),
('SER', 12, 'RCG', 0.001, 12, 1, datetime('now'), datetime('now')),
('SER', 13, 'JP', 0.001, 13, 1, datetime('now'), datetime('now')),
('SER', 14, 'SV', 0.001, 14, 1, datetime('now'), datetime('now')),
('SER', 15, 'AS', 0.001, 15, 1, datetime('now'), datetime('now')),
('SER', 16, 'PANSOL', 0.001, 16, 1, datetime('now'), datetime('now')),
('SER', 17, 'OBJ_M', 0.001, 17, 1, datetime('now'), datetime('now'));