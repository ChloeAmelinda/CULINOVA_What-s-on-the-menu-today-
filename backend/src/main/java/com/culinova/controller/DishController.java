package com.culinova.controller;

import com.culinova.service.DishService;
import com.culinova.service.DishService.*;
import com.culinova.service.RandomWheelService;
import com.culinova.service.RandomWheelService.RandomSpinRequest;
import com.culinova.service.RandomWheelService.RandomSpinResponse;
import com.culinova.service.RandomWheelService.WheelCandidatesResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/dishes")
public class DishController {

    private final DishService dishService;
    private final RandomWheelService randomWheelService;

    public DishController(DishService dishService, RandomWheelService randomWheelService) {
        this.dishService = dishService;
        this.randomWheelService = randomWheelService;
    }

    @GetMapping
    public DishListResponse listDishes(
            @RequestParam(required = false) String itemType,
            @RequestParam(required = false) String cuisineType,
            @RequestParam(required = false) String mode,
            @RequestParam(required = false) BigDecimal maxBudgetVnd,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) List<Long> allergyTagIds,
            @RequestParam(required = false) List<Long> conditionTagIds,
            Authentication auth) {
        Long userId = auth != null && auth.getPrincipal() instanceof Long id ? id : null;
        return dishService.listDishes(itemType, cuisineType, mode, maxBudgetVnd, search,
                allergyTagIds, conditionTagIds, userId);
    }

    @GetMapping("/random/candidates")
    public WheelCandidatesResponse getRandomCandidates(
            @RequestParam(required = false, defaultValue = "FOOD") String itemType,
            @RequestParam(required = false) List<Long> allergyTagIds,
            @RequestParam(required = false) List<Long> conditionTagIds,
            Authentication auth) {
        Long userId = auth != null && auth.getPrincipal() instanceof Long uid ? uid : null;
        return randomWheelService.getCandidates(itemType, allergyTagIds, conditionTagIds, userId);
    }

    @PostMapping("/random")
    public RandomSpinResponse spinRandom(
            @RequestBody(required = false) RandomSpinRequest req,
            Authentication auth) {
        Long userId = auth != null && auth.getPrincipal() instanceof Long uid ? uid : null;
        return randomWheelService.spin(req, userId);
    }

    @GetMapping("/check-duplicate")
    public DuplicateCheckResponse checkDuplicate(@RequestParam String name) {
        return dishService.checkDuplicate(name);
    }

    @GetMapping("/mine")
    public List<MyDishDto> getMyDishes(Authentication auth) {
        return dishService.getMyDishes((Long) auth.getPrincipal());
    }

    @PostMapping
    public ResponseEntity<MyDishDto> createDish(@Valid @RequestBody CreateDishRequest req, Authentication auth) {
        MyDishDto created = dishService.createDish(req, (Long) auth.getPrincipal());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id}")
    public DishDetailResponse getDishDetail(
            @PathVariable Long id,
            @RequestParam(required = false) List<Long> allergyTagIds,
            @RequestParam(required = false) List<Long> conditionTagIds,
            Authentication auth) {
        Long userId = auth != null && auth.getPrincipal() instanceof Long uid ? uid : null;
        return dishService.getDishDetail(id, allergyTagIds, conditionTagIds, userId);
    }

    @PostMapping("/{id}/shopping-list")
    public ShoppingListResponse calculateShoppingList(
            @PathVariable Long id,
            @RequestBody(required = false) ShoppingListRequest req) {
        List<Long> owned = req != null ? req.ownedIngredientIds() : List.of();
        return dishService.calculateShoppingList(id, owned);
    }
}
