package com.example.reader_service.controller;

import com.example.reader_service.dto.*;
import com.example.reader_service.model.ReaderStatus;
import com.example.reader_service.service.ReaderService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/readers", "/api/v1/readers"})
public class ReaderController {
  private final ReaderService service;

  public ReaderController(ReaderService service) {
    this.service = service;
  }

  @GetMapping
  public PageResponse<ReaderResponseDTO> list(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(required = false) ReaderStatus status,
      @RequestParam(defaultValue = "id,asc") String sort,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "8") int size) {
    return service.search(q, status, sort, page, size);
  }

  @GetMapping("/{id}")
  public ReaderResponseDTO get(@PathVariable Long id) {
    return service.get(id);
  }

  @GetMapping("/by-user/{userId}")
  public ReaderResponseDTO byUser(@PathVariable String userId) {
    return service.getByUser(userId);
  }

  @PostMapping
  public ResponseEntity<ReaderResponseDTO> create(@Valid @RequestBody ReaderRequestDTO req) {
    ReaderResponseDTO c = service.create(req);
    return ResponseEntity.created(URI.create("/api/readers/" + c.id())).body(c);
  }

  @PutMapping("/{id}")
  public ReaderResponseDTO update(@PathVariable Long id, @Valid @RequestBody ReaderRequestDTO req) {
    return service.update(id, req);
  }

  @PostMapping("/{id}/renew")
  public ReaderResponseDTO renew(@PathVariable Long id) {
    return service.renew(id);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable Long id) {
    service.delete(id);
  }
}
