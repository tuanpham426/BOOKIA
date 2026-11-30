package com.example.auth_service.exception;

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

/** Mọi lỗi trả về dạng {timestamp, status, error, message, path, validationErrors?}. */
@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  private ResponseEntity<Map<String, Object>> build(
      HttpStatus s, String msg, HttpServletRequest req, Map<String, String> fields) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("timestamp", Instant.now().toString());
    body.put("status", s.value());
    body.put("error", s.getReasonPhrase());
    body.put("message", msg);
    body.put("path", req.getRequestURI());
    if (fields != null && !fields.isEmpty()) body.put("validationErrors", fields);
    return ResponseEntity.status(s).body(body);
  }

  @ExceptionHandler(ApiException.class)
  ResponseEntity<Map<String, Object>> api(ApiException e, HttpServletRequest r) {
    return build(e.getStatus(), e.getMessage(), r, null);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<Map<String, Object>> invalid(
      MethodArgumentNotValidException e, HttpServletRequest r) {
    Map<String, String> fields = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(f -> fields.putIfAbsent(f.getField(), f.getDefaultMessage()));
    return build(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ", r, fields);
  }

  @ExceptionHandler({
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
    org.springframework.web.bind.MissingRequestHeaderException.class,
    org.springframework.web.bind.MissingServletRequestParameterException.class
  })
  ResponseEntity<Map<String, Object>> bad(Exception e, HttpServletRequest r) {
    return build(HttpStatus.BAD_REQUEST, "Dữ liệu hoặc tham số không hợp lệ", r, null);
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<Map<String, Object>> conflict(Exception e, HttpServletRequest r) {
    return build(HttpStatus.CONFLICT, "Tên đăng nhập đã tồn tại", r, null);
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  ResponseEntity<Map<String, Object>> method(Exception e, HttpServletRequest r) {
    return build(HttpStatus.METHOD_NOT_ALLOWED, "HTTP method không được hỗ trợ", r, null);
  }

  @ExceptionHandler(org.springframework.web.HttpMediaTypeNotSupportedException.class)
  ResponseEntity<Map<String, Object>> mediaType(Exception e, HttpServletRequest r) {
    return build(
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        "Content-Type không được hỗ trợ; dùng application/json",
        r,
        null);
  }

  @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
  ResponseEntity<Map<String, Object>> noRoute(Exception e, HttpServletRequest r) {
    return build(HttpStatus.NOT_FOUND, "Không tìm thấy đường dẫn", r, null);
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<Map<String, Object>> other(Exception e, HttpServletRequest r) {
    log.error("Lỗi không mong đợi", e);
    return build(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi máy chủ", r, null);
  }
}
