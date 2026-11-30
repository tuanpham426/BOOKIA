# API v2

Mỗi Base URL chỉ gồm `http://IP:PORT`. Lỗi thống nhất: `{timestamp,status,error,message,path,validationErrors?,operationId?}`. HTTP 400: dữ liệu/key sai; 403: khóa nội bộ sai; 404: không tìm thấy; 409: xung đột nghiệp vụ; 502: hợp đồng/khóa liên service sai; 503: mất kết nối, timeout hoặc đang chờ đồng bộ.

## API nghiệp vụ trong chế độ thực hành

| Service | Method | Đường dẫn | Nội dung |
| --- | --- | --- | --- |
| Book | GET | `/api/books?title=&category=&page=0&size=10&sort=id,asc` | Page `{content,page,size,totalElements,totalPages}` |
| Book | GET | `/api/books/{id}` | Thông tin và số bản sách |
| Book | POST | `/api/books` | `{title,author,category,publishedYear,price,copies?}` |
| Book | PUT / DELETE | `/api/books/{id}` | Sửa thông tin / xóa nếu chưa có lịch sử |
| Book | GET | `/api/books/statistics` | Thống kê sách và bản sách |
| Book | GET / POST | `/api/books/{id}/copies` | Xem / thêm một bản sách |
| Book | PATCH | `/api/books/copies/{id}/status` | `{status:"AVAILABLE"/"DAMAGED"/"LOST"}` |
| Book | DELETE | `/api/books/copies/{id}` | Chặn nếu đang mượn hoặc có lịch sử |
| Reader | GET | `/api/readers?q=&status=&page=0&size=10&sort=id,asc` | Page; tìm tên/email/thẻ |
| Reader | GET | `/api/readers/{id}` | Hồ sơ + thẻ + hạn mức |
| Reader | GET | `/api/readers/by-user/{userId}` | Liên kết dữ liệu cho lần ghép Auth sau |
| Reader | POST | `/api/readers` | `{fullName,email,phone?,address?,userId?,maxBorrowLimit?,status?}` |
| Reader | PUT / DELETE | `/api/readers/{id}` | Sửa / xóa khi chưa có lịch sử |
| Reader | POST | `/api/readers/{id}/renew` | Gia hạn thẻ một năm |
| Borrow | POST | `/api/borrows` | `{readerId,bookId,borrowDays}`; cần Idempotency-Key |
| Borrow | PUT | `/api/borrows/{id}/return?damaged=false` | Trả sách, gọi lặp an toàn |
| Borrow | PUT | `/api/borrows/{id}/extend?days=7` | Gia hạn, cần Idempotency-Key |
| Borrow | GET | `/api/borrows` | Mảng phiếu đã tạo, đang trả hoặc đã trả |
| Borrow | GET | `/api/borrows/reader/{readerId}` | Phiếu theo độc giả |
| Borrow | GET | `/api/borrows/{id}` | Chi tiết phiếu |
| Borrow | GET | `/api/borrows/requests/{key}` | Tra operation sau lỗi/timeout, kể cả bị hủy |

Page từ 0, size từ 1 đến 100. Sort chỉ cho trường hợp lệ và hướng asc/desc. Các ràng buộc dữ liệu chi tiết được thể hiện trong OpenAPI ở `/v3/api-docs` và `/swagger-ui/index.html` mỗi server.

Tạo phiếu mượn từ 1 đến 30 ngày, gia hạn từ 1 đến 14 ngày. Key phải là UUID đầy đủ. Cùng key phải đi với cùng dữ liệu; thay payload trả 409. Gia hạn lặp cùng key không cộng ngày lần hai. Chỉ 201 khi tạo ACTIVE; chỉ 200 cho trả khi cả hai bên đã đồng bộ. Nếu trả chưa xong thì 503 và workflow RETURNING.

Response Borrow gồm `id,operationId,readerId,readerName,bookId,bookTitle,copyId,borrowDate,dueDate,returnDate,borrowDays,status,workflow,lastError,events`. Status nghiệp vụ: BORROWED, EXTENDED, OVERDUE, RETURNED. Khi tra operation chưa tạo được có PENDING/CANCELLED. Workflow: CREATING, ACTIVE, CANCELLING, CANCELLED, RETURNING, RETURNED. Operation chưa thành công không xuất hiện như phiếu mượn thành công trong danh sách.

## API nội bộ — chỉ backend gọi

Mọi request nội bộ cần `X-Internal-Key`. Không đưa header này vào frontend.

| Service | Method | Đường dẫn | Tác dụng |
| --- | --- | --- | --- |
| Reader | GET | `/internal/readers/{id}/eligibility` | Đọc điều kiện hiện tại |
| Reader | POST | `/internal/readers/{id}/reserve-slot` + Idempotency-Key | Giữ một suất theo operation; trả `{operationId,readerId,readerName,remainingSlots,active}` |
| Reader | POST | `/internal/readers/{id}/reservations/{key}/release` | Giải phóng đúng suất của operation |
| Book | POST | `/internal/books/{id}/checkout` + Idempotency-Key | Giữ một bản; trả `{copyId,barcode,bookId,title}` |
| Book | POST | `/internal/books/{id}/allocations/{key}/release?damaged=false` | Giải phóng đúng bản của operation |

Release gọi lặp không ảnh hưởng phiếu mới. Release đến trước reserve được ghi nhận để chặn reserve đến muộn. Khi hủy yêu cầu chưa tạo, 404 có thể coi là tài nguyên chưa tồn tại; khi trả phiếu đang có, 404 vẫn là lỗi cần kiểm tra, không tự báo trả thành công.

Trong LAB_MODE, API người dùng chưa xác thực. Ngoài LAB_MODE, backend đã chuẩn bị JWT, kiểm tra vai trò và quyền sở hữu; frontend chưa ghép Auth. Xem security-design của gói backend.


## Bổ sung bản 2.2

- Reader mặc định cổng 8084; cổng 8081 dành cho Auth của nhóm.
- Mỗi service có `GET /api/system/info` trả tên, version, labMode và authentication. Frontend chỉ mở thao tác ghi khi cả ba service xác nhận lab mode.
- `/api/v1/books`, `/api/v1/readers`, `/api/v1/borrows` là alias có version; các đường dẫn cũ `/api/...` vẫn hoạt động.
- `GET /internal/readers/{id}/profile` chỉ dành cho backend để kiểm tra liên kết userId khi dùng JWT.
- Trả sách không tìm thấy tài nguyên nội bộ đang giữ là lỗi cần xử lý; không trả thành công giả. Khi hủy yêu cầu chưa thành công, 404 nghĩa tài nguyên không tồn tại và không có gì cần giải phóng.
- Nếu tạo phiếu không tìm thấy sách/độc giả, Borrow hoàn tác rồi giữ nguyên mã lỗi 404. Thẻ bị khóa/hết hạn, hết hạn mức hoặc hết sách là 409.
- Nhận trả hỗ trợ `damaged=true`; gọi lặp cùng phiếu phải giữ nguyên điều kiện trả. Frontend hiện mặc định nhận trả sách bình thường; điều kiện hư hỏng có thể gọi từ Swagger/Postman.
- Không xóa sách/bản sách/độc giả đã có lịch sử mượn; dùng trạng thái LOST/DAMAGED/SUSPENDED để giữ lịch sử.
- Không tự sinh thêm bản sách khi restart; đầu sách copies=0 vẫn giữ 0.
