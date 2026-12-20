-- Seed essential data for BancassV4 (H2 dev/test)
-- ⚠️ DEV/TEST UNIQUEMENT — mot de passe "password" (BCrypt)
--    Ne JAMAIS utiliser en production

-- ============================================================================
-- SOCIETES
-- ============================================================================
MERGE INTO SOCIETES (ID, CODE, RAISON_SOCIALE, TYPE_ETABLISSEMENT, ACTIF)
KEY(CODE)
VALUES (SEQ_SOCIETES.NEXTVAL, 'BAP', 'Bancassurance Partenariat', 'BANQUE', 1);

-- ============================================================================
-- AGENCES
-- ============================================================================
MERGE INTO AGENCES (ID, SOCIETE_ID, CODE_AGENCE, LIBELLE, VILLE, ADRESSE, TELEPHONE, ACTIF)
KEY(CODE_AGENCE)
VALUES (
  SEQ_AGENCES.NEXTVAL,
  (SELECT ID FROM SOCIETES WHERE CODE = 'BAP'),
  'AG-SIEGE',
  'Siège Social',
  'Tunis',
  '1 rue de la Banque',
  '71000000',
  1
);

-- ============================================================================
-- PROFIL (⚠️ PK explicite, pas de séquence)
-- ============================================================================
MERGE INTO PROFIL (ID_PROFIL, CODE, LIBELLE, DESCRIPTION, NIVEAU_ACCES, PERMISSIONS_JSON)
KEY(CODE)
VALUES (
  1,
  'ADMIN_SIEGE',
  'Administrateur Siège',
  'Super Administrateur',
  99,
  '["ADMIN_UTILISATEURS", "ADMIN_PROFILS", "ADMIN_AGENCES", "ADMIN_PARAMETRAGE", "CONSULTATION_CONTRATS", "SOUSCRIPTION_CREATE", "DOCUMENTS_UPLOAD", "DOCUMENTS_VALIDATE", "FINANCE_ENCAISSEMENT", "FINANCE_VERSEMENT_LIBRE", "FINANCE_ANNULATION", "CONSULTATION_REGLEMENTS", "CONSULTATION_HISTORIQUE", "DASHBOARD_VIEW"]'
);

-- ============================================================================
-- UTILISATEUR admin (mot de passe "password" BCrypt)
-- ============================================================================
MERGE INTO UTILISATEURS (
  ID_UTILISATEURS, LOGIN, NOM, PRENOM, MAIL, PASSWORD,
  PROFIL, ID_AGENCE, SITUATION, SITUATION_BLOCAGE, FIRST_LOGIN
)
KEY(LOGIN)
VALUES (
  ID_UTILISATEURS.NEXTVAL,
  'admin',
  'Admin',
  'System',
  'admin@bap.tn',
  '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG',
  (SELECT ID_PROFIL FROM PROFIL WHERE CODE = 'ADMIN_SIEGE'),
  (SELECT ID FROM AGENCES WHERE CODE_AGENCE = 'AG-SIEGE'),
  1,
  0,
  1
);