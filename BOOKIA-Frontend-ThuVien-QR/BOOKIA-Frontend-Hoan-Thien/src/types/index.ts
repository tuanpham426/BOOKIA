export type Role = "CLIENT" | "LIBRARIAN" | "ADMIN";
export type Mode = "demo" | "live";
export type LoanStatus = "BORROWED" | "EXTENDED" | "OVERDUE" | "RETURNED";
export interface Book {
  id: number;
  title: string;
  author: string;
  category: string;
  publishedYear: number;
  price: number;
  totalCopies?: number;
  availableCopies?: number;
  description?: string;
}
export type BookInput = Omit<Book, "id" | "totalCopies" | "availableCopies"> & {
  copies?: number;
};
export interface Copy {
  id: number;
  bookId: number;
  barcode: string;
  status: "AVAILABLE" | "BORROWED" | "LOST" | "DAMAGED";
}
export interface Reader {
  id: number;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  cardNumber: string;
  status: "ACTIVE" | "SUSPENDED";
  cardIssuedDate: string;
  cardExpiryDate: string;
  maxBorrowLimit: number;
  currentBorrowed: number;
  remainingSlots: number;
}
export type ReaderInput = Pick<
  Reader,
  | "fullName"
  | "email"
  | "phone"
  | "address"
  | "maxBorrowLimit"
  | "status"
  | "userId"
>;
export interface Loan {
  operationId?: string;
  workflow?:
    | "CREATING"
    | "ACTIVE"
    | "CANCELLING"
    | "CANCELLED"
    | "RETURNING"
    | "RETURNED";
  lastError?: string | null;
  id: number;
  readerId: number;
  readerName: string;
  bookId: number;
  bookTitle: string;
  copyId?: number;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  borrowDays: number;
  status: LoanStatus;
  events?: { date: string; label: string }[];
}
export interface Account {
  id: string;
  username?: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}
export interface Session {
  user: Account;
  accessToken: string;
  expiresAt: number;
}
export interface Connection {
  id: string;
  name: string;
  url: string;
  profile: "paged" | "legacy";
  authUrl: string;
  readerUrl: string;
  borrowUrl: string;
  access?: "jwt" | "lab";
  checked?: string;
  error?: string;
}
export interface Page<T = Book> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID";
export interface Payment {
  loanId: number;
  amount: number;
  status: PaymentStatus;
  reference: string;
  createdAt: string;
  paidAt?: string | null;
  confirmedBy?: string | null;
}
export interface PaymentSettings {
  bankBin: string;
  accountNo: string;
  accountName: string;
}
export interface PaymentConfig extends PaymentSettings {
  configured: boolean;
}
export interface PayTarget {
  id: number;
  bookId: number;
  bookTitle: string;
  readerName: string;
  borrowDays: number;
}
