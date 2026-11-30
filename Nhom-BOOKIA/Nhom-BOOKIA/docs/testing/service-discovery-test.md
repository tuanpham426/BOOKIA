# Kiểm thử Service Discovery (Câu 2.3)

| Mã | Tình huống | Thực hiện | Kỳ vọng | Kết quả |
| --- | --- | --- | --- | --- |
| SD01 | Đăng ký | Mở http://localhost:8761 | AUTH-SERVICE, BOOK-SERVICE (và READER, BORROW) ở trạng thái UP | |
| SD02 | Gọi bằng Service ID | Tạo phiếu mượn; xem log Borrow | Borrow gọi `http://book-service`, `http://reader-service`; không có IP/cổng cố định | |
| SD03 | Kiểm tra không hardcode | `grep -rn "service.url" source-code/borrow-service/src/main` và xem `BOOK_SERVICE_URL`, `READER_SERVICE_URL` trong `docker-compose.yml` | Giá trị là Service ID (`http://book-service`, `http://reader-service`), không có IP hoặc cổng | |
| SD04 | Dừng Provider | `docker compose stop book-service` | Sau khoảng 15–20 giây Book biến mất khỏi Eureka; Borrow trả lỗi 503 hợp lý | |
| SD05 | Khởi động lại Provider | `docker compose start book-service` | Book đăng ký lại; tạo phiếu mượn thành công | |

## Ghi chú kỹ thuật
- `RestClientConfig` dùng `@LoadBalanced RestClient.Builder` khi `app.discovery.enabled=true` (bật cùng `EUREKA_ENABLED`). Khi chạy cục bộ không Eureka, đặt `BOOK_SERVICE_URL`, `READER_SERVICE_URL` về địa chỉ trực tiếp như trước.
- Khi một Service ID không còn instance nào trên Eureka, Spring Cloud LoadBalancer ném `IllegalStateException`; `RemoteServices` bắt và trả 503 như trường hợp Provider mất kết nối (xác nhận ở SD04).
