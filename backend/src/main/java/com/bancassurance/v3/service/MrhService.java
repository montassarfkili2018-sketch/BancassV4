package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.MrhDtos.MrhContratCreateRequest;
import com.bancassurance.v3.dto.MrhDtos.MrhContratDto;
import com.bancassurance.v3.dto.MrhDtos.MrhContratPage;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisCreateRequest;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisDto;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisPage;
import com.bancassurance.v3.entity.MrhContrat;
import com.bancassurance.v3.entity.MrhDevis;
import com.bancassurance.v3.entity.MrhGarantie;
import com.bancassurance.v3.exception.MrhDevisDejaConvertiException;
import com.bancassurance.v3.exception.MrhDevisNotFoundException;
import com.bancassurance.v3.repository.MrhContratRepository;
import com.bancassurance.v3.repository.MrhDevisRepository;
import com.bancassurance.v3.repository.MrhGarantieRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Service canonique Multirisque Habitation (MRH) — Legacy-First.
 * Mappé sur les tables legacy PROPOSITION (devis), ADHESION (contrats), GARANTIE_MRH.
 * PK par SEQUENCE (ID_PROPOSITION, ID_ADHESION, GARANTIEMRH) — pas de MAX+1, pas de source_id.
 * Pas de colonnes de scopage V4 (SOURCE_*, ETAT_SOURCE) ni OBSERVATION.
 */
@Service
@Transactional
public class MrhService {

    private final MrhDevisRepository devisRepository;
    private final MrhContratRepository contratRepository;
    private final MrhGarantieRepository garantieRepository;
    private final MrhTarifService tarifService;
    private final AuditService auditService;

    public MrhService(
        MrhDevisRepository devisRepository,
        MrhContratRepository contratRepository,
        MrhGarantieRepository garantieRepository,
        MrhTarifService tarifService,
        AuditService auditService
    ) {
        this.devisRepository = devisRepository;
        this.contratRepository = contratRepository;
        this.garantieRepository = garantieRepository;
        this.tarifService = tarifService;
        this.auditService = auditService;
    }

    // ------------------------------------------------------------ DEVIS (PROPOSITION)

    /** Crée un devis MRH (table PROPOSITION). Numérotation NPROPOSITION fournie par le client. */
    @Transactional
    public MrhDevisDto creerDevis(MrhDevisCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de devis obligatoire.");
        }
        if (request.nProposition() == null || request.nProposition().isBlank()) {
            throw new IllegalArgumentException("NPROPOSITION obligatoire.");
        }
        if (devisRepository.existsByNProposition(request.nProposition())) {
            throw new IllegalStateException("Un devis avec ce NPROPOSITION existe déjà : " + request.nProposition());
        }

        LocalDateTime now = LocalDateTime.now();

        // Calcul de la prime via le service de tarification
        // Note: le packCode n'est plus dans l'entité legacy — à déduire de idPack ou passé via request
        // Pour l'instant on utilise un packCode par défaut ou on le déduit
        String packCode = derivePackCode(request.idPack());
        BigDecimal primeTtc = tarifService.calculerPrime(packCode, request);

        MrhDevis devis = new MrhDevis();
        devis.setNProposition(request.nProposition());
        devis.setCapital(request.capital());
        devis.setMtPrime(request.mtPrime());
        devis.setPrimeTot(primeTtc);
        devis.setDatDebut(request.datDebut());
        devis.setDatFin(request.datFin());
        devis.setDatMaj(now);
        devis.setDateCreation(now);
        devis.setEtat(request.etat() != null ? request.etat() : "BROUILLON");
        devis.setDestination(request.destination());
        devis.setNPolice(request.nPolice());
        devis.setIdClient(request.idClient());
        devis.setIdPack(request.idPack());
        devis.setIdUtilisateurs(user != null ? user.userId() : request.idUtilisateurs());
        devis.setIdDetailMrh(request.idDetailMrh());
        devis.setTypeAbonnement(request.typeAbonnement());

        devisRepository.save(devis);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            null, // agenceId — legacy n'en a pas sur PROPOSITION
            null,
            "MRH",
            "CREER_DEVIS",
            "DEVIS",
            devis.getNProposition(),
            "idProposition=" + devis.getIdProposition() + ", packCode=" + packCode
        );

        return MrhDevisDto.from(devis);
    }

    /** Calcule la prime d'un devis MRH (règle R-02 : 501 si aucune grille). */
    public BigDecimal tariferDevis(String packCode, MrhDevisCreateRequest request, UserPrincipal user) {
        BigDecimal prime = tarifService.calculerPrime(packCode, request);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            null,
            null,
            "MRH",
            "TARIFIER_DEVIS",
            "TARIF",
            packCode,
            "prime=" + prime
        );

        return prime;
    }

    // ------------------------------------------------------------ CONTRATS (ADHESION)

    /** Crée un contrat MRH (table ADHESION). Numérotation NADHESION fournie par le client. */
    @Transactional
    public MrhContratDto creerContrat(MrhContratCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de contrat obligatoire.");
        }
        if (request.nAdhesion() == null || request.nAdhesion().isBlank()) {
            throw new IllegalArgumentException("NADHESION obligatoire.");
        }
        if (contratRepository.existsByNAdhesion(request.nAdhesion())) {
            throw new IllegalStateException("Un contrat avec ce NADHESION existe déjà : " + request.nAdhesion());
        }
        if (request.nPolice() != null && contratRepository.existsByNPolice(request.nPolice())) {
            throw new IllegalStateException("Un contrat avec ce numéro de police existe déjà : " + request.nPolice());
        }

        LocalDateTime now = LocalDateTime.now();

        MrhContrat contrat = new MrhContrat();
        contrat.setNAdhesion(request.nAdhesion());
        contrat.setNumProposition(request.numProposition());
        contrat.setMtPrime(request.mtPrime());
        contrat.setPrimeTot(request.primeTot());
        contrat.setDatDebut(request.datDebut());
        contrat.setDatFin(request.datFin());
        contrat.setEtat(request.etat() != null ? request.etat() : "BROUILLON");
        contrat.setNPolice(request.nPolice());
        contrat.setIdClient(request.idClient());
        contrat.setIdPack(request.idPack());
        contrat.setIdUtilisateurs(user != null ? user.userId() : request.idUtilisateurs());
        contrat.setDateCreation(now);
        contrat.setDatMaj(now);

        contratRepository.save(contrat);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            null,
            null,
            "MRH",
            "CREER_CONTRAT",
            "CONTRAT",
            contrat.getNAdhesion(),
            "idAdhesion=" + contrat.getIdAdhesion() + ", numProposition=" + request.numProposition()
        );

        return MrhContratDto.from(contrat);
    }

    /**
     * Convertit un devis (PROPOSITION) en contrat (ADHESION) — anti-double conversion : 409 si déjà converti.
     * Le contrat hérite du NPROPOSITION comme NUM_PROPOSITION FK.
     */
    @Transactional
    public MrhContratDto creerContratFromDevis(Long idProposition, UserPrincipal user) {
        MrhDevis devis = devisRepository.findByIdProposition(idProposition)
            .orElseThrow(() -> new MrhDevisNotFoundException("Devis MRH introuvable : idProposition=" + idProposition));

        if (contratRepository.existsByNumProposition(devis.getNProposition())) {
            throw new MrhDevisDejaConvertiException("Ce devis est déjà converti en contrat : nProposition=" + devis.getNProposition());
        }

        MrhContratCreateRequest request = new MrhContratCreateRequest(
            "ADH-" + devis.getNProposition(), // NADHESION dérivé du NPROPOSITION
            devis.getNProposition(),
            devis.getMtPrime(),
            devis.getPrimeTot(),
            devis.getDatDebut(),
            devis.getDatFin(),
            devis.getEtat(),
            devis.getNPolice(),
            devis.getIdClient(),
            devis.getIdPack(),
            user != null ? user.userId() : devis.getIdUtilisateurs()
        );

        MrhContratDto contrat = creerContrat(request, user);

        // Créer les garanties pour le contrat (copie depuis le devis)
        List<MrhGarantie> garantiesDevis = garantieRepository.findByIdPropositionOrderByCodGar(idProposition);
        for (MrhGarantie g : garantiesDevis) {
            MrhGarantie gContrat = new MrhGarantie();
            gContrat.setCodGar(g.getCodGar());
            gContrat.setPrmGar(g.getPrmGar());
            gContrat.setIdAdhesion(contrat.idAdhesion());
            gContrat.setIdProposition(null); // Sur contrat, ID_PROPOSITION = null
            garantieRepository.save(gContrat);
        }

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            null,
            null,
            "MRH",
            "CONVERTIR_DEVIS_EN_CONTRAT",
            "CONTRAT",
            contrat.nAdhesion(),
            "idProposition=" + idProposition
        );

        return contrat;
    }

    // ------------------------------------------------------------ READ

    /** Pagination devis (1-based, max 100), scopée utilisateur. */
    @Transactional(readOnly = true)
    public MrhDevisPage listerDevis(UserPrincipal user, int page, int size) {
        Long utilisateurId = user != null ? user.userId() : null;
        Page<MrhDevis> res = devisRepository.rechercher(
            utilisateurId,
            null,
            null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<MrhDevisDto> dtos = res.getContent().stream().map(MrhDevisDto::from).toList();
        return new MrhDevisPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un devis (404 si absent). */
    @Transactional(readOnly = true)
    public MrhDevisDto getDevis(Long idProposition, UserPrincipal user) {
        MrhDevis devis = devisRepository.findByIdProposition(idProposition)
            .orElseThrow(() -> new MrhDevisNotFoundException("Devis MRH introuvable : idProposition=" + idProposition));
        return MrhDevisDto.from(devis);
    }

    /** Pagination contrats (1-based, max 100), scopée utilisateur. */
    @Transactional(readOnly = true)
    public MrhContratPage listerContrats(UserPrincipal user, int page, int size) {
        Long utilisateurId = user != null ? user.userId() : null;
        Page<MrhContrat> res = contratRepository.rechercher(
            utilisateurId,
            null,
            null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<MrhContratDto> dtos = res.getContent().stream().map(MrhContratDto::from).toList();
        return new MrhContratPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un contrat (404 si absent). */
    @Transactional(readOnly = true)
    public MrhContratDto getContrat(Long idAdhesion, UserPrincipal user) {
        MrhContrat contrat = contratRepository.findByIdAdhesion(idAdhesion)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat MRH introuvable : idAdhesion=" + idAdhesion));
        return MrhContratDto.from(contrat);
    }

    // ------------------------------------------------------------ HELPERS

    /**
     * Déduit le packCode depuis idPack.
     * TODO: Mapper idPack vers code pack legacy (ETU, PNO, PAC, SEC, SEP, SER)
     * quand la table PACK sera disponible en legacy.
     */
    private String derivePackCode(Long idPack) {
        // Mapping provisoire en attendant la table PACK legacy
        if (idPack == null) return "PAC";
        return switch (idPack.intValue()) {
            case 1 -> "ETU";
            case 2 -> "PNO";
            case 3 -> "PAC";
            case 4 -> "SEC";
            case 5 -> "SEP";
            case 6 -> "SER";
            default -> "PAC";
        };
    }
}