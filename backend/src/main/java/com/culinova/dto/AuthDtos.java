package com.culinova.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100) String fullName,
            @NotBlank(message = "Vui lòng nhập email") @Email(message = "Email không hợp lệ") String email,
            @NotBlank(message = "Vui lòng nhập mật khẩu")
            @Size(min = 8, max = 72, message = "Mật khẩu phải từ 8 đến 72 ký tự") String password) {}

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập email") @Email(message = "Email không hợp lệ") String email,
            @NotBlank(message = "Vui lòng nhập mật khẩu") String password) {}

    public record VerifyOtpRequest(
            @NotBlank @Email(message = "Email không hợp lệ") String email,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Mã OTP gồm đúng 6 chữ số") String otp) {}

    public record ResendOtpRequest(@NotBlank @Email(message = "Email không hợp lệ") String email) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record UserDto(Long id, String email, String fullName, String avatarUrl,
                          String authProvider, String role, String preferredCurrency) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100) String fullName,
            String avatarUrl,
            @Size(max = 10) String preferredCurrency,
            Boolean removeAvatar) {}

    /** linked = true khi đăng nhập Google và tài khoản đã được gộp với tài khoản cùng email có sẵn. */
    public record AuthResponse(String accessToken, String refreshToken, long expiresInSeconds, UserDto user, boolean linked) {}

    public record GoogleLoginRequest(@NotBlank(message = "Thiếu token Google") String idToken) {}

    public record GoogleConfigResponse(boolean enabled, String clientId) {}

    /** Kết quả gửi OTP: thời hạn, thời gian chờ gửi lại và số lượt còn lại trong ngày. */
    public record OtpSentResponse(String email, String message, int expiresInSeconds,
                                  int resendAfterSeconds, int remainingToday, int dailyLimit,
                                  /** Chỉ có giá trị khi chạy DEV (chưa cấu hình SMTP) để người phát triển thấy mã; luôn null khi đã gửi email thật. */
                                  String devOtp) {}
}

