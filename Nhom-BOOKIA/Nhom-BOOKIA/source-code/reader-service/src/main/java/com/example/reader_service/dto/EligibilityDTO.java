package com.example.reader_service.dto;

/** Kết quả kiểm tra điều kiện mượn - Borrowing Service dùng. */
public record EligibilityDTO(Long readerId, boolean eligible, String reason, int remainingSlots) {}
