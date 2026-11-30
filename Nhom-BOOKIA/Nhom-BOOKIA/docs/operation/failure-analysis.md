# Phân tích sự cố

Điền sau khi chạy thật các tình huống trong `docs/testing/operation-test.md`. Dưới đây là các lỗi thường gặp với kiến trúc này để đối chiếu khi gặp sự cố.

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Service không đăng ký được Eureka | `EUREKA_URL` trỏ `localhost`; trong container `localhost` là chính nó | Dùng `http://service-registry:8761/eureka/` |
| Frontend không gọi được API dù container chạy | `BIND_ADDRESS` mặc định 127.0.0.1 | Compose đã đặt `BIND_ADDRESS=0.0.0.0` |
| Service thoát ngay khi khởi động | Thiếu hoặc ngắn `JWT_SECRET`/`INTERNAL_KEY` (< 32 ký tự) | Sửa `.env`, `docker compose up -d` |
| Lỗi kết nối DB lúc khởi động | DB chưa sẵn sàng | Compose dùng `depends_on: service_healthy`; xem `docker compose logs <service>-db` |
| Mất dữ liệu sau khi dựng lại | Đã chạy `down -v` | Chỉ dùng `down`; khôi phục từ file backup |
| Trình duyệt báo CORS | `CORS_ORIGINS` không chứa origin của frontend | Sửa `.env`, restart service |
