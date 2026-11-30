import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bookmark,
  ChartNoAxesCombined,
  Compass,
  Home,
  Library,
  Menu,
  Moon,
  QrCode,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sun,
  Tags,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { LibraryProvider, useLibrary } from "../state/LibraryContext";
import { Empty, roleLabel } from "../components/UI";
import Catalog, { BookDetail } from "../features/Catalog";
import Loans, { LoanDetail } from "../features/Loans";
import Readers, { Profile } from "../features/Readers";
import {
  Dashboard,
  Accounts,
  Connections,
  Preferences,
  Notifications,
} from "../features/Workspace";
import AuthPage from "../features/AuthPage";
import Categories from "../features/Categories";
import Payments from "../features/Payments";

const clientNav = [
  ["/", "Trang chủ", Home],
  ["/explore", "Khám phá sách", Compass],
  ["/saved", "Đã lưu", Bookmark],
  ["/library", "Thư viện của tôi", Library],
  ["/notifications", "Thông báo", Bell],
] as const;

const staffNav = [
  ["/admin/dashboard", "Tổng quan", ChartNoAxesCombined],
  ["/admin/borrowing", "Mượn / trả sách", ArrowLeftRight],
  ["/admin/payments", "Thu phí & QR", QrCode],
  ["/admin/readers", "Khách hàng (độc giả)", Users],
  ["/admin/books", "Quản lý sách", BookOpen],
  ["/admin/categories", "Thể loại & giá", Tags],
  ["/admin/statistics", "Thống kê", ChartNoAxesCombined],
] as const;

function Shell() {
  const s = useLibrary();
  const reducedMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobile(false);
  }, [location.pathname]);

  const admin = location.pathname.startsWith("/admin");
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");

  const authPage = [
    "/login",
    "/register",
    "/forgot-password",
    "/unauthorized",
    "/session-expired",
  ].includes(location.pathname);

  if (authPage) return <AuthPage />;

  return (
    <div
      className={`app ${collapsed ? "collapsed" : ""} ${mobile ? "menu-open" : ""}`}
    >
      <a
        className="skip-link"
        href="#content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Bỏ qua menu
      </a>
      <header className="topbar">
        <button
          className="icon-button mobile-menu-button"
          aria-label="Mở menu"
          onClick={() => setMobile(!mobile)}
        >
          <Menu size={21} />
        </button>
        <Link to="/" className="brand" aria-label="BOOKIA trang chủ">
          BOOKI<span>A</span>
          <small>YOUR NEXT CHAPTER</small>
        </Link>
        <form
          className="header-search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate("/explore?q=" + encodeURIComponent(search));
          }}
        >
          <Search size={19} />
          <input
            aria-label="Tìm sách trên thư viện"
            placeholder="Tìm cuốn sách tiếp theo của bạn…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <kbd>↵</kbd>
        </form>
        <div className="topbar-actions">
          <button
            className="icon-button"
            aria-label="Đổi giao diện sáng tối"
            onClick={() => s.setDark(!s.dark)}
          >
            {s.dark ? <Sun size={21} /> : <Moon size={21} />}
          </button>
          <Link
            to="/notifications"
            className="icon-button notification-button"
            aria-label="Thông báo"
          >
            <Bell size={21} />
            {s.mine.some(
              (l) =>
                l.status !== "RETURNED" &&
                l.dueDate <=
                  new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            ) && <i />}
          </Link>
          {!s.session ? (
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <Link to="/login" className="soft-button accent login-link">
                Đăng nhập
              </Link>
              <Link to="/register" className="soft-button login-link">
                Đăng ký
              </Link>
            </div>
          ) : (
            <Link
              to="/profile"
              className="avatar"
              aria-label="Hồ sơ độc giả"
              title={`${s.account?.fullName} (${roleLabel[s.role]})`}
            >
              <UserRound size={23} />
              <i />
            </Link>
          )}
        </div>
      </header>

      {mobile && (
        <button
          className="menu-scrim"
          aria-label="Đóng menu"
          onClick={() => setMobile(false)}
        />
      )}

      <aside className="sidebar">
        <button
          className="sidebar-label"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Thu gọn hoặc mở rộng sidebar"
        >
          <Menu size={18} />
          <span>{admin && s.staff ? "Không gian quản lý" : "Không gian đọc sách"}</span>
        </button>
        <nav onClick={() => setMobile(false)}>
          {(admin && s.staff ? staffNav : clientNav).map(([path, label, Icon]) => (
            <NavLink to={path} key={path} end={path === "/"}>
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
          {admin && s.role === "ADMIN" && (
            <>
              <NavLink to="/admin/accounts">
                <ShieldCheck size={20} />
                <span>Tài khoản & vai trò</span>
              </NavLink>
              <NavLink to="/admin/connections">
                <Server size={20} />
                <span>Cấu hình API & Hệ thống</span>
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-promo">
          <BookOpen size={28} />
          <h3>
            Chậm lại một chút.
            <br />
            Đọc thêm một trang.
          </h3>
          <p>Mỗi cuốn sách là một khởi đầu.</p>
          <Link
            to="/explore"
            className="icon-button"
            aria-label="Khám phá bộ sưu tập"
          >
            <ArrowUpRight size={20} />
          </Link>
        </div>
        <div className="sidebar-bottom" onClick={() => setMobile(false)}>
          {s.role === "ADMIN" && (
            <NavLink to="/admin/connections">
              <Server size={19} />
              <span>Cấu hình API & Hệ thống</span>
            </NavLink>
          )}
          <NavLink to="/settings">
            <Settings size={19} />
            <span>Cài đặt</span>
          </NavLink>
          <NavLink to="/profile">
            <UserRound size={19} />
            <span>
              {s.role === "ADMIN"
                ? "Hồ sơ quản trị"
                : s.role === "LIBRARIAN"
                  ? "Hồ sơ thủ thư"
                  : "Hồ sơ độc giả"}
            </span>
          </NavLink>
          {s.staff && (
            <Link
              className="workspace-link"
              to={admin ? "/explore" : "/admin/dashboard"}
            >
              <ArrowLeftRight size={16} />
              <span>
                {admin ? "Về không gian bạn đọc" : "Không gian quản lý"}
              </span>
            </Link>
          )}
          <small>BOOKIA © 2026 · GROUP 10</small>
        </div>
      </aside>

      <main id="content" tabIndex={-1}>
        <div className="context-bar">
          <span>
            <i className="status-dot" />
            {s.session
              ? `${s.account?.fullName} · ${roleLabel[s.role]}`
              : "Khách vãng lai · Khám phá sách BOOKIA"}
          </span>
          <div>
            {s.role === "ADMIN" ? (
              <Link
                to="/admin/connections"
                className="admin-api-pill"
                style={{ textDecoration: "none" }}
              >
                <Server size={14} />
                <span>Cấu hình Microservices & API</span>
              </Link>
            ) : s.role === "LIBRARIAN" ? (
              <Link
                to={admin ? "/explore" : "/admin/dashboard"}
                className="mode-button"
                style={{ textDecoration: "none" }}
              >
                <ArrowLeftRight size={14} />
                <span>{admin ? "Sang không gian bạn đọc" : "Vào bàn thủ thư"}</span>
              </Link>
            ) : (
              <span className="reader-greeting">Dành cho những tâm hồn yêu sách ✦</span>
            )}
          </div>
        </div>

        <motion.div
          key={`${location.pathname}|${s.scope}|${s.account?.id}|${s.role}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
        >
          {admin && !s.staff ? (
            <Empty
              title="Bạn chưa có quyền quản lý"
              text="Khu vực này dành riêng cho Thủ thư và Quản trị viên. Hãy đăng nhập bằng tài khoản quản lý để tiếp tục."
              action={
                <Link className="primary" to="/login">
                  Đăng nhập quản lý
                </Link>
              }
            />
          ) : (
            <Routes>
              <Route path="/" element={<Catalog home />} />
              <Route path="/explore" element={<Catalog />} />
              <Route path="/saved" element={<Catalog saved />} />
              <Route path="/books/:id" element={<BookDetail />} />
              <Route path="/library" element={<Loans />} />
              <Route path="/loans/:id" element={<LoanDetail />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<Preferences />} />
              <Route
                path="/connections"
                element={
                  s.role === "ADMIN" ? (
                    <Navigate to="/admin/connections" replace />
                  ) : (
                    <Navigate to="/unauthorized" replace />
                  )
                }
              />
              <Route
                path="/admin/dashboard"
                element={s.staff ? <Dashboard /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/statistics"
                element={s.staff ? <Dashboard statistics /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/books"
                element={s.staff ? <Catalog management /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/readers"
                element={s.staff ? <Readers /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/payments"
                element={s.staff ? <Payments /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/categories"
                element={s.staff ? <Categories /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/borrowing"
                element={s.staff ? <Loans management /> : <Navigate to="/unauthorized" replace />}
              />
              <Route
                path="/admin/accounts"
                element={
                  s.role === "ADMIN" ? (
                    <Accounts />
                  ) : (
                    <Navigate to="/unauthorized" replace />
                  )
                }
              />
              <Route
                path="/admin/connections"
                element={
                  s.role === "ADMIN" ? (
                    <Connections />
                  ) : (
                    <Navigate to="/unauthorized" replace />
                  )
                }
              />
              <Route
                path="*"
                element={
                  <Empty
                    title="Trang này không tồn tại"
                    text="Hãy quay về không gian đọc sách của bạn."
                    action={
                      <Link className="primary" to="/">
                        Về trang chủ
                      </Link>
                    }
                  />
                }
              />
            </Routes>
          )}
        </motion.div>

        <footer className="footer">
          <span>Chậm lại một chút. Đọc thêm một trang.</span>
          <span>MADE FOR CURIOUS MINDS ↗</span>
        </footer>
      </main>

      <AnimatePresence>
        {s.notice && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
          >
            <span>{s.notice}</span>
            <button
              className="icon-button"
              aria-label="Đóng thông báo"
              onClick={() => s.notify("")}
            >
              <X size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <LibraryProvider>
      <Shell />
    </LibraryProvider>
  );
}
