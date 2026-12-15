package com.culinova.repository;

import com.culinova.entity.SiteReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SiteReviewRepository extends JpaRepository<SiteReview, Long> {

    interface SiteRatingStatsProjection {
        Double getAvgRating();
        Long getTotalReviews();
    }

    Optional<SiteReview> findByUserId(Long userId);

    @Query("""
            SELECT sr FROM SiteReview sr
            JOIN FETCH sr.user
            WHERE sr.featured = true
            ORDER BY sr.createdAt DESC
            """)
    List<SiteReview> findFeaturedWithUser();

    @Query("""
            SELECT AVG(sr.rating) AS avgRating, COUNT(sr.id) AS totalReviews
            FROM SiteReview sr
            """)
    SiteRatingStatsProjection getSiteRatingStats();
}

