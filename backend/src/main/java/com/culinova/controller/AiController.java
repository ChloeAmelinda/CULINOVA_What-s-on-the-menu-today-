package com.culinova.controller;

import com.culinova.service.AiAssistantService;
import com.culinova.service.AiAssistantService.AiAssistRequest;
import com.culinova.service.AiAssistantService.AiAssistResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {

    private final AiAssistantService aiService;

    public AiController(AiAssistantService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/assist")
    public AiAssistResponse assist(@Valid @RequestBody AiAssistRequest req, Authentication auth) {
        Long userId = auth != null && auth.getPrincipal() instanceof Long uid ? uid : null;
        return aiService.assist(req, userId);
    }
}

