package com.culinova.repository;

import com.culinova.entity.Report;
import com.culinova.entity.enums.ReportStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {
    List<Report> findByStatusOrderByCreatedAtDesc(ReportStatus status);
    List<Report> findAllByOrderByCreatedAtDesc();
    long countByStatus(ReportStatus status);
    void deleteByDishId(Long dishId);
}

