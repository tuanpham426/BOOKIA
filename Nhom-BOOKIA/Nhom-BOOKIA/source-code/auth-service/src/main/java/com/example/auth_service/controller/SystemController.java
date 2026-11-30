package com.example.auth_service.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SystemController {
  @GetMapping("/api/system/info")
  public Map<String, Object> info() {
    return Map.of(
        "service", "auth-service", "version", "2.2.0", "status", "UP", "authentication", "JWT");
  }
}
