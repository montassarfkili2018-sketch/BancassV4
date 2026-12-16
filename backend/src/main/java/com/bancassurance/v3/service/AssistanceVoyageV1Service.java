package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvDtos.AvContratDto;
import com.bancassurance.v3.dto.AvDtos.AvContratNativeProjection;
import com.bancassurance.v3.dto.AvDtos.AvContratPage;
import com.bancassurance.v3.dto.AvDtos.AvDevisDto;
import com.bancassurance.v3.dto.AvDtos.AvDevisPage;
import com.bancassurance.v3.entity.DevisAssistanceVoyage;
import com.bancassurance.v3.repository.ContratAssistanceVoyageRepository;
import com.bancassurance.v3.repository.DevisAssistanceVoyageRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Service de lecture Assistance Voyage v1 (profil {@code sqlite} uniquement).
 *
 * <p>Reproduit fidèlement le service Node ({@code modules/assistance-voyage/service.ts}) :
 * <ul>
 *   <li>scoping agence : {@code SCOPE_ALL_AGENCIES} → agence demandée ou toutes ;
 *       sinon agence de l'utilisateur ({@link #agenceEffective}) ;</li>
 *   <li>pagination 1-basée {@code page}/{@code pageSize}, enveloppe
 *       {@code {devis|contrats, totalItems, page, pageSize, totalPages}} ;</li>
 *   <li>404 {@code « Devis/Contrat Assistance Voyage introuvable. »}.</li>
 * </ul>
 * Les écritures (création, tarification 501, statut, from-devis transactionnel)
 * relèvent des Lots 2-3 du plan de migration AVJ.
 */
@Service
@Profile("sqlite")
@Transactional(readOnly = true)
public class AssistanceVoyageV1Service {

    private final DevisAssistanceVoyageRepository devisRepository;
    private final ContratAssistanceVoyageRepository contratRepository;

    public AssistanceVoyageV1Service(
        DevisAssistanceVoyageRepository devisRepository,
        ContratAssistanceVoyageRepository contratRepository
    ) {
        this.devisRepository = devisRepository;
        this.contratRepository = contratRepository;
    }

    /**
     * Agence effective pour les lectures : miroir de {@code effectiveAgenceId} (Node).
     * Retourne {@code null} = toutes les agences (la requête ne filtre pas).
     */
    static Long agenceEffective(UserPrincipal user, Long agenceDemandee) {
        if (user != null && user.hasAllAgenciesScope()) {
            return (agenceDemandee != null && agenceDemandee > 0) ? agenceDemandee : null;
        }
        return user != null ? user.agenceId() : agenceDemandee;
    }

    static String normaliser(String valeur) {
        return (valeur == null || valeur.isBlank()) ? null : valeur.trim();
    }

    // ------------------------------------------------------------------ DEVIS

    public AvDevisPage listerDevisPage(
        UserPrincipal user, Long agenceId, String etatSource, String formule,
        String paysDestination, String q, int page, int pageSize
    ) {
        Long agence = agenceEffective(user, agenceId);
        Page<DevisAssistanceVoyage> res = devisRepository.rechercher(
            agence,
            normaliser(etatSource),
            normaliser(formule),
            normaliser(paysDestination),
            normaliser(q),
            PageRequest.of(page - 1, pageSize)
        );
        List<AvDevisDto> dtos = res.getContent().stream().map(AvDevisDto::from).toList();
        return new AvDevisPage(dtos, res.getTotalElements(), page, pageSize, res.getTotalPages());
    }

    public AvDevisDto getDevis(Long id) {
        DevisAssistanceVoyage devis = devisRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Devis Assistance Voyage introuvable."));
        return AvDevisDto.from(devis);
    }

    // --------------------------------------------------------------- CONTRATS

    public AvContratPage listerContratsPage(
        UserPrincipal user, Long agenceId, String etatSource, String q, int page, int pageSize
    ) {
        Long agence = agenceEffective(user, agenceId);
        Page<AvContratNativeProjection> res = contratRepository.rechercherAvecDevis(
            agence, normaliser(etatSource), normaliser(q), PageRequest.of(page - 1, pageSize)
        );
        List<AvContratDto> dtos = res.getContent().stream().map(AssistanceVoyageV1Service::toContratDto).toList();
        return new AvContratPage(dtos, res.getTotalElements(), page, pageSize, res.getTotalPages());
    }

    public AvContratDto getContrat(Long id) {
        AvContratNativeProjection ligne = contratRepository.trouverAvecDevis(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable."));
        return toContratDto(ligne);
    }

    /**
     * Conversion d'une projection native {@code AvContratNativeProjection}.
     */
    static AvContratDto toContratDto(AvContratNativeProjection p) {
        return AvContratDto.from(p);
    }
}
