package com.example.reader_service.controller;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
public class SystemController {
  private final boolean lab;

  public SystemController(@Value("${app.lab-mode:false}") boolean lab) {
    this.lab = lab;
  }

  @GetMapping("/api/system/info")
  public Map<String, Object> info() {
    return Map.of(
        "service",
        "reader-service",
        "version",
        "2.2.0",
        "status",
        "UP",
        "labMode",
        lab,
        "authentication",
        lab ? "DEFERRED" : "JWT");
  }
}
