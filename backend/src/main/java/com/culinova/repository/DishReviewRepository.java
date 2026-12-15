package com.culinova.repository;

import com.culinova.entity.DishReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DishReviewRepository extends JpaRepository<DishReview, Long> {

    interface RatingCountProjection {
        Integer getRating();
        Long getTotal();
    }

    interface DishRatingStatsProjection {
        Double getAvgRating();
        Long getReviewCount();
    }

    boolean existsByDishIdAndUserIdAndParentIdIsNull(Long dishId, Long userId);

    Optional<DishReview> findByIdAndDishId(Long id, Long dishId);

    @EntityGraph(attributePaths = {"user"})
    Page<DishReview> findByDishIdAndParentIsNullAndHiddenFalseOrderByCreatedAtDesc(Long dishId, Pageable pageable);

    @Query("""
            SELECT r FROM DishReview r
            JOIN FETCH r.user
            WHERE r.parent.id IN :parentIds
              AND r.hidden = false
            ORDER BY r.createdAt ASC
            """)
    List<DishReview> findVisibleRepliesByParentIds(@Param("parentIds") List<Long> parentIds);

    @Query("""
            SELECT r.rating AS rating, COUNT(r.id) AS total
            FROM DishReview r
            WHERE r.dish.id = :dishId
              AND r.parent IS NULL
              AND r.hidden = false
              AND r.rating IS NOT NULL
            GROUP BY r.rating
            """)
    List<RatingCountProjection> countRatingDistributionByDishId(@Param("dishId") Long dishId);

    @Query("""
            SELECT AVG(r.rating) AS avgRating, COUNT(r.id) AS reviewCount
            FROM DishReview r
            WHERE r.dish.id = :dishId
              AND r.parent IS NULL
              AND r.hidden = false
              AND r.rating IS NOT NULL
            """)
    DishRatingStatsProjection getDishRatingStats(@Param("dishId") Long dishId);
}

