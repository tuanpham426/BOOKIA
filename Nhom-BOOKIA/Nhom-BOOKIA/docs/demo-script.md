# Kịch bản demo 10–15 phút (đề mục 3.3)

1. **Kiến trúc:** mở `docs/architecture/integration-architecture.png`; nêu quy trình Mượn sách: Borrow (Consumer) gọi Reader rồi Book (Provider).
2. **Khởi động:** `docker compose up -d --build`, rồi `docker compose ps`.
3. **Eureka:** mở http://localhost:8761, chỉ các service đã đăng ký.
4. **Quy trình tích hợp:** tạo phiếu mượn (Postman hoặc frontend); chỉ log Borrow gọi `book-service`/`reader-service`.
5. **Lỗi tích hợp:** mượn với `bookId` không tồn tại (404) hoặc dừng một Provider (503).
6. **Health và log:** `curl localhost:8080/actuator/health`; `docker compose logs --tail=30 book-service`.
7. **Dừng và bật lại:** `docker compose stop book-service`, quan sát Eureka và lỗi; `docker compose start book-service`.
8. **Bảo toàn dữ liệu:** `docker compose restart book-db`; truy vấn lại danh sách sách.

Mỗi thành viên nên tự chạy được cả 8 bước và giải thích vì sao Borrow phải dùng Service ID.
