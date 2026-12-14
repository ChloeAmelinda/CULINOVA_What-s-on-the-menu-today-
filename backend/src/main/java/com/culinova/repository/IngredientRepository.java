package com.culinova.repository;

import com.culinova.entity.Ingredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {

    Optional<Ingredient> findByNameIgnoreCase(String name);

    List<Ingredient> findAllByOrderByCategoryAscNameAsc();

    @Query(value = """
            SELECT iht.ingredient_id, ht.name, CAST(ht.type AS VARCHAR)
            FROM ingredient_health_tags iht
            JOIN health_tags ht ON ht.id = iht.health_tag_id
            ORDER BY iht.ingredient_id ASC, ht.id ASC
            """, nativeQuery = true)
    List<Object[]> findAllIngredientHealthTagNames();
}

