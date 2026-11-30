package com.example.book_service.dto;

import com.example.book_service.model.CopyStatus;
import jakarta.validation.constraints.NotNull;

public class CopyStatusRequestDTO {
  @NotNull(message = "Trạng thái không được để trống")
  private CopyStatus status;

  public CopyStatusRequestDTO() {}

  public CopyStatus getStatus() { return status; }
  public void setStatus(CopyStatus status) { this.status = status; }
}
