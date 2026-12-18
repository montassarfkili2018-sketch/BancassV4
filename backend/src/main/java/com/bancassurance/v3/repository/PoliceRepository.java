package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.Police;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PoliceRepository extends JpaRepository<Police, String> {

    @Query("SELECT p FROM Police p WHERE p.nPolice = :nPolice")
    Optional<Police> findByNPolice(@Param("nPolice") String nPolice);

    @Query("SELECT p FROM Police p WHERE LOWER(p.nPolice) LIKE LOWER(CONCAT('%', :q, '%'))")
    List<Police> findByNPoliceContainingIgnoreCase(@Param("q") String q);
}