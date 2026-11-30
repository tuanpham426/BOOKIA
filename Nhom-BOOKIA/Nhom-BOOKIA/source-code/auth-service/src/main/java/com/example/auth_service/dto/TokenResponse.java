package com.example.auth_service.dto;

import com.example.auth_service.model.Role;

public record TokenResponse(
    String accessToken,
    String tokenType,
    long expiresInSeconds,
    String userId,
    String username,
    Role role) {}
