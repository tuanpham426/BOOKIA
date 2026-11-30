package com.example.reader_service.dto;

import java.time.LocalDate;

public record ReaderResponseDTO(
    Long id,
    String userId,
    String fullName,
    String email,
    String phone,
    String address,
    String cardNumber,
    String status,
    LocalDate cardIssuedDate,
    LocalDate cardExpiryDate,
    boolean cardExpired,
    int maxBorrowLimit,
    int currentBorrowed,
    int remainingSlots) {}
