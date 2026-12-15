package com.culinova.service;

import com.culinova.dto.ReviewDtos.*;
import com.culinova.entity.Dish;
import com.culinova.entity.DishReview;
import com.culinova.entity.SiteReview;
import com.culinova.entity.User;
import com.culinova.entity.enums.UserRole;
import com.culinova.exception.ApiException;
import com.culinova.repository.DishRepository;
import com.culinova.repository.DishReviewRepository;
import com.culinova.repository.DishReviewRepository.DishRatingStatsProjection;
import com.culinova.repository.DishReviewRepository.RatingCountProjection;
import com.culinova.repository.SiteReviewRepository;
import com.culinova.repository.SiteReviewRepository.SiteRatingStatsProjection;
import com.culinova.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class ReviewService {

    private static final int MIN_COMMENT_LEN = 5;
    private static final int MAX_COMMENT_LEN = 500;
    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_SITE_TAGS = 10;

    private final DishRepository dishRepo;
    private final UserRepository userRepo;
    private final DishReviewRepository dishReviewRepo;
    private final SiteReviewRepository siteReviewRepo;

    public ReviewService(
            DishRepository dishRepo,
            UserRepository userRepo,
            DishReviewRepository dishReviewRepo,
            SiteReviewRepository siteReviewRepo) {
        this.dishRepo = dishRepo;
        this.userRepo = userRepo;
        this.dishReviewRepo = dishReviewRepo;
        this.siteReviewRepo = siteReviewRepo;
    }

    @Transactional(readOnly = true)
    public DishReviewPageResponse getDishReviews(Long dishId, int page, int size) {
        Dish dish = findDishOrThrow(dishId);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));

        Page<DishReview> rootPage = dishReviewRepo
                .findByDishIdAndParentIsNullAndHiddenFalseOrderByCreatedAtDesc(dishId, PageRequest.of(safePage, safeSize));

        List<DishReview> rootReviews = rootPage.getContent();
        Map<Long, List<DishReviewItemDto>> repliesByParentId = new LinkedHashMap<>();
        Long dishAuthorId = dish.getAuthor() != null ? dish.getAuthor().getId() : null;

        if (!rootReviews.isEmpty()) {
            List<Long> rootIds = rootReviews.stream().map(DishReview::getId).toList();
            List<DishReview> replies = dishReviewRepo.findVisibleRepliesByParentIds(rootIds);
            for (DishReview reply : replies) {
                Long parentId = reply.getParent().getId();
                repliesByParentId
                        .computeIfAbsent(parentId, k -> new ArrayList<>())
                        .add(toDishReviewDto(reply, dishAuthorId, List.of()));
            }
        }

        List<DishReviewItemDto> reviewDtos = rootReviews.stream()
                .map(root -> toDishReviewDto(
                        root,
                        dishAuthorId,
                        repliesByParentId.getOrDefault(root.getId(), List.of())))
                .toList();

        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            distribution.put(star, 0L);
        }
        for (RatingCountProjection row : dishReviewRepo.countRatingDistributionByDishId(dishId)) {
            if (row.getRating() != null && row.getTotal() != null) {
                distribution.put(row.getRating(), row.getTotal());
            }
        }

        BigDecimal avgRating = dish.getAvgRating() != null
                ? dish.getAvgRating().setScale(2, RoundingMode.HALF_UP)
                : zeroRating();
        int reviewCount = dish.getReviewCount() != null ? dish.getReviewCount() : 0;

        return new DishReviewPageResponse(
                dishId,
                avgRating,
                reviewCount,
                distribution,
                safePage,
                safeSize,
                rootPage.getTotalElements(),
                rootPage.getTotalPages(),
                reviewDtos
        );
    }

    @Transactional
    public DishReviewItemDto createDishReview(Long dishId, Long currentUserId, CreateDishReviewRequest req) {
        User currentUser = findRegularUserOrThrow(currentUserId);
        Dish dish = findDishOrThrow(dishId);
        String normalizedComment = validateAndTrimComment(req != null ? req.comment() : null);

        Long dishAuthorId = dish.getAuthor() != null ? dish.getAuthor().getId() : null;
        DishReview review = new DishReview();
        review.setDish(dish);
        review.setUser(currentUser);
        review.setComment(normalizedComment);
        review.setHidden(false);

        if (req.parentId() == null) {
            if (Objects.equals(dishAuthorId, currentUser.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn không thể tự đánh giá sao công thức của chính mình");
            }
            if (dishReviewRepo.existsByDishIdAndUserIdAndParentIdIsNull(dishId, currentUser.getId())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn đã đánh giá món ăn này rồi. Bạn có thể chỉnh sửa đánh giá hiện có.");
            }
            Integer rating = validateRating(req.rating());
            review.setParent(null);
            review.setRating(rating);
        } else {
            DishReview parent = dishReviewRepo.findByIdAndDishId(req.parentId(), dishId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bình luận gốc để trả lời."));
            if (parent.getParent() != null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ trả lời bình luận lồng 1 cấp.");
            }
            if (parent.isHidden()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể trả lời bình luận đã bị ẩn.");
            }
            review.setParent(parent);
            review.setRating(null);
        }

        DishReview saved = dishReviewRepo.saveAndFlush(review);
        if (saved.getParent() == null) {
            recalculateDishRating(dish);
        }
        return toDishReviewDto(saved, dishAuthorId, List.of());
    }

    @Transactional
    public DishReviewItemDto updateDishReview(Long dishId, Long reviewId, Long currentUserId, UpdateDishReviewRequest req) {
        findRegularUserOrThrow(currentUserId);
        DishReview review = dishReviewRepo.findByIdAndDishId(reviewId, dishId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá hoặc bình luận."));

        if (!Objects.equals(review.getUser().getId(), currentUserId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền chỉnh sửa bình luận của người khác.");
        }

        String normalizedComment = validateAndTrimComment(req != null ? req.comment() : null);
        review.setComment(normalizedComment);

        if (review.getParent() == null) {
            review.setRating(validateRating(req.rating()));
        } else {
            review.setRating(null);
        }
        review.setUpdatedAt(LocalDateTime.now());

        DishReview saved = dishReviewRepo.saveAndFlush(review);
        if (saved.getParent() == null) {
            recalculateDishRating(saved.getDish());
        }

        Long dishAuthorId = saved.getDish().getAuthor() != null ? saved.getDish().getAuthor().getId() : null;
        return toDishReviewDto(saved, dishAuthorId, List.of());
    }

    @Transactional
    public void deleteDishReview(Long dishId, Long reviewId, Long currentUserId) {
        findRegularUserOrThrow(currentUserId);
        DishReview review = dishReviewRepo.findByIdAndDishId(reviewId, dishId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá hoặc bình luận."));

        if (!Objects.equals(review.getUser().getId(), currentUserId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền xóa bình luận của người khác.");
        }

        Dish dish = review.getDish();
        boolean isRoot = review.getParent() == null;
        dishReviewRepo.delete(review);
        dishReviewRepo.flush();

        if (isRoot) {
            recalculateDishRating(dish);
        }
    }

    @Transactional(readOnly = true)
    public SiteReviewsResponse getSiteReviews() {
        SiteRatingStatsProjection stats = siteReviewRepo.getSiteRatingStats();
        long totalReviews = stats != null && stats.getTotalReviews() != null ? stats.getTotalReviews() : 0L;
        BigDecimal avgRating = (stats != null && stats.getAvgRating() != null && totalReviews > 0)
                ? BigDecimal.valueOf(stats.getAvgRating()).setScale(2, RoundingMode.HALF_UP)
                : zeroRating();

        List<SiteReviewItemDto> featured = siteReviewRepo.findFeaturedWithUser().stream()
                .map(this::toSiteReviewDto)
                .toList();

        return new SiteReviewsResponse(avgRating, totalReviews, featured);
    }

    @Transactional
    public SiteReviewItemDto upsertSiteReview(Long currentUserId, SiteReviewUpsertRequest req) {
        User currentUser = findRegularUserOrThrow(currentUserId);
        Integer rating = validateRating(req != null ? req.rating() : null);

        List<String> cleanTags = normalizeTags(req.tags());
        String cleanComment = req.comment() != null && !req.comment().trim().isEmpty()
                ? req.comment().trim()
                : null;
        if (cleanComment != null && cleanComment.length() > 1000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nhận xét không được vượt quá 1000 ký tự.");
        }

        SiteReview review = siteReviewRepo.findByUserId(currentUser.getId())
                .orElseGet(() -> {
                    SiteReview sr = new SiteReview();
                    sr.setUser(currentUser);
                    sr.setFeatured(false);
                    return sr;
                });

        review.setRating(rating);
        review.setTags(cleanTags);
        review.setComment(cleanComment);
        review.setUpdatedAt(LocalDateTime.now());

        SiteReview saved = siteReviewRepo.save(review);
        return toSiteReviewDto(saved);
    }

    @Transactional
    public AdminModerateReviewResponse moderateReviewByAdmin(String rawType, Long id, AdminModerateReviewRequest req) {
        if (rawType == null || rawType.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Loại đánh giá phải là DISH hoặc SITE.");
        }
        String type = rawType.trim().toUpperCase(Locale.ROOT);

        if ("DISH".equals(type)) {
            if (req == null || req.isHidden() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng truyền trạng thái isHidden cho đánh giá món ăn.");
            }
            DishReview review = dishReviewRepo.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá món ăn."));
            review.setHidden(req.isHidden());
            review.setUpdatedAt(LocalDateTime.now());
            dishReviewRepo.saveAndFlush(review);

            Dish dish = review.getDish();
            recalculateDishRating(dish);

            return new AdminModerateReviewResponse(
                    "DISH",
                    review.getId(),
                    review.isHidden(),
                    null,
                    dish.getId(),
                    dish.getAvgRating(),
                    dish.getReviewCount()
            );
        }

        if ("SITE".equals(type)) {
            if (req == null || req.isFeatured() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng truyền trạng thái isFeatured cho đánh giá trang web.");
            }
            SiteReview siteReview = siteReviewRepo.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá trang web."));
            siteReview.setFeatured(req.isFeatured());
            siteReview.setUpdatedAt(LocalDateTime.now());
            siteReviewRepo.save(siteReview);

            return new AdminModerateReviewResponse(
                    "SITE",
                    siteReview.getId(),
                    null,
                    siteReview.isFeatured(),
                    null,
                    null,
                    null
            );
        }

        throw new ApiException(HttpStatus.BAD_REQUEST, "Loại đánh giá không hợp lệ. Chỉ hỗ trợ DISH hoặc SITE.");
    }

    private void recalculateDishRating(Dish dish) {
        DishRatingStatsProjection stats = dishReviewRepo.getDishRatingStats(dish.getId());
        long count = stats != null && stats.getReviewCount() != null ? stats.getReviewCount() : 0L;
        BigDecimal avg = (stats != null && stats.getAvgRating() != null && count > 0)
                ? BigDecimal.valueOf(stats.getAvgRating()).setScale(2, RoundingMode.HALF_UP)
                : zeroRating();

        dish.setAvgRating(avg);
        dish.setReviewCount((int) count);
        dishRepo.save(dish);
    }

    private Dish findDishOrThrow(Long dishId) {
        return dishRepo.findById(dishId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy món ăn hoặc đồ uống."));
    }

    private User findRegularUserOrThrow(Long userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để thực hiện thao tác này.");
        }
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Tài khoản không tồn tại."));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản của bạn đã bị khóa.");
        }
        if (user.getRole() != UserRole.USER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Chỉ tài khoản người dùng (USER) mới được phép thực hiện thao tác đánh giá.");
        }
        return user;
    }

    private Integer validateRating(Integer rating) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Số sao đánh giá phải từ 1 đến 5.");
        }
        return rating;
    }

    private String validateAndTrimComment(String rawComment) {
        String trimmed = rawComment != null ? rawComment.trim() : "";
        if (trimmed.length() < MIN_COMMENT_LEN || trimmed.length() > MAX_COMMENT_LEN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nội dung bình luận phải từ 5 đến 500 ký tự.");
        }
        return trimmed;
    }

    private List<String> normalizeTags(List<String> rawTags) {
        if (rawTags == null || rawTags.isEmpty()) {
            return List.of();
        }
        return rawTags.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .limit(MAX_SITE_TAGS)
                .toList();
    }

    private DishReviewItemDto toDishReviewDto(DishReview review, Long dishAuthorId, List<DishReviewItemDto> replies) {
        User reviewer = review.getUser();
        String userName = reviewer != null && reviewer.getFullName() != null && !reviewer.getFullName().isBlank()
                ? reviewer.getFullName()
                : "Người dùng Culinova";
        Long reviewerId = reviewer != null ? reviewer.getId() : null;
        boolean isAuthor = dishAuthorId != null && Objects.equals(dishAuthorId, reviewerId);
        Long parentId = review.getParent() != null ? review.getParent().getId() : null;

        return new DishReviewItemDto(
                review.getId(),
                review.getDish().getId(),
                reviewerId,
                userName,
                reviewer != null ? reviewer.getAvatarUrl() : null,
                isAuthor,
                parentId,
                review.getRating(),
                review.getComment(),
                review.isHidden(),
                review.getCreatedAt(),
                review.getUpdatedAt(),
                replies
        );
    }

    private SiteReviewItemDto toSiteReviewDto(SiteReview review) {
        User reviewer = review.getUser();
        String userName = reviewer != null && reviewer.getFullName() != null && !reviewer.getFullName().isBlank()
                ? reviewer.getFullName()
                : "Người dùng Culinova";

        return new SiteReviewItemDto(
                review.getId(),
                reviewer != null ? reviewer.getId() : null,
                userName,
                reviewer != null ? reviewer.getAvatarUrl() : null,
                review.getRating(),
                review.getTags() != null ? review.getTags() : List.of(),
                review.getComment(),
                review.isFeatured(),
                review.getCreatedAt(),
                review.getUpdatedAt()
        );
    }

    private BigDecimal zeroRating() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }
}

