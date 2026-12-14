package com.culinova.controller;

import com.culinova.service.AdminService;
import com.culinova.service.AdminService.CreateReportRequest;
import com.culinova.service.AdminService.ReportDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final AdminService adminService;

    public ReportController(AdminService adminService) {
        this.adminService = adminService;
    }

    @PostMapping
    public ResponseEntity<ReportDto> submitReport(@Valid @RequestBody CreateReportRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createReport(req, (Long) auth.getPrincipal()));
    }
}

