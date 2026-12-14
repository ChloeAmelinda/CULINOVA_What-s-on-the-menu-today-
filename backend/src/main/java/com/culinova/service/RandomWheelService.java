package com.culinova.service;

import com.culinova.entity.Dish;
import com.culinova.exception.ApiException;
import com.culinova.repository.DishRepository;
import com.culinova.service.DishService.DishCardDto;
import com.culinova.service.DishService.ResolvedProfile;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.*;

@Service
public class RandomWheelService {

    private static final int MAX_WHEEL_SLICES = 8;

    public record RandomSpinRequest(
            String itemType,         // FOOD | DRINK (mặc định FOOD)
            String mode,             // COOK | EAT_OUT (mặc định EAT_OUT)
            BigDecimal budgetVnd,    // ngân sách gốc VNĐ (tùy chọn)
            List<Long> allergyTagIds,
            List<Long> conditionTagIds,
            List<Long> wheelDishIds  // giữ đúng danh sách múi đang hiển thị trên UI nếu hợp lệ
    ) {}

    public record PivotToCookDto(
            boolean available,
            BigDecimal cookPriceVnd,
            BigDecimal savingsVnd,
            boolean fitsBudget,
            String message
    ) {}

    public record WheelCandidatesResponse(
            String itemType,
            List<DishCardDto> wheelItems,
            int totalAvailableRepresentatives
    ) {}

    public record RandomSpinResponse(
            String itemType,
            String mode,
            List<DishCardDto> wheelItems,
            int winnerIndex,
            DishCardDto winner,
            BigDecimal budgetVnd,
            BigDecimal actualPriceVnd,
            boolean overBudget,
            BigDecimal overAmountVnd,
            PivotToCookDto pivotToCook,
            List<DishCardDto> alternatives
    ) {}

    private final DishRepository dishRepo;
    private final DishService dishService;
    private final SecureRandom random = new SecureRandom();

    public RandomWheelService(DishRepository dishRepo, DishService dishService) {
        this.dishRepo = dishRepo;
        this.dishService = dishService;
    }

    @Transactional(readOnly = true)
    public WheelCandidatesResponse getCandidates(String itemType,
                                                 List<Long> queryAllergyIds,
                                                 List<Long> queryConditionIds,
                                                 Long userId) {
        String normType = normalizeItemType(itemType);
        ResolvedProfile profile = dishService.resolveProfile(queryAllergyIds, queryConditionIds, userId);
        boolean hasAllergies = !profile.allergyIds().isEmpty();
        List<Long> allergyParam = hasAllergies ? profile.allergyIds() : List.of(-1L);

        List<Dish> reps = dishRepo.findRepresentativeSafeDishes(normType, hasAllergies, allergyParam);
        List<Dish> sliceDishes = pickSlices(reps, null);
        List<DishCardDto> wheelItems = dishService.decorateDishes(sliceDishes, profile);
        return new WheelCandidatesResponse(normType, wheelItems, reps.size());
    }

    @Transactional(readOnly = true)
    public RandomSpinResponse spin(RandomSpinRequest req, Long userId) {
        String normType = normalizeItemType(req != null ? req.itemType() : null);
        String normMode = normalizeMode(req != null ? req.mode() : null);
        BigDecimal budgetVnd = req != null ? req.budgetVnd() : null;

        ResolvedProfile profile = dishService.resolveProfile(
                req != null ? req.allergyTagIds() : null,
                req != null ? req.conditionTagIds() : null,
                userId);
        boolean hasAllergies = !profile.allergyIds().isEmpty();
        List<Long> allergyParam = hasAllergies ? profile.allergyIds() : List.of(-1L);

        // BR-05 & BR-04: chỉ quay trên món đại diện APPROVED & sạch dị ứng
        List<Dish> reps = dishRepo.findRepresentativeSafeDishes(normType, hasAllergies, allergyParam);
        if (reps.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND,
                    "Không còn món đại diện an toàn nào khớp Hồ sơ dị ứng hiện tại. Hãy thử nới bộ lọc hoặc đổi phân loại.");
        }

        List<Dish> sliceDishes = pickSlices(reps, req != null ? req.wheelDishIds() : null);
        int winnerIndex = random.nextInt(sliceDishes.size());
        Dish winnerDish = sliceDishes.get(winnerIndex);

        // BR-03: Kiểm tra vượt ngân sách theo chế độ COOK / EAT_OUT
        BigDecimal actualPrice = effectivePrice(winnerDish, normMode);
        boolean hasBudget = budgetVnd != null && budgetVnd.compareTo(BigDecimal.ZERO) > 0;
        boolean overBudget = hasBudget && actualPrice.compareTo(budgetVnd) > 0;
        BigDecimal overAmount = overBudget ? actualPrice.subtract(budgetVnd) : BigDecimal.ZERO;

        // UC03 «extend»: Gợi ý 'Bẻ lái' tự nấu/tự pha nếu đang chọn Ra quán mà vượt budget
        PivotToCookDto pivotToCook = null;
        if (overBudget && "EAT_OUT".equals(normMode) && winnerDish.getEstimatedCookPriceVnd() != null) {
            BigDecimal cookPrice = winnerDish.getEstimatedCookPriceVnd();
            if (cookPrice.compareTo(actualPrice) < 0) {
                BigDecimal savings = actualPrice.subtract(cookPrice);
                boolean fits = cookPrice.compareTo(budgetVnd) <= 0;
                String actionLabel = "DRINK".equals(normType) ? "Tự pha món này" : "Tự nấu món này";
                String msg = fits
                        ? actionLabel + " chỉ tốn khoảng " + cookPrice.longValue() + "đ — vừa khít ngân sách!"
                        : actionLabel + " rẻ hơn đi quán khoảng " + savings.longValue() + "đ.";
                pivotToCook = new PivotToCookDto(true, cookPrice, savings, fits, msg);
            }
        }

        // Gợi ý 2-3 lựa chọn thay thế vừa túi tiền khi vượt budget
        List<Dish> altDishes = List.of();
        if (overBudget) {
            altDishes = dishRepo.findBudgetFriendlyAlternatives(
                    normType, winnerDish.getId(), normMode, budgetVnd, hasAllergies, allergyParam);
        }

        // Trang trí healthStatus & conditionWarnings đồng bộ cho bánh xe + gợi ý thay thế
        List<Dish> combined = new ArrayList<>(sliceDishes);
        combined.addAll(altDishes);
        List<DishCardDto> decorated = dishService.decorateDishes(combined, profile);
        List<DishCardDto> wheelItems = decorated.subList(0, sliceDishes.size());
        List<DishCardDto> alternatives = decorated.subList(sliceDishes.size(), decorated.size());
        DishCardDto winnerDto = wheelItems.get(winnerIndex);

        return new RandomSpinResponse(
                normType,
                normMode,
                wheelItems,
                winnerIndex,
                winnerDto,
                budgetVnd,
                actualPrice,
                overBudget,
                overAmount,
                pivotToCook,
                alternatives
        );
    }

    private List<Dish> pickSlices(List<Dish> safeReps, List<Long> requestedIds) {
        if (requestedIds != null && !requestedIds.isEmpty()) {
            Map<Long, Dish> byId = new LinkedHashMap<>();
            for (Dish d : safeReps) byId.put(d.getId(), d);
            List<Dish> matched = new ArrayList<>();
            for (Long id : requestedIds) {
                Dish found = byId.get(id);
                if (found != null && !matched.contains(found)) matched.add(found);
            }
            if (matched.size() >= Math.min(2, safeReps.size())) {
                return matched.subList(0, Math.min(MAX_WHEEL_SLICES, matched.size()));
            }
        }
        if (safeReps.size() <= MAX_WHEEL_SLICES) {
            return safeReps;
        }
        // Lấy ổn định 8 món đầu tiên đa dạng ẩm thực (đã sort theo id)
        return safeReps.subList(0, MAX_WHEEL_SLICES);
    }

    private BigDecimal effectivePrice(Dish dish, String mode) {
        if ("EAT_OUT".equals(mode)) {
            if (dish.getEatOutMinPriceVnd() != null) return dish.getEatOutMinPriceVnd();
            return dish.getEstimatedCookPriceVnd() != null ? dish.getEstimatedCookPriceVnd() : BigDecimal.ZERO;
        }
        if (dish.getEstimatedCookPriceVnd() != null) return dish.getEstimatedCookPriceVnd();
        return dish.getEatOutMinPriceVnd() != null ? dish.getEatOutMinPriceVnd() : BigDecimal.ZERO;
    }

    private String normalizeItemType(String itemType) {
        if (itemType != null && "DRINK".equalsIgnoreCase(itemType.trim())) return "DRINK";
        return "FOOD";
    }

    private String normalizeMode(String mode) {
        if (mode != null && "COOK".equalsIgnoreCase(mode.trim())) return "COOK";
        return "EAT_OUT";
    }
}

