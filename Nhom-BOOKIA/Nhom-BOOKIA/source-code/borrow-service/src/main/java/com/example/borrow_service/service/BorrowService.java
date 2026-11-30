package com.example.borrow_service.service;

import com.example.borrow_service.dto.*;
import com.example.borrow_service.exception.ApiException;
import com.example.borrow_service.model.*;
import com.example.borrow_service.model.BorrowTransaction.Workflow;
import com.example.borrow_service.repository.*;
import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * One coordinator process per Borrow database. Every remote side effect is idempotent and
 * journaled.
 */
@Service
public class BorrowService {
  private final BorrowRepository repo;
  private final BorrowExtensionRepository extensions;
  private final RemoteServices remote;
  private final PaymentService payments;
  private final TransactionTemplate tx;

  public BorrowService(
      BorrowRepository repo,
      BorrowExtensionRepository extensions,
      RemoteServices remote,
      PaymentService payments,
      PlatformTransactionManager manager) {
    this.repo = repo;
    this.extensions = extensions;
    this.remote = remote;
    this.payments = payments;
    this.tx = new TransactionTemplate(manager);
  }

  public synchronized BorrowResponseDTO createBorrowTransaction(BorrowRequestDTO req, String key) {
    key = OperationKey.require(key);
    if (extensions.existsById(key))
      throw new ApiException(409, "Mã yêu cầu đã được dùng để gia hạn", key);
    var t = repo.findByOperationId(key).orElse(null);
    if (t != null
        && (!t.getReaderId().equals(req.getReaderId())
            || !t.getBookId().equals(req.getBookId())
            || !t.getRequestedDays().equals(req.getBorrowDays())))
      throw new ApiException(409, "Mã yêu cầu đã được dùng với dữ liệu khác", key);
    if (t == null) {
      t = new BorrowTransaction();
      t.setOperationId(key);
      t.setReaderId(req.getReaderId());
      t.setBookId(req.getBookId());
      t.setBorrowDays(req.getBorrowDays());
      t.setRequestedDays(req.getBorrowDays());
      t.setWorkflow(Workflow.CREATING);
      // Commit intent before the first remote request. A JVM crash cannot lose the operation id.
      t = repo.saveAndFlush(t);
    }
    t = advance(t);
    if (t.getWorkflow() == Workflow.CANCELLED)
      throw new ApiException(
          t.getFailureStatus() == null ? 409 : t.getFailureStatus(),
          t.getLastError() == null ? "Yêu cầu đã hủy" : t.getLastError(),
          key);
    if (t.getWorkflow() != Workflow.ACTIVE
        && t.getWorkflow() != Workflow.RETURNED
        && t.getWorkflow() != Workflow.RETURNING)
      throw new ApiException(
          503, "Phiếu đang chờ đồng bộ. Kiểm tra theo mã yêu cầu; giữ nguyên mã khi thử lại", key);
    return map(t);
  }

  private BorrowTransaction advance(BorrowTransaction t) {
    if (t.getWorkflow() == Workflow.CREATING) {
      try {
        var slot = remote.reserve(t.getReaderId(), t.getOperationId());
        t.setReaderName(slot.readerName());
        t = repo.saveAndFlush(t);
        var copy = remote.checkout(t.getBookId(), t.getOperationId());
        t.setBookTitle(copy.title());
        t.setCopyId(copy.copyId());
        t.setBorrowDate(LocalDate.now());
        t.setDueDate(t.getBorrowDate().plusDays(t.getRequestedDays()));
        t.setWorkflow(Workflow.ACTIVE);
        t.setConfirmed(true);
        t.setLastError(null);
        t = repo.saveAndFlush(t);
        payments.createForActivatedLoan(t, copy.price()); // lập phí mượn, không làm hỏng nghiệp vụ
        return t;
      } catch (ApiException e) {
        t.setLastError(shortMessage(e.getMessage()));
        if (e.getStatus().value() == 400
            || e.getStatus().value() == 404
            || e.getStatus().value() == 409) {
          t.setWorkflow(Workflow.CANCELLING);
          t.setFailureStatus(e.getStatus().value());
          t.setFailureMessage(shortMessage(e.getMessage()));
        }
        t = repo.saveAndFlush(t);
      }
    }
    if (t.getWorkflow() == Workflow.CANCELLING) {
      boolean bookDone = false, readerDone = false;
      String error = t.getLastError();
      try {
        remote.releaseBook(t.getBookId(), t.getOperationId(), false);
        bookDone = true;
      } catch (ApiException e) {
        if (e.getStatus().value() == 404) bookDone = true;
        else error = e.getMessage();
      }
      try {
        remote.releaseReader(t.getReaderId(), t.getOperationId());
        readerDone = true;
      } catch (ApiException e) {
        if (e.getStatus().value() == 404) readerDone = true;
        else error = e.getMessage();
      }
      if (bookDone && readerDone) {
        t.setWorkflow(Workflow.CANCELLED);
        error = t.getFailureMessage();
      }
      t.setLastError(shortMessage(error));
      return repo.saveAndFlush(t);
    }
    if (t.getWorkflow() == Workflow.RETURNING) {
      try {
        remote.releaseBook(t.getBookId(), t.getOperationId(), t.isDamaged());
        remote.releaseReader(t.getReaderId(), t.getOperationId());
        t.setReturnDate(LocalDate.now());
        t.setWorkflow(Workflow.RETURNED);
        t.setLastError(null);
      } catch (ApiException e) {
        t.setLastError(shortMessage(e.getMessage()));
      }
      return repo.saveAndFlush(t);
    }
    return t;
  }

  public synchronized BorrowResponseDTO returnBook(Long id, boolean damaged) {
    var t = require(id);
    if (t.getWorkflow() == Workflow.RETURNED || t.getWorkflow() == Workflow.RETURNING) {
      if (t.isDamaged() != damaged)
        throw new ApiException(
            409, "Tình trạng trả sách khác với yêu cầu đã ghi nhận", t.getOperationId());
    } else {
      if (t.getWorkflow() != Workflow.ACTIVE)
        throw new ApiException(409, "Phiếu chưa được xác nhận cho mượn", t.getOperationId());
      t.setWorkflow(Workflow.RETURNING);
      t.setDamaged(damaged);
      t = repo.saveAndFlush(t);
    }
    t = advance(t);
    if (t.getWorkflow() != Workflow.RETURNED)
      throw new ApiException(
          503, "Đang đồng bộ trả sách; chưa hoàn tất ở các service", t.getOperationId());
    return map(t);
  }

  public synchronized BorrowResponseDTO extendBorrow(Long id, int days, String key) {
    key = OperationKey.require(key);
    if (days < 1 || days > 14) throw new IllegalArgumentException("Số ngày gia hạn từ 1 đến 14");
    String operation = key;
    return tx.execute(
        unused -> {
          var t = require(id);
          var previous = extensions.findById(operation);
          if (previous.isPresent()) {
            var e = previous.get();
            if (!e.getLoanId().equals(id) || e.getDays() != days)
              throw new ApiException(409, "Mã gia hạn đã dùng với dữ liệu khác", operation);
            return map(t);
          }
          if (repo.findByOperationId(operation).isPresent())
            throw new ApiException(409, "Mã yêu cầu đã dùng để tạo phiếu", operation);
          if (t.getWorkflow() != Workflow.ACTIVE || t.getDueDate().isBefore(LocalDate.now()))
            throw new ApiException(409, "Chỉ gia hạn phiếu đang mượn và chưa quá hạn", operation);
          t.setDueDate(t.getDueDate().plusDays(days));
          t.setBorrowDays(t.getBorrowDays() + days);
          t.setExtended(true);
          var e = new BorrowExtension();
          e.setOperationId(operation);
          e.setLoanId(id);
          e.setDays(days);
          e.setDueDate(t.getDueDate());
          extensions.saveAndFlush(e);
          repo.saveAndFlush(t);
          return map(t);
        });
  }

  public synchronized void recover() {
    var list =
        repo.findByWorkflowInOrderByIdAsc(
            List.of(Workflow.CREATING, Workflow.CANCELLING, Workflow.RETURNING));
    for (var t : list) {
      try {
        advance(t);
      } catch (Exception e) {
        org.slf4j.LoggerFactory.getLogger(getClass())
            .error("Recovery failed for operation {}", t.getOperationId(), e);
      }
    }
  }

  public synchronized List<BorrowResponseDTO> getAllTransactions() {
    return repo.findAll(org.springframework.data.domain.Sort.by("id").descending()).stream()
        .filter(BorrowTransaction::isConfirmed)
        .map(this::map)
        .toList();
  }

  public synchronized List<BorrowResponseDTO> getTransactionsByReader(Long id) {
    return repo.findByReaderIdOrderByIdDesc(id).stream()
        .filter(BorrowTransaction::isConfirmed)
        .map(this::map)
        .toList();
  }

  public synchronized BorrowResponseDTO getTransactionById(Long id) {
    return map(require(id));
  }

  public synchronized BorrowResponseDTO operation(String key) {
    return map(
        repo.findByOperationId(OperationKey.require(key))
            .orElseThrow(() -> new ApiException(404, "Không tìm thấy mã yêu cầu")));
  }

  public synchronized Long readerId(Long id) {
    return require(id).getReaderId();
  }

  private BorrowTransaction require(Long id) {
    return repo.findById(id)
        .orElseThrow(() -> new ApiException(404, "Không tìm thấy phiếu mượn " + id));
  }

  private String shortMessage(String text) {
    return text == null ? null : text.substring(0, Math.min(text.length(), 1000));
  }

  private BorrowResponseDTO map(BorrowTransaction t) {
    String status;
    if (t.getWorkflow() == Workflow.CANCELLED) status = "CANCELLED";
    else if (!t.isConfirmed()) status = "PENDING";
    else if (t.getWorkflow() == Workflow.RETURNED) status = "RETURNED";
    else if (t.getDueDate() != null && t.getDueDate().isBefore(LocalDate.now())) status = "OVERDUE";
    else status = t.isExtended() ? "EXTENDED" : "BORROWED";
    var events = new ArrayList<Map<String, String>>();
    if (t.getBorrowDate() != null)
      events.add(Map.of("date", t.getBorrowDate().toString(), "label", "Đã xác nhận mượn sách"));
    if (t.isExtended())
      events.add(Map.of("date", t.getDueDate().toString(), "label", "Hạn trả sau gia hạn"));
    if (t.getReturnDate() != null)
      events.add(Map.of("date", t.getReturnDate().toString(), "label", "Đã đồng bộ trả sách"));
    return new BorrowResponseDTO(
        t.getId(),
        t.getOperationId(),
        t.getReaderId(),
        t.getReaderName(),
        t.getBookId(),
        t.getBookTitle(),
        t.getCopyId(),
        t.getBorrowDate(),
        t.getDueDate(),
        t.getReturnDate(),
        t.getBorrowDays(),
        status,
        t.getWorkflow().name(),
        t.getLastError(),
        events);
  }
}
