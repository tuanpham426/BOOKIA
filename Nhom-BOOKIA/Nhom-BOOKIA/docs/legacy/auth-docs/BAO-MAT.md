# Xác thực, phân quyền và cách chạy chế độ bảo mật

## Thành phần

| Service | Cổng | Vai trò bảo mật |
| --- | --- | --- |
| auth-service | 8081 | Đăng ký, đăng nhập, phát JWT. Mật khẩu lưu bằng BCrypt (không lưu mật khẩu gốc). |
| book / reader / borrow | 8080 / 8084 / 8086 | Kiểm tra JWT (chữ ký HMAC, `exp`, `sub`, `role`) và phân quyền. Khóa dịch vụ `X-Internal-Key` cho `/internal/**`. |

JWT: `sub` là ID tài khoản dạng chuỗi, claim `role` là `ADMIN`, `LIBRARIAN` hoặc `CLIENT`, có `exp`. Cả bốn service dùng chung `JWT_SECRET` (tối thiểu 32 ký tự).

## Quy tắc

- Đăng ký công khai luôn tạo `CLIENT`, không cho tự chọn vai trò. Chỉ ADMIN tạo được LIBRARIAN/ADMIN.
- Đăng nhập sai (tên không tồn tại hoặc sai mật khẩu) trả cùng một thông báo 401 để không lộ tài khoản nào tồn tại.
- Mật khẩu 8 đến 72 ký tự (giới hạn của BCrypt).
- Chủ phiếu: `reader.userId` phải bằng `sub` trong JWT. CLIENT chỉ mượn, xem, gia hạn phiếu của độc giả có `userId` trùng tài khoản của mình.
- Ma trận quyền chi tiết: [security-design/role-permission-matrix.md](../security-design/role-permission-matrix.md).

## Mã trạng thái

| Mã | Khi nào |
| --- | --- |
| 401 | Thiếu token, token sai chữ ký, hết hạn, hoặc đăng nhập sai (chưa xác thực được danh tính) |
| 403 | Đã xác thực nhưng không đủ quyền: sai vai trò, hoặc truy cập tài nguyên của người khác, hoặc thiếu khóa dịch vụ |
| 404 | Tài nguyên không tồn tại (với người đã được phép truy cập) |
| 400 / 409 | Dữ liệu sai / xung đột nghiệp vụ |

## Chạy chế độ bảo mật (PowerShell)

1. Build: `.\mvnw.cmd -B -ntp package`
2. Tạo cấu hình: `.\scripts\Init-Config.ps1`. Nếu `config/common.env` đã tồn tại từ trước, mở file và thêm một dòng `JWT_SECRET=` kèm chuỗi ngẫu nhiên từ 32 ký tự.
3. Dùng **database trống** để dữ liệu mẫu khớp (xóa thư mục `data/` của từng service nếu từng chạy trước đó).
4. Mở 4 cửa sổ, mỗi cửa sổ một lệnh:

```powershell
.\scripts\Start-Service.ps1 -Service auth   -Secure
.\scripts\Start-Service.ps1 -Service book   -Secure
.\scripts\Start-Service.ps1 -Service reader -Secure
.\scripts\Start-Service.ps1 -Service borrow -Secure
```

Với `SEED_DATA=true`, hệ thống nạp sẵn:

| Tài khoản | Mật khẩu mẫu | Vai trò | ID |
| --- | --- | --- | --- |
| admin | Admin@12345 | ADMIN | 1 |
| librarian | Librarian@123 | LIBRARIAN | 2 |
| an | Client@12345 | CLIENT | 3 (gắn với độc giả "Nguyễn Văn An") |
| binh | Client@12345 | CLIENT | 4 (gắn với độc giả "Trần Thị Bình") |

Mật khẩu mẫu chỉ dùng thực hành; đổi hoặc tắt `SEED_DATA` khi dùng thật.

## Chạy kiểm thử

- Test tự động của auth-service: `mvnw.cmd -pl auth-service test` (BCrypt, JWT hợp lệ/giả/hết hạn, đăng nhập, 401/403).
- Postman: import `postman/BOOKIA-Security.postman_collection.json`, chạy folder 0 rồi A, B, C theo thứ tự. Bảng ca và kết quả mong đợi: [SECURITY-TEST-CASES.md](SECURITY-TEST-CASES.md).

## Lưu ý

- Frontend hiện chưa gửi JWT; kiểm thử bảo mật thực hiện bằng Postman.
- Chưa có refresh token và đăng xuất phía máy chủ (token tự hết hạn theo `JWT_TTL_MINUTES`, mặc định 60 phút).
- Nên chạy HTTPS khi dùng ngoài mạng thực hành tin cậy.
