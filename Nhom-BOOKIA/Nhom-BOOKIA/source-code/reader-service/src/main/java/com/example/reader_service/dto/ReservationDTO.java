package com.example.reader_service.dto;

public record ReservationDTO(
    String operationId, Long readerId, String readerName, int remainingSlots, boolean active) {}
