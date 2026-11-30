package com.example.borrow_service.config;

import com.example.borrow_service.service.BorrowService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.*;

@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.recovery.enabled", havingValue = "true", matchIfMissing = true)
public class RecoveryWorker {
  private final BorrowService service;

  public RecoveryWorker(BorrowService service) {
    this.service = service;
  }

  @Scheduled(fixedDelayString = "${app.recovery.interval-ms:5000}", initialDelay = 5000)
  public void tick() {
    service.recover();
  }
}
