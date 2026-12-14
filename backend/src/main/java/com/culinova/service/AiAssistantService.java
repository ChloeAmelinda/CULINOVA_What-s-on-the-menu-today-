package com.culinova.service;

import com.culinova.entity.DishIngredient;
import com.culinova.repository.DishIngredientRepository;
import com.culinova.service.DishService.DishCardDto;
import com.culinova.service.DishService.DishListResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class AiAssistantService {

    private static final Logger log = LoggerFactory.getLogger(AiAssistantService.class);
    private static final Pattern BUDGET_K = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(k|nghìn|nghin|ngàn|ngan)\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern BUDGET_VND = Pattern.compile("(\\d{2,3}[.,]\\d{3}|\\d{5,6})\\s*(đ|d|vnd)?\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    public record AiAssistRequest(
            @NotBlank(message = "Vui lòng nhập câu mô tả nhu cầu của bạn") @Size(max = 500) String prompt,
            String itemType, // tùy chọn: FOOD | DRINK | ""
            List<Long> allergyTagIds,
            List<Long> conditionTagIds
    ) {}

    public record SubstitutionTip(String original, String substitute, String reason) {}

    public record AiAssistResponse(
            String provider, // "GEMINI" hoặc "CULINOVA_SMART_RULES"
            String reply,
            BigDecimal detectedBudgetVnd,
            String detectedItemType,
            List<String> detectedIngredients,
            List<DishCardDto> recommendedDishes,
            List<SubstitutionTip> substitutions
    ) {}

    private static final List<String> INGREDIENT_KEYWORDS = List.of(
            "trứng", "hành", "cà chua", "thịt bò", "thịt heo", "gà", "sườn", "tôm", "mực", "cá",
            "đậu hũ", "bún", "phở", "cơm", "bánh mì", "mì ý", "mì", "nấm", "khoai tây", "bơ",
            "kimchi", "xà lách", "rau", "đậu phộng", "sữa", "cà phê", "matcha", "trà", "cam", "đào", "dưa hấu"
    );

    private final DishService dishService;
    private final DishIngredientRepository dishIngredientRepo;
    private final RestClient restClient;
    private final String geminiApiKey;

    public AiAssistantService(DishService dishService,
                              DishIngredientRepository dishIngredientRepo,
                              @Value("${app.ai.gemini-api-key:}") String geminiApiKey) {
        this.dishService = dishService;
        this.dishIngredientRepo = dishIngredientRepo;
        this.restClient = RestClient.create();
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
    }

    @Transactional(readOnly = true)
    public AiAssistResponse assist(AiAssistRequest req, Long userId) {
        String prompt = req.prompt().trim();
        String lower = prompt.toLowerCase(Locale.ROOT);

        BigDecimal detectedBudget = extractBudgetVnd(lower);
        String detectedType = detectItemType(req.itemType(), lower);
        List<String> detectedIngs = INGREDIENT_KEYWORDS.stream().filter(lower::contains).toList();

        // Luôn lọc an toàn tuyệt đối qua SQL NOT EXISTS trước khi đề xuất (BR-04)
        DishListResponse safeList = dishService.listDishes(
                detectedType, "", "COOK", detectedBudget, "",
                req.allergyTagIds(), req.conditionTagIds(), userId);

        List<DishCardDto> pool = safeList.dishes();
        // Nếu ngân sách hơi chặt khiến chưa tìm thấy món, lấy rộng hơn để gợi ý sát nhất
        boolean relaxedBudget = false;
        if (pool.isEmpty() && detectedBudget != null) {
            relaxedBudget = true;
            pool = dishService.listDishes(
                    detectedType, "", "COOK", null, "",
                    req.allergyTagIds(), req.conditionTagIds(), userId).dishes();
        }

        // Chấm điểm từng món theo mức khớp nguyên liệu có sẵn + độ an toàn bệnh lý + giá sát ngân sách
        Map<Long, String> ingTextByDish = loadDishIngredientNames(pool);
        List<DishCardDto> ranked = pool.stream()
                .sorted(Comparator.<DishCardDto>comparingInt(d -> scoreDish(d, ingTextByDish.getOrDefault(d.id(), ""), detectedIngs, detectedBudget)).reversed()
                        .thenComparing(d -> d.estimatedCookPriceVnd() != null ? d.estimatedCookPriceVnd() : BigDecimal.valueOf(999999)))
                .limit(4)
                .toList();

        List<SubstitutionTip> substitutions = buildSubstitutions(lower, safeList.appliedAllergyTagIds(), safeList.appliedConditionTagIds());

        String reply = null;
        String provider = "CULINOVA_SMART_RULES";
        if (!geminiApiKey.isBlank()) {
            reply = tryGeminiReply(prompt, detectedBudget, detectedIngs, ranked, substitutions);
            if (reply != null) {
                provider = "GEMINI";
            }
        }
        if (reply == null) {
            reply = buildSmartRuleReply(prompt, detectedBudget, relaxedBudget, detectedIngs, ranked, substitutions);
        }

        return new AiAssistResponse(provider, reply, detectedBudget, detectedType, detectedIngs, ranked, substitutions);
    }

    private BigDecimal extractBudgetVnd(String lower) {
        Matcher mk = BUDGET_K.matcher(lower);
        if (mk.find()) {
            double num = Double.parseDouble(mk.group(1).replace(',', '.'));
            return BigDecimal.valueOf(Math.round(num * 1000));
        }
        Matcher mv = BUDGET_VND.matcher(lower);
        if (mv.find()) {
            String digits = mv.group(1).replace(".", "").replace(",", "");
            try {
                long v = Long.parseLong(digits);
                if (v >= 5000 && v <= 5_000_000) return BigDecimal.valueOf(v);
            } catch (NumberFormatException ignored) {}
        }
        return null;
    }

    private String detectItemType(String explicit, String lower) {
        if (explicit != null && !explicit.isBlank()) {
            String up = explicit.trim().toUpperCase(Locale.ROOT);
            if ("FOOD".equals(up) || "DRINK".equals(up)) return up;
        }
        if (lower.contains("uống") || lower.contains("trà") || lower.contains("cà phê") || lower.contains("cafe")
                || lower.contains("sinh tố") || lower.contains("nước ép") || lower.contains("matcha") || lower.contains("bạc xỉu")) {
            return "DRINK";
        }
        if (lower.contains("ăn") || lower.contains("cơm") || lower.contains("phở") || lower.contains("bún")
                || lower.contains("mì") || lower.contains("trứng") || lower.contains("nấu")) {
            return "FOOD";
        }
        return "";
    }

    private Map<Long, String> loadDishIngredientNames(List<DishCardDto> dishes) {
        Map<Long, String> map = new HashMap<>();
        for (DishCardDto d : dishes) {
            List<DishIngredient> ings = dishIngredientRepo.findByDishIdOrderByIdAsc(d.id());
            StringBuilder sb = new StringBuilder(d.name().toLowerCase(Locale.ROOT));
            for (DishIngredient di : ings) {
                sb.append(' ').append(di.getIngredient().getName().toLowerCase(Locale.ROOT));
            }
            map.put(d.id(), sb.toString());
        }
        return map;
    }

    private int scoreDish(DishCardDto d, String ingText, List<String> wantedIngs, BigDecimal budget) {
        int score = 0;
        for (String kw : wantedIngs) {
            if (ingText.contains(kw)) score += 30;
        }
        if ("SAFE".equals(d.healthStatus())) score += 15;
        if (budget != null && d.estimatedCookPriceVnd() != null && d.estimatedCookPriceVnd().compareTo(budget) <= 0) {
            score += 20;
        }
        if (d.representative()) score += 5;
        return score;
    }

    private List<SubstitutionTip> buildSubstitutions(String lower, List<Long> allergyIds, List<Long> conditionIds) {
        List<SubstitutionTip> tips = new ArrayList<>();
        if (lower.contains("nước mắm") || lower.contains("hải sản") || allergyIds.contains(1L)) {
            tips.add(new SubstitutionTip("Nước mắm", "Nước tương đậu nành hoặc muối hồng + chút nấm hương", "An toàn cho người dị ứng hải sản, vẫn giữ vị umami đậm đà."));
        }
        if (lower.contains("sữa") || lower.contains("kem") || allergyIds.contains(4L)) {
            tips.add(new SubstitutionTip("Sữa bò / Kem béo", "Sữa đậu nành không đường hoặc sữa yến mạch", "Không chứa Lactose, béo nhẹ và tốt cho tiêu hóa."));
        }
        if (lower.contains("ớt") || lower.contains("cay") || lower.contains("dạ dày") || conditionIds.contains(11L)) {
            tips.add(new SubstitutionTip("Ớt sa tế / Tiêu cay", "Gừng tươi thái sợi hoặc bột nghệ nhẹ", "Làm ấm bụng ngày mưa mà không kích ứng niêm mạc dạ dày."));
        }
        if (lower.contains("đường") || lower.contains("ngọt") || lower.contains("tiểu đường") || conditionIds.contains(10L)) {
            tips.add(new SubstitutionTip("Đường trắng / Sữa đặc", "Đường cỏ ngọt (Stevia) hoặc giảm 50% lượng đường", "Hạn chế tăng đường huyết đột ngột."));
        }
        if (lower.contains("mặn") || lower.contains("muối") || lower.contains("huyết áp") || conditionIds.contains(12L)) {
            tips.add(new SubstitutionTip("Muối & Hạt nêm mặn", "Chanh tươi, tỏi phi, tiêu đen và thảo mộc", "Tăng hương thơm tự nhiên, giảm lượng natri cho người cao huyết áp."));
        }
        if (lower.contains("cà phê") || lower.contains("caffeine") || allergyIds.contains(8L)) {
            tips.add(new SubstitutionTip("Cà phê / Hồng trà", "Trà hoa cúc táo đỏ hoặc nước ép trái cây tươi", "Không chứa caffeine, giúp ngủ ngon và không gây hồi hộp."));
        }
        if (lower.contains("trứng") || lower.contains("hành") || tips.isEmpty()) {
            tips.add(new SubstitutionTip("Hành lá (nếu hết)", "Hành tây thái mỏng hoặc ngò rí / tỏi phi", "Giữ mùi thơm hấp dẫn cho món xào, chiên và canh nóng."));
            if (tips.size() < 2) {
                tips.add(new SubstitutionTip("Dầu ăn thường", "Dầu ô liu hoặc bơ thực vật lượng nhỏ", "Món ăn thơm béo hơn và tốt cho tim mạch."));
            }
        }
        return tips.stream().limit(4).toList();
    }

    private String buildSmartRuleReply(String prompt,
                                       BigDecimal budget,
                                       boolean relaxedBudget,
                                       List<String> ings,
                                       List<DishCardDto> dishes,
                                       List<SubstitutionTip> subs) {
        StringBuilder sb = new StringBuilder();
        sb.append("Mình đã phân tích yêu cầu \"").append(prompt).append("\"");
        if (budget != null) {
            sb.append(" với ngân sách khoảng ").append(String.format("%,d", budget.longValue())).append("đ");
        }
        if (!ings.isEmpty()) {
            sb.append(" và các nguyên liệu bạn đang có (").append(String.join(", ", ings)).append(")");
        }
        sb.append(". Toàn bộ gợi ý bên dưới đều đã qua bộ lọc dị ứng 100% của Culinova.\n\n");

        if (dishes.isEmpty()) {
            sb.append("Hiện chưa có món nào khớp chặt toàn bộ điều kiện, bạn có thể nới ngân sách hoặc kiểm tra lại Hồ sơ sức khỏe nhé.");
        } else {
            if (relaxedBudget && budget != null) {
                sb.append("Chưa có món dưới ").append(String.format("%,d", budget.longValue()))
                  .append("đ nên mình chọn các món tiết kiệm gần ngân sách nhất:\n");
            } else {
                sb.append("Gợi ý hợp gu nhất cho bạn ngay lúc này:\n");
            }
            for (int i = 0; i < dishes.size(); i++) {
                DishCardDto d = dishes.get(i);
                long p = d.estimatedCookPriceVnd() != null ? d.estimatedCookPriceVnd().longValue() : 0;
                sb.append(i + 1).append(". ").append(d.name())
                  .append(" (Tự làm ~").append(String.format("%,d", p)).append("đ)");
                if ("WARN".equals(d.healthStatus())) {
                    sb.append(" — có lưu ý nhẹ về bệnh lý");
                }
                sb.append("\n");
            }
        }
        if (!subs.isEmpty()) {
            sb.append("\nMẹo thay thế gia vị/nguyên liệu đi kèm đã được liệt kê ngay bên dưới — bạn có thể bấm vào từng món để tick trừ nguyên liệu sẵn có trong Shopping List!");
        }
        return sb.toString().trim();
    }

    @SuppressWarnings("unchecked")
    private String tryGeminiReply(String prompt,
                                  BigDecimal budget,
                                  List<String> ings,
                                  List<DishCardDto> dishes,
                                  List<SubstitutionTip> subs) {
        try {
            String dishSummary = dishes.stream()
                    .map(d -> "- " + d.name() + " (~" + (d.estimatedCookPriceVnd() != null ? d.estimatedCookPriceVnd().longValue() : 0) + "đ)")
                    .reduce((a, b) -> a + "\n" + b).orElse("(không có)");
            String subSummary = subs.stream()
                    .map(s -> "- Thay " + s.original() + " bằng " + s.substitute())
                    .reduce((a, b) -> a + "\n" + b).orElse("");

            String instruction = "Bạn là Trợ lý ẩm thực Culinova thân thiện. Trả lời bằng tiếng Việt ngắn gọn (4-6 câu), "
                    + "CHỈ gợi ý từ danh sách món an toàn sau (đã lọc dị ứng 100%) và nhắc mẹo thay thế gia vị:\n"
                    + "Nhu cầu người dùng: " + prompt + "\n"
                    + "Ngân sách: " + (budget != null ? budget.longValue() + "đ" : "không giới hạn") + "\n"
                    + "Nguyên liệu có sẵn: " + String.join(", ", ings) + "\n"
                    + "Danh sách món an toàn:\n" + dishSummary + "\n"
                    + "Gợi ý thay thế gia vị:\n" + subSummary;

            Map<String, Object> reqBody = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", instruction))))
            );
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + geminiApiKey;
            Map<String, Object> resp = restClient.post().uri(url).body(reqBody).retrieve().body(Map.class);
            if (resp != null && resp.get("candidates") instanceof List<?> cands && !cands.isEmpty()) {
                Map<?, ?> first = (Map<?, ?>) cands.get(0);
                Map<?, ?> content = (Map<?, ?>) first.get("content");
                List<?> parts = (List<?>) content.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    return String.valueOf(((Map<?, ?>) parts.get(0)).get("text")).trim();
                }
            }
        } catch (Exception e) {
            log.warn("Gemini API fallback sang Culinova Smart Rules: {}", e.getMessage());
        }
        return null;
    }
}

