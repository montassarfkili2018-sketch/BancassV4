package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.DetailAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des détails Avenir Jeunesse — mappé sur la table legacy DETAIL_AVJ.
 * PK par SEQUENCE ID_DETAIL_AVJ (pas de MAX+1).
 */
@Repository
public interface DetailAvjRepository extends JpaRepository<DetailAvj, Long> {

    /** Détail par identifiant (ID_DETAIL_AVJ). */
    Optional<DetailAvj> findByIdDetailAvj(Long idDetailAvj);
}