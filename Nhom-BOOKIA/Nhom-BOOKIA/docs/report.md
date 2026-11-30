---
title: "Báo cáo Bài kiểm tra số 2 – Hệ thống quản lý thư viện BOOKIA"
---

> Bản nháp. Các mục ghi **[CẦN BỔ SUNG]** là minh chứng nhóm phải tự chạy và chụp. Mỗi hình cần chú thích: đã chạy lệnh gì, kết quả nói lên điều gì.

# 1. Giới thiệu hệ thống

Đề tài: hệ thống quản lý thư viện BOOKIA (mượn/trả sách, quản lý sách, độc giả, tài khoản). Công nghệ: Spring Boot 3.5 (Java 21), PostgreSQL 17, Spring Cloud Netflix Eureka, Docker và Docker Compose, frontend React.

| Phần | Đã có từ các bài trước | Bổ sung cho Bài kiểm tra 2 |
| --- | --- | --- |
| Auth, Book, Reader, Borrow (REST, JPA, JWT, khóa nội bộ) | Có (TH1–TH5) | Không đổi nghiệp vụ |
| Service Registry (Eureka) | | Thêm `service-registry` |
| Actuator, Eureka client | | Thêm vào cả 4 service |
| Dockerfile, Compose, volume, `.env.example` | | Thêm mới |
| Payment API (phí mượn, QR) trong Borrow | | Thêm `PaymentService`, `PaymentController`, migration `V3`; Book trả thêm `price` trong checkout |
| Borrow gọi Book và Reader bằng Service ID | Trước đó dùng `BOOK_SERVICE_URL`/`READER_SERVICE_URL` cố định | Sửa `RestClientConfig` (LoadBalanced RestClient) và `RemoteServices` (bắt lỗi không có instance → 503) |

# 2. Thiết kế kiến trúc

![Sơ đồ kiến trúc tích hợp](architecture/integration-architecture.png)

![Sơ đồ kiến trúc triển khai](architecture/deployment-architecture.png)

| Service | Chức năng | Database | Consumer / Provider | Phụ thuộc |
| --- | --- | --- | --- | --- |
| auth-service :8081 | Đăng ký, đăng nhập, cấp JWT | auth-db | Provider của Frontend | — |
| book-service :8080 | Đầu sách, bản sách, giữ và nhả bản | book-db | Provider của Borrow, Frontend | — |
| reader-service :8084 | Hồ sơ, thẻ, hạn mức độc giả | reader-db | Provider của Borrow, Frontend | — |
| borrow-service :8086 | Phiếu mượn, gia hạn, trả | borrow-db | **Consumer** của Book, Reader | book-service, reader-service |
| service-registry :8761 | Đăng ký và khám phá dịch vụ | — | — | — |

Quy trình nghiệp vụ liên service: tạo phiếu mượn (Borrow → Reader reserve-slot → Book checkout). Chi tiết ở `api/api-contract.md`.

# 3. Tích hợp dịch vụ

Borrow (Consumer) gọi Reader rồi Book qua REST nội bộ (`X-Internal-Key`, `Idempotency-Key`); mô tả cách Borrow gọi Provider, kiểm tra dữ liệu trả về, xử lý lỗi 404 và 503/timeout (xem `api/api-contract.md`). Minh chứng: `testing/integration-test.md`. **[CẦN BỔ SUNG]** ảnh Postman/log cho IT01–IT07 kèm phân tích.

# 4. Service Registry

Eureka Server ở `source-code/service-registry`, các service đăng ký bằng `spring.application.name`. **[CẦN BỔ SUNG]** ảnh dashboard Eureka, log Borrow gọi `book-service`, kết quả dừng và khởi động lại Provider (`testing/service-discovery-test.md`).

# 5. Triển khai hệ thống

- Dockerfile nhiều giai đoạn cho từng service, chạy bằng user không phải root, không chứa secret.
- `docker-compose.yml`: network `bookia-net`, mỗi service Java một PostgreSQL riêng có volume, healthcheck với `service_healthy`.
- Cấu hình bằng biến môi trường; chỉ nộp `.env.example`.
- Kết nối nội bộ bằng tên service (`auth-db`, `service-registry`), không dùng `localhost`.

**[CẦN BỔ SUNG]** ảnh `docker compose ps` và giải thích.

# 6. Vận hành hệ thống

Actuator (`/actuator/health`), log, dừng và khởi động lại service, bảo toàn dữ liệu: xem `testing/operation-test.md`. **[CẦN BỔ SUNG]** kết quả OP01–OP08 và phân tích một sự cố (nguyên nhân, ảnh hưởng, cách xử lý).

# 7. Đánh giá và kết luận

**[CẦN BỔ SUNG]** kết quả đạt được, tồn tại và hướng cải tiến. Hạn chế đã biết: Borrow chỉ chạy một coordinator, chưa có API Gateway, trạng thái thanh toán QR (nếu tích hợp) chưa lưu ở server.
