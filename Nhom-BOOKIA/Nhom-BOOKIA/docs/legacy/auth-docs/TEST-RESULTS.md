# Kết quả kiểm thử bản bàn giao

Ngày kiểm tra: 25/10/2026. Môi trường Windows, Temurin Java 21.0.12.1, Spring Boot 3.5.16, H2 2.3.232 và PostgreSQL 17.10.

| Nhóm kiểm tra | Kết quả |
| --- | --- |
| Backend Maven package, gồm unit/context/business test | 18/18 đạt |
| HTTP tích hợp ba JVM + H2 file | 57/57 đạt |
| HTTP tích hợp ba JVM + ba DB PostgreSQL | 57/57 đạt |
| Frontend node test | 21/21 đạt |
| Frontend TypeScript + Vite build | Thành công |
| Parse ba script PowerShell | Không có lỗi cú pháp |
| CSS so với gói giao diện đầu vào | Trùng byte |

## Nội dung đã thực thi

- CRUD/validation và search/filter/page/sort/versioned API.
- Gọi nội bộ bắt buộc có service credential; CORS chỉ chấp nhận origin cấu hình.
- Một đầu sách có nhiều bản cho nhiều độc giả; tranh mượn một bản và tranh suất cuối không gây vượt hạn mức.
- Cùng mã yêu cầu không tạo phiếu/giữ sách/giữ suất/gia hạn hai lần; đổi payload bị từ chối.
- Hết sách, thẻ tạm khóa, sách/độc giả không tồn tại được xử lý bằng lỗi đúng và hoàn tác hạn mức.
- Request release đến trước reserve/checkout được ghi tombstone; release cũ không làm hỏng lượt mượn mới.
- Tắt Reader khi tạo, khởi động lại Borrow, bật Reader: ý định vẫn tồn tại và tự khôi phục.
- Tắt Book khi nhận trả: 503 và RETURNING, chưa có returnDate; sau restart/reconnect mới RETURNED.
- Khởi động lại cả ba tiến trình: phiếu/copyId còn nguyên, đầu sách copies=0 vẫn là 0.
- Chế độ JWT: thiếu/sai/hết hạn chữ ký token 401; CLIENT sai vai trò/chủ phiếu 403; chủ phiếu đọc được phiếu mình; LIBRARIAN được nhận diện.

## Minh chứng

`evidence/junit-summary.json`, `evidence/integration-h2.json`, `evidence/integration-postgres.json`, `evidence/frontend-tests.txt` chứa tên ca và kết quả. Source test nằm trong từng service và `tests/integration_smoke.py`.

Chạy lại backend: `mvnw.cmd package`. Chạy lại HTTP tích hợp: `python tests/integration_smoke.py --java PATH_TO_JAVA`. Script tạo database H2 và tiến trình riêng trong thư mục tạm, không dùng data/v2 của ứng dụng. Muốn thử PostgreSQL phải cấp ba database rỗng dành riêng cho test; xem phần đầu của script và tham số --pg-prefix.

## Phạm vi chưa kiểm chứng

Chưa chạy trên ba máy vật lý của nhóm, chưa xác nhận DHCP/firewall/ngrok tại mạng lớp. Chưa ghép Auth thật theo yêu cầu tạm hoãn; token của test được sinh riêng. Không có kiểm thử trình duyệt end-to-end mới hoặc bộ ảnh giao diện mới; CSS đã được so sánh byte để giữ phong cách đã chốt.

Vite có cảnh báo directive "use client" của thư viện motion và bundle hơn 500 kB; build vẫn thành công. Bản này không phát hành thay đổi lên Site xem thử cũ.
