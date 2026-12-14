package com.culinova.service;

import com.culinova.entity.*;
import com.culinova.entity.enums.*;
import com.culinova.exception.ApiException;
import com.culinova.repository.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdminService {

    // --- Moderation DTOs ---
    public record AdminDishDto(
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
            String status,
            String rejectReason,
            Long authorId,
            String authorName,
            String authorEmail,
            boolean authorActive,
            LocalDateTime createdAt,
            List<String> detectedAllergens,
            List<String> detectedConditions
    ) {}

    public record ModerateDishRequest(
            @NotBlank(message = "Vui lòng chọn trạng thái APPROVED hoặc REJECTED") String status,
            String rejectReason,
            Boolean isRepresentative
    ) {}

    // --- Ingredient CRUD DTOs ---
    public record IngredientUpsertRequest(
            @NotBlank(message = "Vui lòng nhập tên nguyên liệu") @Size(max = 150) String name,
            @Size(max = 100) String category,
            @NotBlank(message = "Vui lòng nhập đơn vị chuẩn") @Size(max = 30) String defaultUnit,
            @NotNull(message = "Vui lòng nhập giá tham khảo") @DecimalMin(value = "0") BigDecimal referencePriceVnd,
            List<Long> healthTagIds
    ) {}

    public record UpdateIngredientTagsRequest(List<Long> healthTagIds) {}

    public record AdminIngredientDto(
            Long id,
            String name,
            String category,
            String defaultUnit,
            BigDecimal referencePriceVnd,
            List<Long> healthTagIds,
            List<String> allergyTags,
            List<String> conditionTags
    ) {}

    // --- Report DTOs ---
    public record CreateReportRequest(
            @NotNull(message = "Thiếu mã món bị báo cáo") Long dishId,
            @NotBlank(message = "Vui lòng chọn lý do báo cáo") String reason,
            @Size(max = 1000) String description
    ) {}

    public record HandleReportRequest(
            @NotBlank(message = "Vui lòng chọn trạng thái RESOLVED hoặc DISMISSED") String status,
            boolean hideDish,
            boolean lockAuthor,
            String hideReason
    ) {}

    public record ReportDto(
            Long id,
            Long dishId,
            String dishName,
            String dishStatus,
            Long dishAuthorId,
            String dishAuthorName,
            boolean dishAuthorActive,
            String reporterName,
            String reporterEmail,
            String reason,
            String description,
            String status,
            String handledByName,
            LocalDateTime createdAt
    ) {}

    private final DishRepository dishRepo;
    private final DishIngredientRepository dishIngredientRepo;
    private final IngredientRepository ingredientRepo;
    private final IngredientHealthTagRepository ingTagRepo;
    private final HealthTagRepository healthTagRepo;
    private final ReportRepository reportRepo;
    private final UserRepository userRepo;

    public AdminService(DishRepository dishRepo,
                        DishIngredientRepository dishIngredientRepo,
                        IngredientRepository ingredientRepo,
                        IngredientHealthTagRepository ingTagRepo,
                        HealthTagRepository healthTagRepo,
                        ReportRepository reportRepo,
                        UserRepository userRepo) {
        this.dishRepo = dishRepo;
        this.dishIngredientRepo = dishIngredientRepo;
        this.ingredientRepo = ingredientRepo;
        this.ingTagRepo = ingTagRepo;
        this.healthTagRepo = healthTagRepo;
        this.reportRepo = reportRepo;
        this.userRepo = userRepo;
    }

    // ==================== 1. MODERATION (BR-07 & US-10) ====================

    @Transactional(readOnly = true)
    public List<AdminDishDto> listDishesForModeration(String status) {
        List<Dish> list;
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            list = dishRepo.findAllByOrderByCreatedAtDesc();
        } else {
            DishStatus st = parseEnum(DishStatus.class, status, "Trạng thái không hợp lệ (PENDING, APPROVED, REJECTED).");
            list = dishRepo.findByStatusOrderByCreatedAtDesc(st);
        }
        return toAdminDishDtos(list);
    }

    @Transactional
    public AdminDishDto moderateDish(Long dishId, ModerateDishRequest req) {
        Dish dish = dishRepo.findById(dishId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy món ăn/đồ uống cần duyệt."));
        DishStatus nextStatus = parseEnum(DishStatus.class, req.status(), "Trạng thái duyệt phải là APPROVED hoặc REJECTED.");
        if (nextStatus == DishStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ duyệt APPROVED hoặc từ chối REJECTED.");
        }

        // BR-07: Từ chối bài UGC bắt buộc nhập lý do >= 10 ký tự
        if (nextStatus == DishStatus.REJECTED) {
            String reason = req.rejectReason() == null ? "" : req.rejectReason().trim();
            if (reason.length() < 10) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "BR-07: Khi từ chối bài đăng, bắt buộc nhập lý do tối thiểu 10 ký tự để tác giả biết cách chỉnh sửa.");
            }
            dish.setStatus(DishStatus.REJECTED);
            dish.setRejectReason(reason);
            dish.setRepresentative(false);
        } else {
            dish.setStatus(DishStatus.APPROVED);
            dish.setRejectReason(null);
            if (req.isRepresentative() != null) {
                dish.setRepresentative(req.isRepresentative());
            }
        }
        Dish saved = dishRepo.save(dish);
        return toAdminDishDtos(List.of(saved)).get(0);
    }

    // ==================== 2. INGREDIENTS CRUD (US-11) ====================

    @Transactional(readOnly = true)
    public List<AdminIngredientDto> listIngredientsForAdmin() {
        List<Ingredient> all = ingredientRepo.findAllByOrderByCategoryAscNameAsc();
        Map<Long, HealthTag> tagMap = new HashMap<>();
        for (HealthTag t : healthTagRepo.findAll()) tagMap.put(t.getId(), t);

        Map<Long, List<Long>> idsByIng = new HashMap<>();
        for (IngredientHealthTag link : ingTagRepo.findAll()) {
            idsByIng.computeIfAbsent(link.getIngredientId(), k -> new ArrayList<>()).add(link.getHealthTagId());
        }

        return all.stream().map(ing -> toAdminIngredientDto(ing, idsByIng.getOrDefault(ing.getId(), List.of()), tagMap)).toList();
    }

    @Transactional
    public AdminIngredientDto createIngredient(IngredientUpsertRequest req) {
        String cleanName = req.name().trim();
        boolean dup = ingredientRepo.findAll().stream()
                .anyMatch(i -> i.getName().equalsIgnoreCase(cleanName));
        if (dup) {
            throw new ApiException(HttpStatus.CONFLICT, "Nguyên liệu '" + cleanName + "' đã tồn tại trong danh mục chuẩn.");
        }
        Ingredient ing = new Ingredient();
        ing.setName(cleanName);
        ing.setCategory(req.category() != null && !req.category().isBlank() ? req.category().trim() : "Khác");
        ing.setDefaultUnit(req.defaultUnit().trim());
        ing.setReferencePriceVnd(req.referencePriceVnd());
        Ingredient saved = ingredientRepo.save(ing);

        List<Long> applied = replaceIngredientTags(saved.getId(), req.healthTagIds());
        return toAdminIngredientDto(saved, applied, loadTagMap());
    }

    @Transactional
    public AdminIngredientDto updateIngredient(Long id, IngredientUpsertRequest req) {
        Ingredient ing = ingredientRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nguyên liệu."));
        String cleanName = req.name().trim();
        boolean dup = ingredientRepo.findAll().stream()
                .anyMatch(i -> !i.getId().equals(id) && i.getName().equalsIgnoreCase(cleanName));
        if (dup) {
            throw new ApiException(HttpStatus.CONFLICT, "Tên nguyên liệu '" + cleanName + "' đã được sử dụng.");
        }
        ing.setName(cleanName);
        ing.setCategory(req.category() != null && !req.category().isBlank() ? req.category().trim() : "Khác");
        ing.setDefaultUnit(req.defaultUnit().trim());
        ing.setReferencePriceVnd(req.referencePriceVnd());
        Ingredient saved = ingredientRepo.save(ing);

        List<Long> applied = req.healthTagIds() != null
                ? replaceIngredientTags(saved.getId(), req.healthTagIds())
                : ingTagRepo.findByIngredientId(saved.getId()).stream().map(IngredientHealthTag::getHealthTagId).toList();
        return toAdminIngredientDto(saved, applied, loadTagMap());
    }

    @Transactional
    public AdminIngredientDto updateIngredientHealthTags(Long id, List<Long> healthTagIds) {
        Ingredient ing = ingredientRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nguyên liệu."));
        List<Long> applied = replaceIngredientTags(id, healthTagIds);
        return toAdminIngredientDto(ing, applied, loadTagMap());
    }

    @Transactional
    public void deleteIngredient(Long id) {
        Ingredient ing = ingredientRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nguyên liệu."));
        if (dishIngredientRepo.existsByIngredientId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Không thể xóa nguyên liệu '" + ing.getName() + "' vì đang được sử dụng trong ít nhất 1 công thức món ăn.");
        }
        ingTagRepo.deleteByIngredientId(id);
        ingredientRepo.delete(ing);
    }

    // ==================== 3. REPORTS (US-09 & US-12) ====================

    @Transactional
    public ReportDto createReport(CreateReportRequest req, Long reporterId) {
        User reporter = userRepo.findById(reporterId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Tài khoản không hợp lệ."));
        Dish dish = dishRepo.findById(req.dishId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy món bị báo cáo."));
        ReportReason reason = parseEnum(ReportReason.class, req.reason(),
                "Lý do báo cáo phải là WRONG_PRICE, BAD_IMAGE, WRONG_ALLERGEN hoặc SPAM.");

        Report r = new Report();
        r.setReporter(reporter);
        r.setDish(dish);
        r.setReason(reason);
        r.setDescription(req.description() != null ? req.description().trim() : null);
        r.setStatus(ReportStatus.OPEN);
        return toReportDto(reportRepo.save(r));
    }

    @Transactional(readOnly = true)
    public List<ReportDto> listReports(String status) {
        List<Report> list;
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            list = reportRepo.findAllByOrderByCreatedAtDesc();
        } else {
            ReportStatus st = parseEnum(ReportStatus.class, status, "Trạng thái báo cáo phải là OPEN, RESOLVED hoặc DISMISSED.");
            list = reportRepo.findByStatusOrderByCreatedAtDesc(st);
        }
        return list.stream().map(this::toReportDto).toList();
    }

    @Transactional
    public ReportDto handleReport(Long reportId, HandleReportRequest req, Long adminId) {
        Report report = reportRepo.findById(reportId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy báo cáo vi phạm."));
        User admin = userRepo.findById(adminId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Tài khoản quản trị không hợp lệ."));
        ReportStatus nextStatus = parseEnum(ReportStatus.class, req.status(),
                "Trạng thái xử lý phải là RESOLVED hoặc DISMISSED.");
        if (nextStatus == ReportStatus.OPEN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Trạng thái xử lý phải là RESOLVED hoặc DISMISSED.");
        }

        report.setStatus(nextStatus);
        report.setHandledBy(admin);

        if (nextStatus == ReportStatus.RESOLVED) {
            Dish dish = report.getDish();
            if (req.hideDish()) {
                String reason = req.hideReason() != null && req.hideReason().trim().length() >= 10
                        ? req.hideReason().trim()
                        : "Bài đăng bị ẩn do vi phạm báo cáo cộng đồng (" + report.getReason().name() + ").";
                dish.setStatus(DishStatus.REJECTED);
                dish.setRejectReason(reason);
                dish.setRepresentative(false);
                dishRepo.save(dish);
            }
            if (req.lockAuthor()) {
                User author = dish.getAuthor();
                if (author.getRole() == UserRole.ADMIN) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tài khoản quản trị viên (ADMIN).");
                }
                author.setActive(false);
                userRepo.save(author);
            }
        }
        return toReportDto(reportRepo.save(report));
    }

    // ==================== HELPERS ====================

    private List<Long> replaceIngredientTags(Long ingredientId, List<Long> healthTagIds) {
        ingTagRepo.deleteByIngredientId(ingredientId);
        ingTagRepo.flush();
        if (healthTagIds == null || healthTagIds.isEmpty()) return List.of();
        List<Long> distinct = healthTagIds.stream().distinct().toList();
        List<HealthTag> tags = healthTagRepo.findAllById(distinct);
        if (tags.size() != distinct.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Một hoặc nhiều nhãn sức khỏe không tồn tại.");
        }
        List<IngredientHealthTag> rows = tags.stream()
                .map(t -> new IngredientHealthTag(
                        ingredientId,
                        t.getId(),
                        t.getType() == TagType.ALLERGY ? SeverityLevel.FORBIDDEN : SeverityLevel.WARNING))
                .toList();
        ingTagRepo.saveAll(rows);
        return distinct;
    }

    private Map<Long, HealthTag> loadTagMap() {
        Map<Long, HealthTag> map = new HashMap<>();
        for (HealthTag t : healthTagRepo.findAll()) map.put(t.getId(), t);
        return map;
    }

    private AdminIngredientDto toAdminIngredientDto(Ingredient ing, List<Long> tagIds, Map<Long, HealthTag> tagMap) {
        List<String> allergies = new ArrayList<>();
        List<String> conditions = new ArrayList<>();
        for (Long tid : tagIds) {
            HealthTag ht = tagMap.get(tid);
            if (ht != null) {
                if (ht.getType() == TagType.ALLERGY) allergies.add(ht.getName());
                else conditions.add(ht.getName());
            }
        }
        return new AdminIngredientDto(
                ing.getId(), ing.getName(), ing.getCategory(), ing.getDefaultUnit(),
                ing.getReferencePriceVnd(), tagIds, allergies, conditions);
    }

    private List<AdminDishDto> toAdminDishDtos(List<Dish> dishes) {
        if (dishes.isEmpty()) return List.of();
        List<Long> ids = dishes.stream().map(Dish::getId).toList();
        Map<Long, Set<String>> allergiesByDish = new HashMap<>();
        Map<Long, Set<String>> condsByDish = new HashMap<>();
        for (Object[] r : dishIngredientRepo.findHealthTagRowsByDishIds(ids)) {
            Long dishId = ((Number) r[0]).longValue();
            String tagName = (String) r[2];
            String tagType = (String) r[3];
            if ("ALLERGY".equals(tagType)) {
                allergiesByDish.computeIfAbsent(dishId, k -> new LinkedHashSet<>()).add(tagName);
            } else {
                condsByDish.computeIfAbsent(dishId, k -> new LinkedHashSet<>()).add(tagName);
            }
        }
        return dishes.stream().map(d -> new AdminDishDto(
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
                d.isRepresentative(),
                d.getStatus().name(),
                d.getRejectReason(),
                d.getAuthor().getId(),
                d.getAuthor().getFullName(),
                d.getAuthor().getEmail(),
                d.getAuthor().isActive(),
                d.getCreatedAt(),
                new ArrayList<>(allergiesByDish.getOrDefault(d.getId(), Set.of())),
                new ArrayList<>(condsByDish.getOrDefault(d.getId(), Set.of()))
        )).toList();
    }

    private ReportDto toReportDto(Report r) {
        return new ReportDto(
                r.getId(),
                r.getDish().getId(),
                r.getDish().getName(),
                r.getDish().getStatus().name(),
                r.getDish().getAuthor().getId(),
                r.getDish().getAuthor().getFullName(),
                r.getDish().getAuthor().isActive(),
                r.getReporter().getFullName(),
                r.getReporter().getEmail(),
                r.getReason().name(),
                r.getDescription(),
                r.getStatus().name(),
                r.getHandledBy() != null ? r.getHandledBy().getFullName() : null,
                r.getCreatedAt()
        );
    }

    private <E extends Enum<E>> E parseEnum(Class<E> cls, String raw, String errMsg) {
        try {
            return Enum.valueOf(cls, raw == null ? "" : raw.trim().toUpperCase());
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, errMsg);
        }
    }
}

