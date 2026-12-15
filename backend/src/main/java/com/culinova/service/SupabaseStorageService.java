package com.culinova.service;

import com.culinova.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Tích hợp Supabase Storage REST API để upload ảnh món ăn và avatar người dùng
 * lên public bucket (mặc định: culinova-media) và trả về Public URL lưu vào Database.
 */
@Service
public class SupabaseStorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private final String supabaseUrl;
    private final String serviceKey;
    private final String bucket;
    private final HttpClient httpClient;

    @Autowired
    public SupabaseStorageService(
            @Value("${app.supabase.url:}") String supabaseUrl,
            @Value("${app.supabase.service-key:}") String serviceKey,
            @Value("${app.supabase.storage-bucket:culinova-media}") String bucket) {
        this(supabaseUrl, serviceKey, bucket, HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build());
    }

    SupabaseStorageService(String supabaseUrl, String serviceKey, String bucket, HttpClient httpClient) {
        this.supabaseUrl = stripTrailingSlash(supabaseUrl);
        this.serviceKey = serviceKey != null ? serviceKey.trim() : "";
        this.bucket = (bucket != null && !bucket.isBlank()) ? bucket.trim() : "culinova-media";
        this.httpClient = httpClient;
    }

    public boolean isConfigured() {
        return !supabaseUrl.isEmpty() && !serviceKey.isEmpty();
    }

    public String getBucket() {
        return bucket;
    }

    /**
     * Upload tệp ảnh lên Supabase Storage và trả về Public URL.
     *
     * @param folder      thư mục con trong bucket (VD: "dishes" hoặc "avatars")
     * @param filename    tên tệp đã chuẩn hóa (VD: "<uuid>.jpg")
     * @param bytes       nội dung nhị phân của ảnh
     * @param contentType MIME type hợp lệ (image/jpeg, image/png, image/webp)
     * @return Public URL có thể gắn trực tiếp vào dishes.image_url hoặc users.avatar_url
     */
    public String uploadPublicObject(String folder, String filename, byte[] bytes, String contentType) {
        if (!isConfigured()) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Supabase Storage chưa được cấu hình.");
        }
        String cleanFolder = sanitizeSegment(folder);
        String cleanFilename = sanitizeSegment(filename);
        String objectPath = cleanFolder.isEmpty() ? cleanFilename : cleanFolder + "/" + cleanFilename;

        String uploadEndpoint = supabaseUrl + "/storage/v1/object/" + bucket + "/" + objectPath;
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(uploadEndpoint))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + serviceKey)
                .header("apikey", serviceKey)
                .header("Content-Type", contentType)
                .header("x-upsert", "true")
                .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();
            if (status >= 200 && status < 300) {
                return buildPublicUrl(objectPath);
            }
            log.error("Supabase Storage upload thất bại (HTTP {}): {}", status, response.body());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Không thể tải ảnh lên Supabase Storage lúc này.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Supabase Storage upload bị gián đoạn", e);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Kết nối tới Supabase Storage bị gián đoạn.");
        } catch (IOException e) {
            log.error("Lỗi kết nối Supabase Storage: {}", e.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Không thể kết nối tới Supabase Storage.");
        }
    }

    public String buildPublicUrl(String objectPath) {
        String normalizedPath = objectPath.startsWith("/") ? objectPath.substring(1) : objectPath;
        return supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + normalizedPath;
    }

    private static String stripTrailingSlash(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed;
    }

    private static String sanitizeSegment(String value) {
        if (value == null) return "";
        String cleaned = value.trim().replace("\\", "/");
        while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
        while (cleaned.endsWith("/")) cleaned = cleaned.substring(0, cleaned.length() - 1);
        if (cleaned.contains("..")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đường dẫn tệp không hợp lệ.");
        }
        return cleaned;
    }
}

