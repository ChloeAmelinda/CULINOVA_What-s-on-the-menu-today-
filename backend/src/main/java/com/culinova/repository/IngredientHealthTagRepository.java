package com.culinova.repository;

import com.culinova.entity.IngredientHealthTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IngredientHealthTagRepository extends JpaRepository<IngredientHealthTag, IngredientHealthTag.Pk> {
    List<IngredientHealthTag> findByIngredientId(Long ingredientId);
    void deleteByIngredientId(Long ingredientId);
}

