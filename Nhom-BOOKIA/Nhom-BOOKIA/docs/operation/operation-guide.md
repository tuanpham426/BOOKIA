# Hướng dẫn vận hành

## Khởi động lần đầu
```bash
cp .env.example .env        # rồi sửa mật khẩu và JWT_SECRET, INTERNAL_KEY (openssl rand -hex 32)
docker compose up -d --build
docker compose ps           # chờ các service ở trạng thái healthy
```
Mở http://localhost:8761: `AUTH-SERVICE` và `BOOK-SERVICE` phải hiện trong danh sách instance.

## Kiểm tra sức khỏe
```bash
curl http://localhost:8081/actuator/health   # {"status":"UP"}
curl http://localhost:8080/actuator/health
curl http://localhost:8761/actuator/health
```
Có ba mức cần phân biệt: container chạy (`docker compose ps`), ứng dụng sẵn sàng (`/actuator/health`, gồm kết nối DB), và nghiệp vụ dùng được (đăng nhập, xem sách qua API).

## Log
```bash
docker compose logs -f book-service
docker compose logs --tail=100 auth-service
```

## Dừng, khởi động lại
```bash
docker compose stop book-service
docker compose start book-service       # hoặc: docker compose restart book-service
docker compose down                     # dừng cả hệ thống, GIỮ dữ liệu
docker compose up -d                    # khởi động lại, dữ liệu còn
```
**Không dùng `docker compose down -v`** khi muốn giữ dữ liệu: lệnh này xóa volume.

## Kiểm tra dữ liệu bền vững
```bash
docker compose exec book-db psql -U bookia_book -d bookia_book -c "SELECT id,title FROM books;"
docker compose restart book-db
# chờ healthy rồi chạy lại truy vấn: dữ liệu phải còn
```

## Sao lưu / phục hồi một DB (tùy chọn)
```bash
docker compose exec -T book-db pg_dump -U bookia_book bookia_book > book-backup.sql
docker compose exec -T book-db psql -U bookia_book -d bookia_book < book-backup.sql
```
