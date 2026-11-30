import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { api } from "../services/backend";

export default function AuthPage() {
  const s = useLibrary();
  const location = useLocation();
  const page = location.pathname;
  const navigate = useNavigate();
  const register = page === "/register";
  const forgot = page === "/forgot-password";
  const [show, setShow] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const state = page === "/unauthorized" || page === "/session-expired";

  return (
    <div className="auth-layout">
      <section className="auth-art">
        <Link to="/" className="brand">
          BOOKI<span>A</span>
          <small>YOUR NEXT CHAPTER</small>
        </Link>
        <div>
          <span className="eyebrow">A SPACE FOR CURIOUS MINDS</span>
          <h1>
            Mở một cuốn sách.
            <br />
            Mở thêm một
            <br />
            <em>chân trời.</em>
          </h1>
          <div className="auth-orb">
            <BookOpen size={80} />
          </div>
          <p>
            Không gian nhỏ cho những ý tưởng lớn.
            <br />
            Chào mừng đến với BOOKIA.
          </p>
        </div>
        <small>BOOKIA © 2026</small>
      </section>
      <section className="auth-form">
        <button
          className="icon-button auth-theme"
          aria-label="Đổi giao diện"
          onClick={() => s.setDark(!s.dark)}
        >
          {s.dark ? <Sun /> : <Moon />}
        </button>
        <Link to="/" className="back-link">
          ← Quay về thư viện
        </Link>
        <span className="eyebrow">YOUR NEXT CHAPTER</span>
        <h1>
          {state
            ? page === "/unauthorized"
              ? "Bạn chưa có quyền truy cập."
              : "Phiên đăng nhập đã hết hạn."
            : register
              ? "Bắt đầu chương mới."
              : forgot
                ? "Khôi phục tài khoản."
                : "Chào mừng trở lại."}
        </h1>
        <p className="muted">
          {register
            ? "Tạo tài khoản để bắt đầu hành trình đọc của bạn."
            : "Một cuốn sách hay đang chờ bạn phía trước."}
        </p>
        {state ? (
          <Link className="primary" to="/login">
            Đến trang đăng nhập
            <ArrowRight size={17} />
          </Link>
        ) : forgot ? (
          <div className="panel compact">
            <h3>Liên hệ quản trị thư viện</h3>
            <p>
              Auth Service hiện bảo mật tài khoản nội bộ. Thủ thư hoặc Quản trị viên
              sẽ hỗ trợ đặt lại mật khẩu của bạn tại quầy thư viện.
            </p>
            <Link className="text-button" to="/login">
              Quay về đăng nhập
            </Link>
          </div>
        ) : (
          <>
            {location.state?.registered && (
              <p className="inline-notice success" role="status">
                Đăng ký thành công! Hãy đăng nhập, lấy Mã tài khoản và liên hệ Thủ thư để được kích hoạt thẻ mượn sách.
              </p>
            )}
            <form
              className="form"
              onSubmit={async (e) => {
                e.preventDefault();
                setError("");
                const form = new FormData(e.currentTarget);
                if (register && password !== form.get("confirm")) {
                  setError("Mật khẩu xác nhận không khớp.");
                  return;
                }
                if (new TextEncoder().encode(password).length > 72) {
                  setError("Mật khẩu không vượt quá 72 byte UTF-8.");
                  return;
                }
                setBusy(true);
                try {
                  if (!s.connection?.authUrl)
                    throw new Error("Chưa cấu hình địa chỉ Auth Service. Vui lòng kiểm tra Kết nối dịch vụ.");
                  if (register) {
                    await api.register(
                      s.connection,
                      String(form.get("fullName")).trim(),
                      String(form.get("username")).trim(),
                      password,
                    );
                    navigate("/login", { state: { registered: true } });
                    setPassword("");
                  } else {
                    const user = await s.login(
                      String(form.get("username")).trim(),
                      password,
                    );
                    navigate(
                      user.role === "CLIENT" ? "/library" : "/admin/dashboard",
                    );
                  }
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {register && (
                <label>
                  Họ và tên
                  <input
                    required
                    name="fullName"
                    autoComplete="name"
                    maxLength={150}
                    placeholder="Tên của bạn"
                  />
                </label>
              )}
              <label>
                Tên đăng nhập
                <input
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  pattern={register ? "[A-Za-z0-9._\\-]{3,50}" : undefined}
                  placeholder="Ví dụ: nguyenan"
                  maxLength={50}
                />
              </label>
              {register && (
                <small className="muted">
                  3–50 ký tự: chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.
                </small>
              )}
              <label>
                Mật khẩu
                <div className="password-field">
                  <input
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={show ? "text" : "password"}
                    minLength={register ? 8 : 1}
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                    placeholder="Nhập mật khẩu"
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              {register && (
                <>
                  <div className="password-strength">
                    <i
                      style={{
                        width: `${Math.min(100, password.length * 7 + (/\d/.test(password) ? 10 : 0))}%`,
                      }}
                    />
                  </div>
                  <small className="muted">
                    Tối thiểu 8 ký tự. Nên kết hợp chữ, số và ký hiệu.
                  </small>
                  <label>
                    Xác nhận mật khẩu
                    <input
                      name="confirm"
                      type={show ? "text" : "password"}
                      required
                      autoComplete="new-password"
                    />
                  </label>
                </>
              )}
              {!register && (
                <Link to="/forgot-password" className="text-button auth-forgot">
                  Quên mật khẩu?
                </Link>
              )}
              {error && (
                <p className="error-message" role="alert">
                  {error}
                </p>
              )}
              <button className="primary" disabled={busy}>
                {busy
                  ? "Đang xử lý…"
                  : register
                    ? "Tạo tài khoản"
                    : "Đăng nhập"}
                <ArrowRight size={18} />
              </button>
            </form>
            <p className="auth-switch">
              {register ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
              <Link to={register ? "/login" : "/register"}>
                {register ? "Đăng nhập" : "Đăng ký"}
              </Link>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
