package com.example.reader_service.config;

import com.example.reader_service.dto.ReaderRequestDTO;
import com.example.reader_service.repository.ReaderRepository;
import com.example.reader_service.service.ReaderService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {
  private final ReaderRepository repo;
  private final ReaderService service;
  private final boolean seed;

  public DataSeeder(
      ReaderRepository repo, ReaderService service, @Value("${app.seed:false}") boolean seed) {
    this.repo = repo;
    this.service = service;
    this.seed = seed;
  }

  /** userId "3" và "4" trùng ID tài khoản mẫu an/binh của auth-service (xem docs/BAO-MAT.md). */
  @Override
  public void run(String... args) {
    if (!seed || repo.count() > 0) return;
    service.create(
        new ReaderRequestDTO(
            "3", "Nguyễn Văn An", "an@example.com", "0901234567", "Hà Nội", 5, null));
    service.create(
        new ReaderRequestDTO(
            "4", "Trần Thị Bình", "binh@example.com", "0912345678", "Hà Nội", 3, null));
    service.create(
        new ReaderRequestDTO(
            null, "Lê Văn Cường", "cuong@example.com", "0923456789", "Hải Phòng", 5, null));
  }
}
