package com.culinova.service;

import com.culinova.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SupabaseStorageServiceTest {

    @Test
    void isConfigured_returnsFalseWhenMissingCredentials() {
        SupabaseStorageService empty = new SupabaseStorageService("", "", "culinova-media", Mockito.mock(HttpClient.class));
        assertFalse(empty.isConfigured());
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_uploadsToBucketAndReturnsPublicUrl() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> mockResp = Mockito.mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(200);
        when(mockResp.body()).thenReturn("{\"Key\":\"culinova-media/dishes/abc.jpg\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co/", "svc-secret-key", "culinova-media", mockClient);

        assertTrue(service.isConfigured());
        String publicUrl = service.uploadPublicObject("dishes", "abc.jpg", new byte[]{1, 2, 3}, "image/jpeg");

        assertEquals("https://demo.supabase.co/storage/v1/object/public/culinova-media/dishes/abc.jpg", publicUrl);

        ArgumentCaptor<HttpRequest> captor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockClient).send(captor.capture(), any());
        HttpRequest sent = captor.getValue();
        assertEquals("https://demo.supabase.co/storage/v1/object/culinova-media/dishes/abc.jpg", sent.uri().toString());
        assertEquals("Bearer svc-secret-key", sent.headers().firstValue("Authorization").orElse(""));
        assertEquals("svc-secret-key", sent.headers().firstValue("apikey").orElse(""));
    }

    @Test
    @SuppressWarnings("unchecked")
    void uploadPublicObject_throwsBadGatewayWhenSupabaseRejects() throws Exception {
        HttpClient mockClient = Mockito.mock(HttpClient.class);
        HttpResponse<String> mockResp = Mockito.mock(HttpResponse.class);
        when(mockResp.statusCode()).thenReturn(403);
        when(mockResp.body()).thenReturn("{\"error\":\"Unauthorized\"}");
        when(mockClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(mockResp);

        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", "bad-key", "culinova-media", mockClient);

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("avatars", "u1.png", new byte[]{1}, "image/png"));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    @Test
    void uploadPublicObject_blocksPathTraversal() {
        SupabaseStorageService service = new SupabaseStorageService(
                "https://demo.supabase.co", "svc-key", "culinova-media", Mockito.mock(HttpClient.class));

        ApiException ex = assertThrows(ApiException.class, () ->
                service.uploadPublicObject("../secret", "a.jpg", new byte[]{1}, "image/jpeg"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }
}

