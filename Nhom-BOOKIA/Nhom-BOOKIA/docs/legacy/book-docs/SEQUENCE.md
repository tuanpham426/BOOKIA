# Sơ đồ tuần tự

Các sơ đồ dùng Mermaid (GitHub, VS Code và nhiều trình soạn thảo Markdown hiển thị trực tiếp).

## 1. Đăng nhập và gọi API có bảo vệ

```mermaid
sequenceDiagram
  autonumber
  actor U as Người dùng / Postman
  participant A as Auth :8081
  participant B as Borrow :8086
  U->>A: POST /api/auth/login {username, password}
  A->>A: BCrypt.matches(password, passwordHash)
  alt Sai thông tin
    A-->>U: 401 Sai tên đăng nhập hoặc mật khẩu
  else Đúng
    A-->>U: 200 {accessToken (JWT: sub, role, exp)}
  end
  U->>B: GET /api/borrows/{id} + Authorization: Bearer token
  B->>B: Kiểm tra chữ ký, exp, role
  alt Token thiếu / sai / hết hạn
    B-->>U: 401
  else Token hợp lệ nhưng không phải chủ phiếu (CLIENT)
    B-->>U: 403
  else Hợp lệ
    B-->>U: 200 phiếu mượn
  end
```

## 2. Mượn sách (Borrow gọi Reader và Book)

```mermaid
sequenceDiagram
  autonumber
  actor U as CLIENT / LIBRARIAN
  participant B as Borrow :8086
  participant BD as Borrow DB
  participant R as Reader :8084
  participant K as Book :8080
  U->>B: POST /api/borrows (Bearer JWT, Idempotency-Key)
  B->>B: Xác thực JWT, kiểm tra readerId thuộc về người gọi
  B->>BD: Ghi phiếu trạng thái CREATING (ý định)
  B->>R: POST /internal/readers/{id}/reserve-slot (X-Internal-Key)
  alt Thẻ bị khóa / hết hạn mức
    R-->>B: 409
    B->>BD: CANCELLING rồi CANCELLED
    B-->>U: 409
  else Reader không tồn tại
    R-->>B: 404
    B-->>U: 404
  else Reader không phản hồi / timeout
    B-->>U: 503 (giữ CREATING, tự khôi phục sau)
  else Giữ suất thành công
    R-->>B: 200
    B->>K: POST /internal/books/{id}/checkout (X-Internal-Key)
    alt Hết sách
      K-->>B: 409
      B->>R: Giải phóng suất (hoàn tác)
      B->>BD: CANCELLED
      B-->>U: 409
    else Còn bản sách
      K-->>B: 200 {copyId, title}
      B->>BD: ACTIVE, dueDate
      B-->>U: 201 Created
    end
  end
```

## 3. Trả sách

```mermaid
sequenceDiagram
  autonumber
  actor L as LIBRARIAN
  participant B as Borrow
  participant K as Book
  participant R as Reader
  L->>B: PUT /api/borrows/{id}/return (Bearer JWT)
  B->>B: Chỉ LIBRARIAN/ADMIN, CLIENT bị 403
  B->>B: Ghi RETURNING
  B->>K: Giải phóng bản sách
  B->>R: Giải phóng suất mượn
  alt Một bên lỗi
    B-->>L: 503 (giữ RETURNING, khôi phục sau)
  else Cả hai xác nhận
    B->>B: RETURNED, returnDate
    B-->>L: 200
  end
```
