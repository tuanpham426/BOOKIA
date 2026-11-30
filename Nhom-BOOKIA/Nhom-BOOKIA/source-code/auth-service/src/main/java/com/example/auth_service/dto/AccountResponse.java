package com.example.auth_service.dto;

import com.example.auth_service.model.Role;

public record AccountResponse(Long id, String username, String fullName, Role role) {}
