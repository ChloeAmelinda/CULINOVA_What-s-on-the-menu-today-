package com.culinova.controller;

import com.culinova.service.AdminService;
import com.culinova.service.AdminService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dishes")
    public List<AdminDishDto> listDishes(@RequestParam(required = false, defaultValue = "PENDING") String status) {
        return adminService.listDishesForModeration(status);
    }

    @PatchMapping("/dishes/{id}/moderate")
    public AdminDishDto moderateDish(@PathVariable Long id, @Valid @RequestBody ModerateDishRequest req) {
        return adminService.moderateDish(id, req);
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
}

