# Đối chiếu phần frontend

TH1–TH5 dùng ví dụ phòng khám/đặt vé. Bản này áp dụng nguyên tắc của tài liệu vào thư viện BOOKIA theo yêu cầu người dùng. Các yêu cầu trong PDF là tiêu chí tham khảo, không mở rộng phạm vi sang chỉnh sửa backend hay viết báo cáo toàn hệ thống.

| Tài liệu | Phần frontend đã thực hiện | Minh chứng mã nguồn |
| --- | --- | --- |
| TH1 — REST/CRUD | Danh mục, chi tiết, thêm/sửa/xóa sách và độc giả; form validation; phản hồi lỗi | features/Catalog.tsx, Readers.tsx, services/backend.ts |
| TH2 — giao tiếp dịch vụ | Gửi nghiệp vụ mượn qua Borrow; hiển thị lỗi đích/timeout; thử lại có key; theo dõi kết quả | state/LibraryContext.tsx, features/Loans.tsx, services/transport.js |
| TH3 — REST nâng cao | /api/v1; tìm tên/lọc thể loại/sắp xếp/phân trang server; trạng thái tải/rỗng/lỗi; liên kết Swagger | features/Catalog.tsx, Workspace.tsx, docs/API.md |
| TH4 — dữ liệu và nhất quán | Chế độ thật đọc/ghi qua API, refetch sau thay đổi; không giả lập thành công; cache tách khỏi demo | state/LibraryContext.tsx |
| TH5 — JWT và phân quyền | Đăng nhập/đăng ký, Bearer, ba vai trò, dữ liệu của chính mình, 401/403, hết phiên | features/AuthPage.tsx, app/App.tsx, tests/auth.test.mjs |
| Kiểm tra 1 — API và demo | Hơn 3 API nghiệp vụ, tài liệu request/response, luồng liên dịch vụ từ phía client, test frontend và kịch bản demo | docs/API.md, DEMO.md, QA.md; tests/ |

Phạm vi còn thuộc backend/báo cáo của toàn hệ thống: triển khai controller/service, Entity/Repository/JPA, transaction và CSDL bền vững; broker bất đồng bộ; xác thực chữ ký JWT và quyền sở hữu thực sự; dữ liệu tồn kho/hạn mức liên dịch vụ; kiểm thử bảo mật API thật; sơ đồ/mô hình và báo cáo 10–15 trang, video demo. Không thể kết luận các mục này hoàn tất chỉ từ frontend.

Các chức năng trình bày của phía client đã được xây dựng theo các hợp đồng trong ZIP. Chưa chạy bốn Java service và CSDL thật để xác nhận tích hợp end-to-end. Không dùng kết quả mock để thay cho bằng chứng API/backend của bài Kiểm tra 1.
