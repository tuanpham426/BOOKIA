package com.example.reader_service.controller;

import com.example.reader_service.dto.*;
import com.example.reader_service.service.ReaderService;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/readers")
@Hidden
public class InternalController {
  private final ReaderService service;

  public InternalController(ReaderService service) {
    this.service = service;
  }

  @GetMapping("/{id}/profile")
  public ReaderResponseDTO profile(@PathVariable Long id) {
    return service.get(id);
  }

  @GetMapping("/{id}/eligibility")
  public EligibilityDTO eligibility(@PathVariable Long id) {
    return service.eligibility(id);
  }

  @PostMapping("/{id}/reserve-slot")
  public ReservationDTO reserve(
      @PathVariable Long id,
      @RequestHeader(value = "Idempotency-Key", required = false) String key) {
    return service.reserveSlot(id, key);
  }

  @PostMapping("/{id}/reservations/{key}/release")
  public ReservationDTO release(@PathVariable Long id, @PathVariable String key) {
    return service.releaseSlot(id, key);
  }
}
