package com.culinova.config;

import com.culinova.security.VisitTrackingInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final VisitTrackingInterceptor visitTrackingInterceptor;

    public WebMvcConfig(VisitTrackingInterceptor visitTrackingInterceptor) {
        this.visitTrackingInterceptor = visitTrackingInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(visitTrackingInterceptor)
                .addPathPatterns("/api/v1/dishes/**", "/api/v1/currencies/**")
                .excludePathPatterns("/api/v1/admin/**");
    }
}

