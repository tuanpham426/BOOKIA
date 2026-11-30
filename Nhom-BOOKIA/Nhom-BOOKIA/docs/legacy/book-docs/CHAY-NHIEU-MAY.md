# Chạy liên máy

## 1. Tạo cấu hình chung

Giải nén gói backend trên cả ba máy. Chạy `scripts/Init-Config.ps1` trên một máy trước, rồi chia sẻ riêng `INTERNAL_KEY` cho hai thành viên backend còn lại. Nếu từng máy đã tự sinh khóa khác nhau, sửa lại cho giống nhau. Không gửi khóa vào web, source frontend hoặc commit Git.

Ví dụ cấu hình `config/common.env` trên cả ba máy:

```dotenv
INTERNAL_KEY=KHOA_NGAU_NHIEN_DA_SINH_CUA_NHOM
LAB_MODE=true
AUTH_ENABLED=false
BIND_ADDRESS=0.0.0.0
BOOK_SERVICE_URL=http://192.168.1.10:8080
READER_SERVICE_URL=http://192.168.1.11:8084
CORS_ORIGINS=http://192.168.1.13:5173,http://localhost:5173
SEED_DATA=true
```

Thay các IP bằng IPv4 thực tế từ `ipconfig`. Mỗi khóa phải có ít nhất 32 ký tự; dùng nguyên khóa do Init-Config sinh, không dùng dòng mô tả trong ví dụ. CORS là **origin của máy phục vụ frontend**, không phải địa chỉ các API. Nếu mở web qua IP máy frontend, origin localhost không thay thế được origin IP.

## 2. Chạy service tương ứng

Máy A chạy `Start-Service.ps1 -Service book`. Máy B chạy `-Service reader`. Máy C chạy `-Service borrow`. Nếu dùng PostgreSQL, thêm `-Postgres`; cấu hình DB riêng ở `config/book.env`, `reader.env`, `borrow.env`.

Chỉ cần build một lần trên một máy có JDK 21 rồi chuyển đúng JAR đã build sang máy chạy cùng service; hoặc build từ source ở từng máy. Khi build từ từng thư mục service vẫn cần giữ thư mục cha chứa parent `pom.xml`.

Cho phép cổng của service trên mạng Private trong firewall của máy đó. Bản bàn giao không tự thay firewall hoặc mở cổng trên máy người dùng.

## 3. Kiểm tra trước khi mở frontend

Từ máy C, kiểm tra được các URL của máy A/B:

```powershell
Invoke-RestMethod http://192.168.1.10:8080/api/system/info
Invoke-RestMethod http://192.168.1.11:8084/api/system/info
```

Từ máy frontend, kiểm tra được cả ba URL `/api/system/info`. Sau đó vào **Kết nối dịch vụ** và nhập đúng bộ ba Book/Reader/Borrow của cùng nhóm. Không ghép Book của một nhóm với Borrow đang trỏ sang Book của nhóm khác.

Chạy frontend bằng `npm ci`, `npm run dev`; mở qua HTTP LAN để gọi API HTTP LAN. Nếu dùng hosting HTTPS, API cũng phải có HTTPS phù hợp. Với ngrok, cập nhật URL mới vào cả cấu hình Borrow và frontend khi địa chỉ thay đổi, rồi khởi động lại Borrow.

## 4. Trình diễn

1. Chọn vai trò hiển thị Thủ thư; chọn/tạo một độc giả.
2. Tạo một đầu sách có hai bản.
3. Tạo hai phiếu cho hai độc giả: phải nhận hai `copyId` khác nhau.
4. Thử mượn lần ba khi hết bản: phải báo lỗi, không tăng hạn mức độc giả.
5. Nhận trả một phiếu: bản sách có thể mượn lại và hạn mức giảm đúng một.
6. Tắt Reader, tạo yêu cầu rồi bật lại: yêu cầu giữ nguyên mã và được khôi phục.
7. Tắt Book khi nhận trả: phiếu ở RETURNING, chỉ đổi RETURNED sau khi Book hoạt động lại.

Các thử nghiệm tự động đã chạy trên các tiến trình/HTTP/database độc lập cùng máy. Kết nối ba máy vật lý, IP DHCP và firewall của nhóm cần kiểm tra tại nơi trình diễn.
