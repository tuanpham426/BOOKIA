package com.example.borrow_service.service;

import com.example.borrow_service.dto.PaymentDTO;
import com.example.borrow_service.exception.ApiException;
import com.example.borrow_service.model.BorrowPayment;
import com.example.borrow_service.model.BorrowPayment.Status;
import com.example.borrow_service.model.BorrowTransaction;
import com.example.borrow_service.model.BorrowTransaction.Workflow;
import com.example.borrow_service.repository.BorrowPaymentRepository;
import com.example.borrow_service.repository.BorrowRepository;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;

/**
 * Phí mượn sách. Khoản phí được lập khi phiếu ACTIVE (số tiền do server tính từ giá sách). Trạng
 * thái chỉ đi một chiều UNPAID → PENDING → PAID và PAID không bao giờ bị hạ xuống. Hệ thống chưa tự
 * đối soát ngân hàng: PAID do thủ thư xác nhận.
 */
@Service
public class PaymentService {
  private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
  private static final Set<Workflow> BILLABLE =
      EnumSet.of(Workflow.ACTIVE, Workflow.RETURNING, Workflow.RETURNED);

  private final BorrowPaymentRepository payments;
  private final BorrowRepository loans;
  private final RemoteServices remote;

  public PaymentService(
      BorrowPaymentRepository payments, BorrowRepository loans, RemoteServices remote) {
    this.payments = payments;
    this.loans = loans;
    this.remote = remote;
  }

  /**
   * Gọi ngay sau khi phiếu ACTIVE. Lỗi ở đây không được làm hỏng nghiệp vụ mượn sách: khoản phí
   * sẽ được lập lại khi có người truy cập (forLoan) hoặc khi chạy backfill.
   */
  public void createForActivatedLoan(BorrowTransaction loan, Double price) {
    if (price == null) return; // Book cũ chưa trả giá: lập sau bằng cách tra Book
    try {
      ensure(loan, price);
    } catch (RuntimeException e) {
      log.warn("Chưa lập được phí cho phiếu {}: {}", loan.getId(), e.getClass().getSimpleName());
    }
  }

  private BorrowPayment ensure(BorrowTransaction loan, double price) {
    var existing = payments.findByLoanId(loan.getId());
    if (existing.isPresent()) return existing.get();
    var p = new BorrowPayment();
    p.setLoanId(loan.getId());
    p.setAmount(FeeCalculator.borrowFee(price, loan.getBorrowDays()));
    p.setStatus(Status.UNPAID);
    p.setReference(FeeCalculator.reference(loan.getId()));
    p.setCreatedAt(LocalDateTime.now());
    try {
      return payments.saveAndFlush(p);
    } catch (DataIntegrityViolationException e) { // hai luồng cùng lập phí: lấy bản đã có
      return payments.findByLoanId(loan.getId()).orElseThrow(() -> e);
    }
  }

  private BorrowTransaction loan(Long id) {
    return loans
        .findById(id)
        .orElseThrow(() -> new ApiException(404, "Không tìm thấy phiếu mượn " + id));
  }

  /** Lấy khoản phí của phiếu; nếu phiếu đã cho mượn mà chưa có phí thì lập bằng giá sách từ Book. */
  private BorrowPayment existingOrCreate(Long loanId) {
    var loan = loan(loanId);
    var existing = payments.findByLoanId(loanId);
    if (existing.isPresent()) return existing.get();
    if (!BILLABLE.contains(loan.getWorkflow()))
      throw new ApiException(409, "Phiếu chưa được xác nhận cho mượn nên chưa có phí");
    return ensure(loan, remote.bookPrice(loan.getBookId()));
  }

  private BorrowPayment save(BorrowPayment p) {
    try {
      return payments.saveAndFlush(p);
    } catch (OptimisticLockingFailureException e) {
      throw new ApiException(409, "Khoản phí vừa được cập nhật, hãy tải lại và thử lại");
    }
  }

  public synchronized PaymentDTO forLoan(Long loanId) {
    return map(existingOrCreate(loanId));
  }

  /** Độc giả báo đã chuyển khoản. Gọi lặp an toàn; không hạ PAID xuống PENDING. */
  public synchronized PaymentDTO notifyPaid(Long loanId) {
    var p = existingOrCreate(loanId);
    if (p.getStatus() == Status.UNPAID) {
      p.setStatus(Status.PENDING);
      p = save(p);
    }
    return map(p);
  }

  /** Thủ thư xác nhận đã nhận tiền. Gọi lặp giữ nguyên người xác nhận đầu tiên. */
  public synchronized PaymentDTO confirm(Long loanId, String actor) {
    var p = existingOrCreate(loanId);
    if (p.getStatus() != Status.PAID) {
      p.setStatus(Status.PAID);
      p.setPaidAt(LocalDateTime.now());
      p.setConfirmedBy(actor == null ? null : actor.substring(0, Math.min(actor.length(), 100)));
      p = save(p);
    }
    return map(p);
  }

  public synchronized List<PaymentDTO> list(String status) {
    var rows =
        status == null || status.isBlank()
            ? payments.findAllByOrderByIdDesc()
            : payments.findByStatusOrderByIdDesc(Status.valueOf(status.trim().toUpperCase()));
    return rows.stream().map(this::map).toList();
  }

  public synchronized List<PaymentDTO> forReader(Long readerId) {
    var ids = loans.findByReaderIdOrderByIdDesc(readerId).stream().map(BorrowTransaction::getId).toList();
    if (ids.isEmpty()) return List.of();
    return payments.findByLoanIdInOrderByLoanIdDesc(ids).stream().map(this::map).toList();
  }

  /** Lập phí cho các phiếu đã cho mượn nhưng chưa có khoản phí (phiếu tạo trước khi có tính năng). */
  public synchronized Map<String, Integer> backfill() {
    int created = 0, skipped = 0;
    var have = payments.findAll().stream().map(BorrowPayment::getLoanId).collect(Collectors.toSet());
    for (var loan : loans.findAll()) {
      if (!BILLABLE.contains(loan.getWorkflow()) || have.contains(loan.getId())) continue;
      try {
        ensure(loan, remote.bookPrice(loan.getBookId()));
        created++;
      } catch (ApiException e) {
        skipped++; // Book không trả được giá: bỏ qua, lần sau thử lại
      }
    }
    return Map.of("created", created, "skipped", skipped);
  }

  private static Instant instant(LocalDateTime t) {
    return t == null ? null : t.atZone(ZoneId.systemDefault()).toInstant();
  }

  private PaymentDTO map(BorrowPayment p) {
    return new PaymentDTO(
        p.getLoanId(),
        p.getAmount(),
        p.getStatus().name(),
        p.getReference(),
        instant(p.getCreatedAt()),
        instant(p.getPaidAt()),
        p.getConfirmedBy());
  }
}
