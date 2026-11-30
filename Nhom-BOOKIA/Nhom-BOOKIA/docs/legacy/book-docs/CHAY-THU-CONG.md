# Chạy bằng lệnh trực tiếp

Build tại thư mục backend: `.\mvnw.cmd -B -ntp package`.

Trong **mỗi cửa sổ PowerShell**, đặt các biến sau. Thay khóa ví dụ bằng một chuỗi ngẫu nhiên riêng, ít nhất 32 ký tự, giống nhau giữa ba backend:

```powershell
$env:INTERNAL_KEY = 'THAY_BANG_KHOA_NGAU_NHIEN_RIENG_CUA_NHOM'
$env:LAB_MODE = 'true'
$env:AUTH_ENABLED = 'false'
$env:SEED_DATA = 'true'
$env:BOOK_SERVICE_URL = 'http://127.0.0.1:8080'
$env:READER_SERVICE_URL = 'http://127.0.0.1:8084'
```

Cửa sổ 1:

```powershell
cd book-service
java -jar target/book-service-2.2.0.jar
```

Cửa sổ 2:

```powershell
cd reader-service
java -jar target/reader-service-2.2.0.jar
```

Cửa sổ 3:

```powershell
cd borrow-service
java -jar target/borrow-service-2.2.0.jar
```

Khi chuyển sang LAN, đặt thêm BIND_ADDRESS và CORS_ORIGINS theo hướng dẫn liên máy trước khi chạy Java. Dữ liệu nằm trong thư mục làm việc của từng service; giữ nguyên thư mục đó giữa các lần chạy.
