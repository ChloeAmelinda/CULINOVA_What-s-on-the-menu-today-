package com.culinova.service;

import com.culinova.entity.ExchangeRate;
import com.culinova.repository.ExchangeRateRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class CurrencyService {

    private static final Logger log = LoggerFactory.getLogger(CurrencyService.class);
    private static final List<String> SUPPORTED = List.of("VND", "USD", "JPY", "KRW");
    public static final String PPP_DISCLAIMER = "Giá tham khảo quy đổi từ thị trường Việt Nam";

    public record RateItem(String currencyCode, BigDecimal rateToVnd, LocalDateTime updatedAt) {}
    public record RatesResponse(String baseCurrency, String pppDisclaimer, List<RateItem> rates) {}

    private final ExchangeRateRepository repo;
    private final RestClient restClient;
    private final boolean syncEnabled;
    private final String apiKey;

    public CurrencyService(ExchangeRateRepository repo,
                           @Value("${app.currency.sync-enabled:true}") boolean syncEnabled,
                           @Value("${app.currency.api-key:}") String apiKey) {
        this.repo = repo;
        this.restClient = RestClient.create();
        this.syncEnabled = syncEnabled;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
    }

    @Cacheable("exchangeRates")
    @Transactional(readOnly = true)
    public RatesResponse getRates() {
        List<RateItem> items = repo.findAllByOrderByCurrencyCodeAsc().stream()
                .map(r -> new RateItem(r.getCurrencyCode(), r.getRateToVnd(), r.getUpdatedAt()))
                .toList();
        return new RatesResponse("VND", PPP_DISCLAIMER, items);
    }

    /** Đồng bộ tỷ giá ngay sau khi ứng dụng khởi động (nếu syncEnabled=true). */
    @EventListener(ApplicationReadyEvent.class)
    public void syncOnStartup() {
        if (syncEnabled) {
            syncExchangeRates();
        }
    }

    /** Cron job đồng bộ tỷ giá mỗi 6 giờ từ ExchangeRate-API và làm mới cache. */
    @Scheduled(cron = "${app.currency.sync-cron:0 0 */6 * * *}", zone = "Asia/Ho_Chi_Minh")
    @CacheEvict(value = "exchangeRates", allEntries = true)
    @Transactional
    @SuppressWarnings("unchecked")
    public void syncExchangeRates() {
        if (!syncEnabled) {
            return;
        }
        String url = apiKey.isBlank()
                ? "https://open.er-api.com/v6/latest/USD"
                : "https://v6.exchangerate-api.com/v6/" + apiKey + "/latest/USD";
        try {
            Map<String, Object> body = restClient.get().uri(url).retrieve().body(Map.class);
            if (body == null || !"success".equalsIgnoreCase(String.valueOf(body.get("result")))) {
                log.warn("ExchangeRate-API trả về kết quả không hợp lệ, giữ nguyên tỷ giá trong DB.");
                return;
            }
            Object rawRates = body.containsKey("conversion_rates") ? body.get("conversion_rates") : body.get("rates");
            if (!(rawRates instanceof Map<?, ?> ratesMap)) {
                log.warn("Không tìm thấy trường rates từ ExchangeRate-API.");
                return;
            }
            BigDecimal usdToVnd = toBigDecimal(ratesMap.get("VND"));
            if (usdToVnd == null || usdToVnd.compareTo(BigDecimal.ZERO) <= 0) {
                log.warn("Thiếu tỷ giá VND từ ExchangeRate-API.");
                return;
            }
            LocalDateTime now = LocalDateTime.now();
            for (String code : SUPPORTED) {
                BigDecimal rateToVnd;
                if ("VND".equals(code)) {
                    rateToVnd = BigDecimal.ONE.setScale(4, RoundingMode.HALF_UP);
                } else {
                    BigDecimal usdToCode = toBigDecimal(ratesMap.get(code));
                    if (usdToCode == null || usdToCode.compareTo(BigDecimal.ZERO) <= 0) {
                        continue;
                    }
                    rateToVnd = usdToVnd.divide(usdToCode, 4, RoundingMode.HALF_UP);
                }
                repo.save(new ExchangeRate(code, rateToVnd, now));
            }
            log.info("Đã đồng bộ tỷ giá từ ExchangeRate-API thành công (1 USD = {} VND).", usdToVnd);
        } catch (Exception e) {
            log.warn("Không thể đồng bộ ExchangeRate-API ({}), tiếp tục dùng tỷ giá lưu trong DB.", e.getMessage());
        }
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val instanceof Number n) {
            return BigDecimal.valueOf(n.doubleValue());
        }
        return null;
    }
}

