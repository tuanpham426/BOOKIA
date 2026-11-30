import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bookmark,
  Check,
  Clock3,
  Library,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import {
  Dialog,
  Empty,
  Heading,
  SearchBox,
  Stat,
  formatDate,
  money,
  roleLabel,
} from "../components/UI";
import { normalizeUrl, request } from "../services/transport.js";
import { api } from "../services/backend";
import { daysUntil, loanStatus, newRequestId } from "../domain/rules.mjs";
import type { Account, Connection, Role } from "../types";

export function Dashboard({ statistics = false }: { statistics?: boolean }) {
  const s = useLibrary();
  const stats = useQuery({
    queryKey: ["stats-v2", s.scope],
    enabled: !!s.connection,
    queryFn: ({ signal }) =>
      api.statistics(s.connection, signal),
  });

  const categories = stats.data?.booksByCategory ?? s.books.reduce<Record<string, number>>(
    (a, b) => ({ ...a, [b.category]: (a[b.category] ?? 0) + 1 }),
    {},
  );

  const total = Object.values(categories).reduce((a, b) => a + b, 0);
  const active = s.loans.filter((l) => l.status !== "RETURNED");
  const overdue = active.filter((l) => loanStatus(l) === "OVERDUE");

  return (
    <>
      <Heading
        title={statistics ? "Dữ liệu kể câu chuyện" : "Tổng quan thư viện"}
        subtitle={
          statistics
            ? "Những con số trực quan từ danh mục sách và tình hình mượn trả."
            : "Một góc nhìn gọn gàng về toàn bộ hoạt động của BOOKIA."
        }
        action={
          <Link className="primary" to="/admin/borrowing">
            Quản lý mượn / trả
            <ArrowUpRight size={16} />
          </Link>
        }
      />
      <div className="stat-grid four">
        <Stat
          icon={<BookOpen size={22} />}
          label="Đầu sách"
          value={stats.data?.totalBooks ?? s.books.length}
        />
        <Stat
          icon={<Library size={22} />}
          label="Bản sách"
          value={stats.data?.totalCopies ?? "—"}
          tone="purple"
        />
        <Stat
          icon={<Users size={22} />}
          label="Độc giả đã đăng ký"
          value={s.readersError ? "—" : s.readers.length}
          tone="green"
        />
        <Stat
          icon={<Clock3 size={22} />}
          label="Phiếu đang mượn"
          value={s.loansError ? "—" : active.length}
          tone="amber"
        />
      </div>

      {stats.error && <p className="error-message">{stats.error.message}</p>}

      <div className="quick-action-grid">
        <Link to="/admin/borrowing" className="quick-action-card">
          <ArrowLeftRight size={20} />
          <span>Bàn mượn / trả sách</span>
        </Link>
        <Link to="/admin/readers" className="quick-action-card">
          <Users size={20} />
          <span>Quản lý & cấp thẻ độc giả</span>
        </Link>
        <Link to="/admin/books" className="quick-action-card">
          <BookOpen size={20} />
          <span>Quản lý kho sách & bản sao</span>
        </Link>
      </div>

      <div className="two-column" style={{ marginTop: "20px" }}>
        <section className="panel">
          <div className="section-heading">
            <h2>Danh mục theo thể loại</h2>
            <span className="tag">{total} đầu sách</span>
          </div>
          <div className="category-bars">
            {Object.entries(categories).map(([name, count], i) => (
              <div key={name}>
                <div>
                  <span>{name}</span>
                  <b>{count}</b>
                </div>
                <div className="bar-track">
                  <i
                    style={{
                      width: `${total ? (count / total) * 100 : 0}%`,
                      opacity: 1 - i * 0.07,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          {!total && <p className="muted">Chưa có dữ liệu thể loại từ Book Service.</p>}
        </section>

        <section className="panel">
          <h2>Nhịp đọc của thư viện</h2>
          <div className="summary-row">
            <span>Phiếu đã hoàn tất trả</span>
            <b>
              {s.loansError
                ? "—"
                : s.loans.filter((l) => l.status === "RETURNED").length}
            </b>
          </div>
          <div className="summary-row">
            <span>Phiếu quá hạn</span>
            <b className="text-danger">{s.loansError ? "—" : overdue.length}</b>
          </div>
          <div className="summary-row">
            <span>Giá sách trung bình</span>
            <b>
              {stats.data ? money(stats.data.averagePrice) : "—"}
            </b>
          </div>
          <p className="muted">
            Dữ liệu thống kê được tổng hợp thời gian thực từ Book Service và Borrow Service.
          </p>
          <Link className="soft-button full-width" to="/admin/borrowing">
            Xem các phiếu cần xử lý
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>

      {s.role === "ADMIN" && (
        <section className="panel" style={{ marginTop: "24px" }}>
          <div className="section-heading">
            <div>
              <span className="eyebrow">ĐẶC QUYỀN TOÀN QUYỀN QUẢN TRỊ VIÊN</span>
              <h2>Trung tâm Kiểm soát API & Microservices</h2>
            </div>
            <Link className="primary" to="/admin/connections">
              <Server size={16} />
              Cấu hình API & Dịch vụ
            </Link>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", margin: "14px 0" }}>
            <span className="admin-service-pill">
              <i /> Book Service (:8080)
            </span>
            <span className="admin-service-pill">
              <i /> Auth Service (:8081)
            </span>
            <span className="admin-service-pill">
              <i /> Reader Service (:8084)
            </span>
            <span className="admin-service-pill">
              <i /> Borrow Service (:8086)
            </span>
          </div>
          <p className="muted">
            Quản trị viên là người duy nhất toàn quyền điều khiển backend, thay đổi cổng kết nối, giám sát sức khỏe dịch vụ và cấp tài khoản nhân sự.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "14px" }}>
            <Link className="soft-button accent" to="/admin/connections">
              <Server size={15} /> Kiểm tra kết nối / Ping microservices
            </Link>
            <Link className="soft-button" to="/admin/accounts">
              <ShieldCheck size={15} /> Quản lý danh sách tài khoản & vai trò
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

export function Accounts() {
  const s = useLibrary();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Account | null>(null);

  if (s.role !== "ADMIN") {
    return (
      <Empty
        title="Không có quyền truy cập"
        text="Chức năng quản lý tài khoản và vai trò chỉ dành riêng cho Quản trị viên (ADMIN)."
        action={
          <Link className="primary" to="/admin/dashboard">
            Về trang tổng quan
          </Link>
        }
      />
    );
  }

  const users = s.users.filter((u) =>
    `${u.id} ${u.fullName} ${u.username ?? u.email}`
      .toLocaleLowerCase("vi")
      .includes(search.toLocaleLowerCase("vi")),
  );

  return (
    <>
      <Heading
        title="Tài khoản & vai trò"
        subtitle="Quản lý tài khoản Auth Service, tạo tài khoản Thủ thư và Quản trị viên."
        action={
          <button
            className="primary"
            disabled={!s.session}
            onClick={() => {
              setError("");
              setCreating(true);
            }}
          >
            <Plus size={16} />
            Tạo tài khoản
          </button>
        }
      />

      {created && (
        <div className="inline-notice success" role="status">
          Đã tạo tài khoản thành công: <b>{created.username}</b> (Mã ID: <code>{created.id}</code>).{" "}
          <Link to="/admin/readers">Cấp thẻ độc giả với mã này →</Link>
        </div>
      )}

      <section className="panel">
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo ID, họ tên hoặc tên đăng nhập…"
        />
        {s.usersError && (
          <p role="alert" className="error-message">
            {s.usersError}
          </p>
        )}
        {s.usersLoading ? (
          <p role="status">Đang tải danh sách tài khoản từ Auth Service…</p>
        ) : (
          <div className="table-scroll section-space">
            <table>
              <thead>
                <tr>
                  <th>Mã tài khoản (userId)</th>
                  <th>Họ và tên</th>
                  <th>Tên đăng nhập</th>
                  <th>Vai trò</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <code>{u.id}</code>
                    </td>
                    <td>
                      <b>{u.fullName}</b>
                    </td>
                    <td>{u.username || u.email}</td>
                    <td>
                      <span className="category-pill">{roleLabel[u.role]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!users.length && !s.usersLoading && (
          <Empty
            title="Chưa tìm thấy tài khoản phù hợp"
            text="Thử từ khóa khác hoặc bấm Tạo tài khoản mới."
          />
        )}
        <p className="muted section-space">
          Mã tài khoản (userId) dùng để liên kết tài khoản Auth với hồ sơ thẻ thư viện của độc giả.
        </p>
      </section>

      {creating && (
        <Dialog
          title="Tạo tài khoản mới"
          onClose={() => {
            if (!busy) setCreating(false);
          }}
        >
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              const f = new FormData(e.currentTarget);
              const value = {
                username: String(f.get("username")).trim(),
                fullName: String(f.get("fullName")).trim(),
                password: String(f.get("password")),
                role: f.get("role") as Role,
              };
              if (
                !value.fullName ||
                new TextEncoder().encode(value.password).length > 72
              ) {
                setError("Điền họ tên và mật khẩu tối đa 72 byte UTF-8.");
                return;
              }
              setBusy(true);
              try {
                const user = await api.createAccount(
                  s.connection,
                  s.token,
                  value,
                );
                await s.invalidate();
                setCreated(user);
                setCreating(false);
                s.notify(`Đã tạo tài khoản ${user.username}.`);
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Họ và tên
              <input name="fullName" required maxLength={150} autoComplete="name" />
            </label>
            <label>
              Tên đăng nhập
              <input
                name="username"
                required
                minLength={3}
                maxLength={50}
                pattern="[A-Za-z0-9._\-]{3,50}"
                autoComplete="off"
              />
            </label>
            <label>
              Mật khẩu ban đầu
              <input
                name="password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
            <label>
              Vai trò
              <select name="role" defaultValue="CLIENT">
                {Object.entries(roleLabel).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <button className="primary" disabled={busy}>
              {busy ? "Đang tạo…" : "Tạo tài khoản"}
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}

export function Connections() {
  const s = useLibrary();
  const [editing, setEditing] = useState<Connection | null>(null);
  const [testing, setTesting] = useState("");
  const [results, setResults] = useState<
    Record<string, Awaited<ReturnType<typeof api.inspect>>>
  >({});
  const [error, setError] = useState("");

  if (s.role !== "ADMIN") {
    return (
      <Empty
        title="Khu vực dành riêng cho Quản trị viên"
        text="Chỉ Quản trị viên (ADMIN) mới có toàn quyền cấu hình kết nối API và giám sát backend."
        action={
          <Link className="primary" to="/">
            Về trang chủ
          </Link>
        }
      />
    );
  }

  return (
    <>
      <Heading
        eyebrow="ĐẶC QUYỀN TOÀN QUYỀN QUẢN TRỊ VIÊN"
        title="Cấu hình API & Giám sát Microservices"
        subtitle="Quản trị viên là người duy nhất toàn quyền điều khiển API, kiểm tra sức khỏe và liên kết trực tiếp với backend."
      />
      <div className="connection-layout">
        <section className="panel">
          <span className="eyebrow">REST / JSON MICROSERVICES</span>
          <h2>{editing ? "Chỉnh sửa kết nối" : "Thêm kết nối mới"}</h2>
          <form
            className="form"
            key={editing?.id ?? "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const formElement = e.currentTarget;
              const f = new FormData(formElement);
              try {
                const optional = (key: string) =>
                  String(f.get(key)).trim()
                    ? normalizeUrl(String(f.get(key)))
                    : "";
                const connection: Connection = {
                  id: editing?.id ?? newRequestId(),
                  name: String(f.get("name")).trim(),
                  url: normalizeUrl(String(f.get("url"))),
                  profile: "paged",
                  access: "jwt",
                  authUrl: optional("auth"),
                  readerUrl: optional("reader"),
                  borrowUrl: optional("borrow"),
                };
                await s.setConnections(
                  editing
                    ? s.connections.map((c) =>
                        c.id === editing.id ? connection : c,
                      )
                    : [...s.connections, connection],
                );
                setEditing(null);
                setError("");
                formElement.reset();
                s.notify("Đã lưu địa chỉ kết nối.");
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          >
            <label>
              Tên cấu hình
              <input
                name="name"
                required
                placeholder="BOOKIA · Nhóm 10"
                defaultValue={editing?.name}
              />
            </label>
            <label>
              Book Service (Port 8080)
              <input
                name="url"
                required
                type="url"
                placeholder="http://localhost:8080"
                defaultValue={editing?.url ?? "http://localhost:8080"}
              />
            </label>
            <details className="service-details" open>
              <summary>Auth, Reader và Borrow Service</summary>
              <div className="form">
                <label>
                  Auth Service (Port 8081)
                  <input
                    name="auth"
                    type="url"
                    placeholder="http://localhost:8081"
                    defaultValue={editing?.authUrl ?? "http://localhost:8081"}
                  />
                </label>
                <label>
                  Reader Service (Port 8084)
                  <input
                    name="reader"
                    type="url"
                    placeholder="http://localhost:8084"
                    defaultValue={editing?.readerUrl ?? "http://localhost:8084"}
                  />
                </label>
                <label>
                  Borrow Service (Port 8086)
                  <input
                    name="borrow"
                    type="url"
                    placeholder="http://localhost:8086"
                    defaultValue={editing?.borrowUrl ?? "http://localhost:8086"}
                  />
                </label>
              </div>
            </details>
            <p className="muted">
              Nhập địa chỉ gốc không kèm /api/v1. Mặc định: Book 8080, Auth 8081, Reader 8084, Borrow 8086.
            </p>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <button className="primary">
              {editing ? "Lưu thay đổi" : "Thêm cấu hình kết nối"}
              <Plus size={16} />
            </button>
            {editing && (
              <button type="button" onClick={() => setEditing(null)}>
                Hủy chỉnh sửa
              </button>
            )}
          </form>
        </section>

        <section>
          {!s.connections.length ? (
            <Empty
              title="Kết nối dịch vụ của bạn"
              text="Thêm địa chỉ các service backend để kết nối hệ thống."
            />
          ) : (
            s.connections.map((c) => (
              <article className="panel connection-card" key={c.id}>
                <div className="section-heading">
                  <h3>
                    <Server size={18} />
                    {c.name}
                  </h3>
                  {s.activeId === c.id && (
                    <span className="badge green">
                      <i />
                      Đang chọn
                    </span>
                  )}
                </div>
                <dl className="endpoint-list">
                  {[
                    ["Book (8080)", c.url],
                    ["Auth (8081)", c.authUrl],
                    ["Reader (8084)", c.readerUrl],
                    ["Borrow (8086)", c.borrowUrl],
                  ].map(([label, url]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{url || "Chưa cấu hình"}</dd>
                    </div>
                  ))}
                </dl>
                <div className="service-status-list" aria-live="polite">
                  {(
                    results[c.id] ??
                    (s.activeId === c.id ? s.serviceStatus : [])
                  ).map((item) => (
                    <div key={item.service} className="service-status-row">
                      <span
                        className={"badge " + (item.ok ? "green" : "red")}
                      >
                        <i />
                        {item.service.replace("-service", "")}
                      </span>
                      <span>{item.message}</span>
                    </div>
                  ))}
                </div>
                <div className="api-doc-links">
                  {[
                    ["Auth", c.authUrl],
                    ["Book", c.url],
                    ["Reader", c.readerUrl],
                    ["Borrow", c.borrowUrl],
                  ]
                    .filter(([, url]) => url)
                    .map(([name, url]) => (
                      <a
                        key={name}
                        href={url + "/swagger-ui/index.html"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Swagger {name} ↗
                      </a>
                    ))}
                </div>
                <div className="row-actions">
                  <button
                    disabled={!!testing}
                    onClick={async () => {
                      setTesting(c.id);
                      try {
                        const status = await api.inspect(c);
                        setResults((r) => ({ ...r, [c.id]: status }));
                      } finally {
                        setTesting("");
                      }
                    }}
                  >
                    {testing === c.id ? "Đang kiểm tra…" : "Kiểm tra 4 dịch vụ"}
                  </button>
                  <button
                    className="soft-button accent"
                    onClick={() => void s.chooseConnection(c.id)}
                  >
                    Sử dụng
                  </button>
                  <button
                    className="icon-button"
                    aria-label={"Sửa kết nối " + c.name}
                    onClick={() => setEditing(c)}
                  >
                    <Pencil size={15} />
                  </button>
                  {s.connections.length > 1 && (
                    <button
                      className="icon-button danger-text"
                      aria-label={"Xóa kết nối " + c.name}
                      onClick={() =>
                        void s.setConnections(
                          s.connections.filter((x) => x.id !== c.id),
                        )
                      }
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </>
  );
}

export function Preferences() {
  const s = useLibrary();

  // Local preferences for reader experience
  const [fontSize, setFontSize] = useState<"normal" | "medium" | "large">(() => {
    try {
      return (localStorage.getItem("bookia.pref.fontsize") as "normal" | "medium" | "large") || "normal";
    } catch {
      return "normal";
    }
  });

  const [fontFamily, setFontFamily] = useState<"sans" | "serif">(() => {
    try {
      return (localStorage.getItem("bookia.pref.fontfamily") as "sans" | "serif") || "sans";
    } catch {
      return "sans";
    }
  });

  // Librarian workflow preferences
  const [loanDays, setLoanDays] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("bookia.pref.loandays")) || 14;
    } catch {
      return 14;
    }
  });

  const [warnDays, setWarnDays] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("bookia.pref.warndays")) || 7;
    } catch {
      return 7;
    }
  });

  const handleFontSize = (size: "normal" | "medium" | "large") => {
    setFontSize(size);
    try {
      localStorage.setItem("bookia.pref.fontsize", size);
      document.documentElement.style.fontSize = size === "large" ? "17px" : size === "medium" ? "16px" : "15px";
    } catch {}
    s.notify(size === "large" ? "Đã đặt cỡ chữ: Lớn dễ đọc." : size === "medium" ? "Đã đặt cỡ chữ: Vừa phải." : "Đã đặt cỡ chữ: Tiêu chuẩn.");
  };

  const handleFontFamily = (fam: "sans" | "serif") => {
    setFontFamily(fam);
    try {
      localStorage.setItem("bookia.pref.fontfamily", fam);
      document.body.style.fontFamily = fam === "serif" 
        ? '"Merriweather", "Georgia", "Times New Roman", serif' 
        : '"Be Vietnam Pro", system-ui, sans-serif';
    } catch {}
    s.notify(fam === "serif" ? "Đã chuyển sang phông chữ Cổ điển trang nhã." : "Đã chuyển sang phông chữ Hiện đại.");
  };

  const handleLoanDays = (days: number) => {
    setLoanDays(days);
    try {
      localStorage.setItem("bookia.pref.loandays", String(days));
    } catch {}
    s.notify(`Đã đặt thời hạn mượn mặc định: ${days} ngày.`);
  };

  const handleWarnDays = (days: number) => {
    setWarnDays(days);
    try {
      localStorage.setItem("bookia.pref.warndays", String(days));
    } catch {}
    s.notify(`Đã đặt ngưỡng cảnh báo quá hạn: ${days} ngày.`);
  };

  return (
    <>
      <Heading
        title="Không gian của bạn"
        subtitle="Một vài lựa chọn nhỏ, để việc đọc dễ chịu hơn."
      />

      <div className="two-column">
        {/* CỘT 1: Giao diện hiển thị & Cảm quan đọc sách (Dành cho mọi vai trò) */}
        <section className="panel">
          <h2>Giao diện & Cảm quan đọc</h2>
          <p className="muted">Điều chỉnh sắc độ, cỡ chữ và phông chữ phù hợp với mắt bạn.</p>
          
          <div className="setting-item">
            <h3>Chủ đề màu sắc</h3>
            <div className="theme-choices">
              <button
                className={!s.dark ? "selected" : ""}
                aria-pressed={!s.dark}
                onClick={() => s.setDark(false)}
              >
                <Sun size={25} />
                <b>Sáng</b>
                <small>Nhẹ nhàng và thoáng đãng</small>
              </button>
              <button
                className={s.dark ? "selected" : ""}
                aria-pressed={s.dark}
                onClick={() => s.setDark(true)}
              >
                <Moon size={25} />
                <b>Tối</b>
                <small>Dịu mắt khi đọc đêm</small>
              </button>
            </div>
          </div>

          <div className="setting-item">
            <h3>Cỡ chữ hiển thị</h3>
            <p className="muted">Tăng kích cỡ văn bản để đọc sách và tra cứu thoải mái hơn.</p>
            <div className="choice-chips">
              <button
                className={`choice-chip ${fontSize === "normal" ? "selected" : ""}`}
                onClick={() => handleFontSize("normal")}
              >
                Tiêu chuẩn (100%)
              </button>
              <button
                className={`choice-chip ${fontSize === "medium" ? "selected" : ""}`}
                onClick={() => handleFontSize("medium")}
              >
                Vừa phải (108%)
              </button>
              <button
                className={`choice-chip ${fontSize === "large" ? "selected" : ""}`}
                onClick={() => handleFontSize("large")}
              >
                Lớn dễ đọc (116%)
              </button>
            </div>
          </div>

          <div className="setting-item">
            <h3>Kiểu chữ nội dung</h3>
            <p className="muted">Lựa chọn phong cách chữ yêu thích cho các trang sách.</p>
            <div className="choice-chips">
              <button
                className={`choice-chip ${fontFamily === "sans" ? "selected" : ""}`}
                onClick={() => handleFontFamily("sans")}
              >
                Hiện đại (Be Vietnam Pro)
              </button>
              <button
                className={`choice-chip ${fontFamily === "serif" ? "selected" : ""}`}
                onClick={() => handleFontFamily("serif")}
              >
                Trang nhã (Cổ điển có chân)
              </button>
            </div>
          </div>
        </section>

        {/* CỘT 2: Tùy biến trực tiếp theo đúng vai trò */}
        {s.role === "LIBRARIAN" ? (
          /* Vai trò THỦ THƯ: Cấu hình Bàn làm việc & Nghiệp vụ tại quầy */
          <section className="panel">
            <h2>Bàn làm việc Thủ thư</h2>
            <p className="muted">Cấu hình nghiệp vụ và quy định mượn trả tại quầy thư viện.</p>

            <div className="pref-stat-box">
              <div className="pref-stat-item">
                <span>Đang lưu hành</span>
                <strong>{s.loans.filter((l) => l.status !== "RETURNED").length} phiếu mượn</strong>
              </div>
              <div className="pref-stat-item">
                <span>Bạn đọc đã cấp thẻ</span>
                <strong>{s.readers.length} độc giả</strong>
              </div>
            </div>

            <div className="setting-item">
              <h3>Thời hạn mượn mặc định khi lập phiếu</h3>
              <p className="muted">Số ngày mượn tiêu chuẩn áp dụng khi tạo phiếu mượn mới.</p>
              <div className="choice-chips">
                <button
                  className={`choice-chip ${loanDays === 14 ? "selected" : ""}`}
                  onClick={() => handleLoanDays(14)}
                >
                  14 ngày (Tiêu chuẩn)
                </button>
                <button
                  className={`choice-chip ${loanDays === 21 ? "selected" : ""}`}
                  onClick={() => handleLoanDays(21)}
                >
                  21 ngày (Mở rộng)
                </button>
                <button
                  className={`choice-chip ${loanDays === 30 ? "selected" : ""}`}
                  onClick={() => handleLoanDays(30)}
                >
                  30 ngày (Dài hạn)
                </button>
              </div>
            </div>

            <div className="setting-item">
              <h3>Ngưỡng cảnh báo sách sắp quá hạn</h3>
              <p className="muted">Nhắc nhở độc giả khi thời hạn trả sách sắp đến.</p>
              <div className="choice-chips">
                <button
                  className={`choice-chip ${warnDays === 3 ? "selected" : ""}`}
                  onClick={() => handleWarnDays(3)}
                >
                  Trước 3 ngày
                </button>
                <button
                  className={`choice-chip ${warnDays === 7 ? "selected" : ""}`}
                  onClick={() => handleWarnDays(7)}
                >
                  Trước 7 ngày (Chuẩn)
                </button>
                <button
                  className={`choice-chip ${warnDays === 10 ? "selected" : ""}`}
                  onClick={() => handleWarnDays(10)}
                >
                  Trước 10 ngày
                </button>
              </div>
            </div>

            <div className="setting-item">
              <h3>Lối tắt nghiệp vụ tại quầy</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
                <Link to="/admin/borrowing" className="soft-button accent full-width">
                  <ArrowLeftRight size={16} /> Bàn mượn / trả sách
                </Link>
                <Link to="/admin/readers" className="soft-button full-width">
                  <Users size={16} /> Quản lý độc giả & cấp thẻ
                </Link>
                <Link to="/admin/books" className="soft-button full-width">
                  <BookOpen size={16} /> Quản lý kho sách & bản sao
                </Link>
              </div>
            </div>
          </section>
        ) : s.role === "ADMIN" ? (
          /* Vai trò QUẢN TRỊ VIÊN: Kiểm soát toàn bộ hệ thống & API Backend */
          <section className="panel">
            <h2>Trung tâm Quản trị Hệ thống</h2>
            <p className="muted">Quản trị viên có toàn quyền kiểm soát backend, API và phân quyền nhân sự.</p>

            <div className="pref-stat-box">
              <div className="pref-stat-item">
                <span>Tổng đầu sách kho</span>
                <strong>{s.books.length} đầu sách</strong>
              </div>
              <div className="pref-stat-item">
                <span>Toàn bộ độc giả</span>
                <strong>{s.readers.length} người</strong>
              </div>
            </div>

            <div className="summary-row">
              <span>Phiên làm việc</span>
              <b style={{ color: "var(--accent)" }}>{s.account?.fullName} (Quản trị viên)</b>
            </div>
            <div className="summary-row">
              <span>Kiểm soát API</span>
              <b style={{ color: "var(--green)" }}>Toàn quyền điều khiển backend</b>
            </div>

            <div className="setting-item">
              <h3>Quản trị Microservices & Tài khoản</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
                <Link to="/admin/connections" className="primary full-width">
                  <Server size={16} /> Cấu hình Microservices & API Backend
                </Link>
                <Link to="/admin/accounts" className="soft-button full-width">
                  <ShieldCheck size={16} /> Quản trị danh sách tài khoản & vai trò
                </Link>
                <Link to="/admin/dashboard" className="soft-button full-width">
                  <ArrowRight size={16} /> Vào Tổng quan thư viện
                </Link>
              </div>
            </div>
          </section>
        ) : (
          /* Vai trò ĐỘC GIẢ (CLIENT & GUEST): Tủ sách cá nhân & Trải nghiệm đọc */
          <section className="panel">
            <h2>Kệ sách & Tủ đọc cá nhân</h2>
            <p className="muted">Tổng quan không gian đọc và những cuốn sách đồng hành cùng bạn.</p>

            <div className="pref-stat-box">
              <div className="pref-stat-item">
                <span>Sách đang mượn</span>
                <strong>{s.mine.filter((l) => l.status !== "RETURNED").length} cuốn</strong>
              </div>
              <div className="pref-stat-item">
                <span>Kệ sách đã lưu</span>
                <strong>{s.savedIds.length} cuốn</strong>
              </div>
            </div>

            <div className="summary-row">
              <span>Tài khoản độc giả</span>
              <b>{s.session ? s.account?.fullName : "Khách đọc sách"}</b>
            </div>
            <div className="summary-row">
              <span>Thẻ thư viện</span>
              <b>
                {s.reader
                  ? `Thẻ số ${s.reader.cardNumber} (Hợp lệ)`
                  : "Chưa kích hoạt thẻ tại quầy"}
              </b>
            </div>
            <div className="summary-row">
              <span>Lượt mượn khả dụng</span>
              <b>{s.reader ? `${s.reader.remainingSlots} / ${s.reader.maxBorrowLimit} cuốn` : "—"}</b>
            </div>

            <div className="setting-item">
              <h3>Lối tắt cá nhân</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
                <Link to="/library" className="soft-button accent full-width">
                  <BookOpen size={16} /> Tủ sách đang mượn của tôi
                </Link>
                <Link to="/saved" className="soft-button full-width">
                  <Bookmark size={16} /> Xem danh sách sách đã lưu
                </Link>
                <Link to="/profile" className="soft-button full-width">
                  <UserRound size={16} /> Xem thẻ thư viện & hồ sơ
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export function Notifications() {
  const s = useLibrary();
  const [read, setRead] = useState<number[]>([]);
  const reminders = s.mine.filter(
    (l) => l.status !== "RETURNED" && daysUntil(l.dueDate) <= 7,
  );

  return (
    <>
      <Heading
        title="Thông báo"
        subtitle="Những lời nhắc hạn để bạn không bỏ lỡ một cuốn sách nào."
        action={
          !!reminders.length && (
            <button
              className="soft-button"
              onClick={() => setRead(reminders.map((l) => l.id))}
            >
              <Check size={16} />
              Đánh dấu đã đọc
            </button>
          )
        }
      />
      <p className="muted">
        Lời nhắc hạn trả sách được tự động tính toán từ các phiếu mượn của bạn.
      </p>
      {!reminders.length ? (
        <Empty
          title="Bạn đã xem hết thông báo"
          text="Khi có sách sắp đến hạn trả hoặc quá hạn, lời nhắc sẽ xuất hiện tại đây."
        />
      ) : (
        <section className="panel notification-list">
          {reminders.map((l) => (
            <Link
              key={l.id}
              to={"/loans/" + l.id}
              className={read.includes(l.id) ? "read" : ""}
            >
              <span
                className={
                  "feature-icon " + (daysUntil(l.dueDate) < 0 ? "red" : "amber")
                }
              >
                <Bell size={21} />
              </span>
              <div>
                <h3>
                  {daysUntil(l.dueDate) < 0
                    ? "Đã quá hạn trả sách"
                    : "Cuốn sách sắp đến hạn trả"}
                </h3>
                <p>
                  {l.bookTitle} · Hạn trả {formatDate(l.dueDate)}
                </p>
              </div>
              <ArrowRight size={16} />
            </Link>
          ))}
        </section>
      )}
    </>
  );
}
