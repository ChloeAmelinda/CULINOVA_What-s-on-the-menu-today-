package com.culinova.controller;

import com.culinova.dto.AuthDtos.*;
import com.culinova.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    public ResponseEntity<OtpSentResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(auth.register(req));
    }

    @PostMapping("/verify-otp")
    public AuthResponse verifyOtp(@Valid @RequestBody VerifyOtpRequest req) {
        return auth.verifyOtp(req);
    }

    @PostMapping("/resend-otp")
    public OtpSentResponse resendOtp(@Valid @RequestBody ResendOtpRequest req) {
        return auth.resendOtp(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest req) {
        return auth.refresh(req);
    }

    @PostMapping("/google")
    public AuthResponse google(@Valid @RequestBody GoogleLoginRequest req) {
        return auth.loginWithGoogle(req);
    }

    @GetMapping("/google/config")
    public GoogleConfigResponse googleConfig() {
        return auth.googleConfig();
    }

    @GetMapping("/me")
    public UserDto me(Authentication authentication) {
        return auth.me((Long) authentication.getPrincipal());
    }
}

