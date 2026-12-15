package com.culinova.service;

import com.culinova.repository.DailyVisitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VisitTrackingService {

    private static final int MAX_DAILY_KEYS = 50_000;

    private final DailyVisitRepository repo;
    private final ConcurrentHashMap<LocalDate, Set<String>> dailyVisitorsCache = new ConcurrentHashMap<>();

    public VisitTrackingService(DailyVisitRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public void recordPublicApiVisit(String rawIdentity) {
        LocalDate today = LocalDate.now();
        // Dọn cache của các ngày trước đó để tránh phình RAM
        dailyVisitorsCache.keySet().removeIf(d -> !d.equals(today));

        Set<String> todaySet = dailyVisitorsCache.computeIfAbsent(today, k -> ConcurrentHashMap.newKeySet());
        String visitorHash = sha256(today + "|" + rawIdentity);
        boolean isUniqueToday = todaySet.size() < MAX_DAILY_KEYS && todaySet.add(visitorHash);

        repo.recordVisit(today, isUniqueToday ? 1 : 0);
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            return Integer.toHexString(input.hashCode());
        }
    }
}

