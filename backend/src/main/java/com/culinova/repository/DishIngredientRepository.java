package com.culinova.repository;

import com.culinova.entity.DishIngredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DishIngredientRepository extends JpaRepository<DishIngredient, Long> {

    List<DishIngredient> findByDishIdOrderByIdAsc(Long dishId);

    boolean existsByIngredientId(Long ingredientId);

    void deleteByDishId(Long dishId);

    /** Lấy toàn bộ nhãn sức khỏe gắn với nguyên liệu của một tập món ăn trong 1 truy vấn duy nhất. */
    @Query(value = """
            SELECT di.dish_id, ht.id AS tag_id, ht.name AS tag_name,
                   CAST(ht.type AS VARCHAR) AS tag_type,
                   ht.warning_message, i.name AS ingredient_name
            FROM dish_ingredients di
            JOIN ingredients i ON i.id = di.ingredient_id
            JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
            JOIN health_tags ht ON ht.id = iht.health_tag_id
            WHERE di.dish_id IN (:dishIds)
            ORDER BY di.dish_id ASC, ht.id ASC
            """, nativeQuery = true)
    List<Object[]> findHealthTagRowsByDishIds(@Param("dishIds") List<Long> dishIds);
}

