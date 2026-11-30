package com.example.auth_service.service;

import com.example.auth_service.model.Account;
import com.example.auth_service.model.Role;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Phát hành và kiểm tra JWT (HMAC). Định dạng khớp với JwtVerifier của Book/Reader/Borrow: sub là
 * ID tài khoản dạng chuỗi, claim "role" là ADMIN, LIBRARIAN hoặc CLIENT, có exp.
 */
@Component
public class JwtService {
  public record Claims(String subject, Role role) {}

  private final SecretKey key;
  private final long ttlSeconds;

  public JwtService(
      @Value("${app.security.jwt-secret:}") String secret,
      @Value("${app.security.jwt-ttl-minutes:60}") long ttlMinutes) {
    byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
    if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET phải có ít nhất 32 byte");
    this.key = Keys.hmacShaKeyFor(bytes);
    this.ttlSeconds = ttlMinutes * 60;
  }

  public long ttlSeconds() {
    return ttlSeconds;
  }

  public String issue(Account account) {
    long now = System.currentTimeMillis();
    return Jwts.builder()
        .subject(String.valueOf(account.getId()))
        .claim("role", account.getRole().name())
        .issuedAt(new Date(now))
        .expiration(new Date(now + ttlSeconds * 1000))
        .signWith(key)
        .compact();
  }

  public Optional<Claims> verify(String token) {
    try {
      var payload = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      String sub = payload.getSubject();
      String role = payload.get("role", String.class);
      if (sub == null || sub.isBlank() || payload.getExpiration() == null || role == null)
        return Optional.empty();
      return Optional.of(new Claims(sub, Role.valueOf(role)));
    } catch (RuntimeException e) {
      return Optional.empty();
    }
  }
}
