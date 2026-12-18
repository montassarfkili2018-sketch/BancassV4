package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.EncaissementDtos.EncaissementRequest;
import com.bancassurance.v3.entity.Contrat;
import com.bancassurance.v3.entity.Encaissement;
import com.bancassurance.v3.repository.ContratRepository;
import com.bancassurance.v3.repository.EncaissementRepository;
import com.bancassurance.v3.repository.QuittanceRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EncaissementsServiceTest {

    @Mock EncaissementRepository encaissementRepository;
    @Mock QuittanceRepository quittanceRepository;
    @Mock ContratRepository contratRepository;
    @Mock AuditService auditService;

    @InjectMocks EncaissementsService service;

    @Test
    void doitRefuserEncaissementHorsAgence() {
        Contrat contrat = new Contrat();
        contrat.setNPolice("POL-10");
        contrat.setAgenceId(2L);
        contrat.setStatut("EN_ATTENTE_PAIEMENT");

        when(contratRepository.findByNumeroPolice("POL-10")).thenReturn(Optional.of(contrat));

        UserPrincipal chargeRabat = new UserPrincipal(5L, "charge.rabat", "CHARGE_CLIENTELE", 3L, List.of("FINANCE_ENCAISSEMENT"));
        EncaissementRequest req = new EncaissementRequest("POL-10", "ENCAISSEMENT_TERME", "ESPECES", new BigDecimal("500.00"), "REF-1", LocalDate.now(), "EN_COURS", 3L);

        assertThrows(AccessDeniedException.class, () -> service.enregistrerEncaissement(req, "idem-1", chargeRabat));
        verify(encaissementRepository, never()).save(any());
    }

    @Test
    void doitRetournerOperationExistanteSiMemeCleIdempotence() {
        Encaissement existing = new Encaissement();
        existing.setId(99L);
        existing.setNumeroQuittance("QUI-2026-ABCDEF");
        existing.setContratId("POL-10");
        existing.setMontant(new BigDecimal("1019.00"));

        when(encaissementRepository.findByIdempotencyKey("idem-unique-1")).thenReturn(Optional.of(existing));

        UserPrincipal admin = new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("FINANCE_ENCAISSEMENT", "SCOPE_ALL_AGENCIES"));
        EncaissementRequest req = new EncaissementRequest("POL-10", "ENCAISSEMENT_TERME", "VIREMENT", new BigDecimal("1019.00"), "REF-2", LocalDate.now(), "EN_COURS", 1L);

        var dto = service.enregistrerEncaissement(req, "idem-unique-1", admin);
        assertEquals("QUI-2026-ABCDEF", dto.numeroQuittance());
        verify(contratRepository, never()).save(any());
    }

    @Test
    void doitRefuserEncaissementSurContratAnnule() {
        Contrat contrat = new Contrat();
        contrat.setNPolice("POL-12");
        contrat.setAgenceId(1L);
        contrat.setStatut("ANNULE");

        when(contratRepository.findByNumeroPolice("POL-12")).thenReturn(Optional.of(contrat));

        UserPrincipal admin = new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("FINANCE_ENCAISSEMENT", "SCOPE_ALL_AGENCIES"));
        EncaissementRequest req = new EncaissementRequest("POL-12", "ENCAISSEMENT_TERME", "CHEQUE", new BigDecimal("300.00"), "CHQ-9", LocalDate.now(), "EN_COURS", 1L);

        assertThrows(IllegalStateException.class, () -> service.enregistrerEncaissement(req, null, admin));
    }
}
