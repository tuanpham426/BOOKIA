# API contract: quy trình tích hợp Mượn sách

Hợp đồng đầy đủ của từng service nằm trong `docs/legacy/book-docs/API-CONTRACT.md` và Swagger (`/swagger-ui/index.html`). Tài liệu này chỉ nêu phần phục vụ quy trình tích hợp được chấm.

## Quy trình: tạo phiếu mượn (Consumer = borrow-service)

| Bước | Consumer → Provider | Điều kiện thành công | Lỗi và cách xử lý |
| --- | --- | --- | --- |
| 0 | Frontend → Borrow `POST /api/borrows` `{readerId, bookId, borrowDays}` + `Idempotency-Key` (UUID) | 201 khi phiếu ACTIVE | 400 dữ liệu/key sai |
| 1 | Borrow → Reader `POST /internal/readers/{id}/reserve-slot` + `X-Internal-Key` | 200 `{operationId, readerId, readerName, remainingSlots, active}` | 404 không có độc giả → trả 404; 409 thẻ khóa/hết hạn/hết hạn mức → hủy phiếu, trả 409 |
| 2 | Borrow → Book `POST /internal/books/{id}/checkout` + `Idempotency-Key` + `X-Internal-Key` | 200 `{copyId, barcode, bookId, title}` | 404 không có sách → hoàn tác bước 1, trả 404; 409 hết bản → hoàn tác bước 1, trả 409 |
| 3 | Borrow ghi ACTIVE, `dueDate` | | Provider không phản hồi hoặc timeout → 503, phiếu giữ CREATING, tự khôi phục bằng cùng key |

Mã lỗi thống nhất: `{timestamp, status, error, message, path, validationErrors?, operationId?}`. 403: sai khóa nội bộ; 502: hợp đồng/khóa liên service sai; 503: mất kết nối, timeout hoặc chờ đồng bộ.

## Địa chỉ Provider
Sau khi chuyển sang Service Discovery, Borrow gọi `http://reader-service/...` và `http://book-service/...` (Service ID đăng ký trên Eureka), không còn địa chỉ IP/cổng cố định.

## Endpoint vận hành (mọi service)

| Method | Đường dẫn | Kết quả |
| --- | --- | --- |
| GET | `/actuator/health` | `{"status":"UP"}`; DB lỗi thì `DOWN` (503) |
| GET | `/actuator/health/readiness`, `/liveness` | Trạng thái sẵn sàng/sống |
| GET | `/actuator/info` | Thông tin ứng dụng |
| GET | `/api/system/info` | Tên service, version, chế độ xác thực |

## Thanh toán phí mượn (Borrow Service)

Phí mượn = `max(3.000đ, 3% giá sách) × số tuần (làm tròn lên)`, làm tròn lên 1.000đ; do server tính, client không gửi số tiền. Khoản phí được lập khi phiếu chuyển ACTIVE (Book trả thêm `price` trong `checkout`); phiếu cũ chưa có phí được lập khi truy cập hoặc bằng `backfill`. Trạng thái một chiều: `UNPAID` → `PENDING` (độc giả báo đã chuyển khoản) → `PAID` (thủ thư xác nhận đã nhận tiền). Hệ thống chưa tự đối soát ngân hàng.

| Method | Đường dẫn | Quyền | Kết quả |
| --- | --- | --- | --- |
| GET | `/api/payment-config` | Đã đăng nhập | `{bankBin, accountNo, accountName, configured}` |
| GET | `/api/borrows/{id}/payment` | Chủ phiếu hoặc staff | Khoản phí của phiếu (404 nếu không có phiếu, 409 nếu phiếu chưa cho mượn) |
| POST | `/api/borrows/{id}/payment/notify` | Chủ phiếu hoặc staff | UNPAID → PENDING; gọi lặp an toàn, không hạ PAID |
| POST | `/api/borrows/{id}/payment/confirm` | Staff | → PAID, ghi `paidAt`, `confirmedBy`; gọi lặp giữ người xác nhận đầu |
| GET | `/api/borrows/reader/{readerId}/payments` | Chủ thẻ hoặc staff | Danh sách phí của độc giả |
| GET | `/api/payments?status=` | Staff | Mọi khoản phí, lọc theo `UNPAID`/`PENDING`/`PAID` |
| POST | `/api/payments/backfill` | Staff | `{created, skipped}`: lập phí cho phiếu đã cho mượn nhưng chưa có phí |

Mẫu phản hồi: `{"loanId":12,"amount":12000,"status":"PENDING","reference":"BOOKIA PM00012","createdAt":"2026-11-23T05:00:00Z","paidAt":null,"confirmedBy":null}`.
