package com.example.auth_service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.auth_service.model.Account;
import com.example.auth_service.model.Role;
import com.example.auth_service.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class JwtAndPasswordTests {
  private static final String SECRET = "unit-test-secret-which-is-longer-than-32-bytes";

  private Account account(Role role) throws Exception {
    Account a = new Account();
    var id = Account.class.getDeclaredField("id");
    id.setAccessible(true);
    id.set(a, 7L);
    a.setUsername("unit");
    a.setRole(role);
    return a;
  }

  @Test
  void bcryptHashIsNotPlaintextAndVerifies() {
    var encoder = new BCryptPasswordEncoder();
    String hash = encoder.encode("Secret@123");
    assertThat(hash).isNotEqualTo("Secret@123").startsWith("$2");
    assertThat(encoder.matches("Secret@123", hash)).isTrue();
    assertThat(encoder.matches("wrong-password", hash)).isFalse();
  }

  @Test
  void issuedTokenVerifiesWithSubjectAndRole() throws Exception {
    var jwt = new JwtService(SECRET, 60);
    String token = jwt.issue(account(Role.LIBRARIAN));
    var claims = jwt.verify(token);
    assertThat(claims).isPresent();
    assertThat(claims.get().subject()).isEqualTo("7");
    assertThat(claims.get().role()).isEqualTo(Role.LIBRARIAN);
  }

  @Test
  void tamperedOrForeignOrExpiredTokensAreRejected() throws Exception {
    var jwt = new JwtService(SECRET, 60);
    String token = jwt.issue(account(Role.CLIENT));
    assertThat(jwt.verify(token + "x")).isEmpty();
    assertThat(jwt.verify("not-a-jwt")).isEmpty();
    var other = new JwtService("another-secret-which-is-also-longer-than-32-bytes", 60);
    assertThat(other.verify(token)).isEmpty();
    var expired = new JwtService(SECRET, -1);
    assertThat(jwt.verify(expired.issue(account(Role.CLIENT)))).isEmpty();
  }
}
