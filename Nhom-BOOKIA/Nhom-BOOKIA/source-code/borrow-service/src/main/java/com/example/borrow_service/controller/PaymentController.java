package com.example.borrow_service.controller;

import com.example.borrow_service.config.BorrowAccess;
import com.example.borrow_service.dto.PaymentConfigDTO;
import com.example.borrow_service.dto.PaymentDTO;
import com.example.borrow_service.service.BorrowService;
import com.example.borrow_service.service.PaymentService;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api", "/api/v1"})
public class PaymentController {
  private final PaymentService payments;
  private final BorrowService borrows;
  private final BorrowAccess access;
  private final PaymentConfigDTO config;

  public PaymentController(
      PaymentService payments,
      BorrowService borrows,
      BorrowAccess access,
      @Value("${app.payment.bank-bin:}") String bankBin,
      @Value("${app.payment.account-no:}") String accountNo,
      @Value("${app.payment.account-name:}") String accountName) {
    this.payments = payments;
    this.borrows = borrows;
    this.access = access;
    this.config =
        new PaymentConfigDTO(
            bankBin, accountNo, accountName, !bankBin.isBlank() && !accountNo.isBlank());
  }

  /** Tài khoản nhận tiền để mọi thiết bị dựng cùng một mã QR. Cần đăng nhập như các API khác. */
  @GetMapping("/payment-config")
  public PaymentConfigDTO config() {
    return config;
  }

  @GetMapping("/payments")
  public List<PaymentDTO> all(@RequestParam(required = false) String status) {
    access.staff();
    return payments.list(status);
  }

  @PostMapping("/payments/backfill")
  public Map<String, Integer> backfill() {
    access.staff();
    return payments.backfill();
  }

  @GetMapping("/borrows/reader/{readerId}/payments")
  public List<PaymentDTO> byReader(@PathVariable Long readerId) {
    access.reader(readerId);
    return payments.forReader(readerId);
  }

  @GetMapping("/borrows/{id}/payment")
  public PaymentDTO one(@PathVariable Long id) {
    access.reader(borrows.readerId(id));
    return payments.forLoan(id);
  }

  @PostMapping("/borrows/{id}/payment/notify")
  public PaymentDTO notifyPaid(@PathVariable Long id) {
    access.reader(borrows.readerId(id));
    return payments.notifyPaid(id);
  }

  @PostMapping("/borrows/{id}/payment/confirm")
  public PaymentDTO confirm(@PathVariable Long id) {
    access.staff();
    return payments.confirm(id, access.actor());
  }
}
