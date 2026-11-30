import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  Clock3,
  CreditCard,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Bookmark as BookmarkIcon,
  Library as LibraryIcon,
} from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { daysUntil, dateKey } from "../domain/rules.mjs";
import {
  CopyValue,
  Dialog,
  Empty,
  Heading,
  Pager,
  SearchBox,
  Skeletons,
  Stat,
  Status,
  formatDate,
  loanCode,
  money,
  roleLabel,
} from "../components/UI";
import type { Reader, ReaderInput } from "../types";

export default function Readers() {
  const s = useLibrary();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [card, setCard] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Reader | null>(null);
  const [editing, setEditing] = useState<Reader | null | undefined>();
  const [deleting, setDeleting] = useState<Reader | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setPage(0), [search, status, card]);

  // Công nợ phí mượn: tổng các khoản chưa được thủ thư xác nhận đã thu.
  const feeSummary = (readerId: number) => {
    const own = s.loans.filter((l) => l.readerId === readerId);
    const payments = own.map((l) => s.payments[String(l.id)]).filter(Boolean);
    return {
      loans: own.length,
      paid: payments.filter((p) => p.status === "PAID").reduce((n, p) => n + p.amount, 0),
      owed: payments.filter((p) => p.status !== "PAID").reduce((n, p) => n + p.amount, 0),
    };
  };

  if (!s.staff) {
    return (
      <Empty
        title="Bạn không có quyền quản lý độc giả"
        text="Trang này dành riêng cho Thủ thư và Quản trị viên."
        action={
          <Link className="primary" to="/profile">
            Về hồ sơ của tôi
          </Link>
        }
      />
    );
  }

  const writable = s.canWrite && s.staff;
  const filtered = s.readers.filter(
    (r) =>
      `${r.fullName} ${r.email} ${r.cardNumber} ${r.userId ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!status || r.status === status) &&
      (!card ||
        (card === "expired"
          ? r.cardExpiryDate < dateKey()
          : card === "soon"
            ? daysUntil(r.cardExpiryDate) >= 0 &&
              daysUntil(r.cardExpiryDate) <= 30
            : r.cardExpiryDate >= dateKey())),
  );

  const currentSelected = selected
    ? s.readers.find((r) => r.id === selected.id)
    : null;

  return (
    <>
      <Heading
        title="Quản lý độc giả"
        subtitle="Hồ sơ, thẻ thư viện và những hành trình đọc đang tiếp nối."
        action={
          <button
            className="primary"
            disabled={!writable}
            onClick={() => setEditing(null)}
          >
            <Plus size={17} />
            Thêm độc giả
          </button>
        }
      />
      <div className="stat-grid four">
        <Stat
          icon={<Users size={22} />}
          label="Tổng độc giả"
          value={s.readers.length}
          tone="purple"
        />
        <Stat
          icon={<BadgeCheck size={22} />}
          label="Đang hoạt động"
          value={s.readers.filter((r) => r.status === "ACTIVE").length}
          tone="green"
        />
        <Stat
          icon={<LockKeyhole size={22} />}
          label="Tạm khóa"
          value={s.readers.filter((r) => r.status === "SUSPENDED").length}
          tone="red"
        />
        <Stat
          icon={<Clock3 size={22} />}
          label="Sắp hết hạn thẻ"
          value={
            s.readers.filter(
              (r) =>
                daysUntil(r.cardExpiryDate) >= 0 &&
                daysUntil(r.cardExpiryDate) <= 30,
            ).length
          }
          tone="amber"
        />
      </div>

      {s.readersError && (
        <p className="error-message" role="alert">
          {s.readersError}
        </p>
      )}

      <section className="panel catalog-panel">
        <div className="filter-row">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Tìm tên, mã thẻ, email hoặc mã tài khoản độc giả…"
          />
          <select
            aria-label="Trạng thái độc giả"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="SUSPENDED">Tạm khóa</option>
          </select>
          <select
            aria-label="Tình trạng thẻ"
            value={card}
            onChange={(e) => setCard(e.target.value)}
          >
            <option value="">Tất cả thẻ</option>
            <option value="valid">Còn hạn</option>
            <option value="soon">Sắp hết hạn</option>
            <option value="expired">Đã hết hạn</option>
          </select>
        </div>

        {s.readersLoading ? (
          <Skeletons />
        ) : filtered.length === 0 ? (
          <Empty
            title="Chưa tìm thấy độc giả"
            text="Thử đổi từ khóa hoặc bộ lọc trạng thái để tìm kiếm."
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Độc giả</th>
                  <th>Mã thẻ</th>
                  <th>Tài khoản Auth (userId)</th>
                  <th>Trạng thái</th>
                  <th>Hạn thẻ</th>
                  <th>Đang mượn</th>
                  <th>Chưa thanh toán</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(page * 8, page * 8 + 8).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <button
                        className="table-link name-cell"
                        onClick={() => setSelected(r)}
                      >
                        <span className="initial-avatar">
                          {r.fullName.split(" ").at(-1)?.slice(0, 1)}
                        </span>
                        <span>
                          <b>{r.fullName}</b>
                          <small>{r.email}</small>
                        </span>
                      </button>
                    </td>
                    <td>
                      <code>{r.cardNumber}</code>
                    </td>
                    <td>
                      {r.userId ? (
                        <span className="badge blue">ID: {r.userId}</span>
                      ) : (
                        <span className="badge amber">Chưa liên kết</span>
                      )}
                    </td>
                    <td>
                      {r.status === "ACTIVE" ? (
                        <span className="badge green">
                          <i />
                          Hoạt động
                        </span>
                      ) : (
                        <span className="badge red">
                          <i />
                          Tạm khóa
                        </span>
                      )}
                    </td>
                    <td>
                      <CardBadge reader={r} />
                    </td>
                    <td>
                      {r.currentBorrowed}/{r.maxBorrowLimit} cuốn
                    </td>
                    <td>
                      {feeSummary(r.id).owed > 0 ? (
                        <span className="badge red">{money(feeSummary(r.id).owed)}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-button"
                          aria-label={"Sửa " + r.fullName}
                          disabled={!writable}
                          onClick={() => setEditing(r)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={"Gia hạn thẻ " + r.fullName}
                          disabled={!writable}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await s.renewReader(r.id);
                              s.notify("Đã gia hạn thẻ thêm 1 năm.");
                            } catch (e) {
                              s.notify((e as Error).message);
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          <RefreshCw size={15} />
                        </button>
                        <button
                          className="icon-button danger-text"
                          aria-label={"Xóa " + r.fullName}
                          disabled={!writable || r.currentBorrowed > 0}
                          onClick={() => setDeleting(r)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 0 && (
          <Pager page={page} total={filtered.length} setPage={setPage} />
        )}
      </section>

      <AnimatePresence>
        {selected && (
          <Dialog
            drawer
            title="Hồ sơ độc giả"
            onClose={() => setSelected(null)}
          >
            <LibraryCard reader={currentSelected ?? selected} />
            <dl className="info-list">
              <div>
                <dt>Điện thoại</dt>
                <dd>{selected.phone || "Chưa cập nhật"}</dd>
              </div>
              <div>
                <dt>Địa chỉ</dt>
                <dd>{selected.address || "Chưa cập nhật"}</dd>
              </div>
              <div>
                <dt>Mã tài khoản Auth</dt>
                <dd>
                  {selected.userId ? (
                    <code>{selected.userId}</code>
                  ) : (
                    "Chưa liên kết tài khoản"
                  )}
                </dd>
              </div>
              <div>
                <dt>Tổng phiếu mượn</dt>
                <dd>{feeSummary(selected.id).loans}</dd>
              </div>
              <div>
                <dt>Phí đã thanh toán</dt>
                <dd>{money(feeSummary(selected.id).paid)}</dd>
              </div>
              <div>
                <dt>Phí chưa thanh toán</dt>
                <dd>{money(feeSummary(selected.id).owed)}</dd>
              </div>
            </dl>
            <div className="card-actions">
              <button
                className="primary"
                disabled={!writable}
                onClick={() => {
                  setEditing(currentSelected ?? selected);
                  setSelected(null);
                }}
              >
                <Pencil size={16} />
                Chỉnh sửa hồ sơ
              </button>
              <button
                className="soft-button accent"
                disabled={!writable}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await s.renewReader(selected.id);
                    s.notify("Đã gia hạn thẻ thành công.");
                  } catch (e) {
                    s.notify((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <RefreshCw size={16} />
                Gia hạn thẻ 1 năm
              </button>
            </div>
          </Dialog>
        )}

        {editing !== undefined && (
          <Dialog
            title={editing ? "Chỉnh sửa độc giả" : "Cấp thẻ độc giả mới"}
            onClose={() => setEditing(undefined)}
          >
            <ReaderForm
              reader={editing}
              onClose={() => setEditing(undefined)}
            />
          </Dialog>
        )}

        {deleting && (
          <Dialog title="Xóa hồ sơ độc giả?" onClose={() => setDeleting(null)}>
            <p>
              Hồ sơ “{deleting.fullName}” (Mã thẻ: {deleting.cardNumber}) sẽ bị xóa vĩnh viễn khỏi hệ thống.
            </p>
            <div className="dialog-actions">
              <button onClick={() => setDeleting(null)}>Hủy</button>
              <button
                className="danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await s.deleteReader(deleting.id);
                    setDeleting(null);
                    s.notify("Đã xóa hồ sơ độc giả.");
                  } catch (e) {
                    s.notify((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Xóa hồ sơ
              </button>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

function CardBadge({ reader }: { reader: Reader }) {
  const d = daysUntil(reader.cardExpiryDate);
  if (d < 0) return <span className="badge red"><i />Hết hạn {-d} ngày</span>;
  if (d <= 30) return <span className="badge amber"><i />Còn {d} ngày</span>;
  return <span className="badge green"><i />Còn hạn ({formatDate(reader.cardExpiryDate)})</span>;
}

export function LibraryCard({ reader }: { reader: Reader }) {
  return (
    <div className="library-card">
      <div className="card-top">
        <div className="brand">
          BOOKI<span>A</span>
          <small>THẺ ĐỘC GIẢ</small>
        </div>
        <code>{reader.cardNumber}</code>
        <div>
          <span>{reader.fullName}</span>
          <BookOpen size={28} />
        </div>
      </div>
      <dl className="card-info">
        <div>
          <dt>Mã thẻ</dt>
          <dd>
            {reader.cardNumber}
            <CopyValue value={reader.cardNumber} />
          </dd>
        </div>
        <div>
          <dt>Ngày cấp</dt>
          <dd>{formatDate(reader.cardIssuedDate)}</dd>
        </div>
        <div>
          <dt>Hạn sử dụng</dt>
          <dd>{formatDate(reader.cardExpiryDate)}</dd>
        </div>
        <div>
          <dt>Trạng thái</dt>
          <dd>
            {reader.status === "SUSPENDED" ? (
              <span className="badge red">
                <i />
                Tạm khóa
              </span>
            ) : (
              <CardBadge reader={reader} />
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function Profile() {
  const s = useLibrary();
  const navigate = useNavigate();

  if (!s.session || !s.account) {
    return (
      <>
        <Heading
          title="Hồ sơ độc giả"
          subtitle="Một không gian đọc mang dấu ấn của bạn."
        />
        <Empty
          title="Chào mừng đến với BOOKIA"
          text="Đăng nhập để xem thông tin thẻ thư viện và những cuốn sách bạn đang mượn."
          action={
            <Link className="primary" to="/login">
              Đăng nhập
              <ArrowRight size={16} />
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <Heading
        title="Hồ sơ độc giả"
        subtitle="Thông tin tài khoản và thẻ thư viện mở ra những hành trình đọc."
      />
      <div className="profile-grid">
        <section className="panel">
          <h2 className="icon-heading">
            <UserRound size={22} />
            Thông tin tài khoản
          </h2>
          <div className="profile-person">
            <span className="profile-avatar">
              <UserRound size={52} />
            </span>
            <div>
              <h2>{s.account.fullName}</h2>
              <p className="muted">{s.account.username || s.account.email}</p>
              <span className="category-pill">{roleLabel[s.role]}</span>
            </div>
          </div>
          <dl className="info-list">
            <div>
              <dt>Họ và tên</dt>
              <dd>{s.account.fullName}</dd>
            </div>
            <div>
              <dt>{s.account.username ? "Tên đăng nhập" : "Email"}</dt>
              <dd>{s.account.username || s.account.email}</dd>
            </div>
            <div>
              <dt>Vai trò</dt>
              <dd>{roleLabel[s.role]}</dd>
            </div>
            <div>
              <dt>{s.staff ? "Mã tài khoản Auth (userId)" : "Mã định danh độc giả (ID)"}</dt>
              <dd>
                <code>{s.account.id}</code>
                <CopyValue value={s.account.id} />
              </dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <h2 className="icon-heading">
            <CreditCard size={22} />
            Thẻ thư viện
          </h2>
          {s.reader ? (
            <>
              <LibraryCard reader={s.reader} />
              <div className="quota">
                <div>
                  <LibraryIcon />
                  <b>
                    Đang mượn {s.reader.currentBorrowed}/
                    {s.reader.maxBorrowLimit} cuốn
                  </b>
                  <span>Còn {s.reader.remainingSlots} lượt mượn</span>
                </div>
                <progress
                  value={s.reader.currentBorrowed}
                  max={s.reader.maxBorrowLimit}
                  aria-label="Hạn mức mượn sách"
                />
              </div>
            </>
          ) : s.profileLoading ? (
            <Skeletons />
          ) : (
            <Empty
              title="Chưa kích hoạt thẻ thư viện"
              text={`Tài khoản của bạn đã sẵn sàng nhưng chưa có thẻ thư viện. Hãy cung cấp Mã độc giả: ID ${s.account.id} cho Thủ thư tại quầy để được kích hoạt thẻ mượn sách.`}
              action={
                <button
                  className="soft-button"
                  onClick={() =>
                    s.notify(
                      `Mã độc giả của bạn là: ${s.account?.id}. Hãy đưa mã này cho Thủ thư để kích hoạt thẻ.`,
                    )
                  }
                >
                  Sao chép mã độc giả
                </button>
              }
            />
          )}
        </section>
      </div>

      <div className="profile-bottom">
        <section className="panel">
          <h3>Hành trình đọc của bạn</h3>
          <div className="profile-metrics">
            <div>
              <BookOpen size={22} />
              <strong>
                {s.mine.filter((l) => l.status === "RETURNED").length}
              </strong>
              <span>Cuốn đã trả</span>
            </div>
            <div>
              <BookmarkIcon />
              <strong>{s.savedIds.length}</strong>
              <span>Sách đã lưu</span>
            </div>
            <div>
              <Clock3 size={22} />
              <strong>
                {s.mine.filter((l) => l.status !== "RETURNED").length}
              </strong>
              <span>Đang mượn</span>
            </div>
          </div>
        </section>

        <section className="action-list">
          <Link to="/settings">
            <ShieldCheck size={22} />
            <span>
              <b>Cài đặt không gian đọc</b>
              <small>Giao diện, kết nối và tùy chọn hiển thị</small>
            </span>
            <ArrowRight size={17} />
          </Link>
          <button
            onClick={() =>
              s.notify(
                "Auth Service quản lý mật khẩu an toàn theo tài khoản. Nếu cần đặt lại mật khẩu, vui lòng liên hệ trực tiếp Quản trị viên thư viện.",
              )
            }
          >
            <LockKeyhole size={22} />
            <span>
              <b>Đổi mật khẩu</b>
              <small>Liên hệ quản trị thư viện để được hỗ trợ</small>
            </span>
            <ArrowRight size={17} />
          </button>
          <button
            className="logout-row"
            onClick={async () => {
              await s.logout();
              navigate("/login");
            }}
          >
            <LogOut size={22} />
            <span>
              <b>Đăng xuất</b>
              <small>Kết thúc phiên làm việc trên thiết bị này</small>
            </span>
            <ArrowRight size={17} />
          </button>
        </section>
      </div>
    </>
  );
}

function ReaderForm({
  reader,
  onClose,
}: {
  reader: Reader | null;
  onClose: () => void;
}) {
  const s = useLibrary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const input: ReaderInput = {
          fullName: String(f.get("fullName")).trim(),
          email: String(f.get("email")).trim(),
          phone: String(f.get("phone")).trim(),
          address: String(f.get("address")).trim(),
          userId: String(f.get("userId")).trim() || null,
          maxBorrowLimit: Number(f.get("limit")),
          status: f.get("status") as Reader["status"],
        };
        if (!input.fullName) {
          setError("Họ và tên không được để trống.");
          return;
        }
        setBusy(true);
        try {
          await s.saveReader(input, reader?.id);
          s.notify("Đã lưu hồ sơ độc giả.");
          onClose();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Họ và tên
        <input
          name="fullName"
          required
          maxLength={150}
          defaultValue={reader?.fullName}
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={150}
          defaultValue={reader?.email}
        />
      </label>
      <div className="form-columns">
        <label>
          Điện thoại
          <input
            name="phone"
            type="tel"
            pattern="[0-9+ ]{8,20}"
            maxLength={20}
            defaultValue={reader?.phone}
            placeholder="Không bắt buộc"
          />
        </label>
        <label>
          Hạn mức mượn (cuốn)
          <input
            name="limit"
            type="number"
            min={1}
            max={20}
            required
            defaultValue={reader?.maxBorrowLimit ?? 5}
          />
        </label>
      </div>
      <label>
        Địa chỉ
        <input name="address" maxLength={255} defaultValue={reader?.address} />
      </label>
      <label>
        Mã tài khoản Auth (userId)
        <input
          name="userId"
          maxLength={64}
          defaultValue={reader?.userId ?? ""}
          placeholder="Nhập ID tài khoản Auth (để độc giả có thể tự mượn sách)"
        />
      </label>
      <label>
        Trạng thái thẻ
        <select name="status" defaultValue={reader?.status ?? "ACTIVE"}>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="SUSPENDED">Tạm khóa</option>
        </select>
      </label>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Đang lưu…" : "Lưu hồ sơ"}
        <Check size={16} />
      </button>
    </form>
  );
}
