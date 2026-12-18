package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvjDtos.AvjAdherentCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjAdherentDto;
import com.bancassurance.v3.dto.AvjDtos.AvjContratCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjContratDto;
import com.bancassurance.v3.dto.AvjDtos.AvjContratPage;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisDto;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisPage;
import com.bancassurance.v3.dto.AvjDtos.DetailAvjDto;
import com.bancassurance.v3.entity.AvjAdherent;
import com.bancassurance.v3.entity.AvjContrat;
import com.bancassurance.v3.entity.AvjDevis;
import com.bancassurance.v3.entity.DetailAvj;
import com.bancassurance.v3.exception.AvjDevisDejaConvertiException;
import com.bancassurance.v3.exception.AvjDevisNotFoundException;
import com.bancassurance.v3.repository.AvjAdherentRepository;
import com.bancassurance.v3.repository.AvjContratRepository;
import com.bancassurance.v3.repository.AvjDevisRepository;
import com.bancassurance.v3.repository.DetailAvjRepository;
import com.bancassurance.v3.repository.GarantieAvjRepository;
import com.bancassurance.v3.repository.ParamGarantieAvjRepository;
import com.bancassurance.v3.repository.DetailsEvGarantieAvjRepository;
import com.bancassurance.v3.repository.TauxgarAvjRepository;
import com.bancassurance.v3.repository.TarifAvjRepository;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class AvjService {

    private final AvjDevisRepository devisRepository;
    private final AvjContratRepository contratRepository;
    private final AvjAdherentRepository adherentRepository;
    private final DetailAvjRepository detailAvjRepository;
    private final AvjTarifService tarifService;

    public AvjService(
            AvjDevisRepository devisRepository,
            AvjContratRepository contratRepository,
            AvjAdherentRepository adherentRepository,
            DetailAvjRepository detailAvjRepository,
            AvjTarifService tarifService) {
        this.devisRepository = devisRepository;
        this.contratRepository = contratRepository;
        this.adherentRepository = adherentRepository;
        this.detailAvjRepository = detailAvjRepository;
        this.tarifService = tarifService;
    }

    // ------------------------------------------------------------ DEVIS (PROPOSITION)

    /** Crée un devis AVJ (table PROPOSITION, TYPE_ABONNEMENT='AVJ'). Numérotation NPROPOSITION fournie par le client. */
    @Transactional
    public AvjDevisDto creerDevis(AvjDevisCreateRequest request, UserPrincipal principal) {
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
        BigDecimal primeTtc = tarifService.calculerPrime(request);

        AvjDevis devis = new AvjDevis();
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
        devis.setIdDetailAvj(request.idDetailAvj());
        devis.setIdUtilisateurs(principal != null ? principal.userId() : null);
        devis.setTypeAbonnement("AVJ");

        devisRepository.save(devis);

        return AvjDevisDto.from(devis);
    }

    /** Calcule la prime d'un devis AVJ (règle R-02 : 501 si aucune grille). */
    public BigDecimal tariferDevis(AvjDevisCreateRequest request) {
        BigDecimal prime = tarifService.calculerPrime(request);
        return prime;
    }

    // ------------------------------------------------------------ CONTRATS (ADHESION)

    /** Crée un contrat AVJ (table ADHESION, TYPE_ABONNEMENT='AVJ'). Numérotation NADHESION fournie par le client. */
    @Transactional
    public AvjContratDto creerContrat(AvjContratCreateRequest request, UserPrincipal principal) {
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

        AvjContrat contrat = new AvjContrat();
        contrat.setNAdhesion(request.nAdhesion());
        contrat.setNumProposition(request.numProposition());
        contrat.setCapital(request.capital());
        contrat.setMtPrime(request.mtPrime());
        contrat.setPrimeTot(request.primeTot());
        contrat.setDatDebut(request.datDebut());
        contrat.setDatFin(request.datFin());
        contrat.setEtat(request.etat() != null ? request.etat() : "BROUILLON");
        contrat.setNPolice(request.nPolice());
        contrat.setIdClient(request.idClient());
        contrat.setIdPack(request.idPack());
        contrat.setIdUtilisateurs(principal != null ? principal.userId() : null);
        contrat.setIdDetailAvj(request.idDetailAvj());
        contrat.setTypeAbonnement("AVJ");
        contrat.setDateCreation(now);
        contrat.setDatMaj(now);

        contratRepository.save(contrat);

        return AvjContratDto.from(contrat);
    }

    /**
     * Convertit un devis (PROPOSITION) en contrat (ADHESION) — anti-double conversion : 409 si déjà converti.
     * Le contrat hérite du NPROPOSITION comme NUM_PROPOSITION FK.
     */
    @Transactional
    public AvjContratDto creerContratFromDevis(Long idProposition, UserPrincipal principal) {
        AvjDevis devis = devisRepository.findByIdProposition(idProposition)
                .orElseThrow(() -> new AvjDevisNotFoundException("Devis AVJ introuvable : idProposition=" + idProposition));

        if (contratRepository.existsByNumProposition(devis.getIdProposition())) {
            throw new AvjDevisDejaConvertiException("Ce devis est déjà converti en contrat : idProposition=" + devis.getIdProposition());
        }

        AvjContratCreateRequest request = new AvjContratCreateRequest(
                "ADH-" + devis.getNProposition(), // NADHESION dérivé du NPROPOSITION
                devis.getIdProposition(),
                devis.getCapital(),
                devis.getMtPrime(),
                devis.getPrimeTot(),
                devis.getDatDebut(),
                devis.getDatFin(),
                devis.getEtat(),
                devis.getDestination(),
                devis.getNPolice(),
                devis.getIdClient(),
                devis.getIdPack(),
                principal != null ? principal.userId() : null,
                devis.getIdDetailAvj()
        );

        AvjContratDto contrat = creerContrat(request, principal);

        // Créer les garanties pour le contrat (copie depuis le devis via DETAIL_AVJ)
        // Note: Pour AVJ, les garanties sont gérées via DETAIL_AVJ + PARAM_GARANTIE_AVJ
        // On lie le detail au contrat
        if (devis.getIdDetailAvj() != null) {
            // Le detail est déjà créé, on le référence simplement
            // (pas de copie de garanties comme pour MRH)
        }

        return contrat;
    }

    // ------------------------------------------------------------ ADHERENTS (ASSURE)

    /** Ajoute un adhérent à un devis (PROPOSITION) ou contrat (ADHESION). */
    @Transactional
    public AvjAdherentDto creerAdherent(AvjAdherentCreateRequest request, UserPrincipal principal) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création d'adhérent obligatoire.");
        }
        if (request.nomAdherent() == null || request.nomAdherent().isBlank()) {
            throw new IllegalArgumentException("NOM_ADHERENT obligatoire.");
        }
        if (request.prenomAdherent() == null || request.prenomAdherent().isBlank()) {
            throw new IllegalArgumentException("PRENOM_ADHERENT obligatoire.");
        }

        LocalDateTime now = LocalDateTime.now();

        AvjAdherent adherent = new AvjAdherent();
        adherent.setNomAdherent(request.nomAdherent());
        adherent.setPrenomAdherent(request.prenomAdherent());
        adherent.setIdentifiant(request.identifiant());
        adherent.setMatricule(request.matricule());
        adherent.setDatNaiss(request.datNaiss());
        adherent.setDateCreation(now);
        adherent.setTel(request.tel());
        adherent.setTypeDoc(request.typeDoc());
        adherent.setSexe(request.sexe());
        adherent.setAdresse(request.adresse());
        adherent.setCodePostal(request.codePostal());
        adherent.setLocalite(request.localite());
        adherent.setGouver(request.gouver());
        adherent.setNumAdr(request.numAdr());
        adherent.setIdAdhesion(request.idAdhesion());
        adherent.setIdProposition(request.idProposition());
        adherent.setIdClient(request.idClient());
        adherent.setProfession(request.profession());
        adherent.setTypeVoie(request.typeVoie());

        adherentRepository.save(adherent);

        return AvjAdherentDto.from(adherent);
    }

    /** Liste les adhérents d'une proposition (devis). */
    @Transactional(readOnly = true)
    public List<AvjAdherentDto> listerAdherentsDevis(Long idProposition) {
        return adherentRepository.findByIdProposition(idProposition)
                .stream()
                .map(AvjAdherentDto::from)
                .toList();
    }

    /** Liste les adhérents d'une adhésion (contrat). */
    @Transactional(readOnly = true)
    public List<AvjAdherentDto> listerAdherentsContrat(Long idAdhesion) {
        return adherentRepository.findByIdAdhesion(idAdhesion)
                .stream()
                .map(AvjAdherentDto::from)
                .toList();
    }

    // ------------------------------------------------------------ DETAIL AVJ

    /** Crée un détail AVJ (table DETAIL_AVJ). */
    @Transactional
    public DetailAvjDto creerDetailAvj(DetailAvj detail) {
        DetailAvj saved = detailAvjRepository.save(detail);
        return DetailAvjDto.from(saved);
    }

    /** Récupère un détail AVJ par ID. */
    @Transactional(readOnly = true)
    public DetailAvjDto getDetailAvj(Long idDetailAvj) {
        return detailAvjRepository.findByIdDetailAvj(idDetailAvj)
                .map(DetailAvjDto::from)
                .orElseThrow(() -> new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Détail AVJ introuvable : idDetailAvj=" + idDetailAvj));
    }

    // ------------------------------------------------------------ READ

    /** Pagination devis (1-based, max 100). */
    @Transactional(readOnly = true)
    public AvjDevisPage listerDevis(UserPrincipal principal, int page, int size) {
        Page<AvjDevis> res = devisRepository.rechercher(
                principal != null ? principal.userId() : null,
                null,
                null,
                PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<AvjDevisDto> dtos = res.getContent().stream().map(AvjDevisDto::from).toList();
        return new AvjDevisPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un devis (404 si absent). */
    @Transactional(readOnly = true)
    public AvjDevisDto getDevis(Long idProposition, UserPrincipal principal) {
        AvjDevis devis = devisRepository.findByIdProposition(idProposition)
                .orElseThrow(() -> new AvjDevisNotFoundException("Devis AVJ introuvable : idProposition=" + idProposition));
        return AvjDevisDto.from(devis);
    }

    /** Pagination contrats (1-based, max 100). */
    @Transactional(readOnly = true)
    public AvjContratPage listerContrats(UserPrincipal principal, int page, int size) {
        Page<AvjContrat> res = contratRepository.rechercher(
                principal != null ? principal.userId() : null,
                null,
                null,
                PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<AvjContratDto> dtos = res.getContent().stream().map(AvjContratDto::from).toList();
        return new AvjContratPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un contrat (404 si absent). */
    @Transactional(readOnly = true)
    public AvjContratDto getContrat(Long idAdhesion, UserPrincipal principal) {
        AvjContrat contrat = contratRepository.findByIdAdhesion(idAdhesion)
                .orElseThrow(() -> new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Contrat AVJ introuvable : idAdhesion=" + idAdhesion));
        return AvjContratDto.from(contrat);
    }
}
