package com.example.book_service.exception;

import com.example.book_service.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  private ResponseEntity<ErrorResponse> build(
      HttpStatus status,
      String message,
      HttpServletRequest request,
      Map<String, String> validationErrors) {
    ErrorResponse error =
        ErrorResponse.builder()
            .timestamp(LocalDateTime.now())
            .status(status.value())
            .error(status.getReasonPhrase())
            .message(message)
            .path(request.getRequestURI())
            .validationErrors(validationErrors)
            .build();
    return ResponseEntity.status(status).body(error);
  }

  // Lỗi nghiệp vụ: 404 không tìm thấy, 409 hết sách / đang được mượn, 400...
  @ExceptionHandler(ApiException.class)
  public ResponseEntity<ErrorResponse> handleApi(ApiException ex, HttpServletRequest request) {
    return build(ex.getStatus(), ex.getMessage(), request, null);
  }

  // Lỗi 400: dữ liệu vi phạm validation
  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ErrorResponse> handleValidation(
      MethodArgumentNotValidException ex, HttpServletRequest request) {
    Map<String, String> errors = new HashMap<>();
    for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
      errors.put(fieldError.getField(), fieldError.getDefaultMessage());
    }
    return build(HttpStatus.BAD_REQUEST, "Dữ liệu gửi lên không hợp lệ", request, errors);
  }

  // Lỗi 400: JSON sai cú pháp hoặc sai kiểu
  @ExceptionHandler(HttpMessageNotReadableException.class)
  public ResponseEntity<ErrorResponse> handleUnreadable(
      HttpMessageNotReadableException ex, HttpServletRequest request) {
    return build(HttpStatus.BAD_REQUEST, "Nội dung JSON không hợp lệ", request, null);
  }

  // Lỗi 400: tham số URL sai kiểu (ví dụ /api/books/abc, page=x)
  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  public ResponseEntity<ErrorResponse> handleTypeMismatch(
      MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
    return build(
        HttpStatus.BAD_REQUEST, "Tham số '" + ex.getName() + "' không hợp lệ", request, null);
  }

  // Lỗi 409: vi phạm ràng buộc DB (trùng mã vạch...)
  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<ErrorResponse> handleIntegrity(
      DataIntegrityViolationException ex, HttpServletRequest request) {
    return build(HttpStatus.CONFLICT, "Dữ liệu bị trùng hoặc vi phạm ràng buộc", request, null);
  }

  // Lỗi 500: lỗi không lường trước. (Trước đây RuntimeException bị trả nhầm thành 404.)

  @ExceptionHandler({
    IllegalArgumentException.class,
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
  public ResponseEntity<ErrorResponse> handleOther(Exception ex, HttpServletRequest request) {
    log.error("Lỗi không mong đợi", ex);
    return build(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi máy chủ", request, null);
  }
}
