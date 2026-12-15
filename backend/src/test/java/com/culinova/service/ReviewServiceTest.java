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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ReviewServiceTest {

    private DishRepository dishRepo;
    private UserRepository userRepo;
    private DishReviewRepository dishReviewRepo;
    private SiteReviewRepository siteReviewRepo;
    private ReviewService reviewService;

    private User dishAuthor;
    private User reviewer;
    private User adminUser;
    private Dish dish;

    @BeforeEach
    void setUp() {
        dishRepo = Mockito.mock(DishRepository.class);
        userRepo = Mockito.mock(UserRepository.class);
        dishReviewRepo = Mockito.mock(DishReviewRepository.class);
        siteReviewRepo = Mockito.mock(SiteReviewRepository.class);

        reviewService = new ReviewService(dishRepo, userRepo, dishReviewRepo, siteReviewRepo);

        dishAuthor = makeUser(1L, "author@culinova.vn", "Tác giả Món", UserRole.USER);
        reviewer = makeUser(2L, "user@culinova.vn", "Nguyễn Văn A", UserRole.USER);
        adminUser = makeUser(3L, "admin@culinova.vn", "Quản trị viên", UserRole.ADMIN);

        dish = new Dish();
        ReflectionTestUtils.setField(dish, "id", 10L);
        dish.setName("Phở bò tái");
        dish.setAuthor(dishAuthor);

        when(dishRepo.save(any(Dish.class))).thenAnswer(inv -> inv.getArgument(0));
        when(dishReviewRepo.saveAndFlush(any(DishReview.class))).thenAnswer(inv -> {
            DishReview r = inv.getArgument(0);
            if (r.getId() == null) {
                r.setId(100L);
            }
            return r;
        });
        when(siteReviewRepo.save(any(SiteReview.class))).thenAnswer(inv -> {
            SiteReview sr = inv.getArgument(0);
            if (sr.getId() == null) {
                sr.setId(200L);
            }
            return sr;
        });
    }

    private User makeUser(Long id, String email, String name, UserRole role) {
        User u = new User();
        ReflectionTestUtils.setField(u, "id", id);
        u.setEmail(email);
        u.setFullName(name);
        u.setRole(role);
        u.setActive(true);
        return u;
    }

    private DishRatingStatsProjection stats(Double avg, Long count) {
        return new DishRatingStatsProjection() {
            @Override public Double getAvgRating() { return avg; }
            @Override public Long getReviewCount() { return count; }
        };
    }

    @Test
    void createDishReview_root_blocksDishAuthorWith400() {
        when(userRepo.findById(1L)).thenReturn(Optional.of(dishAuthor));
        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));

        ApiException ex = assertThrows(ApiException.class, () ->
                reviewService.createDishReview(10L, 1L, new CreateDishReviewRequest(null, 5, "Món ăn rất ngon tuyệt vời")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("Bạn không thể tự đánh giá sao công thức của chính mình", ex.getMessage());
    }

    @Test
    void createDishReview_root_blocksDuplicateReview() {
        when(userRepo.findById(2L)).thenReturn(Optional.of(reviewer));
        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));
        when(dishReviewRepo.existsByDishIdAndUserIdAndParentIdIsNull(10L, 2L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () ->
                reviewService.createDishReview(10L, 2L, new CreateDishReviewRequest(null, 4, "Bình luận lần hai sẽ bị chặn")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    void createDishReview_blocksAdminRoleWith403() {
        when(userRepo.findById(3L)).thenReturn(Optional.of(adminUser));

        ApiException ex = assertThrows(ApiException.class, () ->
                reviewService.createDishReview(10L, 3L, new CreateDishReviewRequest(null, 5, "Admin không được đánh giá")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    void createDishReview_root_createsAndUpdatesDishAvgRatingAndCount() {
        when(userRepo.findById(2L)).thenReturn(Optional.of(reviewer));
        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));
        when(dishReviewRepo.existsByDishIdAndUserIdAndParentIdIsNull(10L, 2L)).thenReturn(false);
        when(dishReviewRepo.getDishRatingStats(10L)).thenReturn(stats(4.6666, 3L));

        DishReviewItemDto dto = reviewService.createDishReview(
                10L, 2L, new CreateDishReviewRequest(null, 5, "  Nước dùng thanh ngọt chuẩn vị  "));

        assertEquals(5, dto.rating());
        assertEquals("Nước dùng thanh ngọt chuẩn vị", dto.comment());
        assertEquals(new BigDecimal("4.67"), dish.getAvgRating());
        assertEquals(3, dish.getReviewCount());
    }

    @Test
    void createDishReview_reply_allowsAuthorAndForcesRatingNull() {
        DishReview root = new DishReview();
        root.setId(50L);
        root.setDish(dish);
        root.setUser(reviewer);
        root.setRating(4);
        root.setComment("Hơi mặn một chút");

        when(userRepo.findById(1L)).thenReturn(Optional.of(dishAuthor));
        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));
        when(dishReviewRepo.findByIdAndDishId(50L, 10L)).thenReturn(Optional.of(root));

        DishReviewItemDto reply = reviewService.createDishReview(
                10L, 1L, new CreateDishReviewRequest(50L, 5, "Cảm ơn bạn, mình sẽ điều chỉnh lại lượng nước mắm!"));

        assertNull(reply.rating());
        assertEquals(50L, reply.parentId());
        assertTrue(reply.isAuthor());
        verify(dishRepo, never()).save(any());
    }

    @Test
    void createDishReview_reply_blocksNestedSecondLevelWith400() {
        DishReview root = new DishReview();
        root.setId(50L);
        DishReview level1Reply = new DishReview();
        level1Reply.setId(51L);
        level1Reply.setDish(dish);
        level1Reply.setParent(root);

        when(userRepo.findById(2L)).thenReturn(Optional.of(reviewer));
        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));
        when(dishReviewRepo.findByIdAndDishId(51L, 10L)).thenReturn(Optional.of(level1Reply));

        ApiException ex = assertThrows(ApiException.class, () ->
                reviewService.createDishReview(10L, 2L, new CreateDishReviewRequest(51L, null, "Không thể trả lời cấp 2")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    void updateDishReview_forbidsNonOwner() {
        DishReview existing = new DishReview();
        existing.setId(60L);
        existing.setDish(dish);
        existing.setUser(reviewer);
        existing.setRating(4);
        existing.setComment("Bình luận ban đầu");

        User anotherUser = makeUser(4L, "other@culinova.vn", "Người khác", UserRole.USER);
        when(userRepo.findById(4L)).thenReturn(Optional.of(anotherUser));
        when(dishReviewRepo.findByIdAndDishId(60L, 10L)).thenReturn(Optional.of(existing));

        ApiException ex = assertThrows(ApiException.class, () ->
                reviewService.updateDishReview(10L, 60L, 4L, new UpdateDishReviewRequest(1, "Cố tình sửa bài người khác")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    void deleteDishReview_root_recalculatesDishToZero() {
        DishReview existing = new DishReview();
        existing.setId(60L);
        existing.setDish(dish);
        existing.setUser(reviewer);
        existing.setRating(5);
        existing.setComment("Rất ngon");

        when(userRepo.findById(2L)).thenReturn(Optional.of(reviewer));
        when(dishReviewRepo.findByIdAndDishId(60L, 10L)).thenReturn(Optional.of(existing));
        when(dishReviewRepo.getDishRatingStats(10L)).thenReturn(stats(null, 0L));

        reviewService.deleteDishReview(10L, 60L, 2L);

        verify(dishReviewRepo).delete(existing);
        verify(dishReviewRepo).flush();
        assertEquals(new BigDecimal("0.00"), dish.getAvgRating());
        assertEquals(0, dish.getReviewCount());
    }

    @Test
    void getDishReviews_returnsDistributionAndNestedReplies() {
        dish.setAvgRating(new BigDecimal("4.50"));
        dish.setReviewCount(2);

        DishReview root = new DishReview();
        root.setId(70L);
        root.setDish(dish);
        root.setUser(reviewer);
        root.setRating(5);
        root.setComment("Món ăn xuất sắc");

        DishReview reply = new DishReview();
        reply.setId(71L);
        reply.setDish(dish);
        reply.setUser(dishAuthor);
        reply.setParent(root);
        reply.setComment("Cảm ơn bạn nhiều!");

        when(dishRepo.findById(10L)).thenReturn(Optional.of(dish));
        when(dishReviewRepo.findByDishIdAndParentIsNullAndHiddenFalseOrderByCreatedAtDesc(eq(10L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(root)));
        when(dishReviewRepo.findVisibleRepliesByParentIds(List.of(70L))).thenReturn(List.of(reply));
        when(dishReviewRepo.countRatingDistributionByDishId(10L)).thenReturn(List.of(
                new RatingCountProjection() {
                    @Override public Integer getRating() { return 5; }
                    @Override public Long getTotal() { return 1L; }
                },
                new RatingCountProjection() {
                    @Override public Integer getRating() { return 4; }
                    @Override public Long getTotal() { return 1L; }
                }
        ));

        DishReviewPageResponse res = reviewService.getDishReviews(10L, 0, 10);

        assertEquals(new BigDecimal("4.50"), res.avgRating());
        assertEquals(2, res.reviewCount());
        assertEquals(1L, res.ratingDistribution().get(5));
        assertEquals(1L, res.ratingDistribution().get(4));
        assertEquals(0L, res.ratingDistribution().get(1));
        assertEquals(1, res.reviews().size());
        assertEquals(1, res.reviews().get(0).replies().size());
        assertTrue(res.reviews().get(0).replies().get(0).isAuthor());
    }

    @Test
    void upsertSiteReview_preservesFeaturedStatusAndReturnsStats() {
        SiteReview existing = new SiteReview();
        existing.setId(201L);
        existing.setUser(reviewer);
        existing.setRating(4);
        existing.setFeatured(true);

        when(userRepo.findById(2L)).thenReturn(Optional.of(reviewer));
        when(siteReviewRepo.findByUserId(2L)).thenReturn(Optional.of(existing));

        SiteReviewItemDto updated = reviewService.upsertSiteReview(
                2L, new SiteReviewUpsertRequest(5, List.of(" Lọc dị ứng chuẩn ", "", "Lọc dị ứng chuẩn"), " Rất hữu ích "));

        assertEquals(5, updated.rating());
        assertEquals(List.of("Lọc dị ứng chuẩn"), updated.tags());
        assertEquals("Rất hữu ích", updated.comment());
        assertTrue(updated.isFeatured());

        when(siteReviewRepo.getSiteRatingStats()).thenReturn(new SiteRatingStatsProjection() {
            @Override public Double getAvgRating() { return 4.75; }
            @Override public Long getTotalReviews() { return 4L; }
        });
        when(siteReviewRepo.findFeaturedWithUser()).thenReturn(List.of(existing));

        SiteReviewsResponse page = reviewService.getSiteReviews();
        assertEquals(new BigDecimal("4.75"), page.avgRating());
        assertEquals(4L, page.totalReviews());
        assertEquals(1, page.featuredReviews().size());
    }

    @Test
    void moderateReviewByAdmin_handlesDishAndSite() {
        DishReview root = new DishReview();
        root.setId(80L);
        root.setDish(dish);
        root.setUser(reviewer);
        root.setRating(1);
        root.setComment("Spam comment");

        when(dishReviewRepo.findById(80L)).thenReturn(Optional.of(root));
        when(dishReviewRepo.getDishRatingStats(10L)).thenReturn(stats(4.50, 2L));

        AdminModerateReviewResponse dishRes = reviewService.moderateReviewByAdmin(
                "DISH", 80L, new AdminModerateReviewRequest(true, null));

        assertEquals("DISH", dishRes.type());
        assertEquals(Boolean.TRUE, dishRes.isHidden());
        assertEquals(new BigDecimal("4.50"), dishRes.dishAvgRating());
        assertEquals(2, dishRes.dishReviewCount());

        SiteReview siteReview = new SiteReview();
        siteReview.setId(90L);
        siteReview.setUser(reviewer);
        siteReview.setRating(5);
        when(siteReviewRepo.findById(90L)).thenReturn(Optional.of(siteReview));

        AdminModerateReviewResponse siteRes = reviewService.moderateReviewByAdmin(
                "site", 90L, new AdminModerateReviewRequest(null, true));

        assertEquals("SITE", siteRes.type());
        assertEquals(Boolean.TRUE, siteRes.isFeatured());
    }
}

