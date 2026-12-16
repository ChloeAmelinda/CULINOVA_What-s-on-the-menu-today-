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
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class AiAssistantService {

    public static final String INTENT_CHAT = "CHAT";
    public static final String INTENT_CHEAPEST = "CHEAPEST";
    public static final String INTENT_MOST_EXPENSIVE = "MOST_EXPENSIVE";
    public static final String INTENT_RECOMMEND = "RECOMMEND";
    public static final String INTENT_SUBSTITUTE = "SUBSTITUTE";

    private static final int MAX_HISTORY_TURNS = 8;
    private static final int MAX_TURN_LENGTH = 500;

    private static final Logger log = LoggerFactory.getLogger(AiAssistantService.class);
    private static final Pattern BUDGET_K = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(k|nghìn|nghin|ngàn|ngan)\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern BUDGET_VND = Pattern.compile("(\\d{2,3}[.,]\\d{3}|\\d{5,6})\\s*(đ|d|vnd)?\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Map<String, Pattern> PHRASE_PATTERN_CACHE = new ConcurrentHashMap<>();

    public record ChatTurn(String role, String content) {}

    public record AiAssistRequest(
            @NotBlank(message = "Vui lòng nhập câu mô tả nhu cầu của bạn") @Size(max = 500) String prompt,
            String itemType, // tùy chọn: FOOD | DRINK | ""
            List<Long> allergyTagIds,
            List<Long> conditionTagIds,
            List<ChatTurn> history
    ) {}

    public record SubstitutionTip(String original, String substitute, String reason) {}

    public record AiAssistResponse(
            String provider, // "GEMINI" hoặc "CULINOVA_SMART_RULES"
            String reply,
            BigDecimal detectedBudgetVnd,
            String detectedItemType,
            List<String> detectedIngredients,
            List<DishCardDto> recommendedDishes,
            List<SubstitutionTip> substitutions,
            String intent // "CHAT" | "CHEAPEST" | "MOST_EXPENSIVE" | "RECOMMEND" | "SUBSTITUTE"
    ) {}

    private static final List<String> INGREDIENT_KEYWORDS = List.of(
            "trứng", "hành", "cà chua", "thịt bò", "thịt heo", "gà", "sườn", "tôm", "mực", "cá",
            "đậu hũ", "bún", "phở", "cơm", "bánh mì", "mì ý", "mì", "nấm", "khoai tây", "bơ",
            "kimchi", "xà lách", "rau", "đậu phộng", "sữa", "cà phê", "matcha", "trà", "cam", "đào", "dưa hấu"
    );

    private static final List<String> MOST_EXPENSIVE_TERMS = List.of(
            "đắt nhất", "mắc nhất", "giá cao nhất", "cao nhất", "sang nhất", "xịn nhất", "cao cấp nhất", "nhiều tiền nhất"
    );

    private static final List<String> CHEAPEST_TERMS = List.of(
            "rẻ nhất", "ít tiền nhất", "tiết kiệm nhất", "giá thấp nhất", "thấp nhất", "bình dân nhất"
    );

    private static final List<String> EAT_OUT_TERMS = List.of(
            "ăn ngoài", "ra quán", "tiệm", "ngoài hàng", "nhà hàng", "order", "mua ngoài"
    );

    private static final List<String> SUBSTITUTE_TERMS = List.of(
            "thay thế", "thay bằng", "đổi sang", "thay gia vị", "thay nguyên liệu", "thay cho", "dùng gì thay", "lấy gì thay"
    );

    private static final List<String> DISH_SEARCH_TERMS = List.of(
            "gợi ý", "tìm món", "kiếm món", "món nào", "món gì", "món ăn", "đồ uống", "thức uống",
            "ăn gì", "uống gì", "nấu gì", "làm món", "chế biến", "công thức", "thực đơn", "menu",
            "đặc sản", "tự nấu", "tự làm", "ít cay", "không cay", "món chay", "ăn sáng", "ăn trưa", "ăn tối", "ăn khuya", "ngân sách"
    );

    private static final List<String> HEALTH_SIGNAL_TERMS = List.of(
            "dị ứng", "tiểu đường", "dạ dày", "huyết áp", "bệnh lý"
    );

    private static final Pattern SUBSTITUTE_PATTERN = Pattern.compile(
            "(?<![\\p{L}\\p{N}])(?:thay|đổi)\\s+.{1,40}?\\s+(?:bằng|sang|cho)(?![\\p{L}\\p{N}])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final List<String> GREETING_TERMS = List.of(
            "hello", "helo", "hi", "hey", "xin chào", "chào bạn", "chào ad", "chào shop", "chào",
            "alo", "good morning", "good afternoon", "good evening", "morning", "hola", "hihi", "haha"
    );

    private static final List<String> THANKS_TERMS = List.of(
            "cảm ơn", "cám ơn", "thanks", "thank you", "thank", "tks", "ty"
    );

    private static final List<String> FAREWELL_TERMS = List.of(
            "tạm biệt", "bye", "goodbye"
    );

    private static final List<String> ACK_TERMS = List.of(
            "ok", "okay", "oke", "tuyệt vời", "hay quá", "tốt quá"
    );

    private static final List<String> IDENTITY_TERMS = List.of(
            "bạn là ai", "bạn tên gì", "bạn làm được gì", "giúp gì được", "giúp được gì",
            "bạn có thể làm gì", "hướng dẫn", "chức năng", "cách dùng", "khỏe không", "có ai không"
    );

    private static final List<String> CASUAL_MOOD_TERMS = List.of(
            "trời mưa", "buồn quá", "chán quá", "đói quá", "mệt quá", "lạnh quá", "nóng quá"
    );

    private static final List<String> DRINK_TERMS = List.of(
            "uống", "đồ uống", "thức uống", "trà", "cà phê", "cafe", "sinh tố", "nước ép", "matcha", "bạc xỉu", "trà sữa", "cacao"
    );

    private static final List<String> FOOD_TERMS = List.of(
            "ăn", "đồ ăn", "cơm", "phở", "bún", "mì", "trứng", "nấu", "bữa"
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
        List<ChatTurn> safeHistory = sanitizeHistory(req.history());

        BigDecimal detectedBudget = extractBudgetVnd(lower);
        List<String> detectedIngs = INGREDIENT_KEYWORDS.stream()
                .filter(kw -> containsPhrase(lower, kw))
                .toList();
        boolean eatOutMode = containsAnyPhrase(lower, EAT_OUT_TERMS);
        String promptItemType = detectItemTypeFromPromptOnly(lower);

        String intent = detectIntent(lower, detectedBudget, detectedIngs, promptItemType, eatOutMode);

        if (INTENT_CHAT.equals(intent)) {
            String provider = "CULINOVA_SMART_RULES";
            String reply = null;
            if (!geminiApiKey.isBlank()) {
                reply = tryGeminiChatReply(prompt, safeHistory);
                if (reply != null) {
                    provider = "GEMINI";
                }
            }
            if (reply == null) {
                reply = buildChatSmartRuleReply(lower);
            }
            return new AiAssistResponse(
                    provider,
                    reply,
                    null,
                    "",
                    List.of(),
                    List.of(),
                    List.of(),
                    INTENT_CHAT
            );
        }

        String detectedType = resolveItemType(req.itemType(), promptItemType);
        String mode = eatOutMode ? "EAT_OUT" : "COOK";

        // Lọc an toàn theo hồ sơ dị ứng trước khi đề xuất (BR-04)
        DishListResponse safeList = dishService.listDishes(
                detectedType, "", mode, detectedBudget, "",
                req.allergyTagIds(), req.conditionTagIds(), userId);

        List<SubstitutionTip> substitutions = buildSubstitutions(
                lower, safeList.appliedAllergyTagIds(), safeList.appliedConditionTagIds(), intent);

        if (INTENT_SUBSTITUTE.equals(intent)) {
            String provider = "CULINOVA_SMART_RULES";
            String reply = null;
            if (!geminiApiKey.isBlank()) {
                reply = tryGeminiSubstituteReply(prompt, safeHistory, substitutions);
                if (reply != null) {
                    provider = "GEMINI";
                }
            }
            if (reply == null) {
                reply = buildSubstituteSmartRuleReply(prompt, substitutions);
            }
            return new AiAssistResponse(
                    provider,
                    reply,
                    detectedBudget,
                    detectedType,
                    detectedIngs,
                    List.of(),
                    substitutions,
                    INTENT_SUBSTITUTE
            );
        }

        List<DishCardDto> pool = safeList.dishes();
        boolean relaxedBudget = false;
        if (pool.isEmpty() && detectedBudget != null) {
            relaxedBudget = true;
            pool = dishService.listDishes(
                    detectedType, "", mode, null, "",
                    req.allergyTagIds(), req.conditionTagIds(), userId).dishes();
        }

        List<DishCardDto> ranked = rankDishes(pool, intent, eatOutMode, detectedIngs, detectedBudget);

        String reply = null;
        String provider = "CULINOVA_SMART_RULES";
        if (!geminiApiKey.isBlank()) {
            reply = tryGeminiFoodReply(prompt, safeHistory, intent, eatOutMode, detectedBudget, detectedIngs, ranked, substitutions);
            if (reply != null) {
                provider = "GEMINI";
            }
        }
        if (reply == null) {
            reply = buildSmartRuleReply(prompt, intent, eatOutMode, detectedBudget, relaxedBudget, detectedIngs, ranked, substitutions);
        }

        return new AiAssistResponse(
                provider,
                reply,
                detectedBudget,
                detectedType,
                detectedIngs,
                ranked,
                substitutions,
                intent
        );
    }

    private String detectIntent(String lower,
                                BigDecimal detectedBudget,
                                List<String> detectedIngs,
                                String promptItemType,
                                boolean eatOutMode) {
        if (hasUnnegatedPhrase(lower, MOST_EXPENSIVE_TERMS)) {
            return INTENT_MOST_EXPENSIVE;
        }
        if (hasUnnegatedPhrase(lower, CHEAPEST_TERMS)) {
            return INTENT_CHEAPEST;
        }

        boolean hasDishSearch = containsAnyPhrase(lower, DISH_SEARCH_TERMS) || eatOutMode;
        boolean hasSubstitute = containsAnyPhrase(lower, SUBSTITUTE_TERMS) || SUBSTITUTE_PATTERN.matcher(lower).find();
        boolean hasHealthSignal = containsAnyPhrase(lower, HEALTH_SIGNAL_TERMS);

        if (hasSubstitute && !hasDishSearch && detectedBudget == null) {
            return INTENT_SUBSTITUTE;
        }

        boolean hasAnyFoodSignal = detectedBudget != null
                || !detectedIngs.isEmpty()
                || !promptItemType.isEmpty()
                || hasDishSearch
                || hasSubstitute
                || hasHealthSignal;

        if (!hasAnyFoodSignal && isChatSmallTalk(lower)) {
            return INTENT_CHAT;
        }

        return INTENT_RECOMMEND;
    }

    private boolean isChatSmallTalk(String lower) {
        return containsAnyPhrase(lower, GREETING_TERMS)
                || containsAnyPhrase(lower, THANKS_TERMS)
                || containsAnyPhrase(lower, FAREWELL_TERMS)
                || containsAnyPhrase(lower, ACK_TERMS)
                || containsAnyPhrase(lower, IDENTITY_TERMS)
                || containsAnyPhrase(lower, CASUAL_MOOD_TERMS);
    }

    private List<DishCardDto> rankDishes(List<DishCardDto> pool,
                                         String intent,
                                         boolean eatOutMode,
                                         List<String> detectedIngs,
                                         BigDecimal detectedBudget) {
        if (pool == null || pool.isEmpty()) {
            return List.of();
        }

        if (INTENT_MOST_EXPENSIVE.equals(intent) || INTENT_CHEAPEST.equals(intent)) {
            List<DishCardDto> candidates = pool;
            if (!detectedIngs.isEmpty()) {
                Map<Long, String> ingTextByDish = loadDishIngredientNames(pool);
                List<DishCardDto> matched = pool.stream()
                        .filter(d -> {
                            String txt = ingTextByDish.getOrDefault(d.id(), "");
                            return detectedIngs.stream().anyMatch(txt::contains);
                        })
                        .toList();
                if (!matched.isEmpty()) {
                    candidates = matched;
                }
            }

            Comparator<BigDecimal> priceOrder = INTENT_MOST_EXPENSIVE.equals(intent)
                    ? Comparator.nullsLast(Comparator.reverseOrder())
                    : Comparator.nullsLast(Comparator.naturalOrder());

            boolean preferMaxEatOut = INTENT_MOST_EXPENSIVE.equals(intent);
            Comparator<DishCardDto> comparator = Comparator
                    .comparing((DishCardDto d) -> effectivePrice(d, eatOutMode, preferMaxEatOut), priceOrder)
                    .thenComparing(DishCardDto::representative, Comparator.reverseOrder())
                    .thenComparing(d -> d.id() != null ? d.id() : Long.MAX_VALUE);

            return candidates.stream()
                    .sorted(comparator)
                    .limit(4)
                    .toList();
        }

        Map<Long, String> ingTextByDish = loadDishIngredientNames(pool);
        return pool.stream()
                .sorted(Comparator.<DishCardDto>comparingInt(
                                d -> scoreDish(d, ingTextByDish.getOrDefault(d.id(), ""), detectedIngs, detectedBudget, eatOutMode))
                        .reversed()
                        .thenComparing(d -> effectivePrice(d, eatOutMode, false), Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(4)
                .toList();
    }

    private BigDecimal effectivePrice(DishCardDto d, boolean eatOutMode, boolean preferMaxEatOut) {
        if (eatOutMode) {
            if (preferMaxEatOut) {
                if (d.eatOutMaxPriceVnd() != null) return d.eatOutMaxPriceVnd();
                if (d.eatOutMinPriceVnd() != null) return d.eatOutMinPriceVnd();
            } else {
                if (d.eatOutMinPriceVnd() != null) return d.eatOutMinPriceVnd();
                if (d.eatOutMaxPriceVnd() != null) return d.eatOutMaxPriceVnd();
            }
        }
        if (d.estimatedCookPriceVnd() != null) return d.estimatedCookPriceVnd();
        if (d.eatOutMaxPriceVnd() != null) return d.eatOutMaxPriceVnd();
        return d.eatOutMinPriceVnd();
    }

    private List<ChatTurn> sanitizeHistory(List<ChatTurn> history) {
        if (history == null || history.isEmpty()) {
            return List.of();
        }
        List<ChatTurn> cleaned = new ArrayList<>();
        for (ChatTurn turn : history) {
            if (turn == null || turn.content() == null || turn.content().isBlank()) {
                continue;
            }
            String content = turn.content().trim();
            if (content.length() > MAX_TURN_LENGTH) {
                content = content.substring(0, MAX_TURN_LENGTH);
            }
            String rawRole = turn.role() == null ? "user" : turn.role().trim().toLowerCase(Locale.ROOT);
            String role = ("assistant".equals(rawRole) || "model".equals(rawRole)) ? "model" : "user";
            cleaned.add(new ChatTurn(role, content));
        }
        int start = Math.max(0, cleaned.size() - MAX_HISTORY_TURNS);
        return cleaned.subList(start, cleaned.size());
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

    private String resolveItemType(String explicit, String promptItemType) {
        if (explicit != null && !explicit.isBlank()) {
            String up = explicit.trim().toUpperCase(Locale.ROOT);
            if ("FOOD".equals(up) || "DRINK".equals(up)) return up;
        }
        return promptItemType;
    }

    private String detectItemTypeFromPromptOnly(String lower) {
        String cleaned = lower.replace("ăn ngoài", " ");
        if (containsAnyPhrase(cleaned, DRINK_TERMS)) {
            return "DRINK";
        }
        if (containsAnyPhrase(cleaned, FOOD_TERMS)) {
            return "FOOD";
        }
        return "";
    }

    private boolean containsAnyPhrase(String lower, List<String> phrases) {
        for (String phrase : phrases) {
            if (containsPhrase(lower, phrase)) {
                return true;
            }
        }
        return false;
    }

    private boolean containsPhrase(String lower, String phrase) {
        Pattern pattern = PHRASE_PATTERN_CACHE.computeIfAbsent(phrase, p -> Pattern.compile(
                "(?<![\\p{L}\\p{N}])" + Pattern.quote(p) + "(?![\\p{L}\\p{N}])",
                Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
        ));
        return pattern.matcher(lower).find();
    }

    private boolean hasUnnegatedPhrase(String lower, List<String> phrases) {
        for (String phrase : phrases) {
            Pattern pattern = PHRASE_PATTERN_CACHE.computeIfAbsent(phrase, p -> Pattern.compile(
                    "(?<![\\p{L}\\p{N}])" + Pattern.quote(p) + "(?![\\p{L}\\p{N}])",
                    Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
            ));
            Matcher m = pattern.matcher(lower);
            while (m.find()) {
                String before = lower.substring(0, m.start()).trim();
                if (!endsWithNegation(before)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean endsWithNegation(String before) {
        return before.endsWith("không")
                || before.endsWith("ko")
                || before.endsWith("chẳng")
                || before.endsWith("chả")
                || before.endsWith("đừng")
                || before.endsWith("không quá")
                || before.endsWith("ko quá");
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

    private int scoreDish(DishCardDto d, String ingText, List<String> wantedIngs, BigDecimal budget, boolean eatOutMode) {
        int score = 0;
        for (String kw : wantedIngs) {
            if (ingText.contains(kw)) score += 30;
        }
        if ("SAFE".equals(d.healthStatus())) score += 15;
        BigDecimal price = effectivePrice(d, eatOutMode, false);
        if (budget != null && price != null && price.compareTo(budget) <= 0) {
            score += 20;
        }
        if (d.representative()) score += 5;
        return score;
    }

    private List<SubstitutionTip> buildSubstitutions(String lower,
                                                     List<Long> allergyIds,
                                                     List<Long> conditionIds,
                                                     String intent) {
        List<Long> safeAllergies = allergyIds == null ? List.of() : allergyIds;
        List<Long> safeConditions = conditionIds == null ? List.of() : conditionIds;

        List<SubstitutionTip> tips = new ArrayList<>();
        if (lower.contains("nước mắm") || lower.contains("hải sản") || safeAllergies.contains(1L)) {
            tips.add(new SubstitutionTip("Nước mắm", "Nước tương đậu nành hoặc muối hồng + chút nấm hương", "An toàn cho người dị ứng hải sản, vẫn giữ vị umami đậm đà."));
        }
        if (lower.contains("sữa") || lower.contains("kem") || safeAllergies.contains(4L)) {
            tips.add(new SubstitutionTip("Sữa bò / Kem béo", "Sữa đậu nành không đường hoặc sữa yến mạch", "Không chứa Lactose, béo nhẹ và tốt cho tiêu hóa."));
        }
        if (lower.contains("ớt") || lower.contains("cay") || lower.contains("dạ dày") || safeConditions.contains(11L)) {
            tips.add(new SubstitutionTip("Ớt sa tế / Tiêu cay", "Gừng tươi thái sợi hoặc bột nghệ nhẹ", "Làm ấm bụng mà không kích ứng niêm mạc dạ dày."));
        }
        if (lower.contains("đường") || lower.contains("ngọt") || lower.contains("tiểu đường") || safeConditions.contains(10L)) {
            tips.add(new SubstitutionTip("Đường trắng / Sữa đặc", "Đường cỏ ngọt (Stevia) hoặc giảm 50% lượng đường", "Hạn chế tăng đường huyết đột ngột."));
        }
        if (lower.contains("mặn") || lower.contains("muối") || lower.contains("huyết áp") || safeConditions.contains(12L)) {
            tips.add(new SubstitutionTip("Muối & Hạt nêm mặn", "Chanh tươi, tỏi phi, tiêu đen và thảo mộc", "Tăng hương thơm tự nhiên, giảm lượng natri cho người cao huyết áp."));
        }
        if (lower.contains("cà phê") || lower.contains("caffeine") || safeAllergies.contains(8L)) {
            tips.add(new SubstitutionTip("Cà phê / Hồng trà", "Trà hoa cúc táo đỏ hoặc nước ép trái cây tươi", "Không chứa caffeine, giúp ngủ ngon và không gây hồi hộp."));
        }
        boolean isPriceQuery = INTENT_MOST_EXPENSIVE.equals(intent) || INTENT_CHEAPEST.equals(intent);
        if (lower.contains("trứng") || lower.contains("hành") || (!isPriceQuery && tips.isEmpty())) {
            tips.add(new SubstitutionTip("Hành lá (nếu hết)", "Hành tây thái mỏng hoặc ngò rí / tỏi phi", "Giữ mùi thơm hấp dẫn cho món xào, chiên và canh nóng."));
            if (tips.size() < 2) {
                tips.add(new SubstitutionTip("Dầu ăn thường", "Dầu ô liu hoặc bơ thực vật lượng nhỏ", "Món ăn thơm béo hơn và tốt cho tim mạch."));
            }
        }
        return tips.stream().limit(4).toList();
    }

    private String buildChatSmartRuleReply(String lower) {
        if (containsAnyPhrase(lower, THANKS_TERMS)) {
            return "Không có gì đâu! Rất vui được đồng hành cùng bạn trong gian bếp Culinova. Khi nào cần gợi ý món ăn theo ngân sách, tìm món rẻ nhất/đắt nhất hay thay thế nguyên liệu dị ứng, cứ nhắn mình nhé!";
        }
        if (containsAnyPhrase(lower, FAREWELL_TERMS)) {
            return "Tạm biệt bạn! Chúc bạn có những bữa ăn thật ngon miệng và an toàn. Hẹn gặp lại bạn ở Culinova nhé!";
        }
        if (containsAnyPhrase(lower, ACK_TERMS)) {
            return "Rất vui vì thông tin hữu ích với bạn! Nếu muốn tìm thêm món ngon theo ngân sách hoặc nguyên liệu sẵn có trong tủ lạnh, cứ hỏi mình bất cứ lúc nào nhé.";
        }
        if (containsAnyPhrase(lower, IDENTITY_TERMS)) {
            return "Mình là Trợ lý Ẩm thực Culinova! Mình có thể giúp bạn:\n"
                    + "• Gợi ý món ăn & đồ uống đã lọc an toàn theo hồ sơ dị ứng của bạn\n"
                    + "• Tìm món theo ngân sách (ví dụ: \"50k ăn gì?\") hoặc nguyên liệu sẵn có\n"
                    + "• Tìm món tiết kiệm nhất hoặc giá cao nhất (tự nấu hoặc ăn ngoài)\n"
                    + "• Tư vấn thay thế gia vị, nguyên liệu phù hợp khi dị ứng hoặc kiêng cữ\n"
                    + "Bạn muốn mình hỗ trợ điều gì ngay bây giờ?";
        }
        if (containsAnyPhrase(lower, CASUAL_MOOD_TERMS)) {
            return "Nghe là thấy cần nạp năng lượng ngay rồi! Nếu bạn muốn, hãy nhắn mình biết bạn đang thèm món gì, thích đồ ăn hay đồ uống, hoặc ngân sách khoảng bao nhiêu (ví dụ \"trời mưa ăn gì ấm bụng dưới 50k\") — mình sẽ gợi ý những món đã lọc an toàn theo hồ sơ dị ứng của bạn nhé!";
        }
        return "Xin chào! Mình là Trợ lý Ẩm thực Culinova. Mình có thể giúp bạn gợi ý món ăn, đồ uống theo ngân sách, nguyên liệu có sẵn, tìm món rẻ nhất/đắt nhất hoặc tư vấn thay thế gia vị (đã lọc an toàn theo hồ sơ dị ứng của bạn). Hôm nay bạn muốn ăn hay uống gì nào?";
    }

    private String buildSubstituteSmartRuleReply(String prompt, List<SubstitutionTip> subs) {
        StringBuilder sb = new StringBuilder();
        sb.append("Với câu hỏi \"").append(prompt).append("\", mình gợi ý các phương án thay thế gia vị/nguyên liệu an toàn bên dưới:\n\n");
        for (int i = 0; i < subs.size(); i++) {
            SubstitutionTip tip = subs.get(i);
            sb.append(i + 1).append(". Thay **").append(tip.original()).append("** bằng **")
              .append(tip.substitute()).append("** — ").append(tip.reason()).append("\n");
        }
        sb.append("\nNếu bạn muốn tìm thêm món cụ thể theo nguyên liệu hoặc ngân sách, cứ nhắn mình nhé!");
        return sb.toString().trim();
    }

    private String buildSmartRuleReply(String prompt,
                                       String intent,
                                       boolean eatOutMode,
                                       BigDecimal budget,
                                       boolean relaxedBudget,
                                       List<String> ings,
                                       List<DishCardDto> dishes,
                                       List<SubstitutionTip> subs) {
        if (INTENT_MOST_EXPENSIVE.equals(intent) || INTENT_CHEAPEST.equals(intent)) {
            return buildPriceExtremeReply(intent, eatOutMode, budget, relaxedBudget, dishes, subs);
        }

        StringBuilder sb = new StringBuilder();
        sb.append("Mình đã phân tích yêu cầu \"").append(prompt).append("\"");
        if (budget != null) {
            sb.append(" với ngân sách khoảng ").append(formatVnd(budget));
        }
        if (!ings.isEmpty()) {
            sb.append(" và các nguyên liệu bạn đang có (").append(String.join(", ", ings)).append(")");
        }
        sb.append(". Các gợi ý dưới đây đều đã lọc an toàn theo hồ sơ dị ứng của bạn.\n\n");

        if (dishes.isEmpty()) {
            sb.append("Hiện chưa có món nào khớp chặt toàn bộ điều kiện, bạn có thể nới ngân sách hoặc kiểm tra lại Hồ sơ sức khỏe nhé.");
        } else {
            if (relaxedBudget && budget != null) {
                sb.append("Chưa có món dưới ").append(formatVnd(budget))
                  .append(" nên mình chọn các món tiết kiệm gần ngân sách nhất:\n");
            } else {
                sb.append("Gợi ý hợp gu nhất cho bạn ngay lúc này:\n");
            }
            for (int i = 0; i < dishes.size(); i++) {
                appendDishLine(sb, i + 1, dishes.get(i), eatOutMode);
            }
        }
        if (!subs.isEmpty()) {
            sb.append("\nMẹo thay thế gia vị/nguyên liệu đi kèm đã được liệt kê ngay bên dưới — bạn có thể bấm vào từng món để tick trừ nguyên liệu sẵn có trong Shopping List!");
        }
        return sb.toString().trim();
    }

    private String buildPriceExtremeReply(String intent,
                                          boolean eatOutMode,
                                          BigDecimal budget,
                                          boolean relaxedBudget,
                                          List<DishCardDto> dishes,
                                          List<SubstitutionTip> subs) {
        boolean mostExpensive = INTENT_MOST_EXPENSIVE.equals(intent);
        String modeLabel = eatOutMode ? "khi ăn ngoài" : "khi tự nấu";
        StringBuilder sb = new StringBuilder();

        if (dishes.isEmpty()) {
            sb.append("Hiện chưa tìm thấy món phù hợp trong danh sách đã lọc an toàn theo hồ sơ dị ứng của bạn. Bạn thử nới ngân sách hoặc đổi bộ lọc món ăn/đồ uống nhé!");
            return sb.toString();
        }

        DishCardDto top = dishes.get(0);
        String topPriceDetails = formatDishPriceSummary(top);

        if (relaxedBudget && budget != null) {
            sb.append("Chưa có món nào dưới ").append(formatVnd(budget)).append(" nên mình tìm trong toàn bộ danh sách an toàn:\n");
        }

        if (mostExpensive) {
            sb.append("Món có giá cao nhất ").append(modeLabel);
        } else {
            sb.append("Món có giá rẻ nhất ").append(modeLabel);
        }
        if (budget != null && !relaxedBudget) {
            sb.append(" (trong ngân sách ").append(formatVnd(budget)).append(")");
        }
        sb.append(" — đã lọc an toàn theo hồ sơ dị ứng của bạn — là **").append(top.name()).append("**");
        if (!topPriceDetails.isEmpty()) {
            sb.append(" (").append(topPriceDetails).append(")");
        }
        sb.append(".\n\n");

        sb.append(mostExpensive ? "Xếp hạng theo giá giảm dần:\n" : "Xếp hạng theo giá tăng dần:\n");
        for (int i = 0; i < dishes.size(); i++) {
            appendDishLine(sb, i + 1, dishes.get(i), eatOutMode);
        }

        if (!subs.isEmpty()) {
            sb.append("\nMình cũng đính kèm mẹo thay thế gia vị phù hợp với hồ sơ của bạn bên dưới.");
        }
        return sb.toString().trim();
    }

    private void appendDishLine(StringBuilder sb, int index, DishCardDto d, boolean eatOutMode) {
        sb.append(index).append(". ").append(d.name());
        String priceSummary = formatDishPriceSummaryForMode(d, eatOutMode);
        if (!priceSummary.isEmpty()) {
            sb.append(" (").append(priceSummary).append(")");
        }
        if ("WARN".equals(d.healthStatus())) {
            sb.append(" — có lưu ý nhẹ về bệnh lý");
        }
        sb.append("\n");
    }

    private String formatDishPriceSummary(DishCardDto d) {
        List<String> parts = new ArrayList<>();
        if (d.estimatedCookPriceVnd() != null) {
            parts.add("Tự nấu ~" + formatVnd(d.estimatedCookPriceVnd()));
        }
        String eatOut = formatEatOutRange(d);
        if (!eatOut.isEmpty()) {
            parts.add("Ăn ngoài " + eatOut);
        }
        return String.join(", ", parts);
    }

    private String formatDishPriceSummaryForMode(DishCardDto d, boolean eatOutMode) {
        if (eatOutMode) {
            String eatOut = formatEatOutRange(d);
            if (!eatOut.isEmpty()) {
                return d.estimatedCookPriceVnd() != null
                        ? "Ăn ngoài " + eatOut + ", tự nấu ~" + formatVnd(d.estimatedCookPriceVnd())
                        : "Ăn ngoài " + eatOut;
            }
        }
        if (d.estimatedCookPriceVnd() != null) {
            return "Tự làm ~" + formatVnd(d.estimatedCookPriceVnd());
        }
        String eatOut = formatEatOutRange(d);
        return eatOut.isEmpty() ? "" : "Ăn ngoài " + eatOut;
    }

    private String formatEatOutRange(DishCardDto d) {
        BigDecimal min = d.eatOutMinPriceVnd();
        BigDecimal max = d.eatOutMaxPriceVnd();
        if (min != null && max != null) {
            if (min.compareTo(max) == 0) {
                return "~" + formatVnd(max);
            }
            return formatVnd(min) + " – " + formatVnd(max);
        }
        if (max != null) return "~" + formatVnd(max);
        if (min != null) return "~" + formatVnd(min);
        return "";
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0đ";
        return String.format("%,d", amount.longValue()) + "đ";
    }

    private String tryGeminiChatReply(String prompt, List<ChatTurn> history) {
        String systemPrompt = "Bạn là Trợ lý ẩm thực Culinova thân thiện, tự nhiên như ChatGPT. "
                + "Hãy trả lời ngắn gọn, ấm áp bằng tiếng Việt (2-4 câu). "
                + "Nếu người dùng chỉ chào hỏi, cảm ơn hoặc hỏi bạn làm được gì, KHÔNG tự ý nhồi danh sách món ăn. "
                + "Nếu người dùng chia sẻ tâm trạng hoặc chuyện đói bụng/thời tiết, hãy trò chuyện đồng cảm, tự nhiên và có thể hỏi nhẹ xem họ muốn ăn gì hoặc gợi ý họ nhập ngân sách/nguyên liệu. "
                + "Lưu ý: Mọi gợi ý món trong Culinova luôn được lọc an toàn theo hồ sơ dị ứng của người dùng.";
        return callGemini(systemPrompt, prompt, history);
    }

    private String tryGeminiSubstituteReply(String prompt,
                                            List<ChatTurn> history,
                                            List<SubstitutionTip> subs) {
        String subSummary = subs.stream()
                .map(s -> "- Thay " + s.original() + " bằng " + s.substitute() + " (" + s.reason() + ")")
                .reduce((a, b) -> a + "\n" + b).orElse("(chưa có mẹo cụ thể)");
        String systemPrompt = "Bạn là Trợ lý ẩm thực Culinova thân thiện. Trả lời bằng tiếng Việt ngắn gọn (3-5 câu), "
                + "tư vấn thay thế nguyên liệu/gia vị an toàn theo hồ sơ dị ứng của người dùng dựa trên gợi ý sau:\n"
                + subSummary;
        return callGemini(systemPrompt, prompt, history);
    }

    private String tryGeminiFoodReply(String prompt,
                                      List<ChatTurn> history,
                                      String intent,
                                      boolean eatOutMode,
                                      BigDecimal budget,
                                      List<String> ings,
                                      List<DishCardDto> dishes,
                                      List<SubstitutionTip> subs) {
        String dishSummary = dishes.stream()
                .map(d -> "- " + d.name() + " (" + formatDishPriceSummary(d) + ")")
                .reduce((a, b) -> a + "\n" + b).orElse("(không có)");
        String subSummary = subs.stream()
                .map(s -> "- Thay " + s.original() + " bằng " + s.substitute())
                .reduce((a, b) -> a + "\n" + b).orElse("");

        String intentGuidance = switch (intent) {
            case INTENT_MOST_EXPENSIVE -> "Người dùng đang hỏi MÓN ĐẮT NHẤT (" + (eatOutMode ? "chế độ ăn ngoài" : "chế độ tự nấu") + "). "
                    + "Danh sách bên dưới đã được sắp xếp theo giá GIẢM DẦN; hãy nhấn mạnh rõ món đứng đầu tiên là đắt nhất kèm mức giá cụ thể.";
            case INTENT_CHEAPEST -> "Người dùng đang hỏi MÓN RẺ NHẤT (" + (eatOutMode ? "chế độ ăn ngoài" : "chế độ tự nấu") + "). "
                    + "Danh sách bên dưới đã được sắp xếp theo giá TĂNG DẦN; hãy nhấn mạnh rõ món đứng đầu tiên là rẻ nhất kèm mức giá cụ thể.";
            default -> "Hãy gợi ý các món phù hợp nhất từ danh sách bên dưới và nhắc nhẹ mẹo thay thế gia vị nếu có.";
        };

        String systemPrompt = "Bạn là Trợ lý ẩm thực Culinova thân thiện. Trả lời bằng tiếng Việt ngắn gọn (4-6 câu), "
                + "CHỈ gợi ý từ danh sách món đã lọc an toàn theo hồ sơ dị ứng của bạn bên dưới.\n"
                + intentGuidance + "\n"
                + "Ngân sách: " + (budget != null ? formatVnd(budget) : "không giới hạn") + "\n"
                + "Nguyên liệu có sẵn: " + (ings.isEmpty() ? "(không nêu)" : String.join(", ", ings)) + "\n"
                + "Danh sách món an toàn:\n" + dishSummary
                + (subSummary.isEmpty() ? "" : "\nGợi ý thay thế gia vị:\n" + subSummary);

        return callGemini(systemPrompt, prompt, history);
    }

    @SuppressWarnings("unchecked")
    private String callGemini(String systemPrompt, String currentPrompt, List<ChatTurn> history) {
        try {
            List<ChatTurn> allTurns = new ArrayList<>();
            for (ChatTurn turn : history) {
                if (allTurns.isEmpty() && "model".equals(turn.role())) {
                    continue;
                }
                allTurns.add(turn);
            }
            allTurns.add(new ChatTurn("user", currentPrompt));

            List<Map<String, Object>> contents = new ArrayList<>();
            for (ChatTurn turn : allTurns) {
                if (!contents.isEmpty()) {
                    Map<String, Object> prev = contents.get(contents.size() - 1);
                    if (turn.role().equals(prev.get("role"))) {
                        List<Map<String, Object>> prevParts = (List<Map<String, Object>>) prev.get("parts");
                        String merged = prevParts.get(0).get("text") + "\n" + turn.content();
                        contents.set(contents.size() - 1, Map.of(
                                "role", turn.role(),
                                "parts", List.of(Map.of("text", merged))
                        ));
                        continue;
                    }
                }
                contents.add(Map.of(
                        "role", turn.role(),
                        "parts", List.of(Map.of("text", turn.content()))
                ));
            }

            Map<String, Object> reqBody = Map.of(
                    "systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                    "contents", contents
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
