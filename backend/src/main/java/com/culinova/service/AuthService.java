package com.culinova.service;

import com.culinova.dto.AuthDtos.*;
import com.culinova.entity.EmailOtp;
import com.culinova.entity.User;
import com.culinova.entity.enums.AuthProvider;
import com.culinova.security.GoogleTokenVerifier;
import com.culinova.exception.ApiException;
import com.culinova.repository.EmailOtpRepository;
import com.culinova.repository.UserRepository;
import com.culinova.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

@Service
public class AuthService {

    public static final int OTP_VALID_SECONDS = 300;      // 5 phút
    public static final int RESEND_COOLDOWN_SECONDS = 60; // chờ 60s giữa 2 lần gửi
    public static final int DAILY_LIMIT = 5;              // tối đa 5 lần/ngày/email

    private final UserRepository users;
    private final EmailOtpRepository otps;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final EmailService email;
    private final GoogleTokenVerifier google;
    private final boolean devEcho;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserRepository users, EmailOtpRepository otps, PasswordEncoder encoder,
                       JwtService jwt, EmailService email, GoogleTokenVerifier google,
                       @org.springframework.beans.factory.annotation.Value("${app.otp.dev-echo:false}") boolean devEcho) {
        this.devEcho = devEcho;
        this.users = users;
        this.otps = otps;
        this.encoder = encoder;
        this.jwt = jwt;
        this.email = email;
        this.google = google;
    }

    public GoogleConfigResponse googleConfig() {
        return new GoogleConfigResponse(google.isEnabled(), google.clientId());
    }

    /**
     * Đăng nhập bằng Google. Tự gộp với tài khoản cùng email (chỉ khi Google xác nhận email).
     */
    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest req) {
        GoogleTokenVerifier.GoogleProfile p = google.verify(req.idToken());
        return loginWithGoogleProfile(p);
    }

    AuthResponse loginWithGoogleProfile(GoogleTokenVerifier.GoogleProfile p) {
        if (!p.emailVerified()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email Google chưa được xác minh.");
        }
        String mail = normalize(p.email());
        boolean linked = false;

        User user = users.findByGoogleId(p.sub()).orElse(null);
        if (user == null) {
            user = users.findByEmailIgnoreCase(mail).orElse(null);
            if (user == null) {
                user = new User();
                user.setEmail(mail);
                user.setAuthProvider(AuthProvider.GOOGLE);
                user.setFullName(p.name() != null && !p.name().isBlank() ? p.name() : mail);
            } else {
                if (user.getGoogleId() != null && !user.getGoogleId().equals(p.sub())) {
                    throw new ApiException(HttpStatus.CONFLICT, "Email này đã liên kết với một tài khoản Google khác.");
                }
                if (user.isVerified() && user.getPasswordHash() != null) {
                    user.setAuthProvider(AuthProvider.BOTH);   // có cả mật khẩu lẫn Google
                } else {
                    // Tài khoản LOCAL chưa xác thực: xóa mật khẩu do người đăng ký trước đặt, chống chiếm email
                    user.setPasswordHash(null);
                    user.setAuthProvider(AuthProvider.GOOGLE);
                }
                linked = true;
            }
            user.setGoogleId(p.sub());
        }
        if (user.getAvatarUrl() == null && p.picture() != null) {
            user.setAvatarUrl(p.picture());
        }
        if (user.getFullName() == null || user.getFullName().isBlank()) {
            user.setFullName(p.name());
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        }
        user.setVerified(true);
        users.save(user);
        return tokens(user, linked);
    }

    @Transactional
    public OtpSentResponse register(RegisterRequest req) {
        String mail = normalize(req.email());
        User user = users.findByEmailIgnoreCase(mail).orElse(null);
        if (user != null && user.isVerified()) {
            throw new ApiException(HttpStatus.CONFLICT, "Email này đã được đăng ký. Vui lòng đăng nhập.");
        }
        if (user == null) {
            user = new User();
            user.setEmail(mail);
        }
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(encoder.encode(req.password()));
        users.save(user);
        return issueOtp(mail);
    }

    @Transactional
    public OtpSentResponse resendOtp(ResendOtpRequest req) {
        String mail = normalize(req.email());
        User user = users.findByEmailIgnoreCase(mail)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản cần xác thực."));
        if (user.isVerified()) {
            throw new ApiException(HttpStatus.CONFLICT, "Tài khoản đã được xác thực. Vui lòng đăng nhập.");
        }
        return issueOtp(mail);
    }

    @Transactional
    public AuthResponse verifyOtp(VerifyOtpRequest req) {
        String mail = normalize(req.email());
        User user = users.findByEmailIgnoreCase(mail)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
        EmailOtp otp = otps.findFirstByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(mail)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Mã OTP không hợp lệ hoặc đã được sử dụng."));
        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mã OTP đã hết hạn. Vui lòng gửi lại mã mới.");
        }
        if (!otp.getOtpCode().equals(req.otp())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mã OTP không đúng.");
        }
        otp.setUsed(true);
        otps.save(otp);
        user.setVerified(true);
        users.save(user);
        return tokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmailIgnoreCase(normalize(req.email()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng."));
        if (user.getPasswordHash() == null || !encoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng.");
        }
        if (!user.isVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản chưa xác thực email. Vui lòng nhập mã OTP.",
                    Map.of("code", "EMAIL_NOT_VERIFIED"));
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        }
        return tokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(RefreshRequest req) {
        try {
            Claims claims = jwt.parse(req.refreshToken(), "refresh");
            User user = users.findById(Long.valueOf(claims.getSubject()))
                    .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ."));
            if (!user.isActive()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
            }
            return tokens(user);
        } catch (JwtException | IllegalArgumentException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        }
    }

    @Transactional(readOnly = true)
    public UserDto me(Long userId) {
        return toDto(users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ.")));
    }

    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest req) {
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ."));
        user.setFullName(req.fullName().trim());
        if (Boolean.TRUE.equals(req.removeAvatar())) {
            user.setAvatarUrl(null);
        } else if (req.avatarUrl() != null) {
            String trimmed = req.avatarUrl().trim();
            user.setAvatarUrl(trimmed.isBlank() ? null : trimmed);
        }
        if (req.preferredCurrency() != null && !req.preferredCurrency().isBlank()) {
            String code = req.preferredCurrency().trim().toUpperCase();
            if (java.util.Set.of("VND", "USD", "JPY", "KRW").contains(code)) {
                user.setPreferredCurrency(code);
            }
        }
        return toDto(users.save(user));
    }

    /** Tạo & gửi OTP, áp dụng cooldown 60s và giới hạn 5 lần/ngày (BR-06). */
    private OtpSentResponse issueOtp(String mail) {
        LocalDateTime now = LocalDateTime.now();
        long sentToday = otps.countByEmailIgnoreCaseAndCreatedAtGreaterThanEqual(mail, LocalDate.now().atStartOfDay());
        if (sentToday >= DAILY_LIMIT) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đã gửi tối đa " + DAILY_LIMIT + " mã OTP trong hôm nay. Vui lòng thử lại vào ngày mai.",
                    Map.of("remainingToday", 0, "dailyLimit", DAILY_LIMIT));
        }
        EmailOtp last = otps.findFirstByEmailIgnoreCaseOrderByCreatedAtDesc(mail).orElse(null);
        if (last != null) {
            long elapsed = Duration.between(last.getCreatedAt(), now).getSeconds();
            if (elapsed < RESEND_COOLDOWN_SECONDS) {
                long wait = RESEND_COOLDOWN_SECONDS - elapsed;
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                        "Vui lòng chờ " + wait + " giây trước khi gửi lại mã.",
                        Map.of("retryAfterSeconds", wait, "remainingToday", DAILY_LIMIT - (int) sentToday,
                                "dailyLimit", DAILY_LIMIT));
            }
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        EmailOtp otp = new EmailOtp();
        otp.setEmail(mail);
        otp.setOtpCode(code);
        otp.setCreatedAt(now);
        otp.setExpiresAt(now.plusSeconds(OTP_VALID_SECONDS));
        otp.setResendCount((int) sentToday);
        otps.save(otp);
        boolean emailed = email.sendOtp(mail, code, OTP_VALID_SECONDS / 60);
        int remaining = DAILY_LIMIT - (int) sentToday - 1;
        // CHỈ khi chưa cấu hình SMTP (DEV) và bật app.otp.dev-echo: trả mã về để hiển thị trên UI
        String devOtp = (!emailed && devEcho) ? code : null;
        String msg = emailed ? "Đã gửi mã OTP 6 số tới email của bạn."
                : "Chế độ DEV: chưa cấu hình email nên mã OTP không được gửi qua hòm thư.";
        return new OtpSentResponse(mail, msg, OTP_VALID_SECONDS,
                RESEND_COOLDOWN_SECONDS, remaining, DAILY_LIMIT, devOtp);
    }

    private AuthResponse tokens(User user) {
        return tokens(user, false);
    }

    private AuthResponse tokens(User user, boolean linked) {
        return new AuthResponse(jwt.generateAccessToken(user), jwt.generateRefreshToken(user),
                jwt.accessTtlSeconds(), toDto(user), linked);
    }

    private UserDto toDto(User u) {
        return new UserDto(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                u.getAvatarUrl(),
                u.getAuthProvider().name(),
                u.getRole().name(),
                u.getPreferredCurrency()
        );
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}

