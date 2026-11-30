package com.example.auth_service.service;

import com.example.auth_service.dto.*;
import com.example.auth_service.exception.ApiException;
import com.example.auth_service.model.Account;
import com.example.auth_service.model.Role;
import com.example.auth_service.repository.AccountRepository;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
  private static final int BCRYPT_MAX_BYTES = 72;
  private static final String BAD_LOGIN = "Sai tên đăng nhập hoặc mật khẩu";

  private final AccountRepository repo;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final String dummyHash;

  public AuthService(AccountRepository repo, PasswordEncoder encoder, JwtService jwt) {
    this.repo = repo;
    this.encoder = encoder;
    this.jwt = jwt;
    // Băm giả để thời gian phản hồi khi tên đăng nhập không tồn tại gần giống khi sai mật khẩu.
    this.dummyHash = encoder.encode("not-a-real-password");
  }

  private static boolean tooLong(String password) {
    return password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES;
  }

  @Transactional
  public Account createAccount(String username, String password, String fullName, Role role) {
    String name = username.trim();
    if (tooLong(password)) throw new ApiException(400, "Mật khẩu tối đa 72 byte");
    if (repo.existsByUsername(name)) throw new ApiException(409, "Tên đăng nhập đã tồn tại");
    Account a = new Account();
    a.setUsername(name);
    a.setPasswordHash(encoder.encode(password));
    a.setFullName(fullName.trim());
    a.setRole(role);
    a.setCreatedAt(LocalDateTime.now());
    return repo.saveAndFlush(a);
  }

  public AccountResponse register(RegisterRequest r) {
    return map(createAccount(r.username(), r.password(), r.fullName(), Role.CLIENT));
  }

  public AccountResponse create(CreateAccountRequest r) {
    return map(createAccount(r.username(), r.password(), r.fullName(), r.role()));
  }

  public TokenResponse login(LoginRequest r) {
    var found = repo.findByUsername(r.username().trim());
    boolean tooLong = tooLong(r.password());
    String hash = found.map(Account::getPasswordHash).orElse(dummyHash);
    boolean matches = !tooLong && encoder.matches(r.password(), hash);
    if (found.isEmpty() || !matches) throw new ApiException(401, BAD_LOGIN);
    Account a = found.get();
    return new TokenResponse(
        jwt.issue(a),
        "Bearer",
        jwt.ttlSeconds(),
        String.valueOf(a.getId()),
        a.getUsername(),
        a.getRole());
  }

  public AccountResponse me(JwtService.Claims c) {
    try {
      return repo.findById(Long.valueOf(c.subject()))
          .map(this::map)
          .orElseThrow(() -> new ApiException(401, "Tài khoản không còn tồn tại"));
    } catch (NumberFormatException e) {
      throw new ApiException(401, "Phiên đăng nhập không hợp lệ");
    }
  }

  public List<AccountResponse> list() {
    return repo.findAll().stream().map(this::map).toList();
  }

  private AccountResponse map(Account a) {
    return new AccountResponse(a.getId(), a.getUsername(), a.getFullName(), a.getRole());
  }
}
