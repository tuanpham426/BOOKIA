# Kiểm thử vận hành (Câu 2.5)

Tiền đề: `docker compose up -d --build`, các container `healthy`.

| Mã | Tình huống | Thực hiện | Kỳ vọng | Kết quả |
| --- | --- | --- | --- | --- |
| OP01 | Khởi động toàn hệ thống | `docker compose ps` + Eureka | Các container healthy | |
| OP02 | Health từng service | `curl http://localhost:8081/actuator/health` (và 8080, 8761) | `{"status":"UP"}` | |
| OP03 | Đọc log | `docker compose logs --tail=50 auth-service book-service` | Thấy dòng khởi động và đăng ký Eureka; không có mật khẩu/JWT trong log | |
| OP04 | Dừng một service | `docker compose stop book-service` | Auth vẫn UP; API Book không truy cập được | |
| OP05 | Khởi động lại service | `docker compose start book-service` | Health UP, API Book trả dữ liệu | |
| OP06 | Restart DB | `docker compose restart book-db`, rồi truy vấn lại | Dữ liệu sách còn; Book hồi phục kết nối | |
| OP07 | Dừng DB | `docker compose stop book-db`, gọi `/actuator/health` của Book | Health `DOWN`, log nêu lỗi kết nối DB | |
| OP08 | Khởi động lại cả hệ thống | `docker compose down` rồi `up -d` | Hệ thống chạy lại, dữ liệu còn (không dùng `-v`) | |

## Phân tích sự cố mẫu (điền sau khi chạy OP07)
- Nguyên nhân: …
- Ảnh hưởng: …
- Xử lý và phòng ngừa: …
