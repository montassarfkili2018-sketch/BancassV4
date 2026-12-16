-- ============================================================================
-- Données de test pour TARIF_ASSIST — profil 'test' UNIQUEMENT
-- Préfixé TEST_ pour éviter toute confusion avec les données de production
-- ============================================================================

INSERT INTO TARIF_ASSIST (id_assist, commission, id_duree, id_type_abonnement, police, prime, agemax, agemin, majoration, pack)
VALUES (1, 0, 1, 1, NULL, 100.00, NULL, NULL, NULL, NULL); -- TEST grille classique

INSERT INTO TARIF_ASSIST (id_assist, commission, id_duree, id_type_abonnement, police, prime, agemax, agemin, majoration, pack)
VALUES (2, 0, 1, 1, 'TLS001', 150.00, 30, 18, 10.00, 'PREMIUM'); -- TEST grille TLS