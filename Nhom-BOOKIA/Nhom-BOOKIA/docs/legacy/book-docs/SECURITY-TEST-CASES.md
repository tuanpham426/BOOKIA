# Bảng ca kiểm thử bảo mật

Chạy bằng `postman/BOOKIA-Security.postman_collection.json` (chế độ `-Secure`, DB trống, `SEED_DATA=true`). Cột "Kết quả thực tế" điền sau khi chạy và dán ảnh chụp vào báo cáo. Chưa được chạy trong môi trường soạn tài liệu này.

| Mã | Request | Mong đợi | Kết quả thực tế |
| --- | --- | --- | --- |
| A1 | Login sai mật khẩu | 401 | |
| A2 | Login tài khoản không tồn tại | 401, cùng thông báo với A1 | |
| A3 | Login thiếu mật khẩu | 400 | |
| A4 | Đăng ký mật khẩu `123` | 400, có `validationErrors.password` | |
| A5 | Đăng ký trùng `an` | 409 | |
| A6 | Đăng ký hợp lệ kèm `role: ADMIN` | 201, role trả về là CLIENT | |
| A7 | `/me` không token | 401 | |
| A8 | `/me` token sai chữ ký | 401 | |
| A9 | `/me` token hợp lệ | 200 | |
| A10 | CLIENT tạo LIBRARIAN | 403 | |
| A11 | ADMIN tạo LIBRARIAN | 201 | |
| B1 | Reader danh sách, không token | 401 | |
| B2 | Reader danh sách, CLIENT | 403 | |
| B3 | Reader danh sách, LIBRARIAN | 200 | |
| B4 | Book GET công khai | 200 | |
| B5 | Book POST không token | 401 | |
| B6 | Book POST bằng CLIENT | 403 | |
| B7 | Book POST `{}` bằng LIBRARIAN | 400 | |
| B8 | Internal API thiếu khóa dịch vụ | 403 | |
| C1 | an mượn sách cho chính mình | 201 | |
| C2 | binh mượn thay độc giả của an | 403 | |
| C3 | Mượn `borrowDays=0` | 400 | |
| C4 | an xem phiếu của mình | 200 | |
| C5 | binh xem phiếu của an | 403 (đã đăng nhập nhưng không có quyền) | |
| C6 | binh xem hồ sơ độc giả của an | 403 | |
| C7 | CLIENT xem toàn bộ phiếu | 403 | |
| C8 | Không token xem phiếu | 401 | |
| C9 | LIBRARIAN xem toàn bộ phiếu | 200 | |
| C10 | CLIENT tự nhận trả sách | 403 | |
| C11 | LIBRARIAN nhận trả sách | 200 | |
| C12 | Phiếu không tồn tại | 404 | |

Token hết hạn được kiểm bằng test tự động `JwtAndPasswordTests` (token ký đúng nhưng `exp` đã qua bị từ chối).
