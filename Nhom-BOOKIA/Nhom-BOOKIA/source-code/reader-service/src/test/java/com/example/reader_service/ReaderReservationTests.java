package com.example.reader_service;

import static org.assertj.core.api.Assertions.*;

import com.example.reader_service.dto.ReaderRequestDTO;
import com.example.reader_service.exception.ApiException;
import com.example.reader_service.service.ReaderService;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ReaderReservationTests {
  @Autowired ReaderService service;

  Long reader() {
    return service
        .create(
            new ReaderRequestDTO(
                null, "Reader Test", UUID.randomUUID() + "@test.example", null, null, 1, null))
        .id();
  }

  @Test
  void lastSlotSucceedsAndRetryDoesNotConsumeAnotherSlot() {
    Long id = reader();
    String key = UUID.randomUUID().toString();
    assertThat(service.reserveSlot(id, key).active()).isTrue();
    assertThat(service.reserveSlot(id, key).remainingSlots()).isZero();
    assertThat(service.get(id).currentBorrowed()).isEqualTo(1);
  }

  @Test
  void duplicateReleaseCannotDecreaseNewReservation() {
    Long id = reader();
    String a = UUID.randomUUID().toString(), b = UUID.randomUUID().toString();
    service.reserveSlot(id, a);
    service.releaseSlot(id, a);
    service.reserveSlot(id, b);
    service.releaseSlot(id, a);
    assertThat(service.get(id).currentBorrowed()).isEqualTo(1);
  }

  @Test
  void releaseBeforeReserveFencesDelayedRequest() {
    Long id = reader();
    String key = UUID.randomUUID().toString();
    service.releaseSlot(id, key);
    assertThatThrownBy(() -> service.reserveSlot(id, key)).isInstanceOf(ApiException.class);
    assertThat(service.get(id).currentBorrowed()).isZero();
  }

  @Test
  void suspendedCardCannotReserveSlot() {
    var r =
        service.create(
            new ReaderRequestDTO(
                null,
                "Suspended Reader",
                UUID.randomUUID() + "@test.example",
                null,
                null,
                1,
                com.example.reader_service.model.ReaderStatus.SUSPENDED));
    assertThat(r.status()).isEqualTo("SUSPENDED");
    assertThatThrownBy(() -> service.reserveSlot(r.id(), UUID.randomUUID().toString()))
        .isInstanceOf(ApiException.class);
    assertThat(service.get(r.id()).currentBorrowed()).isZero();
  }

  @Test
  void concurrentReservationsRespectLimit() throws Exception {
    Long id = reader();
    var pool = Executors.newFixedThreadPool(2);
    try {
      var ready = new CountDownLatch(1);
      Callable<Boolean> task =
          () -> {
            ready.await();
            try {
              service.reserveSlot(id, UUID.randomUUID().toString());
              return true;
            } catch (ApiException e) {
              return false;
            }
          };
      var a = pool.submit(task);
      var b = pool.submit(task);
      ready.countDown();
      assertThat((a.get() ? 1 : 0) + (b.get() ? 1 : 0)).isEqualTo(1);
      assertThat(service.get(id).currentBorrowed()).isEqualTo(1);
    } finally {
      pool.shutdownNow();
    }
  }
}
