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
            1L, "Tunis", BigDecimal.valueOf(100000), BigDecimal.valueOf(20000),
            12, "2026-12-17", "2027-12-17", "12345678901234567890",
            "ETU", false, false, false, false, false, false, false,
            BigDecimal.ZERO, BigDecimal.ZERO
        );
    }

    @Test
    void creerDevis_genereDEV_MRH() {
        when(devisRepository.prochainSourceId()).thenReturn(1L);
        when(tarifService.calculerPrime(eq("ETU"), any())).thenReturn(BigDecimal.valueOf(150.000));

        var dto = mrhService.creerDevis(reqDevis(), admin());

        assertEquals("DEV-MRH-1", dto.numeroDevis());
        assertEquals(1L, dto.sourceId());
        verify(devisRepository).save(any());
        verify(auditService).enregistrer(any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void calculerPrime_grilleAbsente_lance501() {
        when(tarifMrhRepository.findByPackCode(eq("INCONNU"))).thenReturn(Optional.empty());

        MrhDevisCreateRequest req = reqDevis();

        assertThrows(MrhTarifNonDisponibleException.class, () ->
            mrhTarifService.calculerPrime("INCONNU", req)
        );
    }

    @Test
    void calculerPrime_grillePresente_calculePrime() {
        TarifMrh grille = new TarifMrh();
        grille.setActif(true);
        grille.setPrixPiece(BigDecimal.valueOf(100.000));

        when(tarifMrhRepository.findByPackCode(eq("ETU"))).thenReturn(Optional.of(grille));
        when(tauxgarMrhRepository.findByPackCodeAndActifTrueOrderByOrdreAffichage(eq("ETU")))
            .thenReturn(List.of());

        BigDecimal prime = mrhTarifService.calculerPrime("ETU", reqDevis());

        assertEquals(BigDecimal.valueOf(100.000).setScale(3), prime);
    }
}
