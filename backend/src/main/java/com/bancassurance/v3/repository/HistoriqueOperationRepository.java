package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.HistoriqueOperation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface HistoriqueOperationRepository extends JpaRepository<HistoriqueOperation, Long> {
    Page<HistoriqueOperation> findByAgenceIdOrderByIdDesc(Long agenceId, Pageable pageable);

    @Query("SELECT h FROM HistoriqueOperation h WHERE (:agenceId IS NULL OR h.agenceId = :agenceId) ORDER BY h.id DESC")
    List<HistoriqueOperation> findLatest(@Param("agenceId") Long agenceId, Pageable pageable);
}
