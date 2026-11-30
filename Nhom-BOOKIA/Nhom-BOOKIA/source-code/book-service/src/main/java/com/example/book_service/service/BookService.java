package com.example.book_service.service;

import com.example.book_service.dto.BookRequestDTO;
import com.example.book_service.dto.BookResponseDTO;
import com.example.book_service.dto.CheckoutResponseDTO;
import com.example.book_service.dto.CopyResponseDTO;
import com.example.book_service.dto.PageResponse;
import com.example.book_service.exception.ApiException;
import com.example.book_service.model.Book;
import com.example.book_service.model.BookCopy;
import com.example.book_service.model.CopyStatus;
import com.example.book_service.repository.BookCopyRepository;
import com.example.book_service.repository.BookRepository;
import jakarta.persistence.criteria.Predicate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookService {

  private final BookRepository bookRepository;
  private final BookCopyRepository copyRepository;
  private final com.example.book_service.repository.BookAllocationRepository allocations;

  public BookService(
      BookRepository bookRepository,
      BookCopyRepository copyRepository,
      com.example.book_service.repository.BookAllocationRepository allocations) {
    this.allocations = allocations;
    this.bookRepository = bookRepository;
    this.copyRepository = copyRepository;
  }

  // 1. Phân trang, Tìm kiếm, Lọc, Sắp xếp (Yêu cầu Bài 3)
  @Transactional(readOnly = true)
  public PageResponse<BookResponseDTO> getBooks(String title, String category, Pageable pageable) {
    Specification<Book> spec =
        (root, query, cb) -> {
          List<Predicate> predicates = new ArrayList<>();
          if (title != null && !title.trim().isEmpty()) {
            predicates.add(
                cb.like(cb.lower(root.get("title")), "%" + title.trim().toLowerCase() + "%"));
          }
          if (category != null && !category.trim().isEmpty()) {
            predicates.add(cb.equal(root.get("category"), category.trim()));
          }
          return cb.and(predicates.toArray(new Predicate[0]));
        };

    Page<Book> pageResult = bookRepository.findAll(spec, pageable);
    List<BookResponseDTO> content = pageResult.getContent().stream().map(this::mapToDTO).toList();

    return PageResponse.<BookResponseDTO>builder()
        .content(content)
        .page(pageResult.getNumber())
        .size(pageResult.getSize())
        .totalElements(pageResult.getTotalElements())
        .totalPages(pageResult.getTotalPages())
        .build();
  }

  // 2. Lấy 1 cuốn sách theo ID
  @Transactional(readOnly = true)
  public Optional<BookResponseDTO> getBookById(Long id) {
    return bookRepository.findById(id).map(this::mapToDTO);
  }

  // 3. Tạo mới sách (kèm N bản sách vật lý, mặc định 1)
  @Transactional
  public BookResponseDTO createBook(BookRequestDTO request) {
    Book book = new Book();
    book.setTitle(request.getTitle());
    book.setAuthor(request.getAuthor());
    book.setCategory(request.getCategory());
    book.setPublishedYear(request.getPublishedYear());
    book.setPrice(request.getPrice());

    Book saved = bookRepository.save(book);
    int copies = request.getCopies() == null ? 1 : request.getCopies();
    for (int i = 0; i < copies; i++) {
      addCopy(saved);
    }
    return mapToDTO(saved);
  }

  // 4. Cập nhật thông tin sách (không đụng tới bản sách)
  @Transactional
  public Optional<BookResponseDTO> updateBook(Long id, BookRequestDTO request) {
    return bookRepository
        .findById(id)
        .map(
            book -> {
              book.setTitle(request.getTitle());
              book.setAuthor(request.getAuthor());
              book.setCategory(request.getCategory());
              book.setPublishedYear(request.getPublishedYear());
              book.setPrice(request.getPrice());
              return mapToDTO(bookRepository.save(book));
            });
  }

  // 5. Xóa sách. Không cho xóa khi còn bản đang được mượn.
  @Transactional
  public boolean deleteBook(Long id) {
    if (bookRepository.findWithLockById(id).isEmpty()) {
      return false;
    }
    if (allocations.existsByBookIdAndCopyIdIsNotNull(id))
      throw ApiException.conflict("Sách đã có lịch sử mượn; hãy giữ lại thông tin thay vì xóa");
    if (copyRepository.countByBookIdAndStatus(id, CopyStatus.BORROWED) > 0) {
      throw ApiException.conflict("Không thể xóa: vẫn còn bản sách đang được mượn");
    }
    copyRepository.deleteAll(copyRepository.findByBookIdOrderByIdAsc(id));
    bookRepository.deleteById(id);
    return true;
  }

  // 6. Tìm kiếm theo tên (cho hàm cũ)
  @Transactional(readOnly = true)
  public List<BookResponseDTO> searchByTitle(String title) {
    if (title == null || title.trim().isEmpty()) {
      return bookRepository.findAll().stream().map(this::mapToDTO).toList();
    }
    return bookRepository.findAll().stream()
        .filter(b -> b.getTitle().toLowerCase().contains(title.toLowerCase()))
        .map(this::mapToDTO)
        .toList();
  }

  // 7. Thống kê (endpoint /statistics cũ, giữ totalBooks + averagePrice, thêm các trường mới)
  @Transactional(readOnly = true)
  public Map<String, Object> getStatistics() {
    List<Book> books = bookRepository.findAll();
    Map<String, Object> stats = new LinkedHashMap<>();
    stats.put("totalBooks", books.size());
    stats.put(
        "averagePrice",
        books.stream()
            .mapToDouble(b -> b.getPrice() != null ? b.getPrice() : 0.0)
            .average()
            .orElse(0.0));
    stats.put("totalCopies", copyRepository.count());
    stats.put("availableCopies", copyRepository.countByStatus(CopyStatus.AVAILABLE));
    stats.put("borrowedCopies", copyRepository.countByStatus(CopyStatus.BORROWED));
    stats.put(
        "booksByCategory",
        books.stream()
            .collect(
                Collectors.groupingBy(
                    b -> b.getCategory() == null ? "" : b.getCategory(),
                    TreeMap::new,
                    Collectors.counting())));
    return stats;
  }

  // ===================== BẢN SÁCH VẬT LÝ =====================

  @Transactional(readOnly = true)
  public List<CopyResponseDTO> getCopies(Long bookId) {
    requireBook(bookId);
    return copyRepository.findByBookIdOrderByIdAsc(bookId).stream().map(this::mapCopy).toList();
  }

  @Transactional
  public CopyResponseDTO createCopy(Long bookId) {
    return mapCopy(addCopy(lockBook(bookId)));
  }

  @Transactional
  public CopyResponseDTO setCopyStatus(Long copyId, CopyStatus status) {
    BookCopy observed =
        copyRepository
            .findById(copyId)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản sách"));
    lockBook(observed.getBook().getId());
    BookCopy copy =
        copyRepository
            .findWithLockById(copyId)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản sách có ID: " + copyId));
    if (status == CopyStatus.BORROWED) {
      throw ApiException.conflict("Chỉ Borrowing Service mới được đặt trạng thái BORROWED");
    }
    if (copy.getStatus() == CopyStatus.BORROWED) {
      throw ApiException.conflict("Bản sách đang được mượn; hãy dùng thao tác trả sách");
    }
    copy.setStatus(status);
    return mapCopy(copy);
  }

  @Transactional
  public void deleteCopy(Long copyId) {
    BookCopy observed =
        copyRepository
            .findById(copyId)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản sách"));
    lockBook(observed.getBook().getId());
    BookCopy copy =
        copyRepository
            .findWithLockById(copyId)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản sách có ID: " + copyId));
    if (copy.getStatus() == CopyStatus.BORROWED) {
      throw ApiException.conflict("Bản sách đang được mượn");
    }
    if (allocations.existsByCopyId(copyId))
      throw ApiException.conflict("Bản sách đã có lịch sử mượn");
    copyRepository.delete(copy);
  }

  // ===================== API NỘI BỘ CHO BORROWING SERVICE =====================

  @Transactional
  public CheckoutResponseDTO checkout(Long bookId, String key) {
    key = com.example.book_service.dto.OperationKey.require(key);
    Book book = lockBook(bookId);
    var previous = allocations.findById(key);
    if (previous.isPresent()) {
      var a = previous.get();
      if (!a.getBookId().equals(bookId))
        throw ApiException.conflict("Mã yêu cầu đã dùng cho sách khác");
      if (a.isReleased()) throw ApiException.conflict("Lượt giữ sách này đã được giải phóng");
      return new CheckoutResponseDTO(
          a.getCopyId(), a.getBarcode(), bookId, a.getTitle(), book.getPrice());
    }
    BookCopy copy =
        copyRepository
            .findFirstByBookIdAndStatusOrderByIdAsc(bookId, CopyStatus.AVAILABLE)
            .orElseThrow(() -> ApiException.conflict("Không còn bản sách có thể mượn"));
    copy.setStatus(CopyStatus.BORROWED);
    copy.setActiveOperationId(key);
    var a = new com.example.book_service.model.BookAllocation();
    a.setOperationId(key);
    a.setBookId(bookId);
    a.setCopyId(copy.getId());
    a.setBarcode(copy.getBarcode());
    a.setTitle(book.getTitle());
    allocations.saveAndFlush(a);
    return new CheckoutResponseDTO(
        copy.getId(), copy.getBarcode(), bookId, book.getTitle(), book.getPrice());
  }

  /** A release tombstone fences a delayed checkout, including after a network timeout. */
  @Transactional
  public Map<String, Object> release(Long bookId, String key, boolean damaged) {
    key = com.example.book_service.dto.OperationKey.require(key);
    lockBook(bookId);
    var a = allocations.findById(key).orElse(null);
    if (a == null) {
      a = new com.example.book_service.model.BookAllocation();
      a.setOperationId(key);
      a.setBookId(bookId);
    }
    if (!a.getBookId().equals(bookId)) throw ApiException.conflict("Mã yêu cầu thuộc sách khác");
    if (!a.isReleased() && a.getCopyId() != null) {
      BookCopy c =
          copyRepository
              .findWithLockById(a.getCopyId())
              .orElseThrow(() -> ApiException.conflict("Thiếu bản sách đã giữ"));
      if (!key.equals(c.getActiveOperationId()))
        throw ApiException.conflict("Bản sách không còn thuộc lượt mượn này");
      c.setStatus(damaged ? CopyStatus.DAMAGED : CopyStatus.AVAILABLE);
      c.setActiveOperationId(null);
      a.setDamaged(damaged);
    }
    a.setReleased(true);
    allocations.saveAndFlush(a);
    return Map.of("operationId", key, "bookId", bookId, "released", true);
  }

  // ===================== TIỆN ÍCH =====================

  private Book lockBook(Long id) {
    return bookRepository
        .findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Không tìm thấy sách " + id));
  }

  private Book requireBook(Long id) {
    return bookRepository
        .findById(id)
        .orElseThrow(() -> ApiException.notFound("Không tìm thấy sách có ID: " + id));
  }

  private BookCopy addCopy(Book book) {
    long n = copyRepository.countByBookId(book.getId()) + 1;
    String code;
    do {
      code = "BK" + book.getId() + "-" + UUID.randomUUID().toString().substring(0, 20);
    } while (copyRepository.existsByBarcode(code));
    BookCopy copy = new BookCopy();
    copy.setBook(book);
    copy.setBarcode(code);
    return copyRepository.save(copy);
  }

  private CopyResponseDTO mapCopy(BookCopy c) {
    return new CopyResponseDTO(
        c.getId(), c.getBook().getId(), c.getBarcode(), c.getStatus().name());
  }

  // Hàm tiện ích chuyển đổi Entity -> DTO
  public BookResponseDTO mapToDTO(Book book) {
    BookResponseDTO dto = new BookResponseDTO();
    dto.setId(book.getId());
    dto.setTitle(book.getTitle());
    dto.setAuthor(book.getAuthor());
    dto.setCategory(book.getCategory());
    dto.setPublishedYear(book.getPublishedYear());
    dto.setPrice(book.getPrice());
    dto.setTotalCopies(copyRepository.countByBookId(book.getId()));
    dto.setAvailableCopies(
        copyRepository.countByBookIdAndStatus(book.getId(), CopyStatus.AVAILABLE));
    return dto;
  }
}
