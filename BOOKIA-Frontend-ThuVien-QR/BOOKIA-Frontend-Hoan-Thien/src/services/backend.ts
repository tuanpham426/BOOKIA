import { request } from "./transport.js";
import type {
  Account,
  Book,
  BookInput,
  Connection,
  Copy,
  Loan,
  Page,
  Payment,
  PaymentConfig,
  Reader,
  ReaderInput,
  Session,
} from "../types";
function headers(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}
function account(value: any): Account {
  if (!value || !["CLIENT", "LIBRARIAN", "ADMIN"].includes(value.role) || value.id == null)
    throw new Error("Thông tin tài khoản trả về không hợp lệ.");
  return { id: String(value.id), username: value.username, fullName: value.fullName,
    role: value.role, email: "", createdAt: "" };
}
export interface ServiceStatus {
  service: string; url: string; ok: boolean; labMode?: boolean;
  authentication?: string; message: string;
}
async function pages<T>(
  base: string,
  path: string,
  signal: AbortSignal,
  token?: string,
): Promise<T[]> {
  const result: T[] = [];
  for (let page = 0; ; page++) {
    const data = (await request(
      base,
      `${path}${path.includes("?") ? "&" : "?"}page=${page}&size=100&sort=id,asc`,
      { signal, headers: headers(token) },
    )) as Page<T> | T[];
    if (Array.isArray(data)) return data;
    if (
      !data ||
      !Array.isArray(data.content) ||
      !Number.isInteger(data.totalPages)
    )
      throw new Error("Cấu trúc dữ liệu không đúng hợp đồng phân trang.");
    result.push(...data.content);
    if (page + 1 >= data.totalPages) return result;
    if (page >= 999)
      throw new Error(
        "Danh sách quá lớn cho chế độ tải hiện tại. Hãy dùng API phân trang theo màn hình.",
      );
  }
}
export const api = {
  bookPage: async (c: Connection, options: { title: string; category: string; sort: string; page: number; size: number }, signal: AbortSignal): Promise<Page<Book>> => {
    const params = new URLSearchParams(Object.entries(options).map(([key, value]) => [key, String(value)]));
    const data = await request(c.url, "/api/v1/books?" + params, { signal });
    if (!Array.isArray(data?.content) || !Number.isInteger(data.totalElements) || !Number.isInteger(data.totalPages))
      throw new Error("Book Service trả về dữ liệu phân trang không hợp lệ.");
    return data;
  },
  book: (c: Connection, id: number, signal?: AbortSignal): Promise<Book> =>
    request(c.url, `/api/v1/books/${id}`, { signal }) as Promise<Book>,
  statistics: (c: Connection, signal?: AbortSignal) =>
    request(c.url, "/api/v1/books/statistics", { signal }) as Promise<{
      totalBooks: number;
      averagePrice: number;
      totalCopies?: number;
      availableCopies?: number;
      booksByCategory?: Record<string, number>;
    }>,
  books: (c: Connection, signal: AbortSignal) =>
    pages<Book>(c.url, "/api/v1/books", signal),
  readers: (c: Connection, token: string, signal: AbortSignal) =>
    pages<Reader>(c.readerUrl, "/api/v1/readers", signal, token),
  reader: (c: Connection, userId: string, token: string, signal: AbortSignal) =>
    request(c.readerUrl, `/api/v1/readers/by-user/${encodeURIComponent(userId)}`, {
      signal,
      headers: headers(token),
    }) as Promise<Reader>,
  loans: (
    c: Connection,
    token: string,
    signal: AbortSignal,
    readerId?: number,
  ) =>
    request(
      c.borrowUrl,
      "/api/v1/borrows" + (readerId ? "/reader/" + readerId : ""),
      { signal, headers: headers(token) },
    ) as Promise<Loan[]>,
  copies: (c: Connection, id: number, signal: AbortSignal) =>
    request(c.url, `/api/v1/books/${id}/copies`, { signal }) as Promise<Copy[]>,
  saveBook: (c: Connection, token: string, value: BookInput, id?: number) =>
    request(c.url, "/api/v1/books" + (id ? "/" + id : ""), {
      method: id ? "PUT" : "POST",
      body: value,
      headers: headers(token),
    }),
  deleteBook: (c: Connection, token: string, id: number) =>
    request(c.url, `/api/v1/books/${id}`, {
      method: "DELETE",
      headers: headers(token),
    }),
  saveReader: (c: Connection, token: string, value: ReaderInput, id?: number) =>
    request(c.readerUrl, "/api/v1/readers" + (id ? "/" + id : ""), {
      method: id ? "PUT" : "POST",
      body: { ...value, phone: value.phone || null },
      headers: headers(token),
    }),
  renewReader: (c: Connection, token: string, id: number) =>
    request(c.readerUrl, `/api/v1/readers/${id}/renew`, {
      method: "POST",
      headers: headers(token),
    }),
  deleteReader: (c: Connection, token: string, id: number) =>
    request(c.readerUrl, `/api/v1/readers/${id}`, {
      method: "DELETE",
      headers: headers(token),
    }),
  addCopy: (c: Connection, token: string, id: number) =>
    request(c.url, `/api/v1/books/${id}/copies`, {
      method: "POST",
      headers: headers(token),
    }),
  updateCopy: (c: Connection, token: string, id: number, status: string) =>
    request(c.url, `/api/v1/books/copies/${id}/status`, {
      method: "PATCH",
      body: { status },
      headers: headers(token),
    }),
  verifyLab: async (c: Connection, signal: AbortSignal) => {
    const targets = [
      [c.url, "book-service"],
      [c.readerUrl, "reader-service"],
      [c.borrowUrl, "borrow-service"],
    ];
    for (const [url] of targets)
      if (!url)
        throw new Error(
          "Cần cấu hình đủ URL Book, Reader và Borrow để dùng chế độ thực hành.",
        );
    await Promise.all(
      targets.map(async ([url, expected]) => {
        const data = await request(url, "/api/system/info", { signal });
        if (
          data?.service !== expected ||
          data?.labMode !== true ||
          data?.authentication !== "DEFERRED"
        )
          throw new Error(
            `${expected} chưa bật LAB_MODE hoặc không đúng backend v2.`,
          );
      }),
    );
    return true;
  },
  createLoan: (
    c: Connection,
    readerId: number,
    bookId: number,
    borrowDays: number,
    operation: string,
    token = "",
  ) =>
    request(c.borrowUrl, "/api/v1/borrows", {
      method: "POST",
      headers: { ...headers(token), "Idempotency-Key": operation },
      body: { readerId, bookId, borrowDays },
    }) as Promise<Loan>,
  extendLoan: (c: Connection, id: number, days: number, operation: string, token = "") =>
    request(c.borrowUrl, `/api/v1/borrows/${id}/extend?days=${days}`, {
      method: "PUT",
      headers: { ...headers(token), "Idempotency-Key": operation },
    }) as Promise<Loan>,
  returnLoan: (c: Connection, id: number, token = "", damaged = false) =>
    request(c.borrowUrl, `/api/v1/borrows/${id}/return?damaged=${damaged}`, {
      method: "PUT",
      headers: headers(token),
    }) as Promise<Loan>,
  // ---- Thanh toán phí mượn (Borrow Service) ----
  payments: (c: Connection, token: string, signal?: AbortSignal, readerId?: number) =>
    request(
      c.borrowUrl,
      readerId ? `/api/v1/borrows/reader/${readerId}/payments` : "/api/v1/payments",
      { headers: headers(token), signal },
    ) as Promise<Payment[]>,
  payment: (c: Connection, token: string, loanId: number) =>
    request(c.borrowUrl, `/api/v1/borrows/${loanId}/payment`, { headers: headers(token) }) as Promise<Payment>,
  notifyPayment: (c: Connection, token: string, loanId: number) =>
    request(c.borrowUrl, `/api/v1/borrows/${loanId}/payment/notify`, {
      method: "POST",
      headers: headers(token),
    }) as Promise<Payment>,
  confirmPayment: (c: Connection, token: string, loanId: number) =>
    request(c.borrowUrl, `/api/v1/borrows/${loanId}/payment/confirm`, {
      method: "POST",
      headers: headers(token),
    }) as Promise<Payment>,
  backfillPayments: (c: Connection, token: string) =>
    request(c.borrowUrl, "/api/v1/payments/backfill", {
      method: "POST",
      headers: headers(token),
    }) as Promise<{ created: number; skipped: number }>,
  paymentConfig: (c: Connection, token: string, signal?: AbortSignal) =>
    request(c.borrowUrl, "/api/v1/payment-config", { headers: headers(token), signal }) as Promise<PaymentConfig>,
  operation: (c: Connection, operation: string, token = "") =>
    request(c.borrowUrl, `/api/v1/borrows/requests/${operation}`, { headers: headers(token) }) as Promise<Loan>,
  inspect: async (c: Connection, signal?: AbortSignal): Promise<ServiceStatus[]> =>
    Promise.all([[c.authUrl, "auth-service"], [c.url, "book-service"],
      [c.readerUrl, "reader-service"], [c.borrowUrl, "borrow-service"]].map(async ([url, service]) => {
      try {
        if (!url) throw new Error("Chưa có địa chỉ dịch vụ.");
        const data = await request(url, "/api/system/info", { signal, timeout: 5000 });
        if (data?.service !== service || data?.status !== "UP")
          throw new Error("Địa chỉ không trả về đúng " + service + ".");
        return { service, url, ok: true, labMode: data.labMode,
          authentication: data.authentication,
          message: data.labMode ? "Đang mở chế độ thực hành" : "Sẵn sàng · JWT" };
      } catch (e) {
        if (signal?.aborted) throw e;
        return { service, url, ok: false, message: (e as Error).message };
      }
    })),
  me: async (c: Connection, token: string): Promise<Account> =>
    account(await request(c.authUrl, "/api/v1/auth/me", { headers: headers(token) })),
  login: async (c: Connection, username: string, password: string): Promise<Session> => {
    const data = await request(c.authUrl, "/api/v1/auth/login", {
      method: "POST", body: { username: username.trim(), password },
    });
    if (!data?.accessToken || data.tokenType !== "Bearer" || !(data.expiresInSeconds > 0))
      throw new Error("Auth Service trả về phiên đăng nhập không hợp lệ.");
    const expiresAt = Date.now() + data.expiresInSeconds * 1000;
    const user = await api.me(c, data.accessToken);
    return { user, accessToken: data.accessToken, expiresAt };
  },
  register: async (c: Connection, fullName: string, username: string, password: string) =>
    account(await request(c.authUrl, "/api/v1/auth/register", {
      method: "POST", body: { fullName, username, password },
    })),
  users: async (c: Connection, token: string, signal: AbortSignal): Promise<Account[]> => {
    const data = await request(c.authUrl, "/api/v1/auth/accounts", { signal, headers: headers(token) });
    if (!Array.isArray(data)) throw new Error("Danh sách tài khoản không hợp lệ.");
    return data.map(account);
  },
  createAccount: async (c: Connection, token: string, value: {
    username: string; fullName: string; password: string; role: Account["role"];
  }) => account(await request(c.authUrl, "/api/v1/auth/accounts", {
    method: "POST", headers: headers(token), body: value,
  })),
  deleteCopy: (c: Connection, token: string, id: number) =>
    request(c.url, `/api/v1/books/copies/${id}`, { method: "DELETE", headers: headers(token) }),
};
