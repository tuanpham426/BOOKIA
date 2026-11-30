package com.example.borrow_service.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record BorrowResponseDTO(
    Long id,
    String operationId,
    Long readerId,
    String readerName,
    Long bookId,
    String bookTitle,
    Long copyId,
    LocalDate borrowDate,
    LocalDate dueDate,
    LocalDate returnDate,
    Integer borrowDays,
    String status,
    String workflow,
    String lastError,
    List<Map<String, String>> events) {}
