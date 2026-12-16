package com.culinova.service;

import com.culinova.dto.AuthDtos.UpdateProfileRequest;
import com.culinova.dto.AuthDtos.UserDto;
import com.culinova.entity.User;
import com.culinova.entity.enums.AuthProvider;
import com.culinova.entity.enums.UserRole;
import com.culinova.repository.EmailOtpRepository;
import com.culinova.repository.UserRepository;
import com.culinova.security.GoogleTokenVerifier;
import com.culinova.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class AuthServiceProfileTest {

    private UserRepository users;
    private AuthService service;
    private User existingUser;

    @BeforeEach
    void setUp() {
        users = Mockito.mock(UserRepository.class);
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        JwtService jwt = new JwtService("unit-test-secret-unit-test-secret-unit-test-secret-0123", 30, 7);
        service = new AuthService(users, Mockito.mock(EmailOtpRepository.class), new BCryptPasswordEncoder(),
                jwt, Mockito.mock(EmailService.class), Mockito.mock(GoogleTokenVerifier.class), false);

        existingUser = new User();
        ReflectionTestUtils.setField(existingUser, "id", 1L);
        existingUser.setEmail("user@culinova.vn");
        existingUser.setFullName("Nguyễn Văn A");
        existingUser.setAvatarUrl("https://cdn.example.com/old-avatar.png");
        existingUser.setAuthProvider(AuthProvider.LOCAL);
        existingUser.setRole(UserRole.USER);
        existingUser.setPreferredCurrency("VND");

        when(users.findById(1L)).thenReturn(Optional.of(existingUser));
    }

    @Test
    void updateProfile_removeAvatarTrue_clearsAvatarUrl() {
        UpdateProfileRequest req = new UpdateProfileRequest("  Nguyễn Văn B  ", "https://cdn.example.com/old-avatar.png", "USD", true);

        UserDto result = service.updateProfile(1L, req);

        assertNull(result.avatarUrl());
        assertNull(existingUser.getAvatarUrl());
        assertEquals("Nguyễn Văn B", result.fullName());
        assertEquals("USD", result.preferredCurrency());
    }

    @Test
    void updateProfile_removeAvatarNullAndAvatarNull_preservesExistingAvatar() {
        UpdateProfileRequest req = new UpdateProfileRequest("Nguyễn Văn A", null, null, null);

        UserDto result = service.updateProfile(1L, req);

        assertEquals("https://cdn.example.com/old-avatar.png", result.avatarUrl());
    }

    @Test
    void updateProfile_newAvatarUrl_trimsOrClearsWhenBlank() {
        UserDto updated = service.updateProfile(1L,
                new UpdateProfileRequest("Nguyễn Văn A", "  https://cdn.example.com/new.png  ", "VND", false));
        assertEquals("https://cdn.example.com/new.png", updated.avatarUrl());

        UserDto cleared = service.updateProfile(1L,
                new UpdateProfileRequest("Nguyễn Văn A", "   ", "VND", false));
        assertNull(cleared.avatarUrl());
    }
}

