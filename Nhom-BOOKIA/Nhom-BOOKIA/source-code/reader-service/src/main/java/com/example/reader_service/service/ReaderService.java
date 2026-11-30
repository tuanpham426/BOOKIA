package com.example.reader_service.service;

import com.example.reader_service.dto.*;
import com.example.reader_service.exception.ApiException;
import com.example.reader_service.model.Reader;
import com.example.reader_service.model.ReaderStatus;
import com.example.reader_service.repository.ReaderRepository;
import java.time.LocalDate;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReaderService {
  private static final Set<String> SORT_FIELDS =
      Set.of("id", "fullName", "email", "cardNumber", "cardExpiryDate");
  private final ReaderRepository repo;
  private final com.example.reader_service.repository.ReaderReservationRepository reservations;

  public ReaderService(
      ReaderRepository repo,
      com.example.reader_service.repository.ReaderReservationRepository reservations) {
    this.repo = repo;
    this.reservations = reservations;
  }

  @Transactional(readOnly = true)
  public PageResponse<ReaderResponseDTO> search(
      String q, ReaderStatus status, String sort, int page, int size) {
    if (page < 0) throw ApiException.badRequest("page phải >= 0");
    if (size < 1 || size > 100) throw ApiException.badRequest("size phải từ 1 đến 100");
    String[] p = (sort == null || sort.isBlank() ? "id,asc" : sort).split(",");
    if (!SORT_FIELDS.contains(p[0].trim()))
      throw ApiException.badRequest("Không thể sắp xếp theo '" + p[0] + "'");
    if (p.length > 2
        || (p.length > 1 && !java.util.Set.of("asc", "desc").contains(p[1].trim().toLowerCase())))
      throw ApiException.badRequest("Hướng sắp xếp phải là asc hoặc desc");
    Sort s =
        Sort.by(
            p.length > 1 && p[1].trim().equalsIgnoreCase("desc")
                ? Sort.Direction.DESC
                : Sort.Direction.ASC,
            p[0].trim());
    return PageResponse.of(
        repo.search(q == null ? "" : q.trim(), status, PageRequest.of(page, size, s))
            .map(this::toResponse));
  }

  @Transactional(readOnly = true)
  public ReaderResponseDTO get(Long id) {
    return toResponse(find(id));
  }

  @Transactional(readOnly = true)
  public ReaderResponseDTO getByUser(String userId) {
    return toResponse(
        repo.findByUserId(userId)
            .orElseThrow(() -> ApiException.notFound("Tài khoản này chưa có hồ sơ độc giả")));
  }

  @Transactional
  public ReaderResponseDTO create(ReaderRequestDTO r) {
    if (repo.existsByEmail(r.email().trim().toLowerCase(java.util.Locale.ROOT)))
      throw ApiException.conflict("Email đã được đăng ký");
    if (r.userId() != null && !r.userId().isBlank() && repo.existsByUserId(r.userId().trim()))
      throw ApiException.conflict("Tài khoản này đã có hồ sơ độc giả");
    Reader x = new Reader();
    apply(x, r);
    x.setCardIssuedDate(LocalDate.now());
    x.setCardExpiryDate(LocalDate.now().plusYears(1));
    x.setStatus(r.status() == null ? ReaderStatus.ACTIVE : r.status());
    x = repo.save(x);
    x.setCardNumber(String.format("LIB%d-%06d", x.getCardIssuedDate().getYear(), x.getId()));
    return toResponse(x);
  }

  @Transactional
  public ReaderResponseDTO update(Long id, ReaderRequestDTO r) {
    Reader x = locked(id);
    if (repo.existsByEmailAndIdNot(r.email().trim().toLowerCase(java.util.Locale.ROOT), id))
      throw ApiException.conflict("Email đã được đăng ký");
    if (r.userId() != null
        && !r.userId().isBlank()
        && repo.existsByUserIdAndIdNot(r.userId().trim(), id))
      throw ApiException.conflict("Tài khoản đã liên kết độc giả khác");
    apply(x, r);
    if (r.status() != null) x.setStatus(r.status());
    if (x.getCurrentBorrowed() > x.getMaxBorrowLimit() && r.maxBorrowLimit() != null)
      throw ApiException.conflict(
          "Hạn mức mới nhỏ hơn số sách đang mượn (" + x.getCurrentBorrowed() + ")");
    return toResponse(x);
  }

  @Transactional
  public ReaderResponseDTO renew(Long id) {
    Reader x = locked(id);
    LocalDate base =
        x.getCardExpiryDate().isAfter(LocalDate.now()) ? x.getCardExpiryDate() : LocalDate.now();
    x.setCardExpiryDate(base.plusYears(1));
    return toResponse(x);
  }

  @Transactional
  public void delete(Long id) {
    Reader x = locked(id);
    if (x.getCurrentBorrowed() > 0)
      throw ApiException.conflict(
          "Không thể xóa: độc giả đang mượn " + x.getCurrentBorrowed() + " cuốn");
    if (reservations.existsByReaderIdAndReservedTrue(id))
      throw ApiException.conflict("Độc giả có lịch sử mượn; hãy chuyển sang SUSPENDED");
    repo.delete(x);
  }

  // ---------- API nội bộ cho Borrowing Service ----------
  @Transactional(readOnly = true)
  public EligibilityDTO eligibility(Long id) {
    return check(find(id));
  }

  @Transactional
  public ReservationDTO reserveSlot(Long id, String key) {
    key = OperationKey.require(key);
    Reader x = locked(id);
    var previous = reservations.findById(key);
    if (previous.isPresent()) {
      var p = previous.get();
      if (!p.getReaderId().equals(id)) throw ApiException.conflict("Mã yêu cầu thuộc độc giả khác");
      if (p.isReleased()) throw ApiException.conflict("Suất mượn này đã giải phóng");
      return new ReservationDTO(
          key,
          id,
          x.getFullName(),
          Math.max(0, x.getMaxBorrowLimit() - x.getCurrentBorrowed()),
          true);
    }
    EligibilityDTO e = check(x);
    if (!e.eligible()) throw ApiException.conflict(e.reason());
    x.setCurrentBorrowed(x.getCurrentBorrowed() + 1);
    var p = new com.example.reader_service.model.ReaderReservation();
    p.setOperationId(key);
    p.setReaderId(id);
    p.setReserved(true);
    reservations.saveAndFlush(p);
    return new ReservationDTO(
        key,
        id,
        x.getFullName(),
        Math.max(0, x.getMaxBorrowLimit() - x.getCurrentBorrowed()),
        true);
  }

  @Transactional
  public ReservationDTO releaseSlot(Long id, String key) {
    key = OperationKey.require(key);
    Reader x = locked(id);
    var p = reservations.findById(key).orElse(null);
    if (p == null) {
      p = new com.example.reader_service.model.ReaderReservation();
      p.setOperationId(key);
      p.setReaderId(id);
    }
    if (!p.getReaderId().equals(id)) throw ApiException.conflict("Mã yêu cầu thuộc độc giả khác");
    if (p.isReserved() && !p.isReleased()) {
      if (x.getCurrentBorrowed() < 1)
        throw ApiException.conflict("Hạn mức không khớp dữ liệu giữ suất; cần kiểm tra");
      x.setCurrentBorrowed(x.getCurrentBorrowed() - 1);
    }
    p.setReleased(true);
    reservations.saveAndFlush(p);
    return new ReservationDTO(
        key,
        id,
        x.getFullName(),
        Math.max(0, x.getMaxBorrowLimit() - x.getCurrentBorrowed()),
        false);
  }

  // ---------- Helper ----------
  private EligibilityDTO check(Reader x) {
    int remaining = Math.max(0, x.getMaxBorrowLimit() - x.getCurrentBorrowed());
    if (x.getStatus() != ReaderStatus.ACTIVE)
      return new EligibilityDTO(x.getId(), false, "Thẻ độc giả đang bị tạm khóa", remaining);
    if (x.getCardExpiryDate().isBefore(LocalDate.now()))
      return new EligibilityDTO(x.getId(), false, "Thẻ độc giả đã hết hạn", remaining);
    if (remaining == 0)
      return new EligibilityDTO(
          x.getId(), false, "Đã đạt hạn mức mượn tối đa (" + x.getMaxBorrowLimit() + " cuốn)", 0);
    return new EligibilityDTO(x.getId(), true, "OK", remaining);
  }

  private Reader locked(Long id) {
    return repo.findWithLockById(id)
        .orElseThrow(() -> ApiException.notFound("Không tìm thấy độc giả " + id));
  }

  private Reader find(Long id) {
    return repo.findById(id)
        .orElseThrow(() -> ApiException.notFound("Không tìm thấy độc giả " + id));
  }

  private void apply(Reader x, ReaderRequestDTO r) {
    x.setUserId(r.userId() == null || r.userId().isBlank() ? null : r.userId().trim());
    x.setFullName(r.fullName().trim());
    x.setEmail(
        r.email().trim().toLowerCase(java.util.Locale.ROOT).toLowerCase(java.util.Locale.ROOT));
    x.setPhone(r.phone());
    x.setAddress(r.address());
    if (r.maxBorrowLimit() != null) x.setMaxBorrowLimit(r.maxBorrowLimit());
  }

  private ReaderResponseDTO toResponse(Reader x) {
    return new ReaderResponseDTO(
        x.getId(),
        x.getUserId(),
        x.getFullName(),
        x.getEmail(),
        x.getPhone(),
        x.getAddress(),
        x.getCardNumber(),
        x.getStatus().name(),
        x.getCardIssuedDate(),
        x.getCardExpiryDate(),
        x.getCardExpiryDate().isBefore(LocalDate.now()),
        x.getMaxBorrowLimit(),
        x.getCurrentBorrowed(),
        Math.max(0, x.getMaxBorrowLimit() - x.getCurrentBorrowed()));
  }
}
