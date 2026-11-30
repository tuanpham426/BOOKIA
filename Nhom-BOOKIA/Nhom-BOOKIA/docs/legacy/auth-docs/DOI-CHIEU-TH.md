# Đối chiếu TH1–TH5 trong phạm vi bàn giao

| Nội dung | Vị trí/minh chứng | Trạng thái |
| --- | --- | --- |
| TH1 REST, JSON, CRUD, status và validation | Controller, DTO, exception handler, Postman | Có |
| TH2 gọi REST giữa dịch vụ, mất kết nối và timeout | Borrow → Book/Reader, integration_smoke.py | Có |
| TH2 demo message broker và so sánh hai framework | Ba service hiện tại cùng dùng Spring Boot | Không tuyên bố hoàn thành; cần bổ sung nếu nhóm nộp toàn bộ bài TH2 |
| TH3 search/filter/sort/page và API v1 | Book/Reader API, alias /api/v1, metadata trang | Có |
| TH3 Swagger và Postman | Swagger mỗi server, postman/ | Có |
| TH4 JPA, DB riêng, transaction cục bộ | Entity/Repository, migration SQL, PostgreSQL integration | Có |
| TH4 nghiệp vụ thật qua REST và DB | Phiếu mượn/copyId/hạn mức, test outage/restart | Có |
| TH4 ERD, quyền sở hữu và cấu trúc bảng | ARCHITECTURE.md, database/ | Có |
| TH5 bảo vệ API nội bộ | X-Internal-Key, kiểm thử 403 | Có |
| TH5 role + quyền sở hữu tại backend | Chế độ JWT, security-design/ | Có; kiểm thử bằng token riêng của test |
| TH5 đăng nhập, BCrypt, JWT | auth-service, docs/BAO-MAT.md, postman/BOOKIA-Security.postman_collection.json | Có (chưa chạy kiểm chứng trên máy nhóm); refresh/logout chưa có |
| Frontend gọi dữ liệu thật, không đổi phong cách đã chốt | BOOKIA-Frontend, chế độ LAN | Có |
| Ba máy vật lý và firewall tại lớp | Cấu hình được hỗ trợ, hướng dẫn LAN | Cần nhóm kiểm tra trên mạng thực tế |

Không thể đánh dấu toàn bộ TH5 là hoàn tất khi luồng đăng nhập thật chưa được phép ghép. Đây là phần tạm hoãn có chủ đích, không thay bằng đăng nhập giả.
