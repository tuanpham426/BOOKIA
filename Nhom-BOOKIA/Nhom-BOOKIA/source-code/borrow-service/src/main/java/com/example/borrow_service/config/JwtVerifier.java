package com.example.borrow_service.config;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** JWT verification is prepared for a later Auth integration; never parses claims with regex. */
@Component
public class JwtVerifier {
  private final String secret;

  public record Claims(String subject, String role) {
    public boolean staff() {
      return "ADMIN".equals(role) || "LIBRARIAN".equals(role);
    }
  }

  public JwtVerifier(@Value("${app.security.jwt-secret:}") String secret) {
    this.secret = secret;
  }

  public Optional<Claims> verify(String token) {
    try {
      var claims =
          Jwts.parser()
              .verifyWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
              .build()
              .parseSignedClaims(token)
              .getPayload();
      String sub = claims.getSubject();
      String role = claims.get("role", String.class);
      if (sub == null
          || sub.isBlank()
          || claims.getExpiration() == null
          || !java.util.Set.of("ADMIN", "LIBRARIAN", "CLIENT").contains(role))
        return Optional.empty();
      return Optional.of(new Claims(sub, role));
    } catch (RuntimeException e) {
      return Optional.empty();
    }
  }
}
