package com.culinova.controller;

import com.culinova.exception.ApiException;
import com.culinova.service.SupabaseStorageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/v1/uploads")
public class UploadController {

    private static final long MAX_BYTES = 5L * 1024 * 1024; // 5MB
    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]+\\.(jpg|png|webp)$");

    public record UploadResponse(String imageUrl, String filename, long sizeBytes) {}

    private final Path uploadDir;
    private final SupabaseStorageService supabaseStorageService;

    public UploadController(
            @Value("${app.upload.dir:uploads}") String dir,
            SupabaseStorageService supabaseStorageService) {
        this.uploadDir = Path.of(dir).toAbsolutePath().normalize();
        this.supabaseStorageService = supabaseStorageService;
    }

    @PostMapping(value = "/dish-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadResponse uploadDishImage(@RequestParam("file") MultipartFile file) {
        return handleImageUpload(file, "dishes");
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadResponse uploadAvatar(@RequestParam("file") MultipartFile file) {
        return handleImageUpload(file, "avatars");
    }

    private UploadResponse handleImageUpload(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng chọn tệp ảnh để tải lên.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ảnh vượt quá giới hạn tối đa 5MB.");
        }
        try {
            byte[] bytes = file.getBytes();
            String ext = detectImageExtension(bytes);
            if (ext == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP hợp lệ.");
            }
            String filename = UUID.randomUUID() + "." + ext;

            // Ưu tiên đẩy lên Supabase Storage (culinova-media) nếu đã cấu hình SUPABASE_URL & SUPABASE_SERVICE_KEY
            if (supabaseStorageService != null && supabaseStorageService.isConfigured()) {
                String publicUrl = supabaseStorageService.uploadPublicObject(
                        folder, filename, bytes, contentTypeForExt(ext));
                return new UploadResponse(publicUrl, filename, bytes.length);
            }

            // Fallback local disk cho môi trường phát triển cục bộ
            Files.createDirectories(uploadDir);
            Path target = uploadDir.resolve(filename).normalize();
            if (!target.startsWith(uploadDir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Tên tệp không hợp lệ.");
            }
            Files.write(target, bytes);
            return new UploadResponse("/api/v1/uploads/" + filename, filename, bytes.length);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể lưu ảnh tải lên lúc này.");
        }
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> serveImage(@PathVariable String filename) {
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tên tệp ảnh không hợp lệ.");
        }
        Path file = uploadDir.resolve(filename).normalize();
        if (!file.startsWith(uploadDir) || !Files.exists(file)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh.");
        }
        try {
            Resource res = new UrlResource(file.toUri());
            MediaType mediaType = filename.endsWith(".png") ? MediaType.IMAGE_PNG
                    : filename.endsWith(".webp") ? MediaType.parseMediaType("image/webp")
                    : MediaType.IMAGE_JPEG;
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                    .body(res);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể đọc tệp ảnh.");
        }
    }

    private String contentTypeForExt(String ext) {
        return switch (ext) {
            case "png" -> MediaType.IMAGE_PNG_VALUE;
            case "webp" -> "image/webp";
            default -> MediaType.IMAGE_JPEG_VALUE;
        };
    }

    /** Kiểm tra magic bytes thực sự của ảnh JPG / PNG / WebP để chống tệp giả mạo. */
    private String detectImageExtension(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
