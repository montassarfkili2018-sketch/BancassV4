package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvDtos.AvDevisCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvTarifRequest;
import com.bancassurance.v3.entity.TarifAssist;
import com.bancassurance.v3.repository.ContratAssistanceVoyageRepository;
import com.bancassurance.v3.repository.DevisAssistanceVoyageRepository;
import com.bancassurance.v3.repository.TarifAssistRepository;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.util.AgeCalculator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistanceVoyageServiceTest {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Mock
    private DevisAssistanceVoyageRepository devisRepository;

    @Mock
    private ContratAssistanceVoyageRepository contratRepository;

    @Mock
    private AvTarifService tarifService;

    @Mock
    private AuditService auditService;

    @Mock
    private TarifAssistRepository tarifRepository;

    @InjectMocks
    private AssistanceVoyageService service;

    @InjectMocks
    private AvTarifService tarifServiceInstance;

    private UserPrincipal admin() {
        return new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L,
            List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES"));
    }

    // ------------------------------------------------------------ AgeCalculator

    @Test
    void calculAge_30ans6mois_retourne_30_06() {
        String naissance = LocalDate.now().minusYears(30).minusMonths(6).format(FMT);

        Double age = AgeCalculator.calculerAge(naissance);

        assertEquals(30.06, age, 0.001);
    }

    @Test
    void calculAge_30ans0mois_retourne_30_00() {
        String naissance = LocalDate.now().minusYears(30).format(FMT);

        Double age = AgeCalculator.calculerAge(naissance);

        assertEquals(30.00, age, 0.001);
    }

    // ------------------------------------------------------------ AvTarifService

    @Test
    void calculerPrime_grilleAbsente_retourne501() {
        when(tarifRepository.findByIdDureeAndIdTypeAbonnement(any(), any()))
            .thenReturn(Optional.empty());

        AvTarifRequest request = new AvTarifRequest("1990-01-01", 30, "30J", null);

        Exception ex = assertThrows(Exception.class,
            () -> tarifServiceInstance.calculerPrime(request));

        assertTrue(ex instanceof org.springframework.web.server.ResponseStatusException);
        assertEquals(org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
            ((org.springframework.web.server.ResponseStatusException) ex).getStatusCode());
        verify(auditService, never()).enregistrer(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void calculerPrime_grillePresente_retournePrime() {
        TarifAssist grille = new TarifAssist();
        grille.setIdAssist(1L);
        grille.setIdDuree(30L);
        grille.setIdTypeAbonnement(null);
        grille.setPrime(new BigDecimal("50.00"));
        grille.setAgemin(null);
        grille.setAgemax(null);
        grille.setMajoration(null);

        when(tarifRepository.findByIdDureeAndIdTypeAbonnement(any(), any()))
            .thenReturn(Optional.of(grille));

        AvTarifRequest request = new AvTarifRequest(null, 30, "30J", null);

        BigDecimal prime = tarifServiceInstance.calculerPrime(request);

        assertEquals(new BigDecimal("50.00"), prime);
    }

    // ------------------------------------------------------------ AssistanceVoyageService.creerDevis

    private AvDevisCreateRequest reqDevis() {
        return new AvDevisCreateRequest(
            null, "CIN", "123456", "Nom", "Prenom", null, "1990-01-01", "M", "STANDARD",
            "France", "30J", "2027-01-01", "2027-12-31", 365, "1000.00", "50.00",
            "BROUILLON", null, 1L, 1L, 1L, "SOC", 1L, 1L, "PROD", "Assistance Voyage",
            1L, 1L, "INDIVIDUELLE", "ZONE1", 1, null, null, "Jean Prevenu", "0600000000"
        );
    }

    private void mockDevisRepoPourCreer() {
        when(devisRepository.prochainSourceId()).thenReturn(1L);
    }

    @Test
    void creerDevis_genereDEV_AV() {
        mockDevisRepoPourCreer();

        AvDevisCreateRequest request = reqDevis();
        assertNull(request.numeroPolice());

        var dto = service.creerDevis(request, admin());

        assertEquals("DEV-AV-1", dto.numeroPolice());
        assertEquals(1L, dto.id());
        verify(devisRepository).save(any());
        verify(auditService).enregistrer(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void creerDevis_nombrePersonnes1_genereAdherentParDefaut() {
        mockDevisRepoPourCreer();

        AvDevisCreateRequest request = reqDevis();
        assertNull(request.nombrePersonnes());

        var dto = service.creerDevis(request, admin());

        assertEquals(Integer.valueOf(1), dto.nombrePersonnes());
        verify(devisRepository).save(any());
        verify(auditService).enregistrer(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }
}
