package com.khoihotel.hotel_management.security;

import com.khoihotel.hotel_management.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class JwtService {

    private static final String HMAC_ALG = "HmacSHA256";
    private static final Pattern STRING_CLAIM = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"((?:\\\\.|[^\"])*)\"");
    private static final Pattern NUMBER_CLAIM = Pattern.compile("\"([^\"]+)\"\\s*:\\s*(-?\\d+)");

    private final byte[] secretKeyBytes;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:43200000}") long expirationMs
    ) {
        this.secretKeyBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        try {
            long nowSec = System.currentTimeMillis() / 1000;
            long expSec = (System.currentTimeMillis() + expirationMs) / 1000;
            String role = (user.getRole() == null || user.getRole().isBlank()) ? "ROLE_USER" : user.getRole();

            String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
            String payloadJson = "{"
                    + "\"sub\":\"" + escapeJson(user.getEmail()) + "\","
                    + "\"userId\":" + user.getId() + ","
                    + "\"role\":\"" + escapeJson(role) + "\","
                    + "\"iat\":" + nowSec + ","
                    + "\"exp\":" + expSec
                    + "}";

            String encodedHeader = base64UrlEncode(headerJson.getBytes(StandardCharsets.UTF_8));
            String encodedPayload = base64UrlEncode(payloadJson.getBytes(StandardCharsets.UTF_8));
            String signingInput = encodedHeader + "." + encodedPayload;
            return signingInput + "." + sign(signingInput);
        } catch (Exception e) {
            throw new IllegalStateException("Không thể tạo JWT token", e);
        }
    }

    public Map<String, Object> parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        try {
            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = sign(signingInput);
            if (!MessageDigest.isEqual(
                    expectedSig.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return null;
            }

            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            Map<String, Object> claims = parseFlatJson(payloadJson);

            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number)) {
                return null;
            }
            long expSeconds = ((Number) expObj).longValue();
            if (System.currentTimeMillis() / 1000 >= expSeconds) {
                return null;
            }
            return claims;
        } catch (Exception e) {
            return null;
        }
    }

    private Map<String, Object> parseFlatJson(String json) {
        Map<String, Object> result = new LinkedHashMap<>();
        Matcher sm = STRING_CLAIM.matcher(json);
        while (sm.find()) {
            result.put(sm.group(1), sm.group(2).replace("\\\"", "\"").replace("\\\\", "\\"));
        }
        Matcher nm = NUMBER_CLAIM.matcher(json);
        while (nm.find()) {
            result.putIfAbsent(nm.group(1), Long.parseLong(nm.group(2)));
        }
        return result;
    }

    private String escapeJson(String value) {
        if (value == null) return "";
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALG);
        mac.init(new SecretKeySpec(secretKeyBytes, HMAC_ALG));
        return base64UrlEncode(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }

    private String base64UrlEncode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}