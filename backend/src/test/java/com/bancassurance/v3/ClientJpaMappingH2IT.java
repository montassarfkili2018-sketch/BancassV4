package com.bancassurance.v3;

import com.bancassurance.v3.entity.Agence;
import com.bancassurance.v3.entity.Client;
import com.bancassurance.v3.repository.AgencyRepository;
import com.bancassurance.v3.repository.ClientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * LOT 01 — tests de mapping JPA de l'entité Client sous le profil H2
 * (schéma de référence schema-oracle-h2.sql : table CLIENTS, clé primaire ID,
 * séquence SEQ_CLIENTS, contraintes unique NUMERO_PIECE_IDENTITE et FK AGENCE/SOCIETE).
 *
 * CE QUI EST PRUVÉ : lecture/insertion/mise à jour via le mapping corrigé,
 * génération des identifiants par SEQ_CLIENTS, et le respect des contraintes du schéma.
 * CE QUI N'EST PAS PRUVÉ : la compatibilité Oracle réelle (profil h2 = MODE=Oracle,
 * ddl-auto: none, aucun accès à une base Oracle).
 *
 * Base dédiée (bancassurance_lot01) : la base partagée "bancassurance" du profil h2
 * est ré-initialisée (schema-oracle-h2.sql en mode always) à chaque contexte Spring ;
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

    @Autowired
    private AgencyRepository agencyRepository;

    private static final String UNIQUE_SUFFIX = String.valueOf(System.nanoTime());

    /** Agence de référence AG-SIEGE (seed data.sql), apporte l'ID société BAP. */
    private Agence agenceRef() {
        return agencyRepository.findByActifTrueOrderByCodeAgenceAsc().stream()
                .filter(a -> "AG-SIEGE".equals(a.getCodeAgence()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Agence AG-SIEGE absente du seed H2"));
    }

    private Client nouveauClient(String numero) {
        Agence agence = agenceRef();
        Client client = new Client();
        client.setTypePieceIdentite("CIN");
        client.setNumeroPieceIdentite(numero);
        client.setNomComplet("Client Test " + UNIQUE_SUFFIX);
        client.setTelephone("+216 10 10 10 10");
        client.setEmail("client.test@bancassv4.local");
        client.setVille("Tunis");
        client.setAgenceId(agence.getId());
        client.setSocieteId(agence.getSociete().getId());
        client.setCreatedAt(java.time.LocalDateTime.now());
        return client;
    }

    /** §4.2 — Insertion avec génération correcte de l'identifiant (SEQ_CLIENTS). */
    @Test
    void insertionGenereUnIdentifiantDepuisSeqClients() {
        String numero = "LOT01-" + UNIQUE_SUFFIX;
        Client enregistre = clientRepository.saveAndFlush(nouveauClient(numero));

        assertTrue(enregistre.getIdClient() > 0,
                "L'identifiant doit être généré par la séquence SEQ_CLIENTS");
        assertEquals(0L, enregistre.getVersion(), "VERSION doit démarrer à 0 (colonne DDL DEFAULT 0)");
        // Relecture : l'identifiant est stable et exploitable (pas d'ID auto-incrément fantôme)
        Client relu = clientRepository.findById(enregistre.getIdClient()).orElseThrow();
        assertEquals(numero, relu.getNumeroPieceIdentite());
    }

    /** §4.1 + §4.3 — Lecture d'un Client existant, puis lecture par identifiant. */
    @Test
    void lectureExistantEtLectureParIdentifiant() {
        String numero = "LOT01-L" + UNIQUE_SUFFIX;
        Long id = clientRepository.saveAndFlush(nouveauClient(numero)).getIdClient();

        Client parId = clientRepository.findById(id).orElseThrow();
        assertNotNull(parId);
        assertEquals(numero, parId.getNumeroPieceIdentite());

        // §4.1 — Cohérence avec les relations existantes (seeds AG-SIEGE / BAP)
        Agence ref = agenceRef();
        assertEquals(ref.getId(), parId.getAgenceId());
        assertEquals(ref.getSociete().getId(), parId.getSocieteId());
    }

    /** §4.4 — Mise à jour : persistance de la nouvelle valeur et increment de @Version. */
    @Test
    void miseAJourPersisteLaValeurEtIncrementeVersion() {
        String numero = "LOT01-U" + UNIQUE_SUFFIX;
        Long id = clientRepository.saveAndFlush(nouveauClient(numero)).getIdClient();

        Client aModifier = clientRepository.findById(id).orElseThrow();
        assertEquals(0L, aModifier.getVersion());
        aModifier.setNomComplet("Client Modifié " + UNIQUE_SUFFIX);
        aModifier.setEmail("client.modifie@bancassv4.local");
        Client maj = clientRepository.saveAndFlush(aModifier);

        assertEquals(1L, maj.getVersion(), "@Version doit passer de 0 à 1 après UPDATE (optimistic locking)");
        Client relu = clientRepository.findById(id).orElseThrow();
        assertEquals("Client Modifié " + UNIQUE_SUFFIX, relu.getNomComplet());
        assertEquals("client.modifie@bancassv4.local", relu.getEmail());
        assertEquals(1L, relu.getVersion());
    }

    /** §4.5 — Respect des contraintes : unicité NUMERO_PIECE_IDENTITE. */
    @Test
    void doublonNumeroPieceIdentiteEstRejete() {
        String numero = "LOT01-D" + UNIQUE_SUFFIX;
        clientRepository.saveAndFlush(nouveauClient(numero));

        assertThrows(DataIntegrityViolationException.class,
                () -> clientRepository.saveAndFlush(nouveauClient(numero)),
                "La contrainte UNIQUE NUMERO_PIECE_IDENTITE doit rejeter le doublon");
    }

    /** §4.5 — Respect des contraintes : FK AGENCE_ID / SOCIETE_ID. */
    @Test
    void identifiantsAgenceSocieteInconnusSontRejetes() {
        Client clientFkInvalides = nouveauClient("LOT01-FK" + UNIQUE_SUFFIX);
        clientFkInvalides.setAgenceId(99999L); // AGENCES(99999) n'existe pas
        clientFkInvalides.setSocieteId(99999L); // SOCIETES(99999) n'existe pas

        assertThrows(DataIntegrityViolationException.class,
                () -> clientRepository.saveAndFlush(clientFkInvalides),
                "Les FK FK_CLIENT_AGENCE / FK_CLIENT_SOCIETE doivent rejeter un client orphelin");
    }

    /** §4.2 (renfort) — Deux insertions successives : identifiants distincts, pas de collision. */
    @Test
    void deuxInsertionsConsecutivesOntDesIdentifiantsDistincts() {
        Long premierId = clientRepository.saveAndFlush(nouveauClient("LOT01-A" + UNIQUE_SUFFIX)).getIdClient();
        Long secondId = clientRepository.saveAndFlush(nouveauClient("LOT01-B" + UNIQUE_SUFFIX)).getIdClient();

        assertNotEquals(premierId, secondId, "SEQ_CLIENTS doit fournir des identifiants distincts (allocationSize = 1)");
        assertNotNull(clientRepository.findById(premierId).orElse(null));
        assertNotNull(clientRepository.findById(secondId).orElse(null));
    }
}
