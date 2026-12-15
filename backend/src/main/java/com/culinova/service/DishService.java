package com.culinova.service;

import com.culinova.entity.Dish;
import com.culinova.entity.DishIngredient;
import com.culinova.entity.Ingredient;
import com.culinova.entity.User;
import com.culinova.entity.enums.CuisineType;
import com.culinova.entity.enums.DishMode;
import com.culinova.entity.enums.DishStatus;
import com.culinova.entity.enums.ItemType;
import com.culinova.exception.ApiException;
import com.culinova.repository.DishIngredientRepository;
import com.culinova.repository.DishRepository;
import com.culinova.repository.IngredientRepository;
import com.culinova.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class DishService {

    public record HealthWarningDto(Long tagId, String tagName, String type, String warningMessage, List<String> matchedIngredients) {}

    public record DishCardDto(
            Long id,
            String name,
            String imageUrl,
            String itemType,
            String cuisineType,
            String mode,
            BigDecimal estimatedCookPriceVnd,
            BigDecimal eatOutMinPriceVnd,
            BigDecimal eatOutMaxPriceVnd,
            Integer prepTimeMins,
            boolean representative,
            Long authorId,
            String authorName,
            BigDecimal avgRating,
            Integer reviewCount,
            String healthStatus, // SAFE | WARN | DANGER
            List<HealthWarningDto> allergenWarnings,
            List<HealthWarningDto> conditionWarnings
    ) {}

    public record BlockedMatchDto(
            DishCardDto dish,
            List<DishCardDto> alternatives
    ) {}

    public record DishListResponse(
            List<DishCardDto> dishes,
            List<BlockedMatchDto> blockedMatches,
            List<Long> appliedAllergyTagIds,
            List<Long> appliedConditionTagIds,
            int total
    ) {}

    public record DishIngredientDto(
            Long id,
            Long ingredientId,
            String name,
            String category,
            BigDecimal quantity,
            String unit,
            BigDecimal estimatedPriceVnd
    ) {}

    public record DishDetailResponse(
            DishCardDto dish,
            boolean allergyBlocked,
            List<String> instructions,
            List<DishIngredientDto> ingredients,
            List<DishCardDto> alternatives,
            String medicalDisclaimer
    ) {}

    // --- BR-02: Shopping List DTOs ---
    public record ShoppingListRequest(List<Long> ownedIngredientIds) {}

    public record ShoppingListResponse(
            Long dishId,
            String dishName,
            String itemType,
            int totalItemsToBuy,
            BigDecimal totalCostVnd,
            BigDecimal savedCostVnd,
            List<DishIngredientDto> toBuyItems,
            List<DishIngredientDto> ownedItems,
            List<String> instructions,
            String copyText
    ) {}

    // --- UGC: Check-duplicate, Create Dish (PENDING), My Dishes ---
    public record DuplicateMatchDto(Long id, String name, String itemType, String status, String authorName) {}
    public record DuplicateCheckResponse(String query, boolean hasDuplicate, List<DuplicateMatchDto> matches) {}

    public record CreateDishIngredientInput(
            @NotNull(message = "Vui lòng chọn nguyên liệu") Long ingredientId,
            @NotNull(message = "Vui lòng nhập định lượng") @DecimalMin(value = "0.01", message = "Định lượng phải > 0") BigDecimal quantity,
            @NotBlank(message = "Vui lòng nhập đơn vị") @Size(max = 30) String unit,
            @NotNull(message = "Vui lòng nhập giá ước tính") @DecimalMin(value = "0", message = "Giá không được âm") BigDecimal estimatedPriceVnd
    ) {}

    public record CreateDishRequest(
            @NotBlank(message = "Vui lòng nhập tên món ăn hoặc đồ uống") @Size(min = 2, max = 200) String name,
            @NotBlank(message = "Vui lòng chọn phân loại Món ăn hoặc Đồ uống") String itemType,
            @NotBlank(message = "Vui lòng chọn phong cách ẩm thực") String cuisineType,
            @NotBlank(message = "Vui lòng chọn chế độ") String mode,
            String imageUrl,
            @DecimalMin(value = "0") BigDecimal eatOutMinPriceVnd,
            @DecimalMin(value = "0") BigDecimal eatOutMaxPriceVnd,
            @Min(value = 1, message = "Thời gian chuẩn bị tối thiểu 1 phút") @Max(600) Integer prepTimeMins,
            @NotEmpty(message = "Vui lòng nhập ít nhất 1 bước thực hiện") List<@NotBlank String> instructions,
            @NotEmpty(message = "Vui lòng chọn ít nhất 1 nguyên liệu chuẩn") List<@Valid CreateDishIngredientInput> ingredients,
            boolean allergenConfirmed
    ) {}

    public record MyDishDto(
            Long id,
            String name,
            String imageUrl,
            String itemType,
            String cuisineType,
            String mode,
            BigDecimal estimatedCookPriceVnd,
            BigDecimal eatOutMinPriceVnd,
            BigDecimal eatOutMaxPriceVnd,
            Integer prepTimeMins,
            String status,
            String rejectReason,
            LocalDateTime createdAt,
            List<String> detectedAllergens
    ) {}

    private record TagRow(Long dishId, Long tagId, String tagName, String tagType, String warningMessage, String ingredientName) {}

    private final DishRepository dishRepo;
    private final DishIngredientRepository dishIngredientRepo;
    private final IngredientRepository ingredientRepo;
    private final UserRepository userRepo;
    private final HealthProfileService healthProfileService;

    public DishService(DishRepository dishRepo,
                       DishIngredientRepository dishIngredientRepo,
                       IngredientRepository ingredientRepo,
                       UserRepository userRepo,
                       HealthProfileService healthProfileService) {
        this.dishRepo = dishRepo;
        this.dishIngredientRepo = dishIngredientRepo;
        this.ingredientRepo = ingredientRepo;
        this.userRepo = userRepo;
        this.healthProfileService = healthProfileService;
    }

    @Transactional(readOnly = true)
    public DishListResponse listDishes(String itemType,
                                       String cuisineType,
                                       String mode,
                                       BigDecimal maxBudgetVnd,
                                       String search,
                                       List<Long> queryAllergyIds,
                                       List<Long> queryConditionIds,
                                       Long userId) {
        ResolvedProfile profile = resolveProfile(queryAllergyIds, queryConditionIds, userId);

        String normType = normalizeUpper(itemType);
        String normCuisine = normalizeUpper(cuisineType);
        String normMode = normalizeUpper(mode);
        String normSearch = search == null ? "" : search.trim();
        BigDecimal budgetParam = maxBudgetVnd == null ? BigDecimal.valueOf(-1) : maxBudgetVnd;

        boolean hasAllergies = !profile.allergyIds().isEmpty();
        List<Long> allergyParam = hasAllergies ? profile.allergyIds() : List.of(-1L);

        List<Dish> safeDishes = dishRepo.findSafeApprovedDishes(
                normType, normCuisine, normMode, budgetParam, normSearch, hasAllergies, allergyParam);

        List<Dish> blockedDishes = (hasAllergies && !normSearch.isBlank())
                ? dishRepo.findBlockedSearchMatches(normType, normSearch, allergyParam)
                : List.of();

        Map<Long, List<Dish>> alternativesByBlockedId = new LinkedHashMap<>();
        List<Dish> allDishesForTags = new ArrayList<>(safeDishes);
        allDishesForTags.addAll(blockedDishes);

        for (Dish blocked : blockedDishes) {
            BigDecimal targetPrice = referencePrice(blocked);
            List<Dish> alts = dishRepo.findSafeAlternatives(
                    blocked.getItemType().name(), blocked.getId(), targetPrice, allergyParam);
            alternativesByBlockedId.put(blocked.getId(), alts);
            allDishesForTags.addAll(alts);
        }

        Map<Long, List<TagRow>> tagsByDish = loadTagRows(allDishesForTags);

        List<DishCardDto> safeDtos = safeDishes.stream()
                .map(d -> toCardDto(d, tagsByDish.getOrDefault(d.getId(), List.of()), profile.allergySet(), profile.conditionSet()))
                .toList();

        List<BlockedMatchDto> blockedDtos = blockedDishes.stream()
                .map(b -> {
                    DishCardDto blockedCard = toCardDto(b, tagsByDish.getOrDefault(b.getId(), List.of()), profile.allergySet(), profile.conditionSet());
                    List<DishCardDto> altCards = alternativesByBlockedId.getOrDefault(b.getId(), List.of()).stream()
                            .map(a -> toCardDto(a, tagsByDish.getOrDefault(a.getId(), List.of()), profile.allergySet(), profile.conditionSet()))
                            .toList();
                    return new BlockedMatchDto(blockedCard, altCards);
                })
                .toList();

        return new DishListResponse(safeDtos, blockedDtos, profile.allergyIds(), profile.conditionIds(), safeDtos.size());
    }

    @Transactional(readOnly = true)
    public DishDetailResponse getDishDetail(Long id,
                                            List<Long> queryAllergyIds,
                                            List<Long> queryConditionIds,
                                            Long userId) {
        Dish dish = dishRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy món ăn hoặc đồ uống."));

        ResolvedProfile profile = resolveProfile(queryAllergyIds, queryConditionIds, userId);

        List<DishIngredientDto> ingDtos = toIngredientDtos(dishIngredientRepo.findByDishIdOrderByIdAsc(dish.getId()));

        Map<Long, List<TagRow>> initialTags = loadTagRows(List.of(dish));
        DishCardDto card = toCardDto(dish, initialTags.getOrDefault(dish.getId(), List.of()), profile.allergySet(), profile.conditionSet());
        boolean allergyBlocked = !card.allergenWarnings().isEmpty();

        List<DishCardDto> altCards = List.of();
        if (allergyBlocked) {
            List<Dish> alts = dishRepo.findSafeAlternatives(
                    dish.getItemType().name(), dish.getId(), referencePrice(dish), profile.allergyIds());
            Map<Long, List<TagRow>> altTags = loadTagRows(alts);
            altCards = alts.stream()
                    .map(a -> toCardDto(a, altTags.getOrDefault(a.getId(), List.of()), profile.allergySet(), profile.conditionSet()))
                    .toList();
        }

        List<String> steps = dish.getInstructions() == null ? List.of() : dish.getInstructions();
        return new DishDetailResponse(card, allergyBlocked, steps, ingDtos, altCards, HealthProfileService.MEDICAL_DISCLAIMER);
    }

    /** BR-02: Tính Shopping List trừ nguyên liệu có sẵn + công thức từng bước + copyText gửi Zalo. */
    @Transactional(readOnly = true)
    public ShoppingListResponse calculateShoppingList(Long dishId, List<Long> ownedIngredientIds) {
        Dish dish = dishRepo.findById(dishId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy món ăn hoặc đồ uống."));
        Set<Long> ownedSet = ownedIngredientIds == null ? Set.of() : new HashSet<>(ownedIngredientIds);
        List<DishIngredientDto> allIngs = toIngredientDtos(dishIngredientRepo.findByDishIdOrderByIdAsc(dishId));

        List<DishIngredientDto> toBuy = new ArrayList<>();
        List<DishIngredientDto> owned = new ArrayList<>();
        BigDecimal totalCost = BigDecimal.ZERO;
        BigDecimal savedCost = BigDecimal.ZERO;

        for (DishIngredientDto ing : allIngs) {
            if (ownedSet.contains(ing.ingredientId())) {
                owned.add(ing);
                savedCost = savedCost.add(ing.estimatedPriceVnd());
            } else {
                toBuy.add(ing);
                totalCost = totalCost.add(ing.estimatedPriceVnd());
            }
        }

        List<String> steps = dish.getInstructions() == null ? List.of() : dish.getInstructions();
        StringBuilder sb = new StringBuilder();
        sb.append("🛒 SHOPPING LIST — ").append(dish.getName()).append("\n");
        if (toBuy.isEmpty()) {
            sb.append("✅ Bạn đã có đủ toàn bộ nguyên liệu rồi!\n");
        } else {
            sb.append("Cần mua thêm (").append(toBuy.size()).append(" món):\n");
            for (DishIngredientDto item : toBuy) {
                sb.append("- ").append(item.name())
                  .append(" (").append(item.quantity().stripTrailingZeros().toPlainString()).append(" ").append(item.unit()).append(")")
                  .append(": ").append(String.format("%,d", item.estimatedPriceVnd().longValue())).append("đ\n");
            }
            sb.append("👉 Tổng chi dự kiến: ").append(String.format("%,d", totalCost.longValue())).append("đ\n");
        }
        if (!steps.isEmpty()) {
            sb.append("\n👩‍🍳 Các bước thực hiện:\n");
            for (int i = 0; i < steps.size(); i++) {
                sb.append(i + 1).append(". ").append(steps.get(i)).append("\n");
            }
        }

        return new ShoppingListResponse(
                dish.getId(),
                dish.getName(),
                dish.getItemType().name(),
                toBuy.size(),
                totalCost,
                savedCost,
                toBuy,
                owned,
                steps,
                sb.toString().trim()
        );
    }

    /** Mục 3.4 & WF-03A: Cảnh báo trùng tên khi người dùng đóng góp món mới. */
    @Transactional(readOnly = true)
    public DuplicateCheckResponse checkDuplicate(String name) {
        String q = name == null ? "" : name.trim();
        if (q.length() < 2) {
            return new DuplicateCheckResponse(q, false, List.of());
        }
        List<DuplicateMatchDto> matches = dishRepo.findDuplicateCandidates(q).stream()
                .map(d -> new DuplicateMatchDto(
                        d.getId(),
                        d.getName(),
                        d.getItemType().name(),
                        d.getStatus().name(),
                        d.getAuthor() != null && d.getAuthor().getFullName() != null ? d.getAuthor().getFullName() : "Culinova"))
                .toList();
        return new DuplicateCheckResponse(q, !matches.isEmpty(), matches);
    }

    /** US-08 & Mục 3.4: Đăng đóng góp Món ăn / Đồ uống mới (mặc định trạng thái PENDING). */
    @Transactional
    public MyDishDto createDish(CreateDishRequest req, Long userId) {
        if (!req.allergenConfirmed()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Bạn bắt buộc phải tick xác nhận đã khai báo đầy đủ thành phần gây dị ứng trước khi gửi duyệt.");
        }
        User author = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Tài khoản không hợp lệ."));

        ItemType itemType = parseEnum(ItemType.class, req.itemType(), "Loại món phải là FOOD hoặc DRINK.");
        CuisineType cuisine = parseEnum(CuisineType.class, req.cuisineType(), "Ẩm thực phải là VIET, ASIA, EUROPE hoặc OTHER.");
        DishMode mode = parseEnum(DishMode.class, req.mode(), "Chế độ phải là COOK, EAT_OUT hoặc BOTH.");

        if (req.eatOutMinPriceVnd() != null && req.eatOutMaxPriceVnd() != null
                && req.eatOutMaxPriceVnd().compareTo(req.eatOutMinPriceVnd()) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Giá ăn ngoài tối đa phải lớn hơn hoặc bằng giá tối thiểu.");
        }

        List<Long> ingIds = req.ingredients().stream().map(CreateDishIngredientInput::ingredientId).distinct().toList();
        Map<Long, Ingredient> ingMap = new HashMap<>();
        for (Ingredient ing : ingredientRepo.findAllById(ingIds)) {
            ingMap.put(ing.getId(), ing);
        }
        if (ingMap.size() != ingIds.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Một hoặc nhiều nguyên liệu chuẩn không tồn tại.");
        }

        BigDecimal totalCookPrice = req.ingredients().stream()
                .map(CreateDishIngredientInput::estimatedPriceVnd)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<String> cleanSteps = req.instructions().stream()
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
        if (cleanSteps.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập ít nhất 1 bước thực hiện.");
        }

        Dish dish = new Dish();
        dish.setAuthor(author);
        dish.setItemType(itemType);
        dish.setName(req.name().trim());
        dish.setImageUrl(req.imageUrl() != null && !req.imageUrl().isBlank() ? req.imageUrl().trim() : null);
        dish.setCuisineType(cuisine);
        dish.setMode(mode);
        dish.setEstimatedCookPriceVnd(totalCookPrice);
        dish.setEatOutMinPriceVnd(req.eatOutMinPriceVnd());
        dish.setEatOutMaxPriceVnd(req.eatOutMaxPriceVnd());
        dish.setPrepTimeMins(req.prepTimeMins() != null ? req.prepTimeMins() : 15);
        dish.setInstructions(cleanSteps);
        dish.setRepresentative(false);
        dish.setStatus(DishStatus.PENDING);

        Dish saved = dishRepo.save(dish);

        List<DishIngredient> lines = new ArrayList<>();
        for (CreateDishIngredientInput item : req.ingredients()) {
            DishIngredient line = new DishIngredient();
            line.setDishId(saved.getId());
            line.setIngredient(ingMap.get(item.ingredientId()));
            line.setQuantity(item.quantity());
            line.setUnit(item.unit().trim());
            line.setEstimatedPriceVnd(item.estimatedPriceVnd());
            lines.add(line);
        }
        dishIngredientRepo.saveAll(lines);

        Map<Long, List<TagRow>> tagRows = loadTagRows(List.of(saved));
        return toMyDishDto(saved, tagRows.getOrDefault(saved.getId(), List.of()));
    }

    /** US-09: Danh sách bài đóng góp của chính người dùng hiện tại (PENDING / APPROVED / REJECTED). */
    @Transactional(readOnly = true)
    public List<MyDishDto> getMyDishes(Long userId) {
        List<Dish> mine = dishRepo.findByAuthorIdOrderByCreatedAtDesc(userId);
        if (mine.isEmpty()) return List.of();
        Map<Long, List<TagRow>> tagRows = loadTagRows(mine);
        return mine.stream()
                .map(d -> toMyDishDto(d, tagRows.getOrDefault(d.getId(), List.of())))
                .toList();
    }

    public record ResolvedProfile(List<Long> allergyIds, List<Long> conditionIds, Set<Long> allergySet, Set<Long> conditionSet) {}

    public ResolvedProfile resolveProfile(List<Long> queryAllergyIds, List<Long> queryConditionIds, Long userId) {
        List<Long> allergies;
        List<Long> conditions;
        if (queryAllergyIds != null || queryConditionIds != null) {
            allergies = queryAllergyIds == null ? List.of() : queryAllergyIds.stream().distinct().toList();
            conditions = queryConditionIds == null ? List.of() : queryConditionIds.stream().distinct().toList();
        } else if (userId != null) {
            var saved = healthProfileService.getUserProfile(userId);
            allergies = saved.allergyTagIds();
            conditions = saved.conditionTagIds();
        } else {
            allergies = List.of();
            conditions = List.of();
        }
        return new ResolvedProfile(allergies, conditions, new HashSet<>(allergies), new HashSet<>(conditions));
    }

    public List<DishCardDto> decorateDishes(List<Dish> dishes, ResolvedProfile profile) {
        Map<Long, List<TagRow>> tagsByDish = loadTagRows(dishes);
        return dishes.stream()
                .map(d -> toCardDto(d, tagsByDish.getOrDefault(d.getId(), List.of()), profile.allergySet(), profile.conditionSet()))
                .toList();
    }

    private List<DishIngredientDto> toIngredientDtos(List<DishIngredient> rows) {
        return rows.stream()
                .map(di -> new DishIngredientDto(
                        di.getId(),
                        di.getIngredient().getId(),
                        di.getIngredient().getName(),
                        di.getIngredient().getCategory(),
                        di.getQuantity(),
                        di.getUnit(),
                        di.getEstimatedPriceVnd()))
                .toList();
    }

    private MyDishDto toMyDishDto(Dish d, List<TagRow> rows) {
        List<String> allergens = rows.stream()
                .filter(r -> "ALLERGY".equals(r.tagType()))
                .map(TagRow::tagName)
                .distinct()
                .toList();
        return new MyDishDto(
                d.getId(),
                d.getName(),
                d.getImageUrl(),
                d.getItemType().name(),
                d.getCuisineType().name(),
                d.getMode().name(),
                d.getEstimatedCookPriceVnd(),
                d.getEatOutMinPriceVnd(),
                d.getEatOutMaxPriceVnd(),
                d.getPrepTimeMins(),
                d.getStatus().name(),
                d.getRejectReason(),
                d.getCreatedAt(),
                allergens
        );
    }

    private Map<Long, List<TagRow>> loadTagRows(List<Dish> dishes) {
        List<Long> ids = dishes.stream().map(Dish::getId).distinct().toList();
        if (ids.isEmpty()) return Map.of();
        Map<Long, List<TagRow>> grouped = new HashMap<>();
        for (Object[] r : dishIngredientRepo.findHealthTagRowsByDishIds(ids)) {
            Long dishId = ((Number) r[0]).longValue();
            Long tagId = ((Number) r[1]).longValue();
            String tagName = (String) r[2];
            String tagType = (String) r[3];
            String warningMessage = (String) r[4];
            String ingName = (String) r[5];
            grouped.computeIfAbsent(dishId, k -> new ArrayList<>())
                    .add(new TagRow(dishId, tagId, tagName, tagType, warningMessage, ingName));
        }
        return grouped;
    }

    private DishCardDto toCardDto(Dish dish, List<TagRow> rows, Set<Long> userAllergies, Set<Long> userConditions) {
        Map<Long, WarningBuilder> allergenMap = new LinkedHashMap<>();
        Map<Long, WarningBuilder> conditionMap = new LinkedHashMap<>();

        for (TagRow row : rows) {
            if ("ALLERGY".equals(row.tagType()) && userAllergies.contains(row.tagId())) {
                allergenMap.computeIfAbsent(row.tagId(),
                        k -> new WarningBuilder(row.tagId(), row.tagName(), row.tagType(), row.warningMessage()))
                        .ingredients.add(row.ingredientName());
            } else if ("CONDITION".equals(row.tagType()) && userConditions.contains(row.tagId())) {
                conditionMap.computeIfAbsent(row.tagId(),
                        k -> new WarningBuilder(row.tagId(), row.tagName(), row.tagType(), row.warningMessage()))
                        .ingredients.add(row.ingredientName());
            }
        }

        List<HealthWarningDto> allergenWarnings = allergenMap.values().stream().map(WarningBuilder::build).toList();
        List<HealthWarningDto> conditionWarnings = conditionMap.values().stream().map(WarningBuilder::build).toList();

        String healthStatus = !allergenWarnings.isEmpty() ? "DANGER"
                : !conditionWarnings.isEmpty() ? "WARN"
                : "SAFE";

        String authorName = dish.getAuthor() != null && dish.getAuthor().getFullName() != null
                ? dish.getAuthor().getFullName()
                : "Culinova";

        Long authorId = dish.getAuthor() != null ? dish.getAuthor().getId() : null;
        BigDecimal avgRating = dish.getAvgRating() != null ? dish.getAvgRating() : BigDecimal.ZERO;
        Integer reviewCount = dish.getReviewCount() != null ? dish.getReviewCount() : 0;

        return new DishCardDto(
                dish.getId(),
                dish.getName(),
                dish.getImageUrl(),
                dish.getItemType().name(),
                dish.getCuisineType().name(),
                dish.getMode().name(),
                dish.getEstimatedCookPriceVnd(),
                dish.getEatOutMinPriceVnd(),
                dish.getEatOutMaxPriceVnd(),
                dish.getPrepTimeMins(),
                dish.isRepresentative(),
                authorId,
                authorName,
                avgRating,
                reviewCount,
                healthStatus,
                allergenWarnings,
                conditionWarnings
        );
    }

    private BigDecimal referencePrice(Dish dish) {
        if (dish.getEstimatedCookPriceVnd() != null) return dish.getEstimatedCookPriceVnd();
        if (dish.getEatOutMinPriceVnd() != null) return dish.getEatOutMinPriceVnd();
        return BigDecimal.ZERO;
    }

    private String normalizeUpper(String s) {
        return s == null ? "" : s.trim().toUpperCase();
    }

    private <E extends Enum<E>> E parseEnum(Class<E> cls, String raw, String errMsg) {
        try {
            return Enum.valueOf(cls, normalizeUpper(raw));
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, errMsg);
        }
    }

    private static class WarningBuilder {
        final Long tagId;
        final String tagName;
        final String type;
        final String warningMessage;
        final Set<String> ingredients = new LinkedHashSet<>();

        WarningBuilder(Long tagId, String tagName, String type, String warningMessage) {
            this.tagId = tagId;
            this.tagName = tagName;
            this.type = type;
            this.warningMessage = warningMessage;
        }

        HealthWarningDto build() {
            return new HealthWarningDto(tagId, tagName, type, warningMessage, new ArrayList<>(ingredients));
        }
    }
}
