package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.Client;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClientRepository extends JpaRepository<Client, Long> {
    boolean existsByIdentifiantIgnoreCase(String identifiant);

    @Query("""
        SELECT c FROM Client c
        WHERE (:q IS NULL OR LOWER(c.nomClient) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.identifiant) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.idClient DESC
    """)
    Page<Client> searchScoped(@Param("agenceId") Long agenceId, @Param("q") String q, Pageable pageable);

    Optional<Client> findByIdentifiantIgnoreCase(String identifiant);
}
