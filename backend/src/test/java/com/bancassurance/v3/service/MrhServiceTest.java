package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.MrhDtos.MrhDevisCreateRequest;
import com.bancassurance.v3.entity.TarifMrh;
import com.bancassurance.v3.exception.MrhTarifNonDisponibleException;
import com.bancassurance.v3.repository.MrhContratRepository;
import com.bancassurance.v3.repository.MrhDevisRepository;
import com.bancassurance.v3.repository.TarifMrhRepository;
import com.bancassurance.v3.repository.TauxgarMrhRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MrhServiceTest {

    @Mock
    private MrhDevisRepository devisRepository;

    @Mock
    private MrhContratRepository contratRepository;

    @Mock
    private TarifMrhRepository tarifMrhRepository;

    @Mock
    private TauxgarMrhRepository tauxgarMrhRepository;

    @Mock
    private MrhTarifService tarifService;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private MrhService mrhService;

    @InjectMocks
    private MrhTarifService mrhTarifService;

    private UserPrincipal admin() {
        return new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L,
            List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES"));
    }

    private MrhDevisCreateRequest reqDevis() {
        return new MrhDevisCreateRequest(
            "PROP-001",
            BigDecimal.valueOf(100000),
            BigDecimal.valueOf(150.000),
            BigDecimal.valueOf(150.000),
            LocalDate.now(),
            LocalDate.now().plusYears(1),
            "BROUILLON",
            "MRH",
            "POL-001",
            1L,
            3L,
            1L,
            1L,
            "ANNUEL"
        );
    }

    @Test
    void creerDevis_genereDEV_MRH() {
        when(tarifService.calculerPrime(eq("PAC"), any())).thenReturn(BigDecimal.valueOf(150.000));
        when(devisRepository.existsByNProposition("PROP-001")).thenReturn(false);

        var dto = mrhService.creerDevis(reqDevis(), admin());

        assertEquals("PROP-001", dto.nProposition());
        assertEquals(150.000, dto.primeTot().doubleValue());
        verify(devisRepository).save(any());
        verify(auditService).enregistrer(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void calculerPrime_grilleAbsente_lance501() {
        when(tarifMrhRepository.findFirstByOrderByIdTarifMrhAsc()).thenReturn(Optional.empty());

        MrhDevisCreateRequest req = reqDevis();

        assertThrows(MrhTarifNonDisponibleException.class, () ->
            mrhTarifService.calculerPrime("PAC", req)
        );
    }

    @Test
    void calculerPrime_grillePresente_calculePrime() {
        TarifMrh grille = new TarifMrh();
        grille.setPrixPiece(BigDecimal.valueOf(100.000));
        grille.setPrmAssh(BigDecimal.ZERO);
        grille.setPrmScolaire(BigDecimal.ZERO);
        grille.setRedAppartement(BigDecimal.ZERO);
        grille.setMajorInhab(BigDecimal.ZERO);

        when(tarifMrhRepository.findFirstByOrderByIdTarifMrhAsc()).thenReturn(Optional.of(grille));
        when(tauxgarMrhRepository.findAll()).thenReturn(List.of());

        BigDecimal prime = mrhTarifService.calculerPrime("PAC", reqDevis());

        assertEquals(BigDecimal.valueOf(100.000).setScale(3), prime);
    }
}