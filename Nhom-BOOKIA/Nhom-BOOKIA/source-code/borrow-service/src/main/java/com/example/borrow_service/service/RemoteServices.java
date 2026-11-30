package com.example.borrow_service.service;

import com.example.borrow_service.exception.ApiException;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;

@Component
public class RemoteServices {
  public record Slot(
      String operationId, Long readerId, String readerName, int remainingSlots, boolean active) {}

  public record Allocation(Long copyId, String barcode, Long bookId, String title, Double price) {
    /** Giữ hợp đồng cũ (Book chưa trả giá): price = null thì phí được lập sau bằng bookPrice. */
    public Allocation(Long copyId, String barcode, Long bookId, String title) {
      this(copyId, barcode, bookId, title, null);
    }
  }

  @com.fasterxml.jackson.annotation.JsonIgnoreProperties(ignoreUnknown = true)
  public record BookInfo(Double price) {}

  public record ReaderProfile(Long id, String userId) {}

  private final RestClient book, reader;

  public RemoteServices(
      @Qualifier("bookServiceRestClient") RestClient book,
      @Qualifier("readerServiceRestClient") RestClient reader) {
    this.book = book;
    this.reader = reader;
  }

  private <T> T call(String service, String operation, Supplier<T> fn) {
    try {
      return fn.get();
    } catch (HttpStatusCodeException e) {
      int status = e.getStatusCode().value();
      String message = service + ": " + e.getStatusCode();
      try {
        var data =
            new com.fasterxml.jackson.databind.ObjectMapper().readTree(e.getResponseBodyAsString());
        if (data.hasNonNull("message")) message = service + ": " + data.get("message").asText();
      } catch (Exception ignored) {
      }
      if (status == 404 || status == 409 || status == 400)
        throw new ApiException(status, message, operation);
      if (status == 401 || status == 403)
        throw new ApiException(
            502, service + " từ chối khóa nội bộ. Kiểm tra INTERNAL_KEY giữa các máy.", operation);
      throw new ApiException(503, service + " tạm không khả dụng", operation);
    } catch (ResourceAccessException e) {
      throw new ApiException(
          503,
          service + " mất kết nối hoặc quá thời gian chờ; yêu cầu được giữ để đồng bộ lại",
          operation);
    } catch (RestClientException e) {
      throw new ApiException(502, service + " trả dữ liệu không đúng hợp đồng", operation);
    } catch (IllegalStateException e) {
      // Spring Cloud LoadBalancer: Service ID không còn instance nào trong Registry. Xử lý như
      // Provider không khả dụng: 503, giữ yêu cầu để đồng bộ lại.
      throw new ApiException(
          503,
          service + " không có instance nào đang đăng ký trong Service Registry; yêu cầu được giữ"
              + " để đồng bộ lại",
          operation);
    }
  }

  public Slot reserve(Long id, String key) {
    Slot s =
        call(
            "Reader Service",
            key,
            () ->
                reader
                    .post()
                    .uri("/internal/readers/{id}/reserve-slot", id)
                    .header("Idempotency-Key", key)
                    .retrieve()
                    .body(Slot.class));
    if (s == null || !s.active() || !id.equals(s.readerId()) || !key.equals(s.operationId()))
      throw new ApiException(502, "Reader Service trả suất mượn không hợp lệ", key);
    return s;
  }

  public Allocation checkout(Long id, String key) {
    Allocation a =
        call(
            "Book Service",
            key,
            () ->
                book.post()
                    .uri("/internal/books/{id}/checkout", id)
                    .header("Idempotency-Key", key)
                    .retrieve()
                    .body(Allocation.class));
    if (a == null || a.copyId() == null || !id.equals(a.bookId()))
      throw new ApiException(502, "Book Service trả bản sách không hợp lệ", key);
    return a;
  }

  /** Giá bìa của sách (API công khai của Book) để lập phí cho phiếu chưa có khoản phí. */
  public double bookPrice(Long id) {
    var info =
        call(
            "Book Service",
            null,
            () -> book.get().uri("/api/books/{id}", id).retrieve().body(BookInfo.class));
    return info == null || info.price() == null ? 0 : info.price();
  }

  public void releaseBook(Long id, String key, boolean damaged) {
    call(
        "Book Service",
        key,
        () ->
            book.post()
                .uri(
                    "/internal/books/{id}/allocations/{key}/release?damaged={damaged}",
                    id,
                    key,
                    damaged)
                .retrieve()
                .toBodilessEntity());
  }

  public void releaseReader(Long id, String key) {
    call(
        "Reader Service",
        key,
        () ->
            reader
                .post()
                .uri("/internal/readers/{id}/reservations/{key}/release", id, key)
                .retrieve()
                .toBodilessEntity());
  }

  public ReaderProfile profile(Long id) {
    var p =
        call(
            "Reader Service",
            null,
            () ->
                reader
                    .get()
                    .uri("/internal/readers/{id}/profile", id)
                    .retrieve()
                    .body(ReaderProfile.class));
    if (p == null || !id.equals(p.id()))
      throw new ApiException(502, "Reader Service trả hồ sơ không hợp lệ");
    return p;
  }
}
