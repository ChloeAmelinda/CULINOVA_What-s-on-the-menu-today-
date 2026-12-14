package com.culinova.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String from;
    private final String mailHost;

    public EmailService(ObjectProvider<JavaMailSender> mailSender,
                        @Value("${app.mail.from:no-reply@culinova.local}") String from,
                        @Value("${spring.mail.host:}") String mailHost) {
        this.mailSender = mailSender;
        this.from = from;
        this.mailHost = mailHost;
    }

    /** @return true nếu đã gửi email thật; false nếu chạy chế độ DEV (chưa cấu hình SMTP, OTP chỉ ghi log). */
    public boolean sendOtp(String to, String otp, int validMinutes) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || mailHost == null || mailHost.isBlank()) {
            // Chế độ DEV: chưa cấu hình SMTP -> ghi OTP ra log để kiểm thử
            log.warn("[DEV] SMTP chưa cấu hình. OTP cho {} là: {}", to, otp);
            return false;
        }
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(from);
        msg.setTo(to);
        msg.setSubject("Culinova - Mã xác thực OTP của bạn");
        msg.setText("Mã OTP của bạn là: " + otp + "\n\nMã có hiệu lực trong " + validMinutes
                + " phút và chỉ dùng được một lần. Vui lòng không chia sẻ mã này cho bất kỳ ai.");
        try {
            sender.send(msg);
        } catch (org.springframework.mail.MailException e) {
            log.error("Gửi email OTP thất bại: {}", e.getMessage());
            throw new com.culinova.exception.ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "Không gửi được email lúc này. Vui lòng thử lại sau.");
        }
        return true;
    }
}

