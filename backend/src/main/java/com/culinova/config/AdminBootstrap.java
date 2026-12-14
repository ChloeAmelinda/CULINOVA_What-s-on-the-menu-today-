package com.culinova.config;

import com.culinova.entity.User;
import com.culinova.entity.enums.AuthProvider;
import com.culinova.entity.enums.UserRole;
import com.culinova.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Tạo tài khoản Admin mẫu cục bộ khi khởi động nếu chưa tồn tại (chỉ bật cho dev/test). */
@Component
public class AdminBootstrap {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final boolean enabled;
    private final String adminEmail;
    private final String adminPassword;

    public AdminBootstrap(UserRepository userRepo,
                          PasswordEncoder encoder,
                          @Value("${app.admin.seed-enabled:true}") boolean enabled,
                          @Value("${app.admin.email:admin@culinova.vn}") String adminEmail,
                          @Value("${app.admin.password:Admin@123456}") String adminPassword) {
        this.userRepo = userRepo;
        this.encoder = encoder;
        this.enabled = enabled;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void ensureAdmin() {
        if (!enabled) return;
        String email = adminEmail.trim().toLowerCase();
        if (userRepo.findByEmailIgnoreCase(email).isPresent()) return;
        User admin = new User();
        admin.setEmail(email);
        admin.setFullName("Culinova Admin");
        admin.setPasswordHash(encoder.encode(adminPassword));
        admin.setRole(UserRole.ADMIN);
        admin.setAuthProvider(AuthProvider.LOCAL);
        admin.setVerified(true);
        admin.setActive(true);
        userRepo.save(admin);
        log.info("Đã khởi tạo tài khoản Admin mặc định: {}", email);
    }
}

