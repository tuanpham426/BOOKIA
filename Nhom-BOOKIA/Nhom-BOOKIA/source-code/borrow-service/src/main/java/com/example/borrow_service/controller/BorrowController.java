package com.example.borrow_service.controller;

import com.example.borrow_service.config.BorrowAccess;
import com.example.borrow_service.dto.*;
import com.example.borrow_service.service.BorrowService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/borrows", "/api/v1/borrows"})
public class BorrowController {
  private final BorrowService service;
  private final BorrowAccess access;

  public BorrowController(BorrowService service, BorrowAccess access) {
    this.service = service;
    this.access = access;
  }

  @PostMapping
  public ResponseEntity<BorrowResponseDTO> create(
      @Valid @RequestBody BorrowRequestDTO r,
      @RequestHeader(value = "Idempotency-Key", required = false) String key) {
    access.reader(r.getReaderId());
    var result = service.createBorrowTransaction(r, key);
    return ResponseEntity.created(URI.create("/api/borrows/" + result.id())).body(result);
  }

  @PutMapping("/{id}/return")
  public BorrowResponseDTO returned(
      @PathVariable Long id, @RequestParam(defaultValue = "false") boolean damaged) {
    access.staff();
    return service.returnBook(id, damaged);
  }

  @PutMapping("/{id}/extend")
  public BorrowResponseDTO extend(
      @PathVariable Long id,
      @RequestParam(defaultValue = "7") int days,
      @RequestHeader(value = "Idempotency-Key", required = false) String key) {
    access.reader(service.readerId(id));
    return service.extendBorrow(id, days, key);
  }

  @GetMapping
  public List<BorrowResponseDTO> all() {
    access.staff();
    return service.getAllTransactions();
  }

  @GetMapping("/reader/{readerId}")
  public List<BorrowResponseDTO> reader(@PathVariable Long readerId) {
    access.reader(readerId);
    return service.getTransactionsByReader(readerId);
  }

  @GetMapping("/requests/{key}")
  public BorrowResponseDTO operation(@PathVariable String key) {
    var t = service.operation(key);
    access.reader(t.readerId());
    return t;
  }

  @GetMapping("/{id}")
  public BorrowResponseDTO one(@PathVariable Long id) {
    access.reader(service.readerId(id));
    return service.getTransactionById(id);
  }
}
