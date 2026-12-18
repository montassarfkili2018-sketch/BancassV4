package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhProposition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MrhPropositionRepository extends JpaRepository<MrhProposition, Long> {
}
