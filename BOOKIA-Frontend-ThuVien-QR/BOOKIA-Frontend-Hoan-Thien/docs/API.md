# Hợp đồng API frontend

Đối chiếu controller/DTO của bốn ZIP Java25. Mọi endpoint nghiệp vụ dùng `/api/v1`. Base URL cấu hình riêng cho từng service, không gồm đường dẫn API. Frontend không truy cập CSDL hay endpoint `/internal`.

| Service | Method / path | Request hoặc ý nghĩa |
| --- | --- | --- |
| Auth | POST `/auth/login` | `{username,password}` → accessToken, tokenType, expiresInSeconds |
| Auth | GET `/auth/me` | Bearer → `{id,username,fullName,role}`; xác minh phiên sau login |
| Auth | POST `/auth/register` | `{username,password,fullName}`; không gửi role |
| Auth | GET / POST `/auth/accounts` | ADMIN; POST thêm role CLIENT/LIBRARIAN/ADMIN |
| Book | GET `/books` | `title,category,page,size,sort`; Page `{content,page,size,totalElements,totalPages}` |
| Book | GET / PUT / DELETE `/books/{id}` | Xem, sửa, xóa đầu sách |
| Book | POST `/books` | `{title,author,category,publishedYear,price,copies}` |
| Book | GET `/books/statistics` | Thống kê từ Book Service |
| Book | GET / POST `/books/{id}/copies` | Xem / thêm bản vật lý |
| Book | PATCH `/books/copies/{id}/status` | `{status:AVAILABLE/DAMAGED/LOST}` |
| Book | DELETE `/books/copies/{id}` | Backend từ chối bản có lịch sử/đang mượn |
| Reader | GET / POST `/readers` | Danh sách phân trang / tạo hồ sơ |
| Reader | PUT / DELETE `/readers/{id}` | Sửa / xóa hồ sơ theo điều kiện backend |
| Reader | GET `/readers/by-user/{userId}` | Hồ sơ của tài khoản Auth |
| Reader | POST `/readers/{id}/renew` | Gia hạn thẻ |
| Borrow | GET / POST `/borrows` | Staff xem toàn bộ; tạo `{readerId,bookId,borrowDays}` |
| Borrow | GET `/borrows/reader/{id}` | Phiếu của độc giả được phép xem |
| Borrow | PUT `/borrows/{id}/extend?days=7` | Gia hạn 1–14 ngày |
| Borrow | PUT `/borrows/{id}/return?damaged=false` | Thủ thư nhận trả; true nếu hư hỏng |
| Borrow | GET `/borrows/requests/{key}` | Đối soát kết quả yêu cầu mượn khi mất phản hồi |

Các path trong bảng được nối sau `/api/v1`. Riêng kiểm tra trạng thái: GET `/api/system/info` ở từng service. Trang Kết nối cung cấp liên kết Swagger của từng server.

Các thao tác bảo vệ gửi `Authorization: Bearer <token>`. Tạo phiếu và gia hạn gửi `Idempotency-Key` UUID; giữ lại cùng key khi thử lại cùng thao tác. Dữ liệu pending được tách theo kết nối và tài khoản. Không tạo phiếu giả khi API lỗi, không đánh dấu thành công khi workflow còn dang dở.

Ví dụ tạo phiếu: `POST Borrow/api/v1/borrows`, JSON `{readerId:7,bookId:1,borrowDays:14}`. Borrow Service tự làm việc với Book và Reader; frontend không tự trừ tồn kho hay hạn mức của dữ liệu thật. Sau phản hồi, frontend tải lại sách, độc giả và phiếu để phản ánh trạng thái backend.

## Validation và lỗi

Tên đăng nhập 3–50 ký tự chữ ASCII/số/dấu chấm/gạch dưới/gạch ngang. Mật khẩu đăng ký ít nhất 8 ký tự, tối đa 72 byte UTF-8. Tên người dùng tối đa 150. Mượn 1–30 ngày; gia hạn 1–14. Form sách/độc giả kiểm tra bắt buộc, email và các giới hạn; validation của backend vẫn có hiệu lực cuối cùng.

Transport đọc message và validationErrors từ lỗi JSON, có timeout và hủy request. 400: dữ liệu không hợp lệ; 401: chưa đăng nhập/hết phiên; 403: thiếu quyền; 404: tài nguyên không còn; 409: xung đột nghiệp vụ; 502/503: lỗi giao tiếp hoặc xử lý chưa hoàn tất. Lỗi mạng hiển thị hướng dẫn kiểm tra địa chỉ, CORS và dịch vụ.

Tìm kiếm phía server của Book chỉ hỗ trợ tiêu đề; UI không hứa tìm tác giả trong chế độ thật. Trang khám phá phân trang server 8 sách/trang. Một số màn thống kê, quản lý và bộ lọc cục bộ tải các trang API để tổng hợp; phù hợp quy mô bài thực hành, cần API tổng hợp chuyên biệt nếu dữ liệu rất lớn.

