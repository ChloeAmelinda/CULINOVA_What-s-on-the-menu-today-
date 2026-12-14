package com.culinova.repository;

import com.culinova.entity.EmailOtp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    long countByEmailIgnoreCaseAndCreatedAtGreaterThanEqual(String email, LocalDateTime since);

    Optional<EmailOtp> findFirstByEmailIgnoreCaseOrderByCreatedAtDesc(String email);

    Optional<EmailOtp> findFirstByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(String email);
}

