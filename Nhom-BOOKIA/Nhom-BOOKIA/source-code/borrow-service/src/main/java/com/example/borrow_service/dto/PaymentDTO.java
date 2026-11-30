package com.example.borrow_service.dto;

import java.time.Instant;

public record PaymentDTO(
    Long loanId,
    long amount,
    String status,
    String reference,
    Instant createdAt,
    Instant paidAt,
    String confirmedBy) {}
