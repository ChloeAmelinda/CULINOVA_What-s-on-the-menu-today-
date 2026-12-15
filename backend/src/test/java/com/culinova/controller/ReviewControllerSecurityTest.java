package com.culinova.controller;

import com.culinova.config.SecurityConfig;
import com.culinova.dto.ReviewDtos.*;
import com.culinova.repository.UserRepository;
import com.culinova.security.JwtService;
import com.culinova.security.VisitTrackingInterceptor;
import com.culinova.service.AdminService;
import com.culinova.service.ReviewService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {ReviewController.class, AdminController.class})
@Import(SecurityConfig.class)
class ReviewControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReviewService reviewService;

    @MockitoBean
    private AdminService adminService;

    @MockitoBean
    private UploadController uploadController;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private VisitTrackingInterceptor visitTrackingInterceptor;

    private Authentication userAuth;
    private Authentication adminAuth;

    @BeforeEach
    void setUp() throws Exception {
        when(visitTrackingInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        userAuth = new UsernamePasswordAuthenticationToken(
                2L, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        adminAuth = new UsernamePasswordAuthenticationToken(
                99L, null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
    }

    @Test
    void getDishReviews_publicAllowedForGuestAndUser() throws Exception {
        when(reviewService.getDishReviews(1L, 0, 10)).thenReturn(new DishReviewPageResponse(
                1L, new BigDecimal("4.50"), 2, Map.of(5, 1L, 4, 1L), 0, 10, 2, 1, List.of()));

        mockMvc.perform(get("/api/v1/dishes/1/reviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avgRating").value(4.50))
                .andExpect(jsonPath("$.reviewCount").value(2));

        mockMvc.perform(get("/api/v1/dishes/1/reviews").with(authentication(userAuth)))
                .andExpect(status().isOk());
    }

    @Test
    void getSiteReviews_publicAllowedForGuest() throws Exception {
        when(reviewService.getSiteReviews()).thenReturn(new SiteReviewsResponse(
                new BigDecimal("4.80"), 5L, List.of()));

        mockMvc.perform(get("/api/v1/site-reviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avgRating").value(4.80))
                .andExpect(jsonPath("$.totalReviews").value(5));
    }

    @Test
    void postDishReview_enforcesUserRole_blocksGuest401AndAdmin403() throws Exception {
        String body = "{\"rating\":5,\"comment\":\"Món ăn rất ngon và hợp túi tiền\"}";

        mockMvc.perform(post("/api/v1/dishes/1/reviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/dishes/1/reviews")
                        .with(authentication(adminAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        when(reviewService.createDishReview(eq(1L), eq(2L), any())).thenReturn(new DishReviewItemDto(
                10L, 1L, 2L, "User", null, false, null, 5, "Món ăn rất ngon và hợp túi tiền",
                false, LocalDateTime.now(), LocalDateTime.now(), List.of()));

        mockMvc.perform(post("/api/v1/dishes/1/reviews")
                        .with(authentication(userAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10));
    }

    @Test
    void putAndDeleteDishReview_blockAdmin403AndAllowUser() throws Exception {
        String body = "{\"rating\":4,\"comment\":\"Đã chỉnh sửa nhận xét món ăn\"}";

        mockMvc.perform(put("/api/v1/dishes/1/reviews/10")
                        .with(authentication(adminAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/dishes/1/reviews/10")
                        .with(authentication(adminAuth)))
                .andExpect(status().isForbidden());

        when(reviewService.updateDishReview(eq(1L), eq(10L), eq(2L), any())).thenReturn(new DishReviewItemDto(
                10L, 1L, 2L, "User", null, false, null, 4, "Đã chỉnh sửa nhận xét món ăn",
                false, LocalDateTime.now(), LocalDateTime.now(), List.of()));

        mockMvc.perform(put("/api/v1/dishes/1/reviews/10")
                        .with(authentication(userAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(4));

        mockMvc.perform(delete("/api/v1/dishes/1/reviews/10")
                        .with(authentication(userAuth)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));
    }

    @Test
    void postSiteReview_blocksAdmin403AndAllowsUser() throws Exception {
        String body = "{\"rating\":5,\"tags\":[\"Giao diện đẹp\"],\"comment\":\"Rất hữu ích\"}";

        mockMvc.perform(post("/api/v1/site-reviews")
                        .with(authentication(adminAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        when(reviewService.upsertSiteReview(eq(2L), any())).thenReturn(new SiteReviewItemDto(
                20L, 2L, "User", null, 5, List.of("Giao diện đẹp"), "Rất hữu ích",
                false, LocalDateTime.now(), LocalDateTime.now()));

        mockMvc.perform(post("/api/v1/site-reviews")
                        .with(authentication(userAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(20));
    }

    @Test
    void adminModerateReview_requiresAdminRole() throws Exception {
        String body = "{\"isHidden\":true}";

        mockMvc.perform(patch("/api/v1/admin/reviews/DISH/10")
                        .with(authentication(userAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        when(reviewService.moderateReviewByAdmin(eq("DISH"), eq(10L), any())).thenReturn(
                new AdminModerateReviewResponse("DISH", 10L, true, null, 1L, new BigDecimal("4.00"), 1));

        mockMvc.perform(patch("/api/v1/admin/reviews/DISH/10")
                        .with(authentication(adminAuth))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isHidden").value(true));
    }
}

