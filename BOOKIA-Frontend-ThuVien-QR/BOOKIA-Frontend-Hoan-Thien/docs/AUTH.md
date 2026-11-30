# Xác thực và quyền truy cập

Luồng: nhập username/password → POST Auth `/api/v1/auth/login` → dùng Bearer gọi `/api/v1/auth/me` → lưu phiên trong bộ nhớ → tải dữ liệu theo vai trò và tài khoản. Không lưu token hay mật khẩu trong localStorage. JWT hết hạn hoặc HTTP 401 của phiên hiện hành đưa về trang hết phiên; HTTP 403 giữ nguyên phiên và báo thiếu quyền.

| Vai trò | Giao diện và dữ liệu |
| --- | --- |
| Chưa đăng nhập | Tra cứu danh mục công khai; đăng nhập/đăng ký |
| CLIENT | Hồ sơ qua by-user của chính mình; phiếu của thẻ đã liên kết; mượn/gia hạn của mình |
| LIBRARIAN | Quản lý sách/bản sách, độc giả/thẻ, mượn/trả, thống kê |
| ADMIN | Như LIBRARIAN và danh sách/tạo tài khoản |

Người đọc không gọi endpoint danh sách toàn bộ độc giả hoặc toàn bộ phiếu. Cache dữ liệu riêng tư tách theo cấu hình kết nối, chế độ truy cập và user ID. Chuyển kết nối, chế độ hoặc đăng xuất hủy truy vấn và xóa cache. UI guard ngăn vào trang quản lý qua URL; không thay thế kiểm tra quyền của backend.

Đăng ký công khai luôn tạo CLIENT, không gửi role. Tài khoản Auth và thẻ Reader là hai tài nguyên riêng: quản trị/thủ thư liên kết Reader.userId với Auth.id; frontend không tự nhận một thẻ bất kỳ làm hồ sơ người dùng.

Nút đổi vai trò chỉ có trong bản xem thử hoặc chế độ LAB đã xác minh. Ở JWT thật, vai trò lấy từ Auth Service. Frontend không có JWT signing secret hoặc internal API key. LAB không phải minh chứng bảo mật TH5.

Đăng xuất xóa phiên phía trình duyệt; backend được cung cấp chưa có endpoint thu hồi token. Refresh token, đổi/khôi phục mật khẩu và cập nhật vai trò tài khoản có sẵn không được giả lập như chức năng API thật.
