package com.culinova.controller;

import com.culinova.dto.ReviewDtos.AdminModerateReviewRequest;
import com.culinova.dto.ReviewDtos.AdminModerateReviewResponse;
import com.culinova.service.AdminService;
import com.culinova.service.AdminService.*;
import com.culinova.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;
    private final UploadController uploadController;
    private final ReviewService reviewService;

    public AdminController(AdminService adminService, UploadController uploadController, ReviewService reviewService) {
        this.adminService = adminService;
        this.uploadController = uploadController;
        this.reviewService = reviewService;
    }

    // ==================== DASHBOARD STATS ====================

    @GetMapping("/dashboard/stats")
    public AdminDashboardStatsDto getDashboardStats() {
        return adminService.getDashboardStats();
    }

    // ==================== DISHES (CRUD + PAGINATION + MODERATION) ====================

    @GetMapping("/dishes")
    public AdminDishPageDto listDishes(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false, defaultValue = "PENDING") String status,
            @RequestParam(required = false, defaultValue = "ALL") String itemType,
            @RequestParam(required = false) String search) {
        return adminService.listDishes(page, size, status, itemType, search);
    }

    @GetMapping("/dishes/{id}")
    public AdminDishDetailDto getDishDetail(@PathVariable Long id) {
        return adminService.getDishDetailForAdmin(id);
    }

    @PostMapping("/dishes")
    public ResponseEntity<AdminDishDto> createDish(@Valid @RequestBody AdminDishUpsertRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createDishByAdmin(req, (Long) auth.getPrincipal()));
    }

    @PutMapping("/dishes/{id}")
    public AdminDishDto updateDish(@PathVariable Long id, @Valid @RequestBody AdminDishUpsertRequest req) {
        return adminService.updateDishByAdmin(id, req);
    }

    @DeleteMapping("/dishes/{id}")
    public Map<String, Object> deleteDish(@PathVariable Long id) {
        adminService.deleteDishByAdmin(id);
        return Map.of("deleted", true, "id", id);
    }

    @PatchMapping("/dishes/{id}/moderate")
    public AdminDishDto moderateDish(@PathVariable Long id, @Valid @RequestBody ModerateDishRequest req) {
        return adminService.moderateDish(id, req);
    }

    // ==================== INGREDIENTS & HEALTH TAGS ====================

    @GetMapping("/health-tags")
    public AdminHealthTagsResponse listHealthTags() {
        return adminService.listHealthTagsForAdmin();
    }

    @GetMapping("/ingredients")
    public List<AdminIngredientDto> listIngredients() {
        return adminService.listIngredientsForAdmin();
    }

    @PostMapping("/ingredients")
    public ResponseEntity<AdminIngredientDto> createIngredient(@Valid @RequestBody IngredientUpsertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createIngredient(req));
    }

    @PutMapping("/ingredients/{id}")
    public AdminIngredientDto updateIngredient(@PathVariable Long id, @Valid @RequestBody IngredientUpsertRequest req) {
        return adminService.updateIngredient(id, req);
    }

    @PutMapping("/ingredients/{id}/health-tags")
    public AdminIngredientDto updateIngredientTags(@PathVariable Long id, @RequestBody UpdateIngredientTagsRequest req) {
        return adminService.updateIngredientHealthTags(id, req.healthTagIds());
    }

    @DeleteMapping("/ingredients/{id}")
    public Map<String, Object> deleteIngredient(@PathVariable Long id) {
        adminService.deleteIngredient(id);
        return Map.of("deleted", true, "id", id);
    }

    @PostMapping(value = "/uploads/dish-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadController.UploadResponse uploadDishImageForAdmin(@RequestParam("file") MultipartFile file) {
        return uploadController.uploadDishImage(file);
    }

    // ==================== REPORTS ====================

    @GetMapping("/reports")
    public List<ReportDto> listReports(@RequestParam(required = false, defaultValue = "OPEN") String status) {
        return adminService.listReports(status);
    }

    @PatchMapping("/reports/{id}")
    public ReportDto handleReport(@PathVariable Long id,
                                  @Valid @RequestBody HandleReportRequest req,
                                  Authentication auth) {
        return adminService.handleReport(id, req, (Long) auth.getPrincipal());
    }

    // ==================== USERS ====================

    @GetMapping("/users")
    public List<AdminUserDto> listUsers(@RequestParam(required = false) String search,
                                        @RequestParam(required = false) Boolean active) {
        return adminService.listUsersForAdmin(search, active);
    }

    @PatchMapping("/users/{id}/status")
    public AdminUserDto updateUserStatus(@PathVariable Long id, @RequestBody UpdateUserStatusRequest req) {
        return adminService.updateUserStatus(id, req.active());
    }

    // ==================== REVIEWS MODERATION ====================

    @PatchMapping("/reviews/{type}/{id}")
    public AdminModerateReviewResponse moderateReview(
            @PathVariable String type,
            @PathVariable Long id,
            @RequestBody AdminModerateReviewRequest req) {
        return reviewService.moderateReviewByAdmin(type, id, req);
    }
}
