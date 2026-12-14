package com.culinova.service;

import com.culinova.dto.AuthDtos.AuthResponse;
import com.culinova.entity.User;
import com.culinova.entity.enums.AuthProvider;
import com.culinova.exception.ApiException;
import com.culinova.repository.EmailOtpRepository;
import com.culinova.repository.UserRepository;
import com.culinova.security.GoogleTokenVerifier;
import com.culinova.security.GoogleTokenVerifier.GoogleProfile;
import com.culinova.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class AuthServiceGoogleTest {

    private UserRepository users;
    private AuthService service;

    @BeforeEach
    void setUp() {
        users = Mockito.mock(UserRepository.class);
        when(users.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        JwtService jwt = new JwtService("unit-test-secret-unit-test-secret-unit-test-secret-0123", 30, 7);
        service = new AuthService(users, Mockito.mock(EmailOtpRepository.class), new BCryptPasswordEncoder(),
                jwt, Mockito.mock(EmailService.class), Mockito.mock(GoogleTokenVerifier.class), false);
    }

    private GoogleProfile profile(boolean verified) {
        return new GoogleProfile("g-123", "An@Example.com", verified, "Nguyễn An", "http://pic");
    }

    @Test
    void emailMoi_taoTaiKhoanGoogle() {
        when(users.findByGoogleId("g-123")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("an@example.com")).thenReturn(Optional.empty());

        AuthResponse r = service.loginWithGoogleProfile(profile(true));

        assertFalse(r.linked());
        assertEquals("an@example.com", r.user().email());
        assertNotNull(r.accessToken());
    }

    @Test
    void trungEmailLocalDaXacThuc_gopThanhBOTH_giuMatKhau() {
        User local = new User();
        local.setEmail("an@example.com");
        local.setPasswordHash("hash");
        local.setVerified(true);
        local.setFullName("An");
        when(users.findByGoogleId("g-123")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("an@example.com")).thenReturn(Optional.of(local));

        AuthResponse r = service.loginWithGoogleProfile(profile(true));

        assertTrue(r.linked());
        assertEquals(AuthProvider.BOTH, local.getAuthProvider());
        assertEquals("g-123", local.getGoogleId());
        assertEquals("hash", local.getPasswordHash());
    }

    @Test
    void trungEmailLocalChuaXacThuc_xoaMatKhauChongChiemEmail() {
        User pre = new User();
        pre.setEmail("an@example.com");
        pre.setPasswordHash("attacker-hash");
        pre.setVerified(false);
        when(users.findByGoogleId("g-123")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("an@example.com")).thenReturn(Optional.of(pre));

        AuthResponse r = service.loginWithGoogleProfile(profile(true));

        assertTrue(r.linked());
        assertNull(pre.getPasswordHash());
        assertEquals(AuthProvider.GOOGLE, pre.getAuthProvider());
        assertTrue(pre.isVerified());
    }

    @Test
    void emailGoogleChuaXacMinh_biTuChoi() {
        ApiException ex = assertThrows(ApiException.class, () -> service.loginWithGoogleProfile(profile(false)));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void emailDaLienKetGoogleKhac_biTuChoi409() {
        User u = new User();
        u.setEmail("an@example.com");
        u.setGoogleId("other-sub");
        when(users.findByGoogleId("g-123")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("an@example.com")).thenReturn(Optional.of(u));

        ApiException ex = assertThrows(ApiException.class, () -> service.loginWithGoogleProfile(profile(true)));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void taiKhoanBiKhoa_biTuChoi403() {
        User u = new User();
        u.setEmail("an@example.com");
        u.setGoogleId("g-123");
        u.setActive(false);
        when(users.findByGoogleId("g-123")).thenReturn(Optional.of(u));

        ApiException ex = assertThrows(ApiException.class, () -> service.loginWithGoogleProfile(profile(true)));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }
}

