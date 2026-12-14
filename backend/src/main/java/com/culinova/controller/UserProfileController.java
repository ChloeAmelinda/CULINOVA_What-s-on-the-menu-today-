package com.culinova.controller;

import com.culinova.dto.AuthDtos.UpdateProfileRequest;
import com.culinova.dto.AuthDtos.UserDto;
import com.culinova.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
public class UserProfileController {

    private final AuthService authService;

    public UserProfileController(AuthService authService) {
        this.authService = authService;
    }

    @PutMapping("/profile")
    public UserDto updateProfile(Authentication auth, @Valid @RequestBody UpdateProfileRequest req) {
        return authService.updateProfile((Long) auth.getPrincipal(), req);
    }
}

