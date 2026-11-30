package com.example.borrow_service.dto;

/** Thông tin tài khoản nhận tiền dùng để dựng mã QR; không chứa bí mật. */
public record PaymentConfigDTO(
    String bankBin, String accountNo, String accountName, boolean configured) {}
