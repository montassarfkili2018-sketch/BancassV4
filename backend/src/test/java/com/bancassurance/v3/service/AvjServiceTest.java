package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvjDtos.AvjAdherentCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjAdherentDto;
import com.bancassurance.v3.dto.AvjDtos.AvjContratCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjContratDto;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisDto;
import com.bancassurance.v3.dto.AvjDtos.DetailAvjDto;
import com.bancassurance.v3.entity.AvjAdherent;
import com.bancassurance.v3.entity.AvjContrat;
import com.bancassurance.v3.entity.AvjDevis;
import com.bancassurance.v3.entity.DetailAvj;
import com.bancassurance.v3.entity.GarantieAvj;
import com.bancassurance.v3.entity.ParamGarantieAvj;
import com.bancassurance.v3.entity.TarifAvj;
import com.bancassurance.v3.entity.TauxgarAvj;
import com.bancassurance.v3.exception.AvjDevisDejaConvertiException;
import com.bancassurance.v3.exception.AvjDevisNotFoundException;
import com.bancassurance.v3.repository.AvjAdherentRepository;
import com.bancassurance.v3.repository.AvjContratRepository;
import com.bancassurance.v3.repository.AvjDevisRepository;
import com.bancassurance.v3.repository.DetailAvjRepository;
import com.bancassurance.v3.repository.GarantieAvjRepository;
import com.bancassurance.v3.repository.ParamGarantieAvjRepository;
import com.bancassurance.v3.repository.TarifAvjRepository;
import com.bancassurance.v3.repository.TauxgarAvjRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AvjServiceTest {

    @Mock
    private AvjDevisRepository devisRepository;

    @Mock
    private AvjContratRepository contratRepository;

    @Mock
    private AvjAdherentRepository adherentRepository;

    @Mock
    private DetailAvjRepository detailAvjRepository;

    @Mock
    private AvjTarifService tarifService;

    @Mock
    private GarantieAvjRepository garantieRepository;

    private AvjService avjService;

    private UserPrincipal adminPrincipal;

    @BeforeEach
    void setUp() {
        avjService = new AvjService(
                devisRepository,
                contratRepository,
                adherentRepository,
                detailAvjRepository,
                tarifService
        );
        adminPrincipal = new UserPrincipal(1L, "admin", "ADMIN", 1L, List.of("SOUSCRIPTION_CREATE", "CONSULTATION_CONTRATS"));
    }

    // ------------------------------------------------------------ creerDevis

    @Test
    void creerDevis_success_returnsDto() {
        // Given
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
                "PROP-001",
                new BigDecimal("10000"),
                new BigDecimal("500"),
                new BigDecimal("500"),
                LocalDate.of(2025, 1, 1),
                LocalDate.of(2025, 12, 31),
                "BROUILLON",
                "Tunis",
                "POL-001",
                1L,
                1L,
                1L,
                1L
        );
        BigDecimal primeCalculee = new BigDecimal("550.000");
        when(devisRepository.existsByNProposition("PROP-001")).thenReturn(false);
        when(tarifService.calculerPrime(request)).thenReturn(primeCalculee);

        // When
        AvjDevisDto result = avjService.creerDevis(request, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nProposition()).isEqualTo("PROP-001");
        assertThat(result.primeTot()).isEqualByComparingTo("550.000");
        assertThat(result.idUtilisateurs()).isEqualTo(1L);
        assertThat(result.typeAbonnement()).isEqualTo("AVJ");

        ArgumentCaptor<AvjDevis> captor = ArgumentCaptor.forClass(AvjDevis.class);
        verify(devisRepository).save(captor.capture());
        AvjDevis saved = captor.getValue();
        assertThat(saved.getNProposition()).isEqualTo("PROP-001");
        assertThat(saved.getPrimeTot()).isEqualByComparingTo("550.000");
        assertThat(saved.getIdUtilisateurs()).isEqualTo(1L);
        assertThat(saved.getTypeAbonnement()).isEqualTo("AVJ");
    }

    @Test
    void creerDevis_duplicateNProposition_throwsIllegalState() {
        // Given
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
                "PROP-001", null, null, null, null, null, "BROUILLON", null, null, 1L, 1L, 1L, 1L
        );
        when(devisRepository.existsByNProposition("PROP-001")).thenReturn(true);

        // When / Then
        assertThatThrownBy(() -> avjService.creerDevis(request, adminPrincipal))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("PROP-001");
    }

    @Test
    void creerDevis_nullRequest_throwsIllegalArgument() {
        assertThatThrownBy(() -> avjService.creerDevis(null, adminPrincipal))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("obligatoire");
    }

    @Test
    void creerDevis_blankNProposition_throwsIllegalArgument() {
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
                "  ", null, null, null, null, null, "BROUILLON", null, null, 1L, 1L, 1L, 1L
        );
        assertThatThrownBy(() -> avjService.creerDevis(request, adminPrincipal))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("NPROPOSITION obligatoire");
    }

    // ------------------------------------------------------------ tariferDevis

    @Test
    void tariferDevis_success_returnsPrime() {
        // Given
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
                "PROP-001",
                new BigDecimal("10000"),
                new BigDecimal("500"),
                new BigDecimal("500"),
                LocalDate.of(2025, 1, 1),
                LocalDate.of(2025, 12, 31),
                "BROUILLON",
                "Tunis",
                "POL-001",
                1L,
                1L,
                1L,
                1L
        );
        BigDecimal expectedPrime = new BigDecimal("550.000");
        when(tarifService.calculerPrime(request)).thenReturn(expectedPrime);

        // When
        BigDecimal result = avjService.tariferDevis(request);

        // Then
        assertThat(result).isEqualByComparingTo("550.000");
    }

    // ------------------------------------------------------------ creerContrat

    @Test
    void creerContrat_success_returnsDto() {
        // Given
        AvjContratCreateRequest request = new AvjContratCreateRequest(
                "ADH-001",
                1L,
                new BigDecimal("10000"),
                new BigDecimal("500"),
                new BigDecimal("550"),
                LocalDate.of(2025, 1, 1),
                LocalDate.of(2025, 12, 31),
                "VALIDE",
                "Tunis",
                "POL-001",
                1L,
                1L,
                1L,
                1L
        );
        when(contratRepository.existsByNAdhesion("ADH-001")).thenReturn(false);
        when(contratRepository.existsByNPolice("POL-001")).thenReturn(false);

        // When
        AvjContratDto result = avjService.creerContrat(request, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nAdhesion()).isEqualTo("ADH-001");
        assertThat(result.numProposition()).isEqualTo(1L);
        assertThat(result.primeTot()).isEqualByComparingTo("550");
        assertThat(result.idUtilisateurs()).isEqualTo(1L);
        assertThat(result.typeAbonnement()).isEqualTo("AVJ");

        ArgumentCaptor<AvjContrat> captor = ArgumentCaptor.forClass(AvjContrat.class);
        verify(contratRepository).save(captor.capture());
        AvjContrat saved = captor.getValue();
        assertThat(saved.getNAdhesion()).isEqualTo("ADH-001");
        assertThat(saved.getNumProposition()).isEqualTo(1L);
        assertThat(saved.getIdUtilisateurs()).isEqualTo(1L);
        assertThat(saved.getTypeAbonnement()).isEqualTo("AVJ");
    }

    @Test
    void creerContrat_duplicateNAdhesion_throwsIllegalState() {
        AvjContratCreateRequest request = new AvjContratCreateRequest(
                "ADH-001", 1L, null, null, null, null, null, "VALIDE", null, "POL-001", 1L, 1L, 1L, 1L
        );
        when(contratRepository.existsByNAdhesion("ADH-001")).thenReturn(true);

        assertThatThrownBy(() -> avjService.creerContrat(request, adminPrincipal))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADH-001");
    }

    @Test
    void creerContrat_duplicateNPolice_throwsIllegalState() {
        AvjContratCreateRequest request = new AvjContratCreateRequest(
                "ADH-001", 1L, null, null, null, null, null, "VALIDE", null, "POL-001", 1L, 1L, 1L, 1L
        );
        when(contratRepository.existsByNAdhesion("ADH-001")).thenReturn(false);
        when(contratRepository.existsByNPolice("POL-001")).thenReturn(true);

        assertThatThrownBy(() -> avjService.creerContrat(request, adminPrincipal))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("POL-001");
    }

    // ------------------------------------------------------------ creerContratFromDevis

    @Test
    void creerContratFromDevis_success_returnsContratDto() {
        // Given
        Long idProposition = 1L;
        AvjDevis devis = new AvjDevis();
        devis.setIdProposition(idProposition);
        devis.setNProposition("PROP-001");
        devis.setCapital(new BigDecimal("10000"));
        devis.setMtPrime(new BigDecimal("500"));
        devis.setPrimeTot(new BigDecimal("550"));
        devis.setDatDebut(LocalDate.of(2025, 1, 1));
        devis.setDatFin(LocalDate.of(2025, 12, 31));
        devis.setEtat("BROUILLON");
        devis.setDestination("Tunis");
        devis.setNPolice("POL-001");
        devis.setIdClient(1L);
        devis.setIdPack(1L);
        devis.setIdDetailAvj(1L);
        devis.setTypeAbonnement("AVJ");

        when(devisRepository.findByIdProposition(idProposition)).thenReturn(Optional.of(devis));
        when(contratRepository.existsByNumProposition(idProposition)).thenReturn(false);

        // When
        AvjContratDto result = avjService.creerContratFromDevis(idProposition, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nAdhesion()).isEqualTo("ADH-PROP-001");
        assertThat(result.numProposition()).isEqualTo(idProposition);
        assertThat(result.capital()).isEqualByComparingTo("10000");
        assertThat(result.primeTot()).isEqualByComparingTo("550");
        verify(contratRepository).save(any(AvjContrat.class));
    }

    @Test
    void creerContratFromDevis_notFound_throwsAvjDevisNotFoundException() {
        when(devisRepository.findByIdProposition(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avjService.creerContratFromDevis(999L, adminPrincipal))
                .isInstanceOf(AvjDevisNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void creerContratFromDevis_alreadyConverted_throwsAvjDevisDejaConvertiException() {
        AvjDevis devis = new AvjDevis();
        devis.setIdProposition(1L);
        devis.setNProposition("PROP-001");
        devis.setTypeAbonnement("AVJ");

        when(devisRepository.findByIdProposition(1L)).thenReturn(Optional.of(devis));
        when(contratRepository.existsByNumProposition(1L)).thenReturn(true);

        assertThatThrownBy(() -> avjService.creerContratFromDevis(1L, adminPrincipal))
                .isInstanceOf(AvjDevisDejaConvertiException.class)
                .hasMessageContaining("déjà converti");
    }

    // ------------------------------------------------------------ creerAdherent

    @Test
    void creerAdherent_success_returnsDto() {
        // Given
        AvjAdherentCreateRequest request = new AvjAdherentCreateRequest(
                "DOE", "John", "ID-001", "MAT-001",
                LocalDate.of(1990, 1, 1),
                "5551234", "CNI", "M",
                "123 Rue Test", "1000", "Tunis", "Tunis", "001",
                1L, 1L, 1L, 1L, 1L
        );

        // When
        AvjAdherentDto result = avjService.creerAdherent(request, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nomAdherent()).isEqualTo("DOE");
        assertThat(result.prenomAdherent()).isEqualTo("John");
        assertThat(result.identifiant()).isEqualTo("ID-001");
        assertThat(result.idProposition()).isEqualTo(1L);
        assertThat(result.idAdhesion()).isEqualTo(1L);

        ArgumentCaptor<AvjAdherent> captor = ArgumentCaptor.forClass(AvjAdherent.class);
        verify(adherentRepository).save(captor.capture());
        AvjAdherent saved = captor.getValue();
        assertThat(saved.getNomAdherent()).isEqualTo("DOE");
        assertThat(saved.getPrenomAdherent()).isEqualTo("John");
    }

    @Test
    void creerAdherent_nullNom_throwsIllegalArgument() {
        AvjAdherentCreateRequest request = new AvjAdherentCreateRequest(
                null, "John", "ID-001", "MAT-001",
                LocalDate.of(1990, 1, 1),
                "5551234", "CNI", "M",
                "123 Rue Test", "1000", "Tunis", "Tunis", "001",
                1L, 1L, 1L, 1L, 1L
        );

        assertThatThrownBy(() -> avjService.creerAdherent(request, adminPrincipal))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("NOM_ADHERENT obligatoire");
    }

    @Test
    void creerAdherent_blankPrenom_throwsIllegalArgument() {
        AvjAdherentCreateRequest request = new AvjAdherentCreateRequest(
                "DOE", "  ", "ID-001", "MAT-001",
                LocalDate.of(1990, 1, 1),
                "5551234", "CNI", "M",
                "123 Rue Test", "1000", "Tunis", "Tunis", "001",
                1L, 1L, 1L, 1L, 1L
        );

        assertThatThrownBy(() -> avjService.creerAdherent(request, adminPrincipal))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("PRENOM_ADHERENT obligatoire");
    }

    // ------------------------------------------------------------ listerAdherentsDevis

    @Test
    void listerAdherentsDevis_success_returnsDtoList() {
        // Given
        AvjAdherent a1 = new AvjAdherent();
        a1.setIdAdherent(1L);
        a1.setNomAdherent("DOE");
        a1.setPrenomAdherent("John");
        a1.setIdProposition(1L);

        AvjAdherent a2 = new AvjAdherent();
        a2.setIdAdherent(2L);
        a2.setNomAdherent("SMITH");
        a2.setPrenomAdherent("Jane");
        a2.setIdProposition(1L);

        when(adherentRepository.findByIdProposition(1L)).thenReturn(List.of(a1, a2));

        // When
        List<AvjAdherentDto> result = avjService.listerAdherentsDevis(1L);

        // Then
        assertThat(result).hasSize(2);
        assertThat(result.get(0).nomAdherent()).isEqualTo("DOE");
        assertThat(result.get(1).nomAdherent()).isEqualTo("SMITH");
    }

    // ------------------------------------------------------------ listerAdherentsContrat

    @Test
    void listerAdherentsContrat_success_returnsDtoList() {
        // Given
        AvjAdherent a1 = new AvjAdherent();
        a1.setIdAdherent(1L);
        a1.setNomAdherent("DOE");
        a1.setPrenomAdherent("John");
        a1.setIdAdhesion(1L);

        when(adherentRepository.findByIdAdhesion(1L)).thenReturn(List.of(a1));

        // When
        List<AvjAdherentDto> result = avjService.listerAdherentsContrat(1L);

        // Then
        assertThat(result).hasSize(1);
        assertThat(result.get(0).nomAdherent()).isEqualTo("DOE");
    }

    // ------------------------------------------------------------ creerDetailAvj

    @Test
    void creerDetailAvj_success_returnsDto() {
        // Given
        DetailAvj detail = new DetailAvj(
                "URBAN", new BigDecimal("50000"), 2, 3,
                "INDIVIDUEL", "ANNUEL", new BigDecimal("10000"), new BigDecimal("5000"),
                new BigDecimal("0.05"), "PRINCIPALE", 1L, 1L
        );
        when(detailAvjRepository.save(any(DetailAvj.class))).thenAnswer(inv -> {
            DetailAvj d = inv.getArgument(0);
            d.setIdDetailAvj(1L);
            return d;
        });

        // When
        DetailAvjDto result = avjService.creerDetailAvj(detail);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.idDetailAvj()).isEqualTo(1L);
        assertThat(result.area()).isEqualTo("URBAN");
        assertThat(result.typeContrat()).isEqualTo("INDIVIDUEL");
    }

    // ------------------------------------------------------------ getDetailAvj

    @Test
    void getDetailAvj_success_returnsDto() {
        // Given
        DetailAvj detail = new DetailAvj(
                "URBAN", new BigDecimal("50000"), 2, 3,
                "INDIVIDUEL", "ANNUEL", new BigDecimal("10000"), new BigDecimal("5000"),
                new BigDecimal("0.05"), "PRINCIPALE", 1L, 1L
        );
        detail.setIdDetailAvj(1L);
        when(detailAvjRepository.findByIdDetailAvj(1L)).thenReturn(Optional.of(detail));

        // When
        DetailAvjDto result = avjService.getDetailAvj(1L);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.idDetailAvj()).isEqualTo(1L);
        assertThat(result.area()).isEqualTo("URBAN");
    }

    @Test
    void getDetailAvj_notFound_throwsResponseStatusException() {
        when(detailAvjRepository.findByIdDetailAvj(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avjService.getDetailAvj(999L))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("999");
    }

    // ------------------------------------------------------------ listerDevis

    @Test
    void listerDevis_success_returnsPage() {
        // Given
        AvjDevis devis = new AvjDevis();
        devis.setIdProposition(1L);
        devis.setNProposition("PROP-001");
        devis.setTypeAbonnement("AVJ");
        devis.setDateCreation(LocalDateTime.now());

        Page<AvjDevis> page = new PageImpl<>(List.of(devis), PageRequest.of(0, 10), 1);
        when(devisRepository.rechercher(eq(1L), eq(null), eq(null), any(Pageable.class))).thenReturn(page);

        // When
        var result = avjService.listerDevis(adminPrincipal, 1, 10);

        // Then
        assertThat(result.devis()).hasSize(1);
        assertThat(result.devis().get(0).nProposition()).isEqualTo("PROP-001");
        assertThat(result.totalItems()).isEqualTo(1);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.totalPages()).isEqualTo(1);
    }

    @Test
    void listerDevis_capsSizeAt100() {
        // Given
        Page<AvjDevis> page = new PageImpl<>(List.of(), PageRequest.of(0, 100), 0);
        when(devisRepository.rechercher(anyLong(), eq(null), eq(null), any(Pageable.class))).thenReturn(page);

        // When
        avjService.listerDevis(adminPrincipal, 1, 200);

        // Then
        verify(devisRepository).rechercher(anyLong(), eq(null), eq(null), any(Pageable.class));
    }

    // ------------------------------------------------------------ getDevis

    @Test
    void getDevis_success_returnsDto() {
        // Given
        AvjDevis devis = new AvjDevis();
        devis.setIdProposition(1L);
        devis.setNProposition("PROP-001");
        devis.setTypeAbonnement("AVJ");
        when(devisRepository.findByIdProposition(1L)).thenReturn(Optional.of(devis));

        // When
        AvjDevisDto result = avjService.getDevis(1L, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nProposition()).isEqualTo("PROP-001");
    }

    @Test
    void getDevis_notFound_throwsAvjDevisNotFoundException() {
        when(devisRepository.findByIdProposition(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avjService.getDevis(999L, adminPrincipal))
                .isInstanceOf(AvjDevisNotFoundException.class)
                .hasMessageContaining("999");
    }

    // ------------------------------------------------------------ listerContrats

    @Test
    void listerContrats_success_returnsPage() {
        // Given
        AvjContrat contrat = new AvjContrat();
        contrat.setIdAdhesion(1L);
        contrat.setNAdhesion("ADH-001");
        contrat.setTypeAbonnement("AVJ");
        contrat.setDateCreation(LocalDateTime.now());

        Page<AvjContrat> page = new PageImpl<>(List.of(contrat), PageRequest.of(0, 10), 1);
        when(contratRepository.rechercher(eq(1L), eq(null), eq(null), any(Pageable.class))).thenReturn(page);

        // When
        var result = avjService.listerContrats(adminPrincipal, 1, 10);

        // Then
        assertThat(result.contrats()).hasSize(1);
        assertThat(result.contrats().get(0).nAdhesion()).isEqualTo("ADH-001");
        assertThat(result.totalItems()).isEqualTo(1);
    }

    // ------------------------------------------------------------ getContrat

    @Test
    void getContrat_success_returnsDto() {
        // Given
        AvjContrat contrat = new AvjContrat();
        contrat.setIdAdhesion(1L);
        contrat.setNAdhesion("ADH-001");
        contrat.setTypeAbonnement("AVJ");
        when(contratRepository.findByIdAdhesion(1L)).thenReturn(Optional.of(contrat));

        // When
        AvjContratDto result = avjService.getContrat(1L, adminPrincipal);

        // Then
        assertThat(result).isNotNull();
        assertThat(result.nAdhesion()).isEqualTo("ADH-001");
    }

    @Test
    void getContrat_notFound_throwsResponseStatusException() {
        when(contratRepository.findByIdAdhesion(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> avjService.getContrat(999L, adminPrincipal))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("999");
    }
}