import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PropsWithChildren } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../services/backend";
import { localConnection } from "../services/config";
import { HttpError } from "../services/transport.js";
import {
  borrowFee,
  connectionScope,
  newRequestId,
  paymentReference,
} from "../domain/rules.mjs";
import { defaultPaymentSettings } from "../services/payments";
import type {
  Account,
  Book,
  BookInput,
  Connection,
  Copy,
  Loan,
  Mode,
  PayTarget,
  Payment,
  PaymentSettings,
  Reader,
  ReaderInput,
  Role,
  Session,
} from "../types";

function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function usePreference<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => stored(key, initial));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage can be unavailable */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function useLibraryStore() {
  const query = useQueryClient();
  const navigate = useNavigate();
  const mode: Mode = "live";
  const [dark, setDark] = usePreference("bookia.theme.v2", false);
  const [connections, setConnectionsState] = usePreference<Connection[]>(
    "bookia.connections.v5",
    [localConnection],
  );
  const [activeId, setActiveId] = usePreference("bookia.active.v5", localConnection.id);
  const [saved, setSaved] = usePreference<Record<string, number[]>>(
    "bookia.saved.v2",
    {},
  );

  // Thanh toán QR: trạng thái lưu theo kết nối trên trình duyệt này (xem docs/PAYMENT.md).
  const [payStore, setPayStore] = usePreference<
    Record<string, Record<string, Payment>>
  >("bookia.payments.v1", {});
  const [paySettingsStore, setPaySettings] =
    usePreference<PaymentSettings | null>("bookia.paysettings.v1", null);
  const localPaySettings: PaymentSettings = paySettingsStore ?? defaultPaymentSettings;

  // Persist session to localStorage so page refresh stays logged in
  const [session, setSessionState] = useState<Session | null>(() => {
    const s = stored<Session | null>("bookia.session.v4", null);
    if (s && s.expiresAt > Date.now()) return s;
    return null;
  });

  function setSession(val: Session | null) {
    setSessionState(val);
    try {
      if (val) localStorage.setItem("bookia.session.v4", JSON.stringify(val));
      else localStorage.removeItem("bookia.session.v4");
    } catch {
      /* storage error ignore */
    }
  }

  const [notice, setNotice] = useState("");
  const rawConnection = connections.find((c) => c.id === activeId) ?? localConnection;
  const connection: Connection = {
    ...rawConnection,
    // Cổng cũ 8082 (bản trước) -> tự chuyển về 8081 của auth-service hiện tại
    authUrl: rawConnection.authUrl === "http://localhost:8082" ? "http://localhost:8081" : rawConnection.authUrl,
  };
  const scope = connectionScope(connection);
  const privateScope = `${scope}|${session?.user.id ?? "guest"}`;
  const epoch = useRef(0);

  const pending = useRef<Record<string, string>>(
    stored("bookia.pending.v3", {}),
  );

  function operation(identity: string) {
    if (!pending.current[identity]) pending.current[identity] = newRequestId();
    try {
      localStorage.setItem(
        "bookia.pending.v3",
        JSON.stringify(pending.current),
      );
    } catch {
      /* Memory retry remains available. */
    }
    return pending.current[identity];
  }

  function complete(identity: string) {
    delete pending.current[identity];
    try {
      localStorage.setItem(
        "bookia.pending.v3",
        JSON.stringify(pending.current),
      );
    } catch {
      /* ignore */
    }
  }

  const systemQuery = useQuery({
    queryKey: ["services-v4", scope],
    enabled: !!connection,
    retry: false,
    refetchInterval: 15000,
    queryFn: ({ signal }) => api.inspect(connection, signal),
  });

  const businessServices = systemQuery.data?.filter(x => x.service !== "auth-service");
  const servicesReady = businessServices?.length === 3 && businessServices.every(x => x.ok);
  const token = session?.accessToken ?? "";
  const role: Role = session?.user.role ?? "CLIENT";
  const staff = Boolean(session && (role === "ADMIN" || role === "LIBRARIAN"));
  const canWrite = Boolean(session);

  const booksQuery = useQuery({
    queryKey: ["books-v2", scope],
    enabled: !!connection?.url,
    queryFn: ({ signal }) => api.books(connection, signal),
  });

  const readersQuery = useQuery({
    queryKey: ["readers-v4", privateScope],
    enabled: !!connection?.readerUrl && staff && !!token,
    queryFn: ({ signal }) => api.readers(connection, token, signal),
  });

  const ownReaderQuery = useQuery({
    queryKey: ["own-reader-v4", privateScope],
    enabled: !!session && !!connection?.readerUrl && !!token,
    retry: false,
    queryFn: ({ signal }) => api.reader(connection, session!.user.id, token, signal),
  });

  const readers = staff ? (readersQuery.data ?? []) : ownReaderQuery.data ? [ownReaderQuery.data] : [];
  const reader = ownReaderQuery.data ?? undefined;
  const account: Account | null = session?.user ?? null;
  const books = booksQuery.data ?? [];

  const loansQuery = useQuery({
    queryKey: ["loans-v4", privateScope, staff, reader?.id],
    enabled: !!session && !!connection?.borrowUrl && !!token && (staff || !!reader),
    refetchInterval: 10000,
    queryFn: ({ signal }) =>
      api.loans(connection, token, signal, staff ? undefined : reader!.id),
  });

  const loans = session ? (loansQuery.data ?? []) : [];
  const mine = reader ? loans.filter((l) => l.readerId === reader.id) : (staff ? [] : loans);
  const savedIds = saved[privateScope] ?? [];

  // Thanh toán: khi đã kết nối Borrow Service thì trạng thái lấy từ server (bền vững, dùng chung
  // mọi thiết bị); chưa kết nối thì dùng bản lưu trên trình duyệt (xem docs/PAYMENT.md).
  const live = !!connection?.borrowUrl && !!token;
  const paymentsQuery = useQuery({
    queryKey: ["payments-v1", privateScope, staff, reader?.id],
    enabled: !!session && live && (staff || !!reader),
    refetchInterval: 10000,
    queryFn: ({ signal }) =>
      api.payments(connection, token, signal, staff ? undefined : reader!.id),
  });
  const payConfigQuery = useQuery({
    queryKey: ["payment-config-v1", scope],
    enabled: !!session && live,
    staleTime: 5 * 60 * 1000,
    queryFn: ({ signal }) => api.paymentConfig(connection, token, signal),
  });
  const serverPayments: Record<string, Payment> = Object.fromEntries(
    (paymentsQuery.data ?? []).map((p) => [String(p.loanId), p]),
  );
  const localPayments: Record<string, Payment> = payStore[scope] ?? {};
  const payments: Record<string, Payment> = live ? serverPayments : localPayments;
  const serverPayConfig = payConfigQuery.data?.configured ? payConfigQuery.data : null;
  const paySettings: PaymentSettings = serverPayConfig
    ? {
        bankBin: serverPayConfig.bankBin,
        accountNo: serverPayConfig.accountNo,
        accountName: serverPayConfig.accountName,
      }
    : localPaySettings;
  const paySettingsSource: "server" | "local" = serverPayConfig ? "server" : "local";

  async function refreshPayments() {
    await query.invalidateQueries({ queryKey: ["payments-v1"] });
  }

  function feeOf(target: Pick<PayTarget, "bookId" | "borrowDays">) {
    const price = books.find((b) => b.id === target.bookId)?.price ?? 0;
    return borrowFee(price, target.borrowDays);
  }

  function newPayment(target: PayTarget): Payment {
    return {
      loanId: target.id,
      amount: feeOf(target),
      status: "UNPAID",
      reference: paymentReference(target.id),
      createdAt: new Date().toISOString(),
    };
  }

  function patchPayments(
    change: (current: Record<string, Payment>) => Record<string, Payment>,
  ) {
    setPayStore((all) => ({ ...all, [scope]: change(all[scope] ?? {}) }));
  }

  /** Bản xem trước (không lưu) — dùng khi hiển thị phiếu chưa có bản ghi thanh toán. */
  function previewPayment(target: PayTarget): Payment {
    return payments[String(target.id)] ?? newPayment(target);
  }

  function ensurePayments(targets: PayTarget[]) {
    if (live) {
      // Server lập phí khi phiếu ACTIVE; GET lấy khoản phí (hoặc lập nếu là phiếu cũ chưa có).
      const missing = targets.filter((t) => !payments[String(t.id)]);
      if (missing.length)
        void Promise.allSettled(missing.map((t) => api.payment(connection, token, t.id))).then(
          refreshPayments,
        );
      return;
    }
    patchPayments((cur) => {
      const next = { ...cur };
      for (const target of targets)
        if (!next[String(target.id)]) next[String(target.id)] = newPayment(target);
      return next;
    });
  }

  async function backfillPayments(
    targets: PayTarget[],
  ): Promise<{ created: number; skipped: number }> {
    if (live) {
      const result = await api.backfillPayments(connection, token);
      await refreshPayments();
      return result;
    }
    ensurePayments(targets);
    return { created: targets.length, skipped: 0 };
  }

  async function markPaymentPending(loanId: number): Promise<void> {
    if (live) {
      await api.notifyPayment(connection, token, loanId);
      await refreshPayments();
      return;
    }
    patchPayments((cur) => {
      const item = cur[String(loanId)];
      return item && item.status === "UNPAID"
        ? { ...cur, [String(loanId)]: { ...item, status: "PENDING" } }
        : cur;
    });
  }

  async function confirmPayment(loanId: number): Promise<void> {
    if (!staff)
      throw new Error("Chỉ Thủ thư/Quản trị viên được xác nhận đã nhận tiền.");
    if (live) {
      await api.confirmPayment(connection, token, loanId);
      await refreshPayments();
      return;
    }
    patchPayments((cur) => {
      const item = cur[String(loanId)];
      return item
        ? {
            ...cur,
            [String(loanId)]: {
              ...item,
              status: "PAID",
              paidAt: new Date().toISOString(),
              confirmedBy: session?.user.fullName ?? "",
            },
          }
        : cur;
    });
  }

  const usersQuery = useQuery({
    queryKey: ["users-v4", privateScope],
    enabled: !!session && role === "ADMIN" && !!connection?.authUrl && !!token,
    queryFn: ({ signal }) => api.users(connection, token, signal),
  });

  const users: Account[] = role === "ADMIN" && session ? (usersQuery.data ?? []) : [];

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function resetSession() {
    epoch.current++;
    setSession(null);
    await query.cancelQueries();
    query.removeQueries({
      predicate: (item) => item.queryKey[0] !== "books-v2",
    });
  }

  async function setMode(_val: Mode) {
    // Demo is removed, always live
  }

  async function chooseConnection(id: string) {
    await resetSession();
    setActiveId(id);
  }

  async function setConnections(value: Connection[]) {
    await resetSession();
    setConnectionsState(value);
  }

  async function login(username: string, password: string): Promise<Account> {
    if (!connection?.authUrl) throw new Error("Chưa cấu hình Auth Service.");
    const currentEpoch = epoch.current;
    const next = await api.login(connection, username, password);
    if (currentEpoch !== epoch.current) throw new Error("Kết nối đã thay đổi. Vui lòng đăng nhập lại.");
    await query.cancelQueries();
    query.removeQueries();
    setSession(next);
    return next.user;
  }

  async function logout() {
    await resetSession();
  }

  useEffect(() => {
    if (!session) return;
    const expire = () => {
      void resetSession().then(() => navigate("/session-expired", { replace: true }));
    };
    const timer = setTimeout(expire, Math.max(0, session.expiresAt - Date.now()));
    const unauthorized = (event: Event) => {
      if ((event as CustomEvent).detail?.token === session.accessToken) expire();
    };
    window.addEventListener("bookia:unauthorized", unauthorized);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("bookia:unauthorized", unauthorized);
    };
  }, [session]);

  function requireAdmin() {
    if (!canWrite || !staff || !connection)
      throw new Error("Cần đăng nhập bằng tài khoản Thủ thư/Quản trị viên và kết nối dịch vụ.");
    return { connection, token };
  }

  async function invalidate() {
    await query.invalidateQueries();
  }

  async function saveBook(input: BookInput, id?: number) {
    const a = requireAdmin();
    await api.saveBook(a.connection, a.token, input, id);
    await invalidate();
  }

  async function deleteBook(id: number) {
    const a = requireAdmin();
    await api.deleteBook(a.connection, a.token, id);
    await invalidate();
  }

  async function saveReader(input: ReaderInput, id?: number) {
    const a = requireAdmin();
    await api.saveReader(a.connection, a.token, input, id);
    await invalidate();
  }

  async function renewReader(id: number) {
    const a = requireAdmin();
    await api.renewReader(a.connection, a.token, id);
    await invalidate();
  }

  async function deleteReader(id: number) {
    const a = requireAdmin();
    await api.deleteReader(a.connection, a.token, id);
    await invalidate();
  }

  async function addCopy(bookId: number) {
    const a = requireAdmin();
    await api.addCopy(a.connection, a.token, bookId);
    await invalidate();
  }

  async function updateCopy(id: number, status: Copy["status"]) {
    const a = requireAdmin();
    await api.updateCopy(a.connection, a.token, id, status);
    await invalidate();
  }

  async function deleteCopy(id: number) {
    const a = requireAdmin();
    await api.deleteCopy(a.connection, a.token, id);
    await invalidate();
  }

  function borrowReady() {
    if (!canWrite || !connection)
      throw new Error("Vui lòng đăng nhập và kiểm tra kết nối các dịch vụ.");
  }

  async function createLoan(readerId: number, bookId: number, days: number) {
    borrowReady();
    if (!staff && readerId !== reader?.id)
      throw new Error("Bạn chỉ được mượn sách bằng hồ sơ liên kết với tài khoản của mình.");
    const identity = `${privateScope}|create|${readerId}|${bookId}|${days}`;
    const key = operation(identity);
    try {
      const row = await api.createLoan(
        connection,
        readerId,
        bookId,
        days,
        key,
        token,
      );
      if (row.workflow !== "ACTIVE" && row.workflow !== "RETURNED")
        throw new Error(`Phiếu chưa hoàn tất. Mã yêu cầu: ${key}`);
      complete(identity);
      ensurePayments([{ id: row.id, bookId, bookTitle: "", readerName: "", borrowDays: days }]);
      await invalidate();
      return row.id;
    } catch (error) {
      try {
        const row = await api.operation(connection, key, token);
        if (row.workflow === "ACTIVE" || row.workflow === "RETURNED") {
          complete(identity);
          ensurePayments([{ id: row.id, bookId, bookTitle: "", readerName: "", borrowDays: days }]);
          await invalidate();
          return row.id;
        }
        if (row.workflow === "CANCELLED") complete(identity);
      } catch {
        /* Keep key */
      }
      await invalidate();
      const message = (error as Error).message;
      throw new Error(
        message.includes(key)
          ? message
          : `${message} [Mã yêu cầu: ${key}. Giữ nguyên thông tin khi thử lại.]`,
      );
    }
  }

  async function extendLoan(id: number, days: number) {
    borrowReady();
    const identity = `${privateScope}|extend|${id}|${days}`;
    try {
      await api.extendLoan(connection, id, days, operation(identity), token);
      complete(identity);
    } finally {
      await invalidate();
    }
  }

  async function returnLoan(id: number, damaged = false) {
    borrowReady();
    if (!staff)
      throw new Error("Cần quyền thủ thư để xác nhận nhận sách trả.");
    try {
      const row = await api.returnLoan(connection, id, token, damaged);
      if (row.status !== "RETURNED")
        throw new Error("Phiếu đang chờ đồng bộ trả sách.");
    } finally {
      await invalidate();
    }
  }

  async function changePassword(_current: string, _next: string) {
    throw new Error("Auth Service hiện chưa hỗ trợ đổi mật khẩu tự động qua API. Vui lòng liên hệ Quản trị viên thư viện.");
  }

  const error = booksQuery.error?.message;

  return {
    mode,
    lab: false,
    secure: true,
    canWrite,
    token,
    serviceStatus: systemQuery.data ?? [],
    labReaderId: 0,
    setLabReaderId: () => {},
    labError: undefined,
    setMode,
    previewRole: role,
    setPreviewRole: () => {},
    dark,
    setDark,
    connections,
    setConnections,
    activeId,
    chooseConnection,
    connection,
    scope,
    role,
    account,
    session,
    staff,
    notice,
    notify: setNotice,
    books,
    readers,
    reader,
    loans,
    mine,
    users,
    copies: [] as Copy[],
    savedIds,
    payments,
    paySettings,
    paySettingsSource,
    backfillPayments,
    setPaySettings,
    previewPayment,
    ensurePayments,
    markPaymentPending,
    confirmPayment,
    toggleSaved: (id: number) =>
      setSaved({
        ...saved,
        [privateScope]: savedIds.includes(id)
          ? savedIds.filter((x) => x !== id)
          : [...savedIds, id],
      }),
    loading: booksQuery.isPending,
    error,
    readerError: ownReaderQuery.error instanceof HttpError && ownReaderQuery.error.status === 404
      ? "Tài khoản của bạn chưa được cấp thẻ thư viện. Hãy cung cấp Mã tài khoản Auth bên dưới cho Thủ thư để được cấp thẻ."
      : ownReaderQuery.error?.message,
    readersError: readersQuery.error?.message,
    loansError: loansQuery.error?.message,
    loansLoading: loansQuery.isLoading,
    readersLoading: readersQuery.isLoading,
    usersError: usersQuery.error?.message,
    usersLoading: usersQuery.isLoading,
    profileLoading: ownReaderQuery.isLoading,
    login,
    logout,
    saveBook,
    deleteBook,
    saveReader,
    renewReader,
    deleteReader,
    addCopy,
    updateCopy,
    deleteCopy,
    createLoan,
    extendLoan,
    returnLoan,
    changePassword,
    invalidate,
  };
}

type LibraryStore = ReturnType<typeof useLibraryStore>;
const LibraryContext = createContext<LibraryStore | null>(null);

export function LibraryProvider({ children }: PropsWithChildren) {
  const value = useLibraryStore();
  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("LibraryProvider is missing");
  return value;
}
