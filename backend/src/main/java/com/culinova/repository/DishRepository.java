package com.culinova.repository;

import com.culinova.entity.Dish;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface DishRepository extends JpaRepository<Dish, Long> {

    /**
     * BR-04: Lọc cứng dị ứng (Hard Filter) 100% ở tầng SQL bằng NOT EXISTS.
     * Truyền "" cho bộ lọc chuỗi không dùng, -1 cho maxBudgetVnd nếu không giới hạn,
     * và hasAllergies=false (cùng allergyIds=List.of(-1L)) khi không có dị ứng.
     */
    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status = 'APPROVED'
              AND (:itemType = '' OR d.item_type = :itemType)
              AND (:cuisineType = '' OR d.cuisine_type = CAST(:cuisineType AS cuisine_type))
              AND (:mode = '' OR d.mode = 'BOTH' OR d.mode = CAST(:mode AS dish_mode))
              AND (:maxBudgetVnd < 0 OR (
                    CASE
                      WHEN :mode = 'EAT_OUT' THEN COALESCE(d.eat_out_min_price_vnd, d.estimated_cook_price_vnd, 0)
                      ELSE COALESCE(d.estimated_cook_price_vnd, d.eat_out_min_price_vnd, 0)
                    END <= :maxBudgetVnd
                  ))
              AND (:search = '' OR LOWER(d.name) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (
                    :hasAllergies = FALSE
                    OR NOT EXISTS (
                        SELECT 1
                        FROM dish_ingredients di
                        JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
                        JOIN health_tags ht ON ht.id = iht.health_tag_id
                        WHERE di.dish_id = d.id
                          AND ht.type = 'ALLERGY'
                          AND ht.id IN (:allergyIds)
                    )
                  )
            ORDER BY d.is_representative DESC, d.id ASC
            """, nativeQuery = true)
    List<Dish> findSafeApprovedDishes(
            @Param("itemType") String itemType,
            @Param("cuisineType") String cuisineType,
            @Param("mode") String mode,
            @Param("maxBudgetVnd") BigDecimal maxBudgetVnd,
            @Param("search") String search,
            @Param("hasAllergies") boolean hasAllergies,
            @Param("allergyIds") List<Long> allergyIds
    );

    /**
     * BR-08: Khi người dùng tìm kiếm đích danh món có chứa thành phần dị ứng,
     * truy vấn các món bị chặn để hiển thị cảnh báo đỏ + gợi ý 2-3 món thay thế an toàn.
     */
    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status = 'APPROVED'
              AND (:itemType = '' OR d.item_type = :itemType)
              AND LOWER(d.name) LIKE LOWER(CONCAT('%', :search, '%'))
              AND EXISTS (
                    SELECT 1
                    FROM dish_ingredients di
                    JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
                    JOIN health_tags ht ON ht.id = iht.health_tag_id
                    WHERE di.dish_id = d.id
                      AND ht.type = 'ALLERGY'
                      AND ht.id IN (:allergyIds)
                  )
            ORDER BY d.id ASC
            LIMIT 5
            """, nativeQuery = true)
    List<Dish> findBlockedSearchMatches(
            @Param("itemType") String itemType,
            @Param("search") String search,
            @Param("allergyIds") List<Long> allergyIds
    );

    /**
     * BR-08: Tìm 3 lựa chọn thay thế an toàn có cùng item_type, status='APPROVED',
     * không chứa chất dị ứng (NOT EXISTS) và có mức giá gần nhất.
     */
    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status = 'APPROVED'
              AND d.item_type = :itemType
              AND d.id <> :excludeDishId
              AND NOT EXISTS (
                    SELECT 1
                    FROM dish_ingredients di
                    JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
                    JOIN health_tags ht ON ht.id = iht.health_tag_id
                    WHERE di.dish_id = d.id
                      AND ht.type = 'ALLERGY'
                      AND ht.id IN (:allergyIds)
                  )
            ORDER BY ABS(COALESCE(d.estimated_cook_price_vnd, d.eat_out_min_price_vnd, 0) - :targetPriceVnd) ASC,
                     d.is_representative DESC,
                     d.id ASC
            LIMIT 3
            """, nativeQuery = true)
    List<Dish> findSafeAlternatives(
            @Param("itemType") String itemType,
            @Param("excludeDishId") Long excludeDishId,
            @Param("targetPriceVnd") BigDecimal targetPriceVnd,
            @Param("allergyIds") List<Long> allergyIds
    );

    /**
     * BR-05 & BR-04: Lấy danh sách món đại diện (is_representative = TRUE, status = 'APPROVED')
     * đã lọc sạch 100% dị ứng ở tầng SQL bằng NOT EXISTS cho Vòng quay Random.
     */
    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status = 'APPROVED'
              AND d.is_representative = TRUE
              AND d.item_type = :itemType
              AND (
                    :hasAllergies = FALSE
                    OR NOT EXISTS (
                        SELECT 1
                        FROM dish_ingredients di
                        JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
                        JOIN health_tags ht ON ht.id = iht.health_tag_id
                        WHERE di.dish_id = d.id
                          AND ht.type = 'ALLERGY'
                          AND ht.id IN (:allergyIds)
                    )
                  )
            ORDER BY d.id ASC
            """, nativeQuery = true)
    List<Dish> findRepresentativeSafeDishes(
            @Param("itemType") String itemType,
            @Param("hasAllergies") boolean hasAllergies,
            @Param("allergyIds") List<Long> allergyIds
    );

    /**
     * UC03 & BR-03: Tìm 3 lựa chọn thay thế an toàn vừa túi tiền (<= maxBudgetVnd)
     * cùng item_type và sạch dị ứng khi kết quả Vòng quay vượt ngân sách.
     */
    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status = 'APPROVED'
              AND d.item_type = :itemType
              AND d.id <> :excludeDishId
              AND (
                    CASE
                      WHEN :mode = 'EAT_OUT' THEN COALESCE(d.eat_out_min_price_vnd, d.estimated_cook_price_vnd, 0)
                      ELSE COALESCE(d.estimated_cook_price_vnd, d.eat_out_min_price_vnd, 0)
                    END <= :maxBudgetVnd
                  )
              AND (
                    :hasAllergies = FALSE
                    OR NOT EXISTS (
                        SELECT 1
                        FROM dish_ingredients di
                        JOIN ingredient_health_tags iht ON iht.ingredient_id = di.ingredient_id
                        JOIN health_tags ht ON ht.id = iht.health_tag_id
                        WHERE di.dish_id = d.id
                          AND ht.type = 'ALLERGY'
                          AND ht.id IN (:allergyIds)
                    )
                  )
            ORDER BY (
                    CASE
                      WHEN :mode = 'EAT_OUT' THEN COALESCE(d.eat_out_min_price_vnd, d.estimated_cook_price_vnd, 0)
                      ELSE COALESCE(d.estimated_cook_price_vnd, d.eat_out_min_price_vnd, 0)
                    END
                  ) DESC,
                  d.is_representative DESC,
                  d.id ASC
            LIMIT 3
            """, nativeQuery = true)
    List<Dish> findBudgetFriendlyAlternatives(
            @Param("itemType") String itemType,
            @Param("excludeDishId") Long excludeDishId,
            @Param("mode") String mode,
            @Param("maxBudgetVnd") BigDecimal maxBudgetVnd,
            @Param("hasAllergies") boolean hasAllergies,
            @Param("allergyIds") List<Long> allergyIds
    );

    @Query(value = """
            SELECT d.* FROM dishes d
            WHERE d.status IN ('APPROVED', 'PENDING')
              AND LOWER(d.name) LIKE LOWER(CONCAT('%', :name, '%'))
            ORDER BY CASE WHEN LOWER(d.name) = LOWER(:name) THEN 0 ELSE 1 END, d.id ASC
            LIMIT 5
            """, nativeQuery = true)
    List<Dish> findDuplicateCandidates(@Param("name") String name);

    List<Dish> findByAuthorIdOrderByCreatedAtDesc(Long authorId);

    List<Dish> findByStatusOrderByCreatedAtDesc(com.culinova.entity.enums.DishStatus status);

    List<Dish> findAllByOrderByCreatedAtDesc();

    long countByStatus(com.culinova.entity.enums.DishStatus status);

    long countByStatusAndItemType(com.culinova.entity.enums.DishStatus status,
                                  com.culinova.entity.enums.ItemType itemType);
}

