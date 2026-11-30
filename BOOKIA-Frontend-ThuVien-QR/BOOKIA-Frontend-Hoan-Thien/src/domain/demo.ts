import { addDays, dateKey } from "./rules.mjs";
import type { Account, Book, Copy, Loan, Reader } from "../types";
const today = dateKey();
export const demoAccount: Account = {
  id: "demo-linh",
  fullName: "Nguyễn Thảo Linh",
  email: "linh@example.com",
  role: "CLIENT",
  createdAt: addDays(today, -120),
};
export const demoBooks: Book[] = [
  {
    id: 1,
    title: "The Art of Wonder",
    author: "Alex Rivera",
    category: "Nghệ thuật",
    publishedYear: 2023,
    price: 189000,
    description:
      "Một góc nhìn mới về sự sáng tạo và những điều nhỏ bé làm nên cuộc sống.",
  },
  {
    id: 2,
    title: "Atomic Habits",
    author: "James Clear",
    category: "Kỹ năng",
    publishedYear: 2018,
    price: 169000,
    description:
      "Những thay đổi nhỏ mỗi ngày tạo nên kết quả khác biệt theo thời gian.",
  },
  {
    id: 3,
    title: "Stay Curious",
    author: "Austin Kleon",
    category: "Sáng tạo",
    publishedYear: 2022,
    price: 145000,
    description:
      "Giữ sự tò mò, nuôi dưỡng ý tưởng và tìm cảm hứng trong những điều bình thường.",
  },
  {
    id: 4,
    title: "Đắc Nhân Tâm",
    author: "Dale Carnegie",
    category: "Kỹ năng",
    publishedYear: 2019,
    price: 86000,
    description:
      "Những bài học về giao tiếp, sự thấu hiểu và cách xây dựng những mối quan hệ tốt đẹp.",
  },
  {
    id: 5,
    title: "Nhà giả kim",
    author: "Paulo Coelho",
    category: "Văn học",
    publishedYear: 1988,
    price: 89000,
    description:
      "Hành trình theo đuổi ước mơ và lắng nghe những điều trái tim mách bảo.",
  },
  {
    id: 6,
    title: "Sapiens",
    author: "Yuval Noah Harari",
    category: "Lịch sử",
    publishedYear: 2011,
    price: 209000,
  },
  {
    id: 7,
    title: "Clean Code",
    author: "Robert C. Martin",
    category: "Công nghệ",
    publishedYear: 2008,
    price: 320000,
  },
  {
    id: 8,
    title: "Dế Mèn phiêu lưu ký",
    author: "Tô Hoài",
    category: "Văn học",
    publishedYear: 1941,
    price: 65000,
  },
];
export const demoReaders: Reader[] = [
  ["demo-linh", "Nguyễn Thảo Linh", "linh@example.com", "ACTIVE", 5, 0],
  ["demo-an", "Nguyễn Văn An", "an@example.com", "ACTIVE", 5, 0],
  ["demo-binh", "Trần Thị Bình", "binh@example.com", "SUSPENDED", 3, -15],
  ["demo-cuong", "Lê Văn Cường", "cuong@example.com", "ACTIVE", 5, 0],
  ["demo-mai", "Đỗ Thị Mai", "mai@example.com", "ACTIVE", 3, 12],
  ["demo-huy", "Phạm Gia Huy", "huy@example.com", "ACTIVE", 7, 0],
].map((r, i) => ({
  id: i + 1,
  userId: String(r[0]),
  fullName: String(r[1]),
  email: String(r[2]),
  status: r[3] as Reader["status"],
  maxBorrowLimit: Number(r[4]),
  currentBorrowed: 0,
  remainingSlots: Number(r[4]),
  phone: "0901234567",
  address: "Hà Nội",
  cardNumber: `LIB2026-${String(i + 1).padStart(6, "0")}`,
  cardIssuedDate: addDays(today, -120),
  cardExpiryDate: Number(r[5])
    ? addDays(today, Number(r[5]))
    : addDays(today, 245),
}));
export const demoLoans: Loan[] = [
  {
    id: 28,
    readerId: 1,
    bookId: 1,
    borrowDate: addDays(today, -4),
    dueDate: addDays(today, 10),
    status: "BORROWED",
    borrowDays: 14,
  },
  {
    id: 27,
    readerId: 1,
    bookId: 2,
    borrowDate: addDays(today, -12),
    dueDate: addDays(today, 9),
    status: "EXTENDED",
    borrowDays: 21,
  },
  {
    id: 26,
    readerId: 1,
    bookId: 3,
    borrowDate: addDays(today, -11),
    dueDate: addDays(today, 3),
    status: "BORROWED",
    borrowDays: 14,
  },
  {
    id: 25,
    readerId: 1,
    bookId: 4,
    borrowDate: addDays(today, -18),
    dueDate: addDays(today, -4),
    status: "OVERDUE",
    borrowDays: 14,
  },
  {
    id: 24,
    readerId: 1,
    bookId: 5,
    borrowDate: addDays(today, -35),
    dueDate: addDays(today, -21),
    status: "RETURNED",
    borrowDays: 14,
    returnDate: addDays(today, -24),
  },
  {
    id: 23,
    readerId: 2,
    bookId: 6,
    borrowDate: addDays(today, -6),
    dueDate: addDays(today, 8),
    status: "BORROWED",
    borrowDays: 14,
  },
  {
    id: 22,
    readerId: 4,
    bookId: 7,
    borrowDate: addDays(today, -3),
    dueDate: addDays(today, 11),
    status: "BORROWED",
    borrowDays: 14,
  },
  {
    id: 21,
    readerId: 5,
    bookId: 8,
    borrowDate: addDays(today, -30),
    dueDate: addDays(today, -16),
    status: "RETURNED",
    borrowDays: 14,
    returnDate: addDays(today, -19),
  },
].map(
  (l) =>
    ({
      ...l,
      readerName: demoReaders.find((r) => r.id === l.readerId)!.fullName,
      bookTitle: demoBooks.find((b) => b.id === l.bookId)!.title,
      copyId: l.bookId * 10 + 1,
      returnDate: l.returnDate ?? null,
      events: [
        { date: l.borrowDate, label: "Đã mượn sách" },
        ...(l.status === "EXTENDED"
          ? [{ date: addDays(today, -5), label: "Đã gia hạn thêm 7 ngày" }]
          : []),
        ...(l.returnDate
          ? [{ date: l.returnDate, label: "Thủ thư đã xác nhận nhận trả" }]
          : []),
      ],
    }) as Loan,
);
export const demoCopies: Copy[] = demoBooks.flatMap((book) =>
  Array.from(
    { length: 3 },
    (_, i) =>
      ({
        id: book.id * 10 + i + 1,
        bookId: book.id,
        barcode: `BK${String(book.id).padStart(5, "0")}-${String(i + 1).padStart(3, "0")}`,
        status: demoLoans.some(
          (l) => l.copyId === book.id * 10 + i + 1 && l.status !== "RETURNED",
        )
          ? "BORROWED"
          : "AVAILABLE",
      }) as Copy,
  ),
);
