# Kiểm thử frontend 3.0 — 27/10/2026

`npm run build`: TypeScript và Vite thành công, không có lỗi. `npm test`: 29/29 đạt, 0 thất bại. Bundle chính khoảng 333 kB trước gzip; React, Motion và Query tách thành các chunk riêng.

## Kiểm thử tự động có thể chạy lại

| Nhóm | Nội dung |
| --- | --- |
| Auth/API | Login username/password và xác minh /me; không lưu mật khẩu trong session; login 401 không chuyển demo; register không gửi role |
| Phân quyền phía client | Bearer trên thao tác bảo vệ; query hồ sơ/phiếu theo owner; account ADMIN; giữ nguyên lỗi 403 |
| Kết nối/danh mục | Bốn service JWT/LAB/lỗi; filter, sort, page đúng query; scope theo địa chỉ service |
| Nghiệp vụ | Ngày qua tháng/năm nhuận, quá hạn, hạn mức và thẻ; trạng thái trả chờ; UUID trong HTTP LAN |
| HTTP transport | JSON/204, validation errors, HTML sai hợp đồng, lỗi mạng, timeout, hủy request, mixed content, pending operation ID |

Các test dùng fetch mock và kiểm tra request/response; không chứng minh backend thực thi quyền hay transaction đúng.

## Kiểm tra trình duyệt

Đã chạy frontend với API fixture cục bộ (dữ liệu kiểm thử riêng) để kiểm tra: đăng nhập CLIENT/LIBRARIAN; người đọc mượn, gia hạn, chi tiết phiếu; guard trang quản lý; thủ thư nhận trả hư hỏng và phiếu chuyển sang Đã trả; HTTP 401 đưa về trang hết phiên. Đã kiểm tra trang chủ ở desktop và điện thoại 390 × 844, không tràn ngang; chế độ tối giữ nội dung dễ đọc. Ảnh minh họa giao diện dùng dữ liệu demo, không phải dữ liệu thật của thư viện.

Đã kiểm tra thêm HTTP 403: hiển thị thông báo thiếu quyền và giữ phiên hiện hành. Bản production trong `dist/` mở được trang chủ và thư viện cá nhân qua Vite preview, không ghi nhận lỗi console ở lần kiểm tra này.

## Giới hạn và bước kiểm thử tích hợp còn lại

Không khởi chạy hoặc chỉnh sửa bốn backend Java được cung cấp. Chưa xác minh CSDL thật, JWT ký thật, CORS của môi trường triển khai, nhiều máy LAN, khởi động lại dịch vụ, race condition liên service hoặc bộ test bảo mật API thực tế. Thực hiện docs/DEMO.md với backend của nhóm và ghi lại kết quả trước khi nộp bài. Không sử dụng các tuyên bố kiểm thử backend từ tài liệu frontend cũ làm kết quả của bản này.
