package com.example.reader_service.dto;

import com.example.reader_service.model.ReaderStatus;
import jakarta.validation.constraints.*;

public record ReaderRequestDTO(
    @Size(max = 64) String userId,
    @NotBlank(message = "Họ tên không được để trống") @Size(max = 150) String fullName,
    @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không hợp lệ")
        @Size(max = 150)
        String email,
    @Pattern(regexp = "^[0-9+ ]{8,20}$", message = "Số điện thoại không hợp lệ") String phone,
    @Size(max = 255) String address,
    @Min(value = 1, message = "Hạn mức tối thiểu là 1")
        @Max(value = 20, message = "Hạn mức tối đa là 20")
        Integer maxBorrowLimit,
    ReaderStatus status) {}
