# Kịch bản demo frontend với hệ thống thật

1. Chạy bốn service và CSDL theo README backend. Mở frontend → Kết nối dịch vụ → cấu hình các URL → kiểm tra bốn trạng thái. Dùng JWT cho phần demo bảo mật.
2. Mở Khám phá: tìm một tiêu đề có trong dữ liệu, lọc thể loại, đổi sắp xếp và sang trang. DevTools Network phải thấy query trên `/api/v1/books`.
3. Đăng nhập CLIENT. Hồ sơ phải khớp Auth.id và Reader.userId. Tài khoản mới chưa liên kết phải hiển thị hướng dẫn cấp thẻ.
4. Chọn sách còn bản, mượn 14 ngày. Quan sát một POST đến Borrow với Bearer và Idempotency-Key. Frontend chờ kết quả, hiện phiếu, tải lại số bản và hạn mức. Kiểm tra log backend để chứng minh Borrow gọi Book/Reader; frontend không thể thay thế bằng chứng này.
5. Gia hạn, kiểm tra hạn trả mới. Thử điều kiện nghiệp vụ không hợp lệ (thẻ khóa/hết hạn, sách hết bản, vượt hạn mức) trên dữ liệu thử của nhóm; phải báo lỗi và không tạo phiếu thành công giả.
6. Đăng nhập LIBRARIAN: quản lý sách, bản sách, độc giả; nhận trả và chọn nguyên vẹn/hư hỏng. Phiếu phải đổi sang đã trả sau khi backend xác nhận.
7. Đăng nhập ADMIN: xem/tạo tài khoản. Dùng dữ liệu thử riêng, không thay đổi tài khoản thật trong buổi kiểm thử.
8. Kiểm tra CLIENT vào URL quản lý; backend từ chối truy cập tài nguyên người khác bằng bộ test API của nhóm. Kiểm tra thiếu token (401), sai vai trò (403), hết hạn. Frontend không có quyền tự cấp vai trò trong JWT.
9. Thử service nghiệp vụ tạm không khả dụng trên môi trường thử; UI phải báo lỗi, không chuyển sang demo. Với yêu cầu mượn mất phản hồi, thử lại cùng key để tránh trùng phiếu.
10. Tải lại trang và đăng nhập lại: dữ liệu nghiệp vụ phải còn nếu backend lưu CSDL. Đổi sang điện thoại/sáng tối để kiểm tra hiển thị.

Lưu ảnh, Network và kết quả test API thật làm minh chứng nộp bài. Không đưa mật khẩu, Bearer token hay khóa nội bộ vào ảnh/báo cáo. Bản xem thử chỉ minh họa UI, không chứng minh lưu CSDL hay bảo mật.
