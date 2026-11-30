package com.example.auth_service.dto;

import com.example.auth_service.model.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Dành cho ADMIN tạo tài khoản có vai trò bất kỳ (ví dụ LIBRARIAN). */
public record CreateAccountRequest(
    @NotBlank(message = "Tên đăng nhập không được để trống")
        @Pattern(
            regexp = "^[A-Za-z0-9._-]{3,50}$",
            message = "Tên đăng nhập 3-50 ký tự gồm chữ, số, dấu . _ -")
        String username,
    @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 8, max = 72, message = "Mật khẩu từ 8 đến 72 ký tự")
        String password,
    @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 150, message = "Họ tên tối đa 150 ký tự")
        String fullName,
    @NotNull(message = "Vai trò không được để trống") Role role) {}
