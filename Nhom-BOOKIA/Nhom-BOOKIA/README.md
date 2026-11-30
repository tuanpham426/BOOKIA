# BOOKIA – triển khai Docker (TH8)

Gồm: Service Registry (Eureka), Auth, Book, Reader, Borrow; mỗi service Java một database PostgreSQL riêng có volume. Borrow (Consumer) gọi Book và Reader bằng Service ID qua Eureka.

## Yêu cầu
Docker Desktop (hoặc Docker Engine + Compose v2). Không cần cài Java hay Maven: image tự build JAR.

## Chạy
```bash
cp .env.example .env     # sửa mật khẩu, JWT_SECRET, INTERNAL_KEY
docker compose up -d --build
docker compose ps
```
- Eureka: http://localhost:8761
- Auth: http://localhost:8081/actuator/health
- Book: http://localhost:8080/actuator/health, Reader: http://localhost:8084/actuator/health, Borrow: http://localhost:8086/actuator/health
- Frontend: trong màn hình Kết nối dịch vụ, nhập `http://localhost:8080`, `:8084`, `:8086` (Auth `:8081`)

Với `SEED_DATA=true`, DB trống sẽ có tài khoản mẫu (xem `source-code/auth-service/.../DataSeeder.java`) và sách mẫu. Chỉ dùng khi demo.

## Cấu trúc nộp bài (Bài kiểm tra số 2)
- `source-code/`: service-registry, auth-service, book-service, reader-service, borrow-service
- `docs/report.docx`: báo cáo nháp (xuất PDF sau khi điền minh chứng); `docs/theory/`: Câu 1
- `docs/architecture/`: sơ đồ (.png và .dot nguồn), `docs/api/`, `docs/testing/`, `docs/demo-script.md`
- `postman/collection.json`: bộ test chế độ bảo mật; `collection-lab.json`: chế độ lab

## Tài liệu
- `docs/architecture/service-table.md`: bảng dịch vụ
- `docs/operation/operation-guide.md`: vận hành, log, restart, backup
- `docs/operation/failure-analysis.md`: lỗi thường gặp
- `docs/testing/*.md`: kịch bản kiểm thử (chưa có kết quả)
- `docs/legacy/`: tài liệu và Postman của các bài trước

## Lưu ý
- Không dùng `docker compose down -v` nếu muốn giữ dữ liệu.
- Chạy cục bộ không Docker: Eureka tắt mặc định (`EUREKA_ENABLED=false`).
- Mã nguồn chưa được build trong môi trường soạn thảo này; lần đầu `up --build` có thể lộ lỗi phiên bản cần chỉnh.
