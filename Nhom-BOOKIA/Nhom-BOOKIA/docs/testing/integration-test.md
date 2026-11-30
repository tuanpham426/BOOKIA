# Kiểm thử tích hợp (Câu 2.2)

Chạy sau khi Borrow, Reader, Book đã chạy trong Compose. Điền "Kết quả" bằng bằng chứng thật (ảnh chụp/log) lưu ở `docs/testing/evidence/`.

| Mã | Tình huống | Thực hiện | Kỳ vọng | Kết quả |
| --- | --- | --- | --- | --- |
| IT01 | Mượn thành công | `POST /api/borrows` hợp lệ | 201, `workflow=ACTIVE`, có `copyId`; `currentBorrowed` của độc giả tăng 1 | |
| IT02 | Book không có sách (404) | `bookId` không tồn tại | 404; Borrow hoàn tác suất đã giữ ở Reader | |
| IT03 | Reader không có độc giả (404) | `readerId` không tồn tại | 404, không tạo phiếu | |
| IT04 | Nghiệp vụ từ chối (409) | Thẻ bị khóa, hoặc sách hết bản | 409; hạn mức độc giả không tăng | |
| IT05 | Provider không khả dụng | Dừng Reader, gọi tạo phiếu | 503, phiếu giữ CREATING | |
| IT06 | Khôi phục | Bật lại Reader | Phiếu CREATING chuyển ACTIVE hoặc CANCELLED, không trùng | |
| IT07 | Idempotency | Gửi lại cùng `Idempotency-Key` và payload | Cùng một phiếu; đổi payload thì 409 | |
