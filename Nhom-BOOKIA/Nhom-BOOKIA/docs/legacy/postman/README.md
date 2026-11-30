# Dùng Postman

Import BOOKIA-Lab.postman_collection.json, thay ba biến Base URL theo các máy. Chạy lần lượt trong LAB_MODE. Collection tạo dữ liệu test riêng; request 06/07 dùng cùng operationId để chứng minh không tạo phiếu trùng.

Không tạo lại operationId giữa hai lần gửi lại cùng một thao tác chưa rõ kết quả. Để thử kịch bản outage/restart tự động, dùng tests/integration_smoke.py.

Collection JWT trong security-design/postman-collection.json dùng sau khi bật chế độ bảo mật. Điền token/ID của hai độc giả khác nhau; không điền mật khẩu hay internal key vào frontend.
