package com.example.auth_service.config;

import com.example.auth_service.model.Role;
import com.example.auth_service.repository.AccountRepository;
import com.example.auth_service.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Tài khoản mẫu cho thực hành (chỉ khi SEED_DATA=true và bảng còn trống). ID sinh ra là 1..4 nên
 * khớp userId "3" và "4" của hai độc giả mẫu bên reader-service. Đổi mật khẩu trước khi dùng thật.
 */
@Component
public class DataSeeder implements CommandLineRunner {
  private final AccountRepository repo;
  private final AuthService service;
  private final boolean seed;

  public DataSeeder(
      AccountRepository repo, AuthService service, @Value("${app.seed:false}") boolean seed) {
    this.repo = repo;
    this.service = service;
    this.seed = seed;
  }

  @Override
  public void run(String... args) {
    if (!seed || repo.count() > 0) return;
    service.createAccount("admin", "Admin@12345", "Quản trị viên", Role.ADMIN);
    service.createAccount("librarian", "Librarian@123", "Thủ thư", Role.LIBRARIAN);
    service.createAccount("an", "Client@12345", "Nguyễn Văn An", Role.CLIENT);
    service.createAccount("binh", "Client@12345", "Trần Thị Bình", Role.CLIENT);
  }
}
