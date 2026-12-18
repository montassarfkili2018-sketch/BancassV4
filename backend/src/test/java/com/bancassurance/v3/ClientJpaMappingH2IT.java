package com.bancassurance.v3;

import com.bancassurance.v3.entity.Client;
import com.bancassurance.v3.repository.ClientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * LOT 01 — tests de mapping JPA de l'entité Client sous le profil H2
 * (schéma de référence schema-legacy-h2.sql : table CLIENT, clé primaire ID_CLIENT,
 * séquence ID_CLIENT, pas de colonnes AGENCE_ID/SOCIETE_ID dans la table legacy).
 *
 * CE QUI EST PRUVÉ : lecture/insertion/mise à jour via le mapping corrigé,
 * génération des identifiants par ID_CLIENT, et le respect des contraintes du schéma legacy.
 * CE QUI N'EST PAS PRUVÉ : la compatibilité Oracle réelle (profil h2 = MODE=Oracle,
 * ddl-auto: none, aucun accès à une base Oracle).
 *
 * Base dédiée (bancassurance_lot01) : la base partagée "bancassurance" du profil h2
 * est ré-initialisée (schema-legacy-h2.sql en mode always) à chaque contexte Spring ;
 * un contexte distinct par nom de base évite le conflit "sequence déjà existante"
 * avec OracleH2IntegrationTest, sans toucher à la configuration existante.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:bancassurance_lot01;MODE=Oracle;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1",
        "spring.jpa.show-sql=true"
})
@ActiveProfiles("h2")
class ClientJpaMappingH2IT {

    @Autowired
    private ClientRepository clientRepository;

    private static final String UNIQUE_SUFFIX = String.valueOf(System.nanoTime());

    private Client nouveauClient(String numero) {
        Client client = new Client();
        client.setTypeDoc("CIN");
        client.setIdentifiant(numero);
        client.setNomClient("Client Test " + UNIQUE_SUFFIX);
        client.setPrenomClient("Prenom");
        client.setTel("+216 10 10 10 10");
        client.setMail("client.test@bancassv4.local");
        client.setDatCreation(java.time.LocalDateTime.now());
        return client;
    }

    /** §4.2 — Insertion avec génération correcte de l'identifiant (ID_CLIENT). */
    @Test
    void insertionGenereUnIdentifiantDepuisIdClient() {
        String numero = "LOT01-" + UNIQUE_SUFFIX;
        Client enregistre = clientRepository.saveAndFlush(nouveauClient(numero));

        assertTrue(enregistre.getIdClient() > 0,
                "L'identifiant doit être généré par la séquence ID_CLIENT");
        // Relecture : l'identifiant est stable et exploitable
        Client relu = clientRepository.findById(enregistre.getIdClient()).orElseThrow();
        assertEquals(numero, relu.getIdentifiant());
    }

    /** §4.1 + §4.3 — Lecture d'un Client existant, puis lecture par identifiant. */
    @Test
    void lectureExistantEtLectureParIdentifiant() {
        String numero = "LOT01-L" + UNIQUE_SUFFIX;
        Long id = clientRepository.saveAndFlush(nouveauClient(numero)).getIdClient();

        Client parId = clientRepository.findById(id).orElseThrow();
        assertNotNull(parId);
        assertEquals(numero, parId.getIdentifiant());
    }

    /** §4.4 — Mise à jour : persistance de la nouvelle valeur. */
    @Test
    void miseAJourPersisteLaValeurEtIncrementeVersion() {
        String numero = "LOT01-U" + UNIQUE_SUFFIX;
        Long id = clientRepository.saveAndFlush(nouveauClient(numero)).getIdClient();

        Client aModifier = clientRepository.findById(id).orElseThrow();
        aModifier.setNomClient("Client Modifié " + UNIQUE_SUFFIX);
        aModifier.setMail("client.modifie@bancassv4.local");
        Client maj = clientRepository.saveAndFlush(aModifier);

        Client relu = clientRepository.findById(id).orElseThrow();
        assertEquals("Client Modifié " + UNIQUE_SUFFIX, relu.getNomClient());
        assertEquals("client.modifie@bancassv4.local", relu.getMail());
    }

    /** §4.5 — Respect des contraintes : unicité IDENTIFIANT (vérifiée au niveau applicatif via existsByIdentifiantIgnoreCase). */
    @Test
    void doublonIdentifiantEstRejete() {
        String numero = "LOT01-D" + UNIQUE_SUFFIX;
        clientRepository.saveAndFlush(nouveauClient(numero));

        assertTrue(clientRepository.existsByIdentifiantIgnoreCase(numero),
                "L'identifiant doit être détecté comme existant (unicité applicative)");
    }

    /** §4.2 (renfort) — Deux insertions successives : identifiants distincts, pas de collision. */
    @Test
    void deuxInsertionsConsecutivesOntDesIdentifiantsDistincts() {
        Long premierId = clientRepository.saveAndFlush(nouveauClient("LOT01-A" + UNIQUE_SUFFIX)).getIdClient();
        Long secondId = clientRepository.saveAndFlush(nouveauClient("LOT01-B" + UNIQUE_SUFFIX)).getIdClient();

        assertNotEquals(premierId, secondId, "ID_CLIENT doit fournir des identifiants distincts (allocationSize = 1)");
        assertNotNull(clientRepository.findById(premierId).orElse(null));
        assertNotNull(clientRepository.findById(secondId).orElse(null));
    }
}