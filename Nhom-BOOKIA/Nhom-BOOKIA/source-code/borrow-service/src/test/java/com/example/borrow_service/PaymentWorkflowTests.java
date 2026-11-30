package com.example.borrow_service;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.example.borrow_service.dto.BorrowRequestDTO;
import com.example.borrow_service.exception.ApiException;
import com.example.borrow_service.service.*;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
class PaymentWorkflowTests {
  @Autowired BorrowService borrows;
  @Autowired PaymentService payments;
  @MockitoBean RemoteServices remote;

  /** Tạo một phiếu ACTIVE; price = null mô phỏng Book cũ chưa trả giá. */
  long loan(long readerId, long bookId, int days, Double price) {
    String key = UUID.randomUUID().toString();
    when(remote.reserve(readerId, key))
        .thenReturn(new RemoteServices.Slot(key, readerId, "Reader", 0, true));
    when(remote.checkout(bookId, key))
        .thenReturn(new RemoteServices.Allocation(bookId * 100, "BC", bookId, "Book", price));
    var request = new BorrowRequestDTO();
    request.setReaderId(readerId);
    request.setBookId(bookId);
    request.setBorrowDays(days);
    return borrows.createBorrowTransaction(request, key).id();
  }

  @Test
  void feeIsCreatedAtActivationFromBookPriceWithoutExtraLookup() {
    long id = loan(301, 401, 14, 189000.0);
    var p = payments.forLoan(id);
    assertThat(p.amount()).isEqualTo(12000);
    assertThat(p.status()).isEqualTo("UNPAID");
    assertThat(p.reference()).isEqualTo(String.format("BOOKIA PM%05d", id));
    verify(remote, never()).bookPrice(anyLong());
  }

  @Test
  void notifyThenConfirmFollowsOneWayStatusAndIsIdempotent() {
    long id = loan(302, 402, 7, 100000.0);
    assertThat(payments.notifyPaid(id).status()).isEqualTo("PENDING");
    assertThat(payments.notifyPaid(id).status()).isEqualTo("PENDING");
    var paid = payments.confirm(id, "librarian-1");
    assertThat(paid.status()).isEqualTo("PAID");
    assertThat(paid.paidAt()).isNotNull();
    assertThat(paid.confirmedBy()).isEqualTo("librarian-1");
    assertThat(payments.notifyPaid(id).status()).isEqualTo("PAID"); // không hạ xuống PENDING
    assertThat(payments.confirm(id, "other").confirmedBy()).isEqualTo("librarian-1");
  }

  @Test
  void missingPriceIsLookedUpFromBookOnFirstAccess() {
    when(remote.bookPrice(403L)).thenReturn(200000.0);
    long id = loan(303, 403, 14, null);
    assertThat(payments.forLoan(id).amount()).isEqualTo(12000); // 6.000 x 2 tuần
    verify(remote, times(1)).bookPrice(403L);
    assertThat(payments.forLoan(id).amount()).isEqualTo(12000);
    verify(remote, times(1)).bookPrice(403L); // đã lưu, không tra lại
  }

  @Test
  void unknownLoanIsNotFound() {
    assertThatThrownBy(() -> payments.forLoan(987654L))
        .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus().value()).isEqualTo(404));
  }

  @Test
  void listAndReaderQueriesReturnOnlyMatchingPayments() {
    long id = loan(304, 404, 7, 90000.0);
    assertThat(payments.forReader(304L)).extracting("loanId").containsExactly(id);
    assertThat(payments.forReader(999304L)).isEmpty();
    assertThat(payments.list("UNPAID")).extracting("loanId").contains(id);
    payments.confirm(id, "x");
    assertThat(payments.list("unpaid")).extracting("loanId").doesNotContain(id);
    assertThat(payments.list("PAID")).extracting("loanId").contains(id);
  }

  @Test
  void backfillCreatesFeesForActiveLoansThatHaveNone() {
    when(remote.bookPrice(405L)).thenReturn(150000.0);
    long id = loan(305, 405, 14, null);
    var result = payments.backfill();
    assertThat(result.get("created")).isGreaterThanOrEqualTo(1);
    assertThat(payments.forLoan(id).amount()).isEqualTo(9000); // 4.500 x 2 tuần
  }
}
