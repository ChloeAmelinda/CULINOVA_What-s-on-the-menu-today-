package com.culinova.service;

import com.culinova.repository.DishIngredientRepository;
import com.culinova.service.AiAssistantService.AiAssistRequest;
import com.culinova.service.AiAssistantService.AiAssistResponse;
import com.culinova.service.AiAssistantService.ChatTurn;
import com.culinova.service.DishService.DishCardDto;
import com.culinova.service.DishService.DishListResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AiAssistantServiceTest {

    private DishService dishService;
    private DishIngredientRepository dishIngredientRepo;
    private AiAssistantService aiService;

    private DishCardDto cheapDish;
    private DishCardDto midDish;
    private DishCardDto expensiveCookDish;
    private DishCardDto expensiveEatOutDish;

    @BeforeEach
    void setUp() {
        dishService = Mockito.mock(DishService.class);
        dishIngredientRepo = Mockito.mock(DishIngredientRepository.class);
        aiService = new AiAssistantService(dishService, dishIngredientRepo, "");

        cheapDish = dish(1L, "Trứng chiên hành", true, 18_000, 25_000, 35_000);
        midDish = dish(2L, "Bún chả Hà Nội", true, 55_000, 45_000, 70_000);
        expensiveCookDish = dish(3L, "Bò bít tết sốt tiêu đen", false, 145_000, 180_000, 260_000);
        expensiveEatOutDish = dish(4L, "Lẩu bò nhúng giấm", false, 120_000, 250_000, 350_000);

        when(dishIngredientRepo.findByDishIdOrderByIdAsc(anyLong())).thenReturn(List.of());
    }

    private DishCardDto dish(Long id, String name, boolean rep, long cookVnd, long eatMinVnd, long eatMaxVnd) {
        return new DishCardDto(
                id, name, null, "FOOD", "VIETNAMESE", "BOTH",
                BigDecimal.valueOf(cookVnd),
                BigDecimal.valueOf(eatMinVnd),
                BigDecimal.valueOf(eatMaxVnd),
                20, rep, 1L, "Culinova", BigDecimal.valueOf(4.8), 10,
                "SAFE", List.of(), List.of()
        );
    }

    private DishListResponse listResponse(List<DishCardDto> dishes) {
        return new DishListResponse(dishes, List.of(), List.of(), List.of(), dishes.size());
    }

    @Test
    void assist_hello_returnsChatWithEmptyDishesAndSubstitutions() {
        AiAssistResponse res = aiService.assist(new AiAssistRequest("hello", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_CHAT, res.intent());
        assertTrue(res.recommendedDishes().isEmpty());
        assertTrue(res.substitutions().isEmpty());
        assertFalse(res.reply().isBlank());
        assertFalse(res.reply().contains("tầng SQL"));
        verifyNoInteractions(dishService);
    }

    @Test
    void assist_otherChatPrompts_returnChatWithoutForcingDishes() {
        for (String p : List.of("xin chào", "chào bạn", "cảm ơn", "bạn làm được gì?", "Hôm nay trời mưa buồn quá")) {
            AiAssistResponse res = aiService.assist(new AiAssistRequest(p, "", null, null, null), null);
            assertEquals(AiAssistantService.INTENT_CHAT, res.intent(), "Prompt failed: " + p);
            assertTrue(res.recommendedDishes().isEmpty(), "Dishes should be empty for: " + p);
            assertTrue(res.substitutions().isEmpty(), "Subs should be empty for: " + p);
        }
        verifyNoInteractions(dishService);
    }

    @Test
    void assist_mostExpensive_sortsDescendingWithHighestPriceFirst() {
        when(dishService.listDishes(eq(""), eq(""), eq("COOK"), isNull(), eq(""), isNull(), isNull(), isNull()))
                .thenReturn(listResponse(List.of(cheapDish, midDish, expensiveCookDish, expensiveEatOutDish)));

        AiAssistResponse res = aiService.assist(new AiAssistRequest("món nào đắt nhất", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_MOST_EXPENSIVE, res.intent());
        assertEquals(4, res.recommendedDishes().size());
        assertEquals("Bò bít tết sốt tiêu đen", res.recommendedDishes().get(0).name());
        assertTrue(res.recommendedDishes().get(0).estimatedCookPriceVnd()
                .compareTo(res.recommendedDishes().get(1).estimatedCookPriceVnd()) > 0);
        assertTrue(res.reply().contains("Bò bít tết sốt tiêu đen"));
        assertFalse(res.reply().contains("tầng SQL"));
    }

    @Test
    void assist_mostExpensiveEatOut_usesEatOutMaxPriceAndEatOutMode() {
        when(dishService.listDishes(eq(""), eq(""), eq("EAT_OUT"), isNull(), eq(""), isNull(), isNull(), isNull()))
                .thenReturn(listResponse(List.of(cheapDish, expensiveCookDish, expensiveEatOutDish)));

        AiAssistResponse res = aiService.assist(new AiAssistRequest("ăn ngoài món nào đắt nhất", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_MOST_EXPENSIVE, res.intent());
        assertEquals("Lẩu bò nhúng giấm", res.recommendedDishes().get(0).name());
        assertEquals(BigDecimal.valueOf(350_000), res.recommendedDishes().get(0).eatOutMaxPriceVnd());
    }

    @Test
    void assist_mostExpensiveUnderBudget_respectsBudgetAndSortsDescending() {
        when(dishService.listDishes(eq(""), eq(""), eq("COOK"), eq(BigDecimal.valueOf(60_000)), eq(""), isNull(), isNull(), isNull()))
                .thenReturn(listResponse(List.of(cheapDish, midDish)));

        AiAssistResponse res = aiService.assist(new AiAssistRequest("món nào đắt nhất dưới 60k", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_MOST_EXPENSIVE, res.intent());
        assertEquals(BigDecimal.valueOf(60_000), res.detectedBudgetVnd());
        assertEquals("Bún chả Hà Nội", res.recommendedDishes().get(0).name());
        assertEquals("Trứng chiên hành", res.recommendedDishes().get(1).name());
    }

    @Test
    void assist_negatedExpensive_doesNotTriggerMostExpensive() {
        when(dishService.listDishes(anyString(), anyString(), anyString(), any(), anyString(), any(), any(), any()))
                .thenReturn(listResponse(List.of(cheapDish, midDish)));

        AiAssistResponse res = aiService.assist(new AiAssistRequest("tìm món nào không đắt", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_RECOMMEND, res.intent());
    }

    @Test
    void assist_cheapest_sortsAscendingWithLowestPriceFirst() {
        when(dishService.listDishes(eq(""), eq(""), eq("COOK"), isNull(), eq(""), isNull(), isNull(), isNull()))
                .thenReturn(listResponse(List.of(expensiveCookDish, midDish, cheapDish)));

        AiAssistResponse res = aiService.assist(new AiAssistRequest("món nào rẻ nhất", "", null, null, null), null);

        assertEquals(AiAssistantService.INTENT_CHEAPEST, res.intent());
        assertEquals("Trứng chiên hành", res.recommendedDishes().get(0).name());
        assertTrue(res.recommendedDishes().get(0).estimatedCookPriceVnd()
                .compareTo(res.recommendedDishes().get(1).estimatedCookPriceVnd()) < 0);
        assertTrue(res.reply().contains("Trứng chiên hành"));
        assertFalse(res.reply().contains("tầng SQL"));
    }

    @Test
    void assist_substituteIntent_focusesOnSubstitutions() {
        when(dishService.listDishes(anyString(), anyString(), anyString(), any(), anyString(), any(), any(), any()))
                .thenReturn(new DishListResponse(List.of(cheapDish), List.of(), List.of(1L), List.of(), 1));

        AiAssistResponse res = aiService.assist(
                new AiAssistRequest("Dị ứng hải sản thì thay nước mắm bằng gì?", "", List.of(1L), null, null),
                null);

        assertEquals(AiAssistantService.INTENT_SUBSTITUTE, res.intent());
        assertTrue(res.recommendedDishes().isEmpty());
        assertFalse(res.substitutions().isEmpty());
        assertEquals("Nước mắm", res.substitutions().get(0).original());
    }

    @Test
    void assist_ingredientDetection_avoidsVietnameseSubstringFalsePositivesAndHandlesLongHistory() {
        when(dishService.listDishes(anyString(), anyString(), anyString(), any(), anyString(), any(), any(), any()))
                .thenReturn(listResponse(List.of(cheapDish, midDish)));

        List<ChatTurn> longHistory = new ArrayList<>();
        String longContent = "a".repeat(800);
        for (int i = 0; i < 12; i++) {
            longHistory.add(new ChatTurn(i % 2 == 0 ? "user" : "assistant", longContent));
        }

        AiAssistResponse res = aiService.assist(
                new AiAssistRequest("mình có trứng và cà chua, gợi ý các món ngon", "", null, null, longHistory),
                null);

        assertEquals(AiAssistantService.INTENT_RECOMMEND, res.intent());
        assertTrue(res.detectedIngredients().contains("trứng"));
        assertTrue(res.detectedIngredients().contains("cà chua"));
        assertFalse(res.detectedIngredients().contains("mì"));
        assertFalse(res.detectedIngredients().contains("cá"));
    }
}

