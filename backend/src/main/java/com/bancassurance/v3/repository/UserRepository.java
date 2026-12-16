package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.Utilisateur;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<Utilisateur, Integer> {
    @EntityGraph(attributePaths = {"profil", "agence", "agence.societe"})
    Optional<Utilisateur> findByLoginIgnoreCase(String login);

    @EntityGraph(attributePaths = {"profil", "agence", "agence.societe"})
    @Query("SELECT u FROM Utilisateur u WHERE u.idUtilisateurs = :id")
    Optional<Utilisateur> findByIdWithAssociations(@Param("id") Integer id);

    boolean existsByLoginIgnoreCase(String login);
    boolean existsByMailIgnoreCase(String mail);

    @EntityGraph(attributePaths = {"profil", "agence"})
    @Query("""
        SELECT u FROM Utilisateur u
        WHERE (:agenceId IS NULL OR u.agence.id = :agenceId)
          AND (:situation IS NULL OR u.situation = :situation)
          AND (:q IS NULL OR LOWER(u.nom) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(u.login) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(u.prenom) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY u.idUtilisateurs DESC
    """)
    Page<Utilisateur> searchScoped(
        @Param("agenceId") Integer agenceId,
        @Param("situation") Integer situation,
        @Param("q") String q,
        Pageable pageable
    );
}
