package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.Agence;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface AgencyRepository extends JpaRepository<Agence, Long> {
    @EntityGraph(attributePaths = {"societe"})
    @Query("SELECT a FROM Agence a WHERE a.actif = 1 ORDER BY a.codeAgence ASC")
    List<Agence> findAllActiveOrderByCodeAgenceAsc();
}
