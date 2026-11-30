# Thanh toán phí mượn bằng QR

## Luồng nghiệp vụ

1. Độc giả (hoặc thủ thư tại quầy) tạo phiếu mượn. Phí mượn được tính tự động: `max(3.000đ, 3% giá sách) × số tuần mượn`, làm tròn lên 1.000đ (`borrowFee` trong `src/domain/rules.mjs`).
2. Ngay sau khi tạo phiếu, hộp thoại **Thanh toán phí mượn sách** hiện mã VietQR: ngân hàng, số tiền và nội dung `BOOKIA PM000xx` đã điền sẵn. Độc giả quét bằng ứng dụng ngân hàng.
3. Độc giả bấm **Tôi đã chuyển khoản** → trạng thái *Chờ xác nhận*.
4. Thủ thư kiểm tra tiền đã về, bấm **Xác nhận đã nhận tiền** (hộp thoại QR hoặc trang **Thu phí & QR**) → *Đã thanh toán*.

Trạng thái: `UNPAID` (chưa thanh toán) → `PENDING` (chờ xác nhận) → `PAID` (đã thanh toán). Chỉ vai trò Thủ thư/Quản trị viên được chuyển sang `PAID`.

## Cấu hình tài khoản nhận tiền

Cách 1 (dùng chung mọi thiết bị): điền `.env.local` trước khi chạy/build.

```
VITE_PAY_BANK_BIN=970422        # mã BIN ngân hàng
VITE_PAY_ACCOUNT_NO=0123456789
VITE_PAY_ACCOUNT_NAME=THU VIEN BOOKIA
```

Cách 2: mở **Thu phí & QR** → *Tài khoản nhận tiền* → Lưu. Giá trị này lưu trong trình duyệt đang dùng và ghi đè `.env`.

Mã BIN có sẵn trong danh sách chọn: Vietcombank 970436, VietinBank 970415, BIDV 970418, Agribank 970405, Techcombank 970407, MB 970422, ACB 970416, VPBank 970432, TPBank 970423, Sacombank 970403. Hãy tự kiểm tra lại BIN và số tài khoản bằng cách quét thử một giao dịch nhỏ trước khi dùng thật.

Mã QR lấy từ dịch vụ ảnh `img.vietqr.io`, nên cần có Internet. Nếu không tải được, hộp thoại vẫn hiện thông tin để chuyển khoản thủ công.

## Lưu ở đâu

- **Đã kết nối Borrow Service có Payment API** (bản trong gói `Nhom-BOOKIA`): khoản phí, trạng thái, người xác nhận và thời điểm xác nhận lưu trong `borrow-db`, dùng chung mọi thiết bị và còn nguyên sau restart. **Số tiền do server tính** từ giá sách; frontend chỉ hiển thị. Tài khoản nhận tiền lấy từ `PAY_BANK_BIN`, `PAY_ACCOUNT_NO`, `PAY_ACCOUNT_NAME` của Borrow (`GET /api/v1/payment-config`) nên mọi thiết bị cùng một mã QR.
- **Chưa có Payment API** (Borrow bản cũ) hoặc chưa đăng nhập: giao diện dùng bản lưu trong trình duyệt như trước (localStorage, tách theo kết nối), chỉ dùng để demo trên một máy.

## Giới hạn còn lại

- **Không tự đối soát ngân hàng.** Trạng thái "Đã thanh toán" do thủ thư xác nhận sau khi kiểm tra tiền đã về. Muốn tự động cần cổng đối soát (SePay, Casso, payOS…) gọi webhook về Borrow; phần này chưa làm.
- Phí chỉ tính theo giá sách và số tuần mượn; chưa có phí trễ hạn hay đền sách hỏng.

## API (Borrow Service)

| Method | Đường dẫn | Quyền |
| --- | --- | --- |
| GET | `/api/v1/payment-config` | Đã đăng nhập |
| GET | `/api/v1/borrows/{id}/payment` | Chủ phiếu hoặc thủ thư |
| POST | `/api/v1/borrows/{id}/payment/notify` | Chủ phiếu hoặc thủ thư (UNPAID → PENDING) |
| POST | `/api/v1/borrows/{id}/payment/confirm` | Thủ thư (→ PAID) |
| GET | `/api/v1/borrows/reader/{readerId}/payments` | Chủ thẻ hoặc thủ thư |
| GET | `/api/v1/payments?status=` | Thủ thư |
| POST | `/api/v1/payments/backfill` | Thủ thư (lập phí cho phiếu cũ) |

Chi tiết và mã lỗi: `docs/api/api-contract.md` trong gói `Nhom-BOOKIA`.
