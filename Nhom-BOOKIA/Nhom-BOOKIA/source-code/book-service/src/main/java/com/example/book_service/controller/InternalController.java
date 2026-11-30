package com.example.book_service.controller;

import com.example.book_service.dto.CheckoutResponseDTO;
import com.example.book_service.service.BookService;
import io.swagger.v3.oas.annotations.Hidden;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal")
@Hidden
public class InternalController {
  private final BookService service;

  public InternalController(BookService service) {
    this.service = service;
  }

  @PostMapping("/books/{bookId}/checkout")
  public CheckoutResponseDTO checkout(
      @PathVariable Long bookId,
      @RequestHeader(value = "Idempotency-Key", required = false) String key) {
    return service.checkout(bookId, key);
  }

  @PostMapping("/books/{bookId}/allocations/{key}/release")
  public Map<String, Object> release(
      @PathVariable Long bookId,
      @PathVariable String key,
      @RequestParam(defaultValue = "false") boolean damaged) {
    return service.release(bookId, key, damaged);
  }
}
