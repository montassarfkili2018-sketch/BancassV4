SET LINESIZE 200
SET PAGESIZE 500
SET FEEDBACK ON
WHENEVER SQLERROR EXIT SQL.SQLCODE
WHENEVER OSERROR EXIT FAILURE

-- Execute only with a read-only/SELECT grant on the legacy source Oracle schema.
-- No DDL or DML is issued by this script.

SELECT table_name
FROM user_tables
ORDER BY table_name;

SELECT table_name, column_name, data_type, data_length, data_precision, data_scale, nullable
FROM user_tab_columns
WHERE table_name IN (
    'CLIENT','ADHESION','ADHERENT','POLICE','QUITTANCE','CONVENTION','PROPOSITION',
    'UTILISATEURS','PROFIL','AGENCE','SOCIETE','PRODUIT','PRODCONV','AMORTISSEMENT'
)
ORDER BY table_name, column_id;

SELECT constraint_name, table_name, constraint_type, r_constraint_name, status
FROM user_constraints
WHERE table_name IN (
    'CLIENT','ADHESION','ADHERENT','POLICE','QUITTANCE','CONVENTION','PROPOSITION',
    'UTILISATEURS','PROFIL','AGENCE','SOCIETE','PRODUIT','PRODCONV','AMORTISSEMENT'
)
ORDER BY table_name, constraint_type, constraint_name;

EXIT;
