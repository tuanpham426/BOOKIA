package com.example.auth_service.controller;

import com.example.auth_service.dto.*;
import com.example.auth_service.exception.ApiException;
import com.example.auth_service.model.Role;
import com.example.auth_service.service.AuthService;
import com.example.auth_service.service.JwtService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/auth", "/api/v1/auth"})
public class AuthController {
  private final AuthService service;
  private final JwtService jwt;

  public AuthController(AuthService service, JwtService jwt) {
    this.service = service;
    this.jwt = jwt;
  }

  /** Đăng ký công khai: luôn tạo tài khoản CLIENT, không cho tự chọn vai trò. */
  @PostMapping("/register")
  public ResponseEntity<AccountResponse> register(@Valid @RequestBody RegisterRequest r) {
    AccountResponse a = service.register(r);
    return ResponseEntity.created(URI.create("/api/auth/accounts/" + a.id())).body(a);
  }

  @PostMapping("/login")
  public TokenResponse login(@Valid @RequestBody LoginRequest r) {
    return service.login(r);
  }

  @GetMapping("/me")
  public AccountResponse me(@RequestHeader(value = "Authorization", required = false) String h) {
    return service.me(claims(h));
  }

  /** Chỉ ADMIN: tạo tài khoản có vai trò bất kỳ, ví dụ LIBRARIAN. */
  @PostMapping("/accounts")
  public ResponseEntity<AccountResponse> create(
      @RequestHeader(value = "Authorization", required = false) String h,
      @Valid @RequestBody CreateAccountRequest r) {
    admin(claims(h));
    AccountResponse a = service.create(r);
    return ResponseEntity.created(URI.create("/api/auth/accounts/" + a.id())).body(a);
  }

  @GetMapping("/accounts")
  public List<AccountResponse> list(
      @RequestHeader(value = "Authorization", required = false) String h) {
    admin(claims(h));
    return service.list();
  }

  private JwtService.Claims claims(String header) {
    if (header == null || !header.startsWith("Bearer ")) throw new ApiException(401, "Chưa đăng nhập");
    return jwt.verify(header.substring(7))
        .orElseThrow(
            () -> new ApiException(401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"));
  }

  private void admin(JwtService.Claims c) {
    if (c.role() != Role.ADMIN) throw new ApiException(403, "Cần quyền quản trị viên");
  }
}
