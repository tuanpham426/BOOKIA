# Chuyển từ source cũ

Hai ZIP đầu vào chỉ có source/artefact build, không chứa file database đang dùng trên máy của nhóm. Bản này không tự đụng vào dữ liệu của máy người dùng.

H2 mặc định dùng thư mục `data/v2/`, tách khỏi đường dẫn cũ. Việc tách này tránh tự suy đoán `copyId` của các phiếu cũ vốn chỉ lưu `bookId`.

Nếu nhóm có dữ liệu thật:

1. Backup database cũ trước.
2. Nhập các đầu sách và hồ sơ độc giả vào schema mới, giữ bảng ánh xạ ID nếu ID thay đổi.
3. Đối chiếu từng phiếu đang mượn với bản vật lý thực tế. Chỉ khi biết đúng bản sách mới chuyển phiếu đang hoạt động.
4. Cập nhật đủ allocation, reservation và counters theo cùng operation. Không chỉ chép riêng bảng phiếu.
5. Chạy đối chiếu số bản đang mượn và hạn mức trước khi dùng chung.

Không có cách chuyển tự động an toàn từ `bookId` sang một `copyId` cụ thể khi dữ liệu cũ không lưu thông tin đó. Với dữ liệu mẫu phục vụ thực hành, nên tạo mới qua API.
