package com.culinova.controller;

import com.culinova.entity.Ingredient;
import com.culinova.repository.IngredientRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/v1/ingredients")
public class IngredientController {

    public record IngredientCatalogItem(
            Long id,
            String name,
            String category,
            String defaultUnit,
            BigDecimal referencePriceVnd,
            List<String> allergyTags,
            List<String> conditionTags
    ) {}

    public record CreateIngredientRequest(
            @NotBlank(message = "Tên nguyên liệu không được để trống")
            @Size(max = 150, message = "Tên nguyên liệu tối đa 150 ký tự")
            String name,
            @Size(max = 100, message = "Danh mục tối đa 100 ký tự")
            String category,
            @Size(max = 30, message = "Đơn vị tối đa 30 ký tự")
            String defaultUnit,
            @DecimalMin(value = "0", message = "Giá tham khảo không được âm")
            BigDecimal referencePriceVnd
    ) {}

    private final IngredientRepository repo;

    public IngredientController(IngredientRepository repo) {
        this.repo = repo;
    }

    @PostMapping
    public ResponseEntity<IngredientCatalogItem> createCustomIngredient(
            @Valid @RequestBody CreateIngredientRequest req) {
        String cleanName = req.name().trim();
        Optional<Ingredient> existing = repo.findByNameIgnoreCase(cleanName);
        if (existing.isPresent()) {
            Ingredient ing = existing.get();
            List<String> aTags = new ArrayList<>();
            List<String> cTags = new ArrayList<>();
            for (Object[] row : repo.findAllIngredientHealthTagNames()) {
                if (((Number) row[0]).longValue() == ing.getId()) {
                    if ("ALLERGY".equals(row[2])) aTags.add((String) row[1]);
                    else cTags.add((String) row[1]);
                }
            }
            return ResponseEntity.ok(new IngredientCatalogItem(
                    ing.getId(), ing.getName(), ing.getCategory(),
                    ing.getDefaultUnit(), ing.getReferencePriceVnd(), aTags, cTags));
        }

        Ingredient ing = new Ingredient();
        ing.setName(cleanName);
        String cat = req.category() != null && !req.category().isBlank() ? req.category().trim() : "Gia vị";
        String unit = req.defaultUnit() != null && !req.defaultUnit().isBlank() ? req.defaultUnit().trim() : "phần";
        BigDecimal price = req.referencePriceVnd() != null ? req.referencePriceVnd() : BigDecimal.valueOf(5000);
        ing.setCategory(cat);
        ing.setDefaultUnit(unit);
        ing.setReferencePriceVnd(price);

        Ingredient saved = repo.save(ing);
        return ResponseEntity.status(HttpStatus.CREATED).body(new IngredientCatalogItem(
                saved.getId(), saved.getName(), saved.getCategory(),
                saved.getDefaultUnit(), saved.getReferencePriceVnd(), List.of(), List.of()));
    }

    @GetMapping
    public List<IngredientCatalogItem> listAll() {
        List<Ingredient> all = repo.findAllByOrderByCategoryAscNameAsc();
        Map<Long, List<String>> allergies = new HashMap<>();
        Map<Long, List<String>> conditions = new HashMap<>();
        for (Object[] row : repo.findAllIngredientHealthTagNames()) {
            Long ingId = ((Number) row[0]).longValue();
            String tagName = (String) row[1];
            String tagType = (String) row[2];
            if ("ALLERGY".equals(tagType)) {
                allergies.computeIfAbsent(ingId, k -> new ArrayList<>()).add(tagName);
            } else {
                conditions.computeIfAbsent(ingId, k -> new ArrayList<>()).add(tagName);
            }
        }
        return all.stream()
                .map(i -> new IngredientCatalogItem(
                        i.getId(),
                        i.getName(),
                        i.getCategory(),
                        i.getDefaultUnit(),
                        i.getReferencePriceVnd(),
                        allergies.getOrDefault(i.getId(), List.of()),
                        conditions.getOrDefault(i.getId(), List.of())))
                .toList();
    }
}

