# Khung báo cáo kỹ thuật (10 đến 15 trang nội dung chính)

Điền nội dung theo 5 chương của đề. Cột bên phải chỉ nơi lấy minh chứng trong gói này.

| Chương | Nội dung cần có | Lấy từ đâu |
| --- | --- | --- |
| 1. Giới thiệu và kiến trúc | Bài toán thư viện; 4 service (Auth, Book, Reader, Borrow), trách nhiệm, 3 API tiêu biểu mỗi service, lý do chia dịch vụ | README.md, docs/ARCHITECTURE.md |
| 2. API và giao tiếp | Bảng endpoint, method, request/response, status code; sequence diagram | docs/API-CONTRACT.md, docs/SEQUENCE.md, Swagger `/swagger-ui/index.html` |
| 3. Quản lý dữ liệu | ERD từng service, Entity/Repository, Flyway, quyền sở hữu dữ liệu (Borrow chỉ gọi API, không đọc DB khác) | docs/ARCHITECTURE.md, database/*.sql |
| 4. Xác thực và bảo mật | Luồng đăng nhập, BCrypt, JWT (sub, role, exp), vai trò, ma trận quyền, 401 và 403 | docs/BAO-MAT.md, security-design/ |
| 5. Kiểm thử và tự đánh giá | Bảng ca, ảnh Postman, kết quả test tự động, hạn chế | docs/SECURITY-TEST-CASES.md, postman/, evidence/ |

Phần hạn chế nên nêu thật: chưa có refresh token, frontend chưa gửi JWT, Borrow chạy một tiến trình điều phối, chưa thử trên ba máy vật lý nếu thực tế chưa làm.
