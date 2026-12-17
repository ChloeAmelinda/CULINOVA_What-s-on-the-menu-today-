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
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tích hợp Supabase Storage REST API để upload ảnh món ăn và avatar người dùng
 * lên public bucket (mặc định: culinova-media) và trả về Public URL lưu vào Database.
 */
@Service
public class SupabaseStorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);
    private static final String USER_AGENT = "Culinova-Backend/1.0";
    private static final String PUBLISHABLE_KEY_PREFIX = "sb_publishable_";
    private static final long BUCKET_FILE_SIZE_LIMIT_BYTES = 5_242_880L;
    private static final Pattern JSON_MESSAGE_PATTERN = Pattern.compile("\"message\"\\s*:\\s*\"([^\"]{1,180})\"");
    private static final Pattern JSON_ERROR_PATTERN = Pattern.compile("\"error\"\\s*:\\s*\"([^\"]{1,120})\"");
    private static final Pattern JWT_ANON_ROLE_PATTERN = Pattern.compile("\"role\"\\s*:\\s*\"anon\"");
    private static final Pattern WRAPPED_STATUS_PATTERN = Pattern.compile("\"statuscode\"\\s*:\\s*\"?(401|403|404|413|415)\"?");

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
        if (serviceKey.startsWith(PUBLISHABLE_KEY_PREFIX) || isAnonJwtKey(serviceKey)) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "SUPABASE_SERVICE_KEY đang dùng Publishable/Anon key — hãy đổi sang Secret key (sb_secret_...) hoặc service_role key trên Render.");
        }
        String cleanFolder = sanitizeSegment(folder);
        String cleanFilename = sanitizeSegment(filename);
        String objectPath = cleanFolder.isEmpty() ? cleanFilename : cleanFolder + "/" + cleanFilename;

        String uploadEndpoint = supabaseUrl + "/storage/v1/object/" + bucket + "/" + objectPath;
        HttpRequest request = newAuthorizedRequestBuilder(uploadEndpoint)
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
            if (isBucketNotFound(status, response.body())) {
                log.warn("Supabase Storage bucket '{}' chưa tồn tại (HTTP {}), tự động tạo public bucket và thử tải lại.",
                        bucket, status);
                HttpResponse<String> createResponse = createPublicBucket();
                int createStatus = createResponse.statusCode();
                if ((createStatus >= 200 && createStatus < 300) || createStatus == 409) {
                    HttpResponse<String> retryResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                    int retryStatus = retryResponse.statusCode();
                    if (retryStatus >= 200 && retryStatus < 300) {
                        return buildPublicUrl(objectPath);
                    }
                    log.error("Supabase Storage upload lại sau khi tạo bucket thất bại (HTTP {}): {}",
                            retryStatus, retryResponse.body());
                    throw buildUploadError(retryStatus, retryResponse.body());
                }
                int effectiveCreateStatus = resolveEffectiveStatus(createStatus, createResponse.body());
                if (effectiveCreateStatus == 401 || effectiveCreateStatus == 403) {
                    throw buildUploadError(createStatus, createResponse.body());
                }
                throw buildUploadError(status, response.body());
            }
            log.error("Supabase Storage upload thất bại (HTTP {}): {}", status, response.body());
            throw buildUploadError(status, response.body());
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

    private HttpResponse<String> createPublicBucket() throws IOException, InterruptedException {
        String bucketEndpoint = supabaseUrl + "/storage/v1/bucket";
        String escapedBucket = escapeJson(bucket);
        String payload = "{\"id\":\"" + escapedBucket
                + "\",\"name\":\"" + escapedBucket
                + "\",\"public\":true,\"file_size_limit\":" + BUCKET_FILE_SIZE_LIMIT_BYTES
                + ",\"allowed_mime_types\":[\"image/jpeg\",\"image/png\",\"image/webp\",\"image/gif\"]}";

        HttpRequest createRequest = newAuthorizedRequestBuilder(bucketEndpoint)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> createResponse = httpClient.send(createRequest, HttpResponse.BodyHandlers.ofString());
        int createStatus = createResponse.statusCode();
        if (!(createStatus >= 200 && createStatus < 300) && createStatus != 409) {
            log.error("Không thể tự tạo bucket '{}' trên Supabase Storage (HTTP {}): {}",
                    bucket, createStatus, createResponse.body());
        }
        return createResponse;
    }

    private HttpRequest.Builder newAuthorizedRequestBuilder(String endpoint) {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(20))
                .header("apikey", serviceKey)
                .header("User-Agent", USER_AGENT);
        if (isJwtKey(serviceKey)) {
            builder.header("Authorization", "Bearer " + serviceKey);
        }
        return builder;
    }

    private ApiException buildUploadError(int status, String responseBody) {
        int effectiveStatus = resolveEffectiveStatus(status, responseBody);

        String message = switch (effectiveStatus) {
            case 401, 403 -> "Supabase Storage từ chối quyền ghi (HTTP " + effectiveStatus
                    + ") — kiểm tra lại SUPABASE_SERVICE_KEY (phải là Secret key sb_secret_... hoặc service_role) và Storage Policy trên Supabase.";
            case 404 -> "Không tìm thấy bucket '" + bucket + "' trên Supabase Storage (HTTP 404).";
            case 413 -> "Ảnh vượt quá dung lượng cho phép của Supabase Storage.";
            case 415 -> "Định dạng ảnh không được Supabase Storage hỗ trợ.";
            default -> {
                String detail = extractSafeErrorDetail(responseBody);
                yield detail != null
                        ? "Không thể tải ảnh lên Supabase Storage (HTTP " + status + ": " + detail + ")."
                        : "Không thể tải ảnh lên Supabase Storage (HTTP " + status + "). Vui lòng thử lại sau.";
            }
        };
        return new ApiException(HttpStatus.BAD_GATEWAY, message);
    }

    private static int resolveEffectiveStatus(int status, String responseBody) {
        if (status != 400 || responseBody == null || responseBody.isBlank()) {
            return status;
        }
        String lowerBody = responseBody.toLowerCase(Locale.ROOT);
        Matcher statusMatcher = WRAPPED_STATUS_PATTERN.matcher(lowerBody);
        if (statusMatcher.find()) {
            return Integer.parseInt(statusMatcher.group(1));
        }
        if (lowerBody.contains("row-level security")
                || lowerBody.contains("unauthorized")
                || lowerBody.contains("invalidjwt")
                || lowerBody.contains("invalid compact jws")
                || lowerBody.contains("jwt expired")) {
            return 403;
        }
        if (lowerBody.contains("bucket not found")) {
            return 404;
        }
        if (lowerBody.contains("exceeded the maximum allowed size")) {
            return 413;
        }
        if (lowerBody.contains("mime type")) {
            return 415;
        }
        return status;
    }

    static boolean isAnonJwtKey(String key) {
        if (!isJwtKey(key)) {
            return false;
        }
        try {
            String[] parts = key.split("\\.", -1);
            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            return JWT_ANON_ROLE_PATTERN.matcher(payloadJson).find();
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private String extractSafeErrorDetail(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return null;
        }
        String candidate = matchSanitizedGroup(JSON_MESSAGE_PATTERN, responseBody);
        if (candidate == null) {
            candidate = matchSanitizedGroup(JSON_ERROR_PATTERN, responseBody);
        }
        return candidate;
    }

    private String matchSanitizedGroup(Pattern pattern, String body) {
        Matcher matcher = pattern.matcher(body);
        if (!matcher.find()) {
            return null;
        }
        String value = matcher.group(1).replaceAll("[\\r\\n]+", " ").trim();
        while (value.endsWith("\\")) {
            value = value.substring(0, value.length() - 1).trim();
        }
        if (value.isEmpty() || containsSensitiveMaterial(value)) {
            return null;
        }
        return value;
    }

    private boolean containsSensitiveMaterial(String value) {
        if (!serviceKey.isEmpty() && value.contains(serviceKey)) {
            return true;
        }
        String lower = value.toLowerCase(Locale.ROOT);
        return lower.contains("sb_secret_")
                || lower.contains("sb_publishable_")
                || lower.contains("bearer ")
                || lower.contains("eyj");
    }

    static boolean isJwtKey(String key) {
        if (key == null || key.isBlank() || key.startsWith("sb_")) {
            return false;
        }
        String[] parts = key.split("\\.", -1);
        return parts.length == 3
                && !parts[0].isEmpty()
                && !parts[1].isEmpty()
                && !parts[2].isEmpty();
    }

    private static boolean isBucketNotFound(int status, String body) {
        if ((status != 400 && status != 404) || body == null || body.isBlank()) {
            return false;
        }
        String lower = body.toLowerCase(Locale.ROOT);
        return lower.contains("bucket not found")
                || (lower.contains("bucket") && lower.contains("not found"));
    }

    private static String escapeJson(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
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
