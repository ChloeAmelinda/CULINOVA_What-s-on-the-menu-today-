package com.culinova.service;

import com.culinova.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

import java.io.ByteArrayOutputStream;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.Flow;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class SupabaseStorageServiceTest {

    private static final String LEGACY_JWT_KEY =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature_payload_123";
    private static final String LEGACY_ANON_JWT_KEY =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.signature_payload_456";
    private static final String NEW_SECRET_KEY = "sb_secret_demo_opaque_secret_key_999";
    private static final String PUBLISHABLE_KEY = "sb_publishable_demo_public_key_123";

    @Test
    void isConfigured_returnsFalseWhenMissingCredentials() {
        SupabaseStorageService empty = new SupabaseStorageService("", "", "culinova-media", Mockito.mock(HttpClient.class));
        assertFalse(empty.isConfigured());
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_legacyJwtKeySendsBothApikeyAndBearer() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> mockResp = Mockito.mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(200);
        when(mockResp.body()).thenReturn("{\"Key\":\"culinova-media/dishes/abc.jpg\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co/", LEGACY_JWT_KEY, "culinova-media", mockClient);

        assertTrue(service.isConfigured());
        String publicUrl = service.uploadPublicObject("dishes", "abc.jpg", new byte[]{1, 2, 3}, "image/jpeg");

        assertEquals("https://demo.supabase.co/storage/v1/object/public/culinova-media/dishes/abc.jpg", publicUrl);

        ArgumentCaptor<HttpRequest> captor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockClient, times(1)).send(captor.capture(), any());
        HttpRequest sent = captor.getValue();
        assertEquals("https://demo.supabase.co/storage/v1/object/culinova-media/dishes/abc.jpg", sent.uri().toString());
        assertEquals("Bearer " + LEGACY_JWT_KEY, sent.headers().firstValue("Authorization").orElse(""));
        assertEquals(LEGACY_JWT_KEY, sent.headers().firstValue("apikey").orElse(""));
        assertEquals("true", sent.headers().firstValue("x-upsert").orElse(""));
        assertEquals("image/jpeg", sent.headers().firstValue("Content-Type").orElse(""));
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_newSecretKeySendsOnlyApikeyAndUserAgentWithoutAuthorization() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> mockResp = Mockito.mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(200);
        when(mockResp.body()).thenReturn("{\"Key\":\"culinova-media/avatars/u1.png\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        String publicUrl = service.uploadPublicObject("avatars", "u1.png", new byte[]{4, 5, 6}, "image/png");

        assertEquals("https://demo.supabase.co/storage/v1/object/public/culinova-media/avatars/u1.png", publicUrl);

        ArgumentCaptor<HttpRequest> captor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockClient, times(1)).send(captor.capture(), any());
        HttpRequest sent = captor.getValue();
        assertEquals("https://demo.supabase.co/storage/v1/object/culinova-media/avatars/u1.png", sent.uri().toString());
        assertEquals(NEW_SECRET_KEY, sent.headers().firstValue("apikey").orElse(""));
        assertEquals("Culinova-Backend/1.0", sent.headers().firstValue("User-Agent").orElse(""));
        assertTrue(sent.headers().firstValue("Authorization").isEmpty(),
                "Không được gửi Authorization: Bearer với sb_secret_ key");
    }

    @Test
    void uploadPublicObject_rejectsPublishableKeyWithClearMessage() {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", PUBLISHABLE_KEY, "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1, 2}, "image/jpeg"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, ex.getStatus());
        assertEquals(
                "SUPABASE_SERVICE_KEY đang dùng Publishable/Anon key — hãy đổi sang Secret key (sb_secret_...) hoặc service_role key trên Render.",
                ex.getMessage());
        verifyNoInteractions(mockClient);
    }

    @Test
    void uploadPublicObject_rejectsLegacyAnonJwtKeyWithClearMessage() {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", LEGACY_ANON_JWT_KEY, "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1, 2}, "image/jpeg"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, ex.getStatus());
        assertTrue(ex.getMessage().contains("Publishable/Anon key"));
        verifyNoInteractions(mockClient);
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_mapsWrapped400RlsAndDetailErrorsClearly() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);

        HttpResponse<String> rls400 = Mockito.mock(HttpResponse.class);
        when(rls400.statusCode()).thenReturn(400);
        when(rls400.body()).thenReturn("{\"statusCode\":\"403\",\"error\":\"Unauthorized\",\"message\":\"new row violates row-level security policy\"}");

        HttpResponse<String> detail400 = Mockito.mock(HttpResponse.class);
        when(detail400.statusCode()).thenReturn(400);
        when(detail400.body()).thenReturn("{\"statusCode\":\"400\",\"error\":\"InvalidRequest\",\"message\":\"Missing authorization header\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(rls400, detail400);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException exRls = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_GATEWAY, exRls.getStatus());
        assertTrue(exRls.getMessage().contains("HTTP 403"));
        assertTrue(exRls.getMessage().contains("SUPABASE_SERVICE_KEY"));

        ApiException exDetail = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_GATEWAY, exDetail.getStatus());
        assertTrue(exDetail.getMessage().contains("Missing authorization header"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_autoCreatesBucketAndRetriesOnceWhenBucketNotFoundOn404() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> notFoundResp = Mockito.mock(HttpResponse.class);
        when(notFoundResp.statusCode()).thenReturn(404);
        when(notFoundResp.body()).thenReturn("{\"statusCode\":\"404\",\"error\":\"Bucket not found\",\"message\":\"Bucket not found\"}");

        HttpResponse<String> createBucketResp = Mockito.mock(HttpResponse.class);
        when(createBucketResp.statusCode()).thenReturn(200);
        when(createBucketResp.body()).thenReturn("{\"name\":\"culinova-media\"}");

        HttpResponse<String> retrySuccessResp = Mockito.mock(HttpResponse.class);
        when(retrySuccessResp.statusCode()).thenReturn(200);
        when(retrySuccessResp.body()).thenReturn("{\"Key\":\"culinova-media/avatars/u1.webp\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(notFoundResp, createBucketResp, retrySuccessResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        String publicUrl = service.uploadPublicObject("avatars", "u1.webp", new byte[]{7, 8, 9}, "image/webp");

        assertEquals("https://demo.supabase.co/storage/v1/object/public/culinova-media/avatars/u1.webp", publicUrl);

        ArgumentCaptor<HttpRequest> captor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockClient, times(3)).send(captor.capture(), any());
        List<HttpRequest> calls = captor.getAllValues();

        assertEquals("https://demo.supabase.co/storage/v1/object/culinova-media/avatars/u1.webp", calls.get(0).uri().toString());
        assertEquals("https://demo.supabase.co/storage/v1/bucket", calls.get(1).uri().toString());
        assertEquals("application/json", calls.get(1).headers().firstValue("Content-Type").orElse(""));
        assertEquals(NEW_SECRET_KEY, calls.get(1).headers().firstValue("apikey").orElse(""));
        assertEquals("Culinova-Backend/1.0", calls.get(1).headers().firstValue("User-Agent").orElse(""));
        assertTrue(calls.get(1).headers().firstValue("Authorization").isEmpty());
        assertEquals(
                "{\"id\":\"culinova-media\",\"name\":\"culinova-media\",\"public\":true,\"file_size_limit\":5242880,\"allowed_mime_types\":[\"image/jpeg\",\"image/png\",\"image/webp\",\"image/gif\"]}",
                readBodyAsUtf8(calls.get(1)));
        assertEquals("https://demo.supabase.co/storage/v1/object/culinova-media/avatars/u1.webp", calls.get(2).uri().toString());
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_autoCreatesBucketAndRetriesOnceWhenBucketNotFoundOn400() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> badReqBucketNotFound = Mockito.mock(HttpResponse.class);
        when(badReqBucketNotFound.statusCode()).thenReturn(400);
        when(badReqBucketNotFound.body()).thenReturn("{\"statusCode\":\"404\",\"error\":\"Bucket not found\",\"message\":\"Bucket not found\"}");

        HttpResponse<String> createBucketConflictResp = Mockito.mock(HttpResponse.class);
        when(createBucketConflictResp.statusCode()).thenReturn(409);
        when(createBucketConflictResp.body()).thenReturn("{\"error\":\"Duplicate\"}");

        HttpResponse<String> retrySuccessResp = Mockito.mock(HttpResponse.class);
        when(retrySuccessResp.statusCode()).thenReturn(200);
        when(retrySuccessResp.body()).thenReturn("{\"Key\":\"culinova-media/dishes/d1.jpg\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(badReqBucketNotFound, createBucketConflictResp, retrySuccessResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", LEGACY_JWT_KEY, "culinova-media", mockClient);

        String publicUrl = service.uploadPublicObject("dishes", "d1.jpg", new byte[]{1, 2}, "image/jpeg");

        assertEquals("https://demo.supabase.co/storage/v1/object/public/culinova-media/dishes/d1.jpg", publicUrl);
        verify(mockClient, times(3)).send(any(HttpRequest.class), any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_throwsBadGatewayWithHttpStatusWhenSupabaseRejects403Or401() throws Exception {
        for (int status : new int[]{401, 403}) {
            HttpClient mockClient = Mockito.mock(HttpClient.class);
            HttpResponse<String> mockResp = Mockito.mock(HttpResponse.class);
            when(mockResp.statusCode()).thenReturn(status);
            when(mockResp.body()).thenReturn("{\"error\":\"Unauthorized\"}");
            when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

            SupabaseStorageService service = new SupabaseStorageService(
                    "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

            ApiException ex = assertThrows(ApiException.class, () ->
                    service.uploadPublicObject("avatars", "u1.png", new byte[]{1}, "image/png"));
            assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
            assertTrue(ex.getMessage().contains("HTTP " + status),
                    "Thông báo lỗi phải chứa mã HTTP " + status);
            assertTrue(ex.getMessage().contains("SUPABASE_SERVICE_KEY"));
            assertFalse(ex.getMessage().contains(NEW_SECRET_KEY),
                    "Không được làm lộ secret key trong thông báo lỗi");
        }
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_maps413And415AndOtherErrorsToClearMessages() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);

        HttpResponse<String> resp413 = Mockito.mock(HttpResponse.class);
        when(resp413.statusCode()).thenReturn(413);
        when(resp413.body()).thenReturn("{\"error\":\"Payload too large\"}");

        HttpResponse<String> resp415 = Mockito.mock(HttpResponse.class);
        when(resp415.statusCode()).thenReturn(415);
        when(resp415.body()).thenReturn("{\"error\":\"Invalid mime type\"}");

        HttpResponse<String> resp500 = Mockito.mock(HttpResponse.class);
        when(resp500.statusCode()).thenReturn(500);
        when(resp500.body()).thenReturn("{\"error\":\"Internal error\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(resp413, resp415, resp500);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException ex413 = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "big.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_GATEWAY, ex413.getStatus());
        assertEquals("Ảnh vượt quá dung lượng cho phép của Supabase Storage.", ex413.getMessage());

        ApiException ex415 = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "bad.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_GATEWAY, ex415.getStatus());
        assertEquals("Định dạng ảnh không được Supabase Storage hỗ trợ.", ex415.getMessage());

        ApiException ex500 = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "err.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_GATEWAY, ex500.getStatus());
        assertEquals("Không thể tải ảnh lên Supabase Storage (HTTP 500: Internal error).", ex500.getMessage());
    }

    @Test
    void uploadPublicObject_blocksPathTraversal() {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("../secret", "a.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verifyNoInteractions(mockClient);
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_returns404MessageWhenAutoCreateBucketFailsWith500() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> notFoundResp = Mockito.mock(HttpResponse.class);
        when(notFoundResp.statusCode()).thenReturn(404);
        when(notFoundResp.body()).thenReturn("{\"error\":\"Bucket not found\"}");

        HttpResponse<String> createFailResp = Mockito.mock(HttpResponse.class);
        when(createFailResp.statusCode()).thenReturn(500);
        when(createFailResp.body()).thenReturn("{\"error\":\"Internal\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(notFoundResp, createFailResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1}, "image/jpeg"));

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        assertEquals("Không tìm thấy bucket 'culinova-media' trên Supabase Storage (HTTP 404).", ex.getMessage());
        verify(mockClient, times(2)).send(any(HttpRequest.class), any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_reports403WhenAutoCreateBucketReturnsWrapped400Rls() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> notFoundResp = Mockito.mock(HttpResponse.class);
        when(notFoundResp.statusCode()).thenReturn(400);
        when(notFoundResp.body()).thenReturn("{\"statusCode\":\"404\",\"error\":\"Bucket not found\",\"message\":\"Bucket not found\"}");

        HttpResponse<String> createWrapped403 = Mockito.mock(HttpResponse.class);
        when(createWrapped403.statusCode()).thenReturn(400);
        when(createWrapped403.body()).thenReturn("{\"statusCode\": \"403\", \"error\": \"Unauthorized\", \"message\": \"new row violates row-level security policy\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(notFoundResp, createWrapped403);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.jpg", new byte[]{1}, "image/jpeg"));

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        assertTrue(ex.getMessage().contains("HTTP 403"));
        assertTrue(ex.getMessage().contains("SUPABASE_SERVICE_KEY"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_scrubsSecretsAndHandlesBlankMessageAndWrapped413And415() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);

        HttpResponse<String> secretEcho = Mockito.mock(HttpResponse.class);
        when(secretEcho.statusCode()).thenReturn(400);
        when(secretEcho.body()).thenReturn("{\"message\":\"Bad key " + NEW_SECRET_KEY + "\"}");

        HttpResponse<String> blankMsg = Mockito.mock(HttpResponse.class);
        when(blankMsg.statusCode()).thenReturn(400);
        when(blankMsg.body()).thenReturn("{\"message\":\"   \",\"error\":\"InvalidKey\"}");

        HttpResponse<String> wrapped413 = Mockito.mock(HttpResponse.class);
        when(wrapped413.statusCode()).thenReturn(400);
        when(wrapped413.body()).thenReturn("{\"statusCode\": 413, \"message\": \"The object exceeded the maximum allowed size\"}");

        HttpResponse<String> wrapped415 = Mockito.mock(HttpResponse.class);
        when(wrapped415.statusCode()).thenReturn(400);
        when(wrapped415.body()).thenReturn("{\"statusCode\": \"415\", \"message\": \"mime type image/bmp is not supported\"}");

        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(secretEcho, blankMsg, wrapped413, wrapped415);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", NEW_SECRET_KEY, "culinova-media", mockClient);

        ApiException exSecret = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "a.jpg", new byte[]{1}, "image/jpeg"));
        assertFalse(exSecret.getMessage().contains(NEW_SECRET_KEY));
        assertEquals("Không thể tải ảnh lên Supabase Storage (HTTP 400). Vui lòng thử lại sau.", exSecret.getMessage());

        ApiException exBlank = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "b.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals("Không thể tải ảnh lên Supabase Storage (HTTP 400: InvalidKey).", exBlank.getMessage());

        ApiException ex413 = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "c.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals("Ảnh vượt quá dung lượng cho phép của Supabase Storage.", ex413.getMessage());

        ApiException ex415 = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "d.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals("Định dạng ảnh không được Supabase Storage hỗ trợ.", ex415.getMessage());
    }

    private static String readBodyAsUtf8(HttpRequest request) {
        HttpRequest.BodyPublisher publisher = request.bodyPublisher().orElseThrow();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        publisher.subscribe(new Flow.Subscriber<>() {
            @Override
            public void onSubscribe(Flow.Subscription subscription) {
                subscription.request(Long.MAX_VALUE);
            }

            @Override
            public void onNext(ByteBuffer item) {
                byte[] bytes = new byte[item.remaining()];
                item.get(bytes);
                out.writeBytes(bytes);
            }

            @Override
            public void onError(Throwable throwable) {
                throw new RuntimeException(throwable);
            }

            @Override
            public void onComplete() {
            }
        });
        return out.toString(StandardCharsets.UTF_8);
    }
}
