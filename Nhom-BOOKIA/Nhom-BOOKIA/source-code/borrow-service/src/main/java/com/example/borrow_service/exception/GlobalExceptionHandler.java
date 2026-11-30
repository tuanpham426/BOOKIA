package com.example.borrow_service.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {
  private ResponseEntity<?> error(
      int status,
      String message,
      HttpServletRequest request,
      String operationId,
      Map<String, String> fields) {
    Map<String, Object> b = new LinkedHashMap<>();
    b.put("timestamp", Instant.now());
    b.put("status", status);
    b.put("error", org.springframework.http.HttpStatus.valueOf(status).getReasonPhrase());
    b.put("message", message);
    b.put("path", request.getRequestURI());
    if (operationId != null) b.put("operationId", operationId);
    if (fields != null) b.put("validationErrors", fields);
    return ResponseEntity.status(status).body(b);
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<?> api(ApiException e, HttpServletRequest r) {
    return error(e.getStatus().value(), e.getMessage(), r, e.getOperationId(), null);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<?> validation(MethodArgumentNotValidException e, HttpServletRequest r) {
    Map<String, String> fields = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(f -> fields.putIfAbsent(f.getField(), f.getDefaultMessage()));
    return error(400, "Dữ liệu không hợp lệ", r, null, fields);
  }

  @ExceptionHandler({
    IllegalArgumentException.class,
    MethodArgumentTypeMismatchException.class,
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.bind.MissingRequestHeaderException.class,
    org.springframework.web.bind.MissingServletRequestParameterException.class
  })
  ResponseEntity<?> bad(Exception e, HttpServletRequest r) {
    return error(
        400,
        e instanceof IllegalArgumentException ? e.getMessage() : "Tham số hoặc JSON không hợp lệ",
        r,
        null,
        null);
  }

  @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
  ResponseEntity<?> conflict(Exception e, HttpServletRequest r) {
    return error(409, "Dữ liệu bị trùng hoặc xung đột; kiểm tra mã yêu cầu", r, null, null);
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  ResponseEntity<?> method(Exception e, HttpServletRequest r) {
    return error(405, "HTTP method không được hỗ trợ", r, null, null);
  }

  @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
  ResponseEntity<?> noRoute(Exception e, jakarta.servlet.http.HttpServletRequest r) {
    return ResponseEntity.status(404)
        .body(
            java.util.Map.of(
                "status", 404, "message", "Không tìm thấy đường dẫn", "path", r.getRequestURI()));
  }

  @ExceptionHandler(org.springframework.web.HttpMediaTypeNotSupportedException.class)
  ResponseEntity<?> mediaType(Exception e, jakarta.servlet.http.HttpServletRequest r) {
    return ResponseEntity.status(415)
        .body(
            java.util.Map.of(
                "status",
                415,
                "message",
                "Content-Type không được hỗ trợ; dùng application/json",
                "path",
                r.getRequestURI()));
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<?> other(Exception e, HttpServletRequest r) {
    org.slf4j.LoggerFactory.getLogger(getClass()).error("Unexpected request failure", e);
    return error(
        500, "Lỗi máy chủ; kiểm tra trạng thái mã yêu cầu trước khi gửi lại", r, null, null);
  }
}
