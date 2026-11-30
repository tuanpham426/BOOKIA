# Bảng dịch vụ và thiết kế triển khai

| Service | Cổng host | Chức năng | API chính | Database (volume) | Consumer / Provider | Phụ thuộc | Số instance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| service-registry | 8761 | Đăng ký và khám phá dịch vụ (Eureka) | `/eureka`, `/actuator/health` | — | — | — | 1 |
| auth-service | 8081 | Đăng ký, đăng nhập, cấp JWT | `/api/auth/*` | auth-db (`auth-db-data`) | Provider của Frontend | — | 1 |
| book-service | 8080 | Đầu sách, bản sách, giữ/nhả bản | `/api/books`, `/internal/books/{id}/checkout` | book-db (`book-db-data`) | Provider của Borrow, Frontend | — | 1 |
| reader-service | 8084 | Hồ sơ, thẻ, hạn mức độc giả | `/api/readers`, `/internal/readers/{id}/reserve-slot` | reader-db (`reader-db-data`) | Provider của Borrow, Frontend | — | 1 |
| borrow-service | 8086 | Phiếu mượn, gia hạn, trả | `/api/borrows` | borrow-db (`borrow-db-data`) | **Consumer** của Book và Reader | book-service, reader-service | 1 |

Mỗi service sở hữu một PostgreSQL 17 riêng, chỉ nằm trong mạng `bookia-net` (không công bố cổng). Borrow giữ `readerId`, `bookId`, `copyId` là tham chiếu logic qua API, không có khóa ngoại xuyên database.

## Quy trình liên service: tạo phiếu mượn
Frontend → Borrow `POST /api/borrows` → Borrow gọi `http://reader-service/internal/readers/{id}/reserve-slot` → gọi `http://book-service/internal/books/{id}/checkout` → ghi phiếu ACTIVE. Địa chỉ Provider là Service ID do Eureka phân giải (`BOOK_SERVICE_URL=http://book-service` trong Compose); Borrow không còn IP hoặc cổng cố định.

## Nguyên tắc triển khai
- Container giao tiếp bằng tên service trong Docker network, không dùng `localhost`.
- Secret (`JWT_SECRET`, `INTERNAL_KEY`, mật khẩu DB) chỉ đến từ `.env` lúc chạy.
- Borrow chạy một instance vì coordinator hiện chạy trong một tiến trình cho mỗi database; nhân bản cần thêm khóa phân tán. Book là ứng viên chạy 2 instance cho phần mở rộng.
