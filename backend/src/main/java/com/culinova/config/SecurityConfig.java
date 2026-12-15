package com.culinova.config;

import com.culinova.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}")
    private String allowedOrigins;

    @Value("${app.cors.frontend-url:}")
    private String frontendUrl;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationFilter jwtFilter) throws Exception {
        AuthorizationManager<RequestAuthorizationContext> guestOrUserOnly = (authentication, context) -> {
            Authentication auth = authentication.get();
            boolean isAdmin = auth != null && auth.isAuthenticated()
                    && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            return new AuthorizationDecision(!isAdmin);
        };

        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                        .accessDeniedHandler(forbiddenHandler()))
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error", "/api/v1/health").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/uploads/*").permitAll()

                        // 1. Nhóm Admin: CHỈ ROLE_ADMIN (Guest -> 401, User -> 403)
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")

                        // 2. Nhóm Auth: cho phép cả USER & ADMIN truy cập /auth/me và public auth flows
                        .requestMatchers("/api/v1/auth/me").authenticated()
                        .requestMatchers("/api/v1/auth/**").permitAll()

                        // 3. Nghiệp vụ cá nhân của USER: CHỈ ROLE_USER (ADMIN bị chặn 403 Forbidden, GUEST -> 401)
                        .requestMatchers(
                                "/api/v1/users/me/**",
                                "/api/v1/dishes/mine",
                                "/api/v1/dishes/check-duplicate",
                                "/api/v1/uploads/dish-image",
                                "/api/v1/uploads/avatar",
                                "/api/v1/reports",
                                "/api/v1/reports/**"
                        ).hasRole("USER")
                        .requestMatchers(HttpMethod.POST,
                                "/api/v1/dishes",
                                "/api/v1/ingredients",
                                "/api/v1/dishes/*/reviews",
                                "/api/v1/site-reviews"
                        ).hasRole("USER")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/dishes/*/reviews/*").hasRole("USER")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/dishes/*/reviews/*").hasRole("USER")

                        // 4. API công khai của Guest & User
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/dishes/*/reviews",
                                "/api/v1/site-reviews"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/health-tags",
                                "/api/v1/ingredients",
                                "/api/v1/currencies/**",
                                "/api/v1/dishes",
                                "/api/v1/dishes/*",
                                "/api/v1/dishes/random/candidates"
                        ).access(guestOrUserOnly)
                        .requestMatchers(
                                "/api/v1/ai/assist",
                                "/api/v1/dishes/random",
                                "/api/v1/dishes/*/shopping-list"
                        ).access(guestOrUserOnly)

                        .anyRequest().hasRole("USER")
                );

        return http.build();
    }

    @Bean
    public AccessDeniedHandler forbiddenHandler() {
        return (request, response, accessDeniedException) -> {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            String uri = request.getRequestURI();
            String msg = uri != null && uri.startsWith("/api/v1/admin")
                    ? "Bạn không có quyền Quản trị viên (ADMIN) để truy cập khu vực này."
                    : "Tài khoản ADMIN chỉ được phép truy cập API quản trị (/api/v1/admin/**) và xác thực (/api/v1/auth/**).";
            String body = "{\"status\":403,\"error\":\"Forbidden\",\"message\":\"" + msg + "\"}";
            response.getWriter().write(body);
        };
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        Set<String> origins = new LinkedHashSet<>();
        origins.add("http://localhost:5173");
        addNormalizedOrigins(origins, allowedOrigins);
        addNormalizedOrigins(origins, frontendUrl);

        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.copyOf(origins));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", config);
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private static void addNormalizedOrigins(Set<String> target, String raw) {
        if (raw == null || raw.isBlank()) return;
        for (String item : raw.split(",")) {
            String normalized = item.trim();
            while (normalized.endsWith("/")) {
                normalized = normalized.substring(0, normalized.length() - 1);
            }
            if (!normalized.isEmpty()) {
                target.add(normalized);
            }
        }
    }
}
