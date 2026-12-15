package com.culinova.controller;

import com.culinova.dto.ReviewDtos.*;
import com.culinova.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/dishes/{id}/reviews")
    public DishReviewPageResponse getDishReviews(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return reviewService.getDishReviews(id, page, size);
    }

    @PostMapping("/dishes/{id}/reviews")
    public ResponseEntity<DishReviewItemDto> createDishReview(
            @PathVariable Long id,
            @Valid @RequestBody CreateDishReviewRequest req,
            Authentication auth) {
        DishReviewItemDto created = reviewService.createDishReview(id, (Long) auth.getPrincipal(), req);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/dishes/{id}/reviews/{reviewId}")
    public DishReviewItemDto updateDishReview(
            @PathVariable Long id,
            @PathVariable Long reviewId,
            @Valid @RequestBody UpdateDishReviewRequest req,
            Authentication auth) {
        return reviewService.updateDishReview(id, reviewId, (Long) auth.getPrincipal(), req);
    }

    @DeleteMapping("/dishes/{id}/reviews/{reviewId}")
    public Map<String, Object> deleteDishReview(
            @PathVariable Long id,
            @PathVariable Long reviewId,
            Authentication auth) {
        reviewService.deleteDishReview(id, reviewId, (Long) auth.getPrincipal());
        return Map.of("deleted", true, "id", reviewId, "dishId", id);
    }

    @GetMapping("/site-reviews")
    public SiteReviewsResponse getSiteReviews() {
        return reviewService.getSiteReviews();
    }

    @PostMapping("/site-reviews")
    public SiteReviewItemDto upsertSiteReview(
            @Valid @RequestBody SiteReviewUpsertRequest req,
            Authentication auth) {
        return reviewService.upsertSiteReview((Long) auth.getPrincipal(), req);
    }
}

