package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.entity.Client;
import com.bancassurance.v3.repository.ClientRepository;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/clients")
@Validated
public class ClientController {

    public record ClientCreateRequest(
        @NotBlank @Pattern(regexp = "CIN|PASSEPORT|RC") String typeDoc,
        @NotBlank @Size(min = 4, max = 40) String identifiant,
        @NotBlank @Size(min = 3, max = 150) String nomClient,
        @NotBlank @Pattern(regexp = "^[+0-9 .-]{8,25}$", message = "Numéro de téléphone invalide") String tel,
        @Email String mail,
        Long idProfession,
        Long typeVoie,
        @Size(max = 200) String adrClient,
        @Pattern(regexp = "^[0-9]{5}$", message = "Code postal à 5 chiffres requis") String codeP
    ) {}

    public record ClientDto(
        Long idClient,
        String typeDoc,
        String identifiant,
        String nomClient,
        String tel,
        String mail,
        Long idProfession,
        String codeP
    ) {}

    private final ClientRepository clientRepository;

    public ClientController(ClientRepository clientRepository) {
        this.clientRepository = clientRepository;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<PageResponse<ClientDto>> rechercher(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long scoped = principal.hasAllAgenciesScope() ? agenceId : principal.agenceId();
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        Page<Client> res = clientRepository.searchScoped(scoped, query, PageRequest.of(page, size));
        return ResponseEntity.ok(new PageResponse<>(
            res.getContent().stream().map(this::toDto).toList(),
            res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        ));
    }

    /** Recherche client par numéro de pièce d'identité (utilisée par Assistance Voyage étape 1). */
    @GetMapping("/par-piece/{identifiant}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<ClientDto> rechercherParPiece(
        @PathVariable @NotBlank @Size(min = 4, max = 40) String identifiant,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        String q = identifiant.trim().toUpperCase();
        Optional<Client> found = clientRepository.findByIdentifiantIgnoreCase(q);
        return found.map(c -> ResponseEntity.ok(toDto(c)))
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<ClientDto> creer(
        @Valid @RequestBody ClientCreateRequest req,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        String numPiece = req.identifiant().trim().toUpperCase();
        if (clientRepository.existsByIdentifiantIgnoreCase(numPiece)) {
            throw new IllegalStateException("Un client existe déjà avec ce numéro de pièce d'identité.");
        }

        Client client = new Client();
        client.setTypeDoc(req.typeDoc());
        client.setIdentifiant(numPiece);
        client.setNomClient(req.nomClient().trim());
        client.setTel(req.tel().trim());
        client.setMail(req.mail());
        client.setIdProfession(req.idProfession());
        client.setTypeVoie(req.typeVoie());
        client.setAdrClient(req.adrClient());
        client.setCodeP(req.codeP());

        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(clientRepository.save(client)));
    }

    private ClientDto toDto(Client c) {
        return new ClientDto(
            c.getIdClient(), c.getTypeDoc(), c.getIdentifiant(),
            c.getNomClient(), c.getTel(), c.getMail(),
            c.getIdProfession(), c.getCodeP()
        );
    }
}
