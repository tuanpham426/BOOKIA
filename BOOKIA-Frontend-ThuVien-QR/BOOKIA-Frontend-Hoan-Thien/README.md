# BOOKIA Frontend 3.0

Frontend React + TypeScript + Vite cho thư viện hướng dịch vụ. Giữ bố cục, màu hồng/tím, bìa sách và nhận diện của bản BOOKIA được cung cấp; tinh chỉnh trang người đọc, điều hướng, responsive và chuyển động. Chỉ thay đổi frontend. Không sửa hoặc đóng gói lại bốn backend Java hay các tài liệu gốc.

## Chạy nhanh

Cài Node.js 22.12+ (hoặc Node 24 LTS). Mở terminal tại thư mục này:

```sh
npm ci
npm run dev
```

Mở http://localhost:5173. Lần đầu ứng dụng mở **bản xem thử**, có dữ liệu mẫu và nhãn phân biệt rõ. Bản xem thử giúp duyệt giao diện mà không cần chạy Java.

```sh
npm test
npm run build
npm run preview
```

`dist/` là bản build sẵn. Phục vụ bằng HTTP; không nhấp đúp `dist/index.html`. Ứng dụng dùng HashRouter nên không cần rewrite URL cho các trang con. `npm run preview` hiển thị địa chỉ thực tế trong terminal.

## Kết nối bốn service thật

1. Khởi chạy các service theo hướng dẫn đi kèm từng ZIP backend của bạn.
2. Mở **Kết nối dịch vụ**, tạo/chọn cấu hình và kiểm tra kết nối.
3. Chọn chế độ **JWT** cho hệ thống bảo mật; dùng địa chỉ dưới đây nếu các service chạy cùng máy.
4. Mở trang đăng nhập, dùng **tên đăng nhập** và mật khẩu đã có trong Auth Service. Không có tài khoản quản trị mặc định trong frontend.
5. Đăng ký mới tạo tài khoản CLIENT. Sau khi đăng nhập, sao chép mã tài khoản ở Hồ sơ; thủ thư tạo/liên kết hồ sơ độc giả bằng mã này để người dùng có thể mượn.

| Service | Địa chỉ mặc định | Trách nhiệm |
| --- | --- | --- |
| Server 1 — Auth | http://localhost:8081 | Đăng nhập, đăng ký, tài khoản, vai trò |
| Server 2 — Book | http://localhost:8080 | Danh mục, bản sách, thống kê |
| Server 3 — Reader | http://localhost:8084 | Hồ sơ, thẻ, hạn mức |
| Server 4 — Borrow | http://localhost:8086 | Mượn, gia hạn, nhận trả |

Có thể sao chép `.env.example` thành `.env.local` và thay các URL trước khi chạy/build. Cấu hình đã lưu trong giao diện được ưu tiên. Trên LAN, thay localhost bằng IP máy chạy service; backend phải cho phép origin frontend và các header Authorization, Content-Type, Idempotency-Key theo cấu hình có sẵn của backend. Trang HTTPS không gọi được API HTTP do chính sách trình duyệt.

Chế độ LAB chỉ dành cho hệ thống thực hành đã bật LAB: người dùng phải chọn rõ và cả ba service nghiệp vụ phải báo `labMode=true`, `authentication=DEFERRED`. Không tự hạ từ JWT xuống LAB khi lỗi. Không nhập khóa JWT hoặc khóa nội bộ vào frontend.

## Chức năng

- Người đọc: tìm tên sách, lọc thể loại, sắp xếp, phân trang phía API; lưu sách; xem thẻ cá nhân; mượn và gia hạn; lịch sử và chi tiết phiếu; in/lưu phiếu PDF qua hộp thoại in của trình duyệt.
- Thủ thư: quản lý sách/bản sách, độc giả/thẻ, lập phiếu và nhận trả nguyên vẹn hoặc hư hỏng; thống kê dữ liệu đã tải.
- Quản trị: các chức năng thủ thư và xem/tạo tài khoản theo vai trò được Auth Service hỗ trợ.
- Thanh toán QR: sau khi mượn, hiện mã VietQR thu phí mượn (3% giá sách/tuần, tối thiểu 3.000đ); thủ thư xác nhận đã nhận tiền; trang **Thu phí & QR** thống kê đã thu/chờ/chưa thanh toán. Xem [docs/PAYMENT.md](docs/PAYMENT.md) (lưu ở Borrow Service khi đã kết nối; không tự đối soát ngân hàng).
- Phân loại sách: chip thể loại có số lượng, lọc theo khoảng giá (dưới 100k, 100–200k, 200–300k, từ 300k), sắp xếp giá tăng/giảm; trang **Thể loại & giá** tổng hợp số đầu sách, số bản, giá thấp/cao/trung bình.
- Quản lý khách hàng (độc giả): cấp/sửa/khóa thẻ, gia hạn thẻ, theo dõi phí đã/chưa thanh toán của từng độc giả.
- Giao diện: chế độ sáng/tối, hiển thị trên điện thoại, trạng thái tải/rỗng/lỗi, thông báo và xác nhận thao tác.

JWT chỉ nằm trong bộ nhớ: tải lại trang cần đăng nhập lại. Đăng xuất, hết hạn hoặc lỗi 401 từ yêu cầu có token sẽ xóa phiên và cache riêng tư. Lỗi 403 báo thiếu quyền, không đổi sang dữ liệu demo. Backend luôn là nơi quyết định quyền cuối cùng.

Danh sách đã lưu, tùy chọn giao diện và cấu hình kết nối lưu trên trình duyệt; không đồng bộ giữa thiết bị. Dữ liệu nghiệp vụ thật lấy qua API. Auth hiện không cung cấp đổi/khôi phục mật khẩu, refresh token, cập nhật vai trò hay thu hồi token khi logout; giao diện ghi rõ những giới hạn này.

## Tài liệu và minh chứng

- [Đối chiếu TH1–TH5 và Kiểm tra 1](docs/DOI-CHIEU-YEU-CAU.md)
- [Hợp đồng API frontend](docs/API.md)
- [Xác thực và phân quyền](docs/AUTH.md)
- [Kịch bản demo](docs/DEMO.md)
- [Kiểm thử và giới hạn xác minh](docs/QA.md)
- [Phạm vi thay đổi](docs/AUDIT.md)

Các kiểm thử tự động dùng phản hồi giả lập. Kiểm thử trình duyệt dùng API fixture cục bộ đúng cấu trúc hợp đồng, không phải bốn Java service đang chạy. Cần thực hiện kịch bản demo với backend và CSDL thật trước khi nộp minh chứng tích hợp của toàn hệ thống.
