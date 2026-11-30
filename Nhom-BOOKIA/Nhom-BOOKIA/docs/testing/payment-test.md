# Kiểm thử thanh toán phí mượn

Chạy sau khi Compose lên. Dùng tài khoản độc giả và thủ thư; điền "Kết quả" bằng bằng chứng thật.

| Mã | Tình huống | Thực hiện | Kỳ vọng | Kết quả |
| --- | --- | --- | --- | --- |
| PAY01 | Phí được lập khi mượn | Tạo phiếu mượn, rồi `GET /api/borrows/{id}/payment` | `UNPAID`, số tiền đúng công thức, `reference=BOOKIA PM000xx` | |
| PAY02 | Số tiền do server tính | Gửi body có thêm `amount` bất kỳ khi tạo phiếu | Bị bỏ qua; phí vẫn theo công thức | |
| PAY03 | Độc giả báo đã chuyển khoản | `POST .../payment/notify` bằng token độc giả | `PENDING`; gọi lại vẫn `PENDING` | |
| PAY04 | Độc giả không tự xác nhận | `POST .../payment/confirm` bằng token độc giả | 403 | |
| PAY05 | Thủ thư xác nhận | `POST .../payment/confirm` bằng token thủ thư | `PAID`, có `paidAt`, `confirmedBy` | |
| PAY06 | Không hạ trạng thái | `notify` sau khi `PAID` | Vẫn `PAID` | |
| PAY07 | Độc giả khác bị chặn | Token độc giả A gọi phí của phiếu độc giả B | 403 | |
| PAY08 | Bền vững sau restart | `docker compose restart borrow-service borrow-db` | Trạng thái phí còn nguyên | |
| PAY09 | Book dừng khi lập phí cũ | Dừng Book, `POST /api/payments/backfill` | Phiếu không lấy được giá được `skipped`, không lỗi 500 | |
