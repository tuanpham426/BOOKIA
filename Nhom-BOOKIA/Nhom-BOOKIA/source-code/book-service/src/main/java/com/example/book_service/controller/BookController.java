package com.example.book_service.controller;

import com.example.book_service.dto.BookRequestDTO;
import com.example.book_service.dto.BookResponseDTO;
import com.example.book_service.dto.CopyResponseDTO;
import com.example.book_service.dto.CopyStatusRequestDTO;
import com.example.book_service.dto.PageResponse;
import com.example.book_service.exception.ApiException;
import com.example.book_service.service.BookService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/books", "/api/v1/books"})
@Tag(name = "Book API v1", description = "Quản lý sách chuẩn RESTful nâng cao")
public class BookController {

  // Chỉ cho sắp xếp theo các trường này (tránh client truyền tên cột bậy gây lỗi 500)
  private static final Set<String> SORT_FIELDS =
      Set.of("id", "title", "author", "category", "publishedYear", "price");

  private final BookService bookService;

  public BookController(BookService bookService) {
    this.bookService = bookService;
  }

  // --- CÁC HÀM TIỆN ÍCH CŨ CỦA BẠN (GIỮ NGUYÊN) ---
  @GetMapping("/hello")
  public ResponseEntity<Map<String, String>> hello() {
    Map<String, String> res = new HashMap<>();
    res.put("message", "Welcome to Book Service");
    return ResponseEntity.ok(res);
  }

  @GetMapping("/info")
  public ResponseEntity<Map<String, String>> info() {
    Map<String, String> res = new HashMap<>();
    res.put("service", "Book Service");
    res.put("version", "1.0");
    res.put("status", "UP");
    return ResponseEntity.ok(res);
  }

  @GetMapping("/statistics")
  public ResponseEntity<Map<String, Object>> getStatistics() {
    return ResponseEntity.ok(bookService.getStatistics());
  }

  // --- CÁC ENDPOINT CHUẨN RESTFUL NÂNG CAO (BÀI THỰC HÀNH 3) ---

  // 1. GET danh sách kết hợp Phân trang, Tìm kiếm, Lọc, Sắp xếp (200 OK)
  @GetMapping
  @Operation(summary = "Lấy danh sách sách có phân trang, lọc và sắp xếp")
  public ResponseEntity<PageResponse<BookResponseDTO>> getAllBooks(
      @RequestParam(required = false) String title,
      @RequestParam(required = false) String category,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "10") int size,
      @RequestParam(defaultValue = "id,asc") String[] sort) {

    if (page < 0) throw ApiException.badRequest("page phải >= 0");
    if (size < 1 || size > 100) throw ApiException.badRequest("size phải từ 1 đến 100");
    if (sort.length == 0 || sort.length > 2) throw ApiException.badRequest("sort không hợp lệ");
    String field = sort[0].trim();
    if (sort.length > 1 && !Set.of("asc", "desc").contains(sort[1].trim().toLowerCase()))
      throw ApiException.badRequest("Hướng sắp xếp phải là asc hoặc desc");
    if (!SORT_FIELDS.contains(field))
      throw ApiException.badRequest("Không thể sắp xếp theo '" + field + "'");

    Sort.Direction direction =
        sort.length > 1 && sort[1].trim().equalsIgnoreCase("desc")
            ? Sort.Direction.DESC
            : Sort.Direction.ASC;
    // Thêm "id" làm khóa phụ để phân trang ổn định khi nhiều sách trùng giá trị sắp xếp
    Pageable pageable = PageRequest.of(page, size, Sort.by(direction, field).and(Sort.by("id")));

    return ResponseEntity.ok(bookService.getBooks(title, category, pageable));
  }

  // 2. GET 1 cuốn theo ID (200 OK, 404 nếu không thấy)
  @GetMapping("/{id}")
  @Operation(summary = "Lấy thông tin sách theo ID")
  public ResponseEntity<BookResponseDTO> getBookById(@PathVariable Long id) {
    return ResponseEntity.ok(
        bookService
            .getBookById(id)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy sách có ID: " + id)));
  }

  // 3. POST tạo mới sách kèm Validation (201 Created)
  @PostMapping
  @Operation(summary = "Thêm sách mới (kèm số bản sách, mặc định 1)")
  public ResponseEntity<BookResponseDTO> createBook(@Valid @RequestBody BookRequestDTO request) {
    BookResponseDTO created = bookService.createBook(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
  }

  // 4. PUT cập nhật toàn bộ (200 OK)
  @PutMapping("/{id}")
  @Operation(summary = "Cập nhật toàn bộ thông tin sách")
  public ResponseEntity<BookResponseDTO> updateBook(
      @PathVariable Long id, @Valid @RequestBody BookRequestDTO request) {
    return ResponseEntity.ok(
        bookService
            .updateBook(id, request)
            .orElseThrow(
                () -> ApiException.notFound("Không tìm thấy sách để cập nhật có ID: " + id)));
  }

  // 5. DELETE xóa sách (204 No Content; 409 nếu còn bản đang mượn)
  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Operation(summary = "Xóa sách")
  public void deleteBook(@PathVariable Long id) {
    boolean deleted = bookService.deleteBook(id);
    if (!deleted) {
      throw ApiException.notFound("Không tìm thấy sách để xóa với ID: " + id);
    }
  }

  // --- BẢN SÁCH VẬT LÝ ---

  @GetMapping("/{id}/copies")
  @Operation(summary = "Danh sách bản sách của một đầu sách")
  public List<CopyResponseDTO> getCopies(@PathVariable Long id) {
    return bookService.getCopies(id);
  }

  @PostMapping("/{id}/copies")
  @ResponseStatus(HttpStatus.CREATED)
  @Operation(summary = "Thêm 1 bản sách mới cho đầu sách")
  public CopyResponseDTO addCopy(@PathVariable Long id) {
    return bookService.createCopy(id);
  }

  @PatchMapping("/copies/{copyId}/status")
  @Operation(summary = "Đổi tình trạng bản sách (AVAILABLE / LOST / DAMAGED)")
  public CopyResponseDTO updateCopyStatus(
      @PathVariable Long copyId, @Valid @RequestBody CopyStatusRequestDTO request) {
    return bookService.setCopyStatus(copyId, request.getStatus());
  }

  @DeleteMapping("/copies/{copyId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Operation(summary = "Xóa bản sách (không được khi đang mượn)")
  public void deleteCopy(@PathVariable Long copyId) {
    bookService.deleteCopy(copyId);
  }
}
