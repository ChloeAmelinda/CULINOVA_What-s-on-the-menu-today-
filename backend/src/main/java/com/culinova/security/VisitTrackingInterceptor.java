package com.culinova.security;

import com.culinova.service.VisitTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class VisitTrackingInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(VisitTrackingInterceptor.class);

    private final VisitTrackingService visitTrackingService;

    public VisitTrackingInterceptor(VisitTrackingService visitTrackingService) {
        this.visitTrackingService = visitTrackingService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String uri = request.getRequestURI();
        if (uri != null && uri.startsWith("/api/v1/admin")) {
            return true;
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()))) {
            return true;
        }

        try {
            String clientIp = extractClientIp(request);
            HttpSession session = request.getSession(false);
            String sessionOrUa = session != null
                    ? session.getId()
                    : String.valueOf(request.getHeader("User-Agent"));
            visitTrackingService.recordPublicApiVisit(clientIp + "|" + sessionOrUa);
        } catch (Exception ex) {
            // Tracking là tác vụ phụ trợ, không làm gián đoạn luồng API công khai
            log.debug("Visit tracking skipped: {}", ex.getMessage());
        }
        return true;
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        String remote = request.getRemoteAddr();
        return remote != null ? remote : "unknown";
    }
}

