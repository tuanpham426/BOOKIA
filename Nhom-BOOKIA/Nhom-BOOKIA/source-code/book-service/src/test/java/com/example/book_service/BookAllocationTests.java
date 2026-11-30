package com.example.book_service;

import static org.assertj.core.api.Assertions.*;

import com.example.book_service.dto.BookRequestDTO;
import com.example.book_service.exception.ApiException;
import com.example.book_service.service.BookService;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class BookAllocationTests {
  @Autowired BookService service;

  Long book(int copies) {
    var r = new BookRequestDTO();
    r.setTitle("Book " + UUID.randomUUID());
    r.setAuthor("Author");
    r.setCategory("Test");
    r.setPublishedYear(2026);
    r.setPrice(100.0);
    r.setCopies(copies);
    return service.createBook(r).getId();
  }

  @Test
  void duplicateCheckoutAndOldReleaseCannotAffectNextBorrow() {
    Long id = book(1);
    String first = UUID.randomUUID().toString(), second = UUID.randomUUID().toString();
    Long copy = service.checkout(id, first).getCopyId();
    assertThat(service.checkout(id, first).getCopyId()).isEqualTo(copy);
    service.release(id, first, false);
    service.checkout(id, second);
    service.release(id, first, false);
    assertThat(service.getBookById(id).orElseThrow().getAvailableCopies()).isZero();
    service.release(id, second, false);
    assertThat(service.getBookById(id).orElseThrow().getAvailableCopies()).isEqualTo(1L);
  }

  @Test
  void releaseBeforeCheckoutFencesDelayedRequest() {
    Long id = book(1);
    String key = UUID.randomUUID().toString();
    service.release(id, key, false);
    assertThatThrownBy(() -> service.checkout(id, key)).isInstanceOf(ApiException.class);
    assertThat(service.getBookById(id).orElseThrow().getAvailableCopies()).isEqualTo(1L);
  }

  @Test
  void concurrentCheckoutCannotBorrowOneCopyTwice() throws Exception {
    Long id = book(1);
    var pool = Executors.newFixedThreadPool(2);
    try {
      var ready = new CountDownLatch(1);
      Callable<Boolean> task =
          () -> {
            ready.await();
            try {
              service.checkout(id, UUID.randomUUID().toString());
              return true;
            } catch (ApiException e) {
              return false;
            }
          };
      var a = pool.submit(task);
      var b = pool.submit(task);
      ready.countDown();
      assertThat((a.get() ? 1 : 0) + (b.get() ? 1 : 0)).isEqualTo(1);
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void zeroCopiesStayZeroAndDifferentReadersCanUseDifferentCopies() {
    Long empty = book(0);
    assertThat(service.getCopies(empty)).isEmpty();
    Long id = book(2);
    var a = service.checkout(id, UUID.randomUUID().toString());
    var b = service.checkout(id, UUID.randomUUID().toString());
    assertThat(a.getCopyId()).isNotEqualTo(b.getCopyId());
  }
}
