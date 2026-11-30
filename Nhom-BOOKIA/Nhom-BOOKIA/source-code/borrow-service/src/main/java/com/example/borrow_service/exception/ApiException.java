package com.example.borrow_service.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {
  private final HttpStatus status;
  private final String operationId;

  public ApiException(int status, String message) {
    this(status, message, null);
  }

  public ApiException(int status, String message, String operationId) {
    super(message);
    this.status = HttpStatus.valueOf(status);
    this.operationId = operationId;
  }

  public HttpStatus getStatus() { return status; }
  public String getOperationId() { return operationId; }
}
