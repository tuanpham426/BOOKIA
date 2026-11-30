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
class BorrowWorkflowTests {
  @Autowired BorrowService service;
  @MockitoBean RemoteServices remote;

  BorrowRequestDTO request(long rid, long bid) {
    var r = new BorrowRequestDTO();
    r.setReaderId(rid);
    r.setBookId(bid);
    r.setBorrowDays(14);
    return r;
  }

  void ready(String key, long rid, long bid) {
    when(remote.reserve(rid, key)).thenReturn(new RemoteServices.Slot(key, rid, "Reader", 0, true));
    when(remote.checkout(bid, key))
        .thenReturn(new RemoteServices.Allocation(bid * 100, "BC", bid, "Book"));
  }

  @Test
  void successfulBorrowReturnAndExtendAreIdempotent() {
    String key = UUID.randomUUID().toString();
    ready(key, 101, 201);
    var loan = service.createBorrowTransaction(request(101, 201), key);
    assertThat(service.createBorrowTransaction(request(101, 201), key).id()).isEqualTo(loan.id());
    verify(remote, times(1)).reserve(101L, key);
    String ext = UUID.randomUUID().toString();
    var extended = service.extendBorrow(loan.id(), 7, ext);
    assertThat(service.extendBorrow(loan.id(), 7, ext).dueDate()).isEqualTo(extended.dueDate());
    assertThat(service.returnBook(loan.id(), false).status()).isEqualTo("RETURNED");
    service.returnBook(loan.id(), false);
    verify(remote, times(1)).releaseReader(101L, key);
  }

  @Test
  void checkoutFailureCompensatesAndNeverCreatesConfirmedLoan() {
    String key = UUID.randomUUID().toString();
    ready(key, 102, 202);
    when(remote.checkout(202L, key)).thenThrow(new ApiException(409, "No copies", key));
    assertThatThrownBy(() -> service.createBorrowTransaction(request(102, 202), key))
        .isInstanceOf(ApiException.class);
    assertThat(service.operation(key).workflow()).isEqualTo("CANCELLED");
    assertThat(service.getTransactionsByReader(102L)).isEmpty();
    verify(remote).releaseReader(102L, key);
  }

  @Test
  void unknownTimeoutIsRecoveredWithSameOperation() {
    String key = UUID.randomUUID().toString();
    ready(key, 103, 203);
    when(remote.checkout(203L, key))
        .thenThrow(new ApiException(503, "Timeout", key))
        .thenReturn(new RemoteServices.Allocation(20300L, "BC", 203L, "Book"));
    assertThatThrownBy(() -> service.createBorrowTransaction(request(103, 203), key))
        .isInstanceOf(ApiException.class);
    assertThat(service.operation(key).workflow()).isEqualTo("CREATING");
    service.recover();
    assertThat(service.operation(key).workflow()).isEqualTo("ACTIVE");
    assertThat(service.getTransactionsByReader(103L)).hasSize(1);
  }

  @Test
  void failedReturnRemainsPendingUntilBothServicesConfirm() {
    String key = UUID.randomUUID().toString();
    ready(key, 104, 204);
    var loan = service.createBorrowTransaction(request(104, 204), key);
    doThrow(new ApiException(503, "Reader unavailable", key))
        .doNothing()
        .when(remote)
        .releaseReader(104L, key);
    assertThatThrownBy(() -> service.returnBook(loan.id(), false)).isInstanceOf(ApiException.class);
    assertThat(service.operation(key).workflow()).isEqualTo("RETURNING");
    assertThat(service.operation(key).returnDate()).isNull();
    service.recover();
    assertThat(service.operation(key).status()).isEqualTo("RETURNED");
  }

  @Test
  void payloadChangeWithSameKeyIsRejected() {
    String key = UUID.randomUUID().toString();
    ready(key, 105, 205);
    service.createBorrowTransaction(request(105, 205), key);
    assertThatThrownBy(() -> service.createBorrowTransaction(request(105, 206), key))
        .isInstanceOf(ApiException.class);
  }

  @Test
  void missingResourcePreserves404AfterCompensation() {
    String key = UUID.randomUUID().toString();
    ready(key, 107, 207);
    when(remote.checkout(207L, key)).thenThrow(new ApiException(404, "Book not found", key));
    assertThatThrownBy(() -> service.createBorrowTransaction(request(107, 207), key))
        .isInstanceOfSatisfying(
            ApiException.class, e -> assertThat(e.getStatus().value()).isEqualTo(404));
    assertThat(service.operation(key).workflow()).isEqualTo("CANCELLED");
    verify(remote).releaseReader(107L, key);
  }

  @Test
  void failedCompensationIsPersistedAndRetried() {
    String key = UUID.randomUUID().toString();
    ready(key, 106, 206);
    when(remote.checkout(206L, key)).thenThrow(new ApiException(409, "No copies", key));
    doThrow(new ApiException(503, "Reader unavailable", key))
        .doNothing()
        .when(remote)
        .releaseReader(106L, key);
    assertThatThrownBy(() -> service.createBorrowTransaction(request(106, 206), key))
        .isInstanceOf(ApiException.class);
    assertThat(service.operation(key).workflow()).isEqualTo("CANCELLING");
    service.recover();
    assertThat(service.operation(key).workflow()).isEqualTo("CANCELLED");
  }
}
