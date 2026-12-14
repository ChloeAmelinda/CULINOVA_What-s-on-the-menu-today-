package com.culinova.controller;

import com.culinova.service.HealthProfileService;
import com.culinova.service.HealthProfileService.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class HealthProfileController {

    private final HealthProfileService service;

    public HealthProfileController(HealthProfileService service) {
        this.service = service;
    }

    @GetMapping("/health-tags")
    public HealthTagsCatalogResponse getCatalog() {
        return service.getCatalog();
    }

    @GetMapping("/users/me/health-profile")
    public UserHealthProfileResponse getMyProfile(Authentication auth) {
        return service.getUserProfile((Long) auth.getPrincipal());
    }

    @PutMapping("/users/me/health-profile")
    public UserHealthProfileResponse updateMyProfile(Authentication auth,
                                                     @RequestBody UpdateHealthProfileRequest req) {
        return service.updateUserProfile((Long) auth.getPrincipal(), req);
    }
}

