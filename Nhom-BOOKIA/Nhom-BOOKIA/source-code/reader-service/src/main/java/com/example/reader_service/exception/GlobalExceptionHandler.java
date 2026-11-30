package com.example.reader_service.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Mọi lỗi trả về dạng {status, error, message, path, validationErrors?} - frontend đọc message +
 * validationErrors.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  private ResponseEntity<Map<String, Object>> build(
      HttpStatus s, String msg, HttpServletRequest req, Map<String, String> v) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", Instant.now().toString());
    body.put("status", s.value());
    body.put("error", s.getReasonPhrase());
    body.put("message", msg);
    body.put("path", req.getRequestURI());
    if (v != null && !v.isEmpty()) body.put("validationErrors", v);
    return ResponseEntity.status(s).body(body);
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<Map<String, Object>> api(ApiException e, HttpServletRequest r) {
    return build(e.getStatus(), e.getMessage(), r, null);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<Map<String, Object>> invalid(
      MethodArgumentNotValidException e, HttpServletRequest r) {
    Map<String, String> v = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(f -> v.putIfAbsent(f.getField(), f.getDefaultMessage()));
    return build(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ", r, v);
  }

  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  ResponseEntity<Map<String, Object>> type(
      MethodArgumentTypeMismatchException e, HttpServletRequest r) {
    return build(HttpStatus.BAD_REQUEST, "Tham số '" + e.getName() + "' không hợp lệ", r, null);
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<Map<String, Object>> integrity(
      DataIntegrityViolationException e, HttpServletRequest r) {
    return build(
        HttpStatus.CONFLICT,
        "Dữ liệu bị trùng hoặc vi phạm ràng buộc (ví dụ ISBN đã tồn tại)",
        r,
        null);
  }

  @ExceptionHandler({
    IllegalArgumentException.class,
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.bind.MissingRequestHeaderException.class,
    org.springframework.web.bind.MissingServletRequestParameterException.class
  })
  ResponseEntity<?> bad(Exception e, HttpServletRequest r) {
    return ResponseEntity.badRequest()
        .body(
            java.util.Map.of(
                "status",
                400,
                "message",
                e instanceof IllegalArgumentException
                    ? e.getMessage()
                    : "Dữ liệu hoặc tham số không hợp lệ",
                "path",
                r.getRequestURI()));
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  ResponseEntity<?> method(Exception e, HttpServletRequest r) {
    return ResponseEntity.status(405)
        .body(java.util.Map.of("status", 405, "message", "HTTP method không được hỗ trợ"));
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
  ResponseEntity<Map<String, Object>> other(Exception e, HttpServletRequest r) {
    log.error("Lỗi không mong đợi", e);
    return build(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi máy chủ", r, null);
  }
}
