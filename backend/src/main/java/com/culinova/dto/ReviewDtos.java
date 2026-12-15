package com.culinova.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class ReviewDtos {

    private ReviewDtos() {}

    public record CreateDishReviewRequest(
            Long parentId,
            @Min(value = 1, message = "Số sao đánh giá phải từ 1 đến 5.")
            @Max(value = 5, message = "Số sao đánh giá phải từ 1 đến 5.")
            Integer rating,
            @NotBlank(message = "Nội dung bình luận không được để trống.")
            String comment
    ) {}

    public record UpdateDishReviewRequest(
            @Min(value = 1, message = "Số sao đánh giá phải từ 1 đến 5.")
            @Max(value = 5, message = "Số sao đánh giá phải từ 1 đến 5.")
            Integer rating,
            @NotBlank(message = "Nội dung bình luận không được để trống.")
            String comment
    ) {}

    public record DishReviewItemDto(
            Long id,
            Long dishId,
            Long userId,
            String userName,
            String userAvatarUrl,
            boolean isAuthor,
            Long parentId,
            Integer rating,
            String comment,
            boolean isHidden,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<DishReviewItemDto> replies
    ) {}

    public record DishReviewPageResponse(
            Long dishId,
            BigDecimal avgRating,
            Integer reviewCount,
            Map<Integer, Long> ratingDistribution,
            int page,
            int size,
            long totalElements,
            int totalPages,
            List<DishReviewItemDto> reviews
    ) {}

    public record SiteReviewUpsertRequest(
            @NotNull(message = "Vui lòng chọn số sao đánh giá.")
            @Min(value = 1, message = "Số sao đánh giá phải từ 1 đến 5.")
            @Max(value = 5, message = "Số sao đánh giá phải từ 1 đến 5.")
            Integer rating,
            List<String> tags,
            @Size(max = 1000, message = "Nhận xét không được vượt quá 1000 ký tự.")
            String comment
    ) {}

    public record SiteReviewItemDto(
            Long id,
            Long userId,
            String userName,
            String userAvatarUrl,
            Integer rating,
            List<String> tags,
            String comment,
            boolean isFeatured,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record SiteReviewsResponse(
            BigDecimal avgRating,
            long totalReviews,
            List<SiteReviewItemDto> featuredReviews
    ) {}

    public record AdminModerateReviewRequest(
            Boolean isHidden,
            Boolean isFeatured
    ) {}

    public record AdminModerateReviewResponse(
            String type,
            Long id,
            Boolean isHidden,
            Boolean isFeatured,
            Long dishId,
            BigDecimal dishAvgRating,
            Integer dishReviewCount
    ) {}
}

