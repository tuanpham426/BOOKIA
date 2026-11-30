# Kiến trúc

```mermaid
flowchart TD
  F["Frontend độc lập"] --> B["Book :8080"]
  F --> R["Reader :8084"]
  F --> L["Borrow :8086"]
  L -->|"HTTP + khóa service"| B
  L -->|"HTTP + khóa service"| R
  B --> BD[("Book DB")]
  R --> RD[("Reader DB")]
  L --> LD[("Borrow DB")]
```

Mỗi service sở hữu database riêng. Frontend không truy cập DB hoặc gọi API `/internal/**`.

## ERD cục bộ

```mermaid
erDiagram
  BOOKS ||--o{ BOOK_COPIES : contains
  BOOKS {
    bigint id PK
    varchar title
    varchar author
    varchar category
    integer published_year
    double price
  }
  BOOK_COPIES {
    bigint id PK
    bigint book_id FK
    varchar barcode UK
    varchar status
    varchar active_operation_id
    bigint version
  }
  BOOK_ALLOCATIONS {
    varchar operation_id PK
    bigint book_id
    bigint copy_id
    boolean released
    boolean damaged
  }
```

```mermaid
erDiagram
  READERS {
    bigint id PK
    varchar user_id UK
    varchar email UK
    varchar card_number UK
    varchar status
    date card_expiry_date
    integer max_borrow_limit
    integer current_borrowed
    bigint version
  }
  READER_RESERVATIONS {
    varchar operation_id PK
    bigint reader_id
    boolean reserved
    boolean released
  }
```

```mermaid
erDiagram
  BORROW_TRANSACTIONS ||--o{ BORROW_EXTENSIONS : extends
  BORROW_TRANSACTIONS {
    bigint id PK
    varchar operation_id UK
    bigint reader_id
    bigint book_id
    bigint copy_id
    date borrow_date
    date due_date
    date return_date
    varchar workflow
    integer failure_status
    varchar last_error
  }
  BORROW_EXTENSIONS {
    varchar operation_id PK
    bigint loan_id FK
    integer days
    date due_date
  }
```

Allocation/reservation là sổ thao tác giữ tài nguyên. Các khóa tham chiếu tài nguyên được giữ lại để chống request lặp và request đến muộn. Toàn bộ kiểu dữ liệu/ràng buộc chi tiết nằm trong các file SQL, kể cả trường snapshot bị lược khỏi sơ đồ cho gọn.

## Tính nhất quán

Book và Reader dùng transaction cục bộ cùng khóa hàng. Borrow ghi ý định xuống DB trước khi gọi HTTP. Khi đã giữ đủ tài nguyên mới xác nhận ACTIVE. Các trường hợp kết nối không rõ kết quả giữ CREATING để thực hiện lại cùng key. Từ chối nghiệp vụ chuyển CANCELLING; chỉ CANCELLED khi đã hoàn tác đủ hai bên.

Khi nhận trả, Borrow ghi RETURNING trước, giải phóng allocation rồi reservation, cuối cùng mới RETURNED. Job nền đọc các trạng thái chưa hoàn tất sau restart. Đây là tính nhất quán cuối cùng có sổ thao tác; `@Transactional` không bao trùm HTTP giữa các máy.

Các request tạo/gia hạn trên một Borrow được tuần tự hóa trong một tiến trình. Chạy một coordinator trên mỗi database Borrow; khi cần nhiều replica phải bổ sung lease/khóa phân tán trước khi mở rộng.
