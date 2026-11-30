import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  Grid2X2,
  List,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import {
  borrowFee,
  canExtend,
  dateKey,
  daysUntil,
  loanDays,
  loanStatus,
  readerIssue,
} from "../domain/rules.mjs";
import PaymentDialog, { PayBadge } from "../components/PaymentDialog";
import {
  Cover,
  CopyValue,
  Dialog,
  Due,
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
} from "../components/UI";
import type { Loan, PayTarget } from "../types";

const payTarget = (l: Loan): PayTarget => ({
  id: l.id,
  bookId: l.bookId,
  bookTitle: l.bookTitle,
  readerName: l.readerName,
  borrowDays: loanDays(l),
});

export default function Loans({
  management = false,
}: {
  management?: boolean;
}) {
  const s = useLibrary();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Loan | null>(null);
  const [create, setCreate] = useState(false);
  const [paying, setPaying] = useState<Loan | null>(null);
  const [action, setAction] = useState<{
    loan: Loan;
    type: "extend" | "return";
  } | null>(null);

  useEffect(() => setPage(0), [tab, search, sort]);

  // If client space and not logged in
  if (!management && !s.session) {
    return (
      <>
        <Heading
          title="Thư viện của tôi"
          subtitle="Những cuốn sách bạn đã chọn. Những hành trình đang mở."
        />
        <Empty
          title="Đăng nhập để xem tủ sách của bạn"
          text="Đăng nhập tài khoản để theo dõi sách đang mượn, hạn trả và thực hiện gia hạn sách."
          action={
            <Link className="primary" to="/login">
              Đăng nhập ngay
              <ArrowRight size={16} />
            </Link>
          }
        />
      </>
    );
  }

  // If client space, logged in, but no reader profile yet
  if (!management && !s.staff && !s.reader) {
    return (
      <>
        <Heading
          title="Thư viện của tôi"
          subtitle="Những cuốn sách bạn đã chọn. Những hành trình đang mở."
        />
        <Empty
          title="Tài khoản chưa được kích hoạt thẻ thư viện"
          text={`Bạn đã đăng nhập thành công với Mã độc giả: ID ${s.account?.id}. Hãy báo với Thủ thư tại quầy để được kích hoạt thẻ thư viện trước khi mượn sách.`}
          action={
            <Link className="primary" to="/profile">
              Xem hồ sơ của tôi
              <ArrowRight size={16} />
            </Link>
          }
        />
      </>
    );
  }

  const source = management ? s.loans : s.mine;
  const active = source.filter((l) => l.status !== "RETURNED");
  const overdue = active.filter((l) => loanStatus(l) === "OVERDUE");
  const soon = active.filter(
    (l) => daysUntil(l.dueDate) >= 0 && daysUntil(l.dueDate) <= 7,
  );

  const tabs = [
    ["all", "Tất cả"],
    ["active", "Đang mượn"],
    ["OVERDUE", "Quá hạn"],
    ["RETURNED", "Đã trả"],
    ...(management ? [["EXTENDED", "Đã gia hạn"]] : []),
  ];

  const filtered = source
    .filter(
      (l) =>
        (tab === "all" ||
          (tab === "active"
            ? l.status !== "RETURNED"
            : loanStatus(l) === tab)) &&
        `${loanCode(l.id)} ${l.bookTitle} ${l.readerName}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "due"
        ? a.dueDate.localeCompare(b.dueDate)
        : b.borrowDate.localeCompare(a.borrowDate) || b.id - a.id,
    );

  const startAction = (loan: Loan, type: "extend" | "return") => {
    setSelected(null);
    setAction({ loan, type });
  };

  return (
    <>
      <Heading
        title={management ? "Quản lý mượn / trả" : "Thư viện của tôi"}
        subtitle={
          management
            ? "Theo dõi phiếu mượn, thời hạn và những cuốn sách đang trên hành trình."
            : "Những cuốn sách bạn đã chọn. Những hành trình đang mở."
        }
        action={
          management && (
            <button className="primary" disabled={!s.canWrite} onClick={() => setCreate(true)}>
              <Plus size={17} />
              Tạo phiếu mượn
            </button>
          )
        }
      />
      <div className="stat-grid three">
        <Stat
          icon={<BookOpen size={22} />}
          label="Đang mượn"
          value={active.length}
          detail="Cuốn sách"
        />
        <Stat
          icon={<Clock3 size={22} />}
          label="Sắp đến hạn"
          value={soon.length}
          detail="Trong 7 ngày tới"
          tone="amber"
        />
        <Stat
          icon={<AlertTriangle size={22} />}
          label="Quá hạn"
          value={overdue.length}
          detail="Cần trả sớm"
          tone="red"
        />
      </div>

      {s.loansError && (
        <div className="error-message" role="alert">
          {s.loansError}
        </div>
      )}

      <section className="panel catalog-panel">
        <div className="collection-toolbar">
          <div
            className="tabs"
            role="tablist"
            aria-label="Trạng thái phiếu mượn"
          >
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
              >
                {label}
                <span>
                  {
                    source.filter(
                      (l) =>
                        key === "all" ||
                        (key === "active"
                          ? l.status !== "RETURNED"
                          : loanStatus(l) === key),
                    ).length
                  }
                </span>
              </button>
            ))}
          </div>
          <div className="toolbar-actions">
            <select
              aria-label="Sắp xếp phiếu mượn"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Mới nhất</option>
              <option value="due">Hạn trả gần nhất</option>
            </select>
            {!management && (
              <div className="segmented">
                <button
                  className={view === "grid" ? "selected" : ""}
                  aria-label="Dạng thẻ"
                  aria-pressed={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <Grid2X2 size={16} />
                </button>
                <button
                  className={view === "list" ? "selected" : ""}
                  aria-label="Dạng danh sách"
                  aria-pressed={view === "list"}
                  onClick={() => setView("list")}
                >
                  <List size={17} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="collection-search">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder={
              management
                ? "Tìm mã phiếu, tên độc giả, tên sách…"
                : "Tìm tên sách hoặc mã phiếu…"
            }
          />
          <span className="muted">{filtered.length} phiếu mượn</span>
        </div>

        {s.loansLoading ? (
          <Skeletons />
        ) : filtered.length === 0 ? (
          <Empty
            title={
              search
                ? "Chưa tìm thấy phiếu phù hợp"
                : "Một hành trình đọc đang chờ bạn"
            }
            text={
              search
                ? "Thử đổi từ khóa hoặc trạng thái tìm kiếm."
                : "Khám phá bộ sưu tập và tìm cuốn sách tiếp theo của riêng mình."
            }
            action={
              <Link to="/explore" className="primary">
                Khám phá sách
                <ArrowUpRight size={16} />
              </Link>
            }
          />
        ) : management || view === "list" ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Mã phiếu</th>
                  {management && <th>Độc giả</th>}
                  <th>Sách</th>
                  <th>Ngày mượn</th>
                  <th>Hạn trả</th>
                  <th>Trạng thái</th>
                  <th>Thanh toán</th>
                  <th>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(page * 8, page * 8 + 8).map((l) => (
                  <tr
                    key={l.id}
                    className={loanStatus(l) === "OVERDUE" ? "overdue-row" : ""}
                  >
                    <td>
                      <button
                        className="table-link"
                        onClick={() => setSelected(l)}
                      >
                        {loanCode(l.id)}
                      </button>
                    </td>
                    {management && (
                      <td>
                        <span className="name-cell">
                          <span className="initial-avatar">
                            {l.readerName.split(" ").at(-1)?.slice(0, 1)}
                          </span>
                          {l.readerName}
                        </span>
                      </td>
                    )}
                    <td>
                      <button
                        className="table-link book-cell"
                        onClick={() => setSelected(l)}
                      >
                        <Cover
                          small
                          book={{
                            id: l.bookId,
                            title: l.bookTitle,
                            author: "",
                          }}
                        />
                        <span>{l.bookTitle}</span>
                      </button>
                    </td>
                    <td>{formatDate(l.borrowDate)}</td>
                    <td>
                      <Due loan={l} />
                    </td>
                    <td>
                      <Status loan={l} />
                    </td>
                    <td>
                      <PayBadge payment={s.payments[String(l.id)]} />
                      {s.payments[String(l.id)]?.status !== "PAID" && (
                        <button
                          className="text-button"
                          onClick={() => setPaying(l)}
                        >
                          <QrCode size={14} />
                          Thanh toán
                        </button>
                      )}
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => setSelected(l)}
                      >
                        Chi tiết
                        <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="loan-grid">
            {filtered.slice(page * 8, page * 8 + 8).map((l) => {
              const book = s.books.find((b) => b.id === l.bookId);
              return (
                <motion.article
                  className="loan-card"
                  key={l.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  whileHover={{ y: -5 }}
                >
                  <div className="loan-card-body">
                    <Link to={"/books/" + l.bookId}>
                      <Cover
                        book={{
                          id: l.bookId,
                          title: l.bookTitle,
                          author: book?.author ?? "",
                        }}
                      />
                    </Link>
                    <div>
                      <Status loan={l} />{" "}
                      <PayBadge payment={s.payments[String(l.id)]} />
                      <h3>
                        <Link to={"/loans/" + l.id}>{l.bookTitle}</Link>
                      </h3>
                      <p className="muted">
                        {book?.author ?? "Thông tin tác giả chưa có"}
                      </p>
                      <div className="loan-date">
                        <CalendarDays size={14} />
                        <span>Ngày mượn: {formatDate(l.borrowDate)}</span>
                      </div>
                      <div className="loan-date">
                        <Clock3 size={14} />
                        <span>
                          {l.status === "RETURNED" ? (
                            <>Ngày trả: {formatDate(l.returnDate)}</>
                          ) : (
                            <>
                              Hạn trả: <Due loan={l} />
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="card-actions">
                    <Link className="soft-button" to={"/loans/" + l.id}>
                      Xem chi tiết
                    </Link>
                    {s.payments[String(l.id)]?.status !== "PAID" && (
                      <button
                        className="soft-button accent"
                        onClick={() => setPaying(l)}
                      >
                        <QrCode size={15} />
                        Thanh toán QR
                      </button>
                    )}
                    {canExtend(l) && (
                      <button
                        className="soft-button accent"
                        onClick={() => setAction({ loan: l, type: "extend" })}
                      >
                        <RefreshCw size={15} />
                        Gia hạn
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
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
            title="Chi tiết phiếu mượn"
            onClose={() => setSelected(null)}
          >
            <LoanSummary loan={selected} />
            {management && selected.status !== "RETURNED" && (
              <button
                className="primary full-width"
                disabled={!s.canWrite}
                onClick={() => startAction(selected, "return")}
              >
                <Check size={17} />
                Xác nhận nhận trả sách
              </button>
            )}
            <div className="card-actions">
              {canExtend(selected) && (
                <button
                  className="soft-button accent"
                  onClick={() => startAction(selected, "extend")}
                >
                  <RefreshCw size={15} />
                  Gia hạn
                </button>
              )}
              <Link className="soft-button" to={"/loans/" + selected.id}>
                Mở trang chi tiết
              </Link>
            </div>
          </Dialog>
        )}
        {create && <BorrowWizard onClose={() => setCreate(false)} />}
        {paying && (
          <PaymentDialog loan={payTarget(paying)} onClose={() => setPaying(null)} />
        )}
        {action && (
          <LoanAction
            loan={action.loan}
            type={action.type}
            onClose={() => setAction(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function LoanSummary({ loan }: { loan: Loan }) {
  const s = useLibrary();
  const reader = s.readers.find((r) => r.id === loan.readerId) ?? s.reader;
  const book = s.books.find((b) => b.id === loan.bookId);

  return (
    <>
      <div className="loan-summary-book">
        <Cover
          book={{
            id: loan.bookId,
            title: loan.bookTitle,
            author: book?.author ?? "",
          }}
        />
        <div>
          <h3>{loan.bookTitle}</h3>
          <p className="muted">{book?.author ?? "Tác giả thư viện"}</p>
          <span className="category-pill">{book?.category ?? "Sách mượn"}</span>
        </div>
      </div>
      <dl className="info-list">
        <div>
          <dt>Mã phiếu mượn</dt>
          <dd>
            <code>{loanCode(loan.id)}</code>
            <CopyValue value={loanCode(loan.id)} />
          </dd>
        </div>
        <div>
          <dt>Người mượn</dt>
          <dd>{loan.readerName}</dd>
        </div>
        {reader && (
          <div>
            <dt>Mã thẻ</dt>
            <dd>{reader.cardNumber}</dd>
          </div>
        )}
        <div>
          <dt>Ngày mượn</dt>
          <dd>{formatDate(loan.borrowDate)}</dd>
        </div>
        <div>
          <dt>Hạn trả</dt>
          <dd>
            <Due loan={loan} />
          </dd>
        </div>
        {loan.returnDate && (
          <div>
            <dt>Ngày trả thực tế</dt>
            <dd>{formatDate(loan.returnDate)}</dd>
          </div>
        )}
        <div>
          <dt>Bản sách</dt>
          <dd>
            {loan.copyId ? "#" + loan.copyId : "Bản số " + loan.bookId}
          </dd>
        </div>
        <div>
          <dt>Phí mượn</dt>
          <dd>
            {money(s.previewPayment(payTarget(loan)).amount)}{" "}
            <PayBadge payment={s.payments[String(loan.id)]} />
          </dd>
        </div>
      </dl>
    </>
  );
}

export function LoanDetail() {
  const s = useLibrary();
  const { id } = useParams();
  const [action, setAction] = useState<"extend" | "return" | null>(null);
  const [paying, setPaying] = useState(false);
  const loan = (s.staff ? s.loans : s.mine).find((l) => l.id === Number(id));

  if (s.loansLoading) return <Skeletons />;
  if (!loan || (!s.staff && loan.readerId !== s.reader?.id))
    return (
      <Empty
        title="Không tìm thấy phiếu mượn"
        text="Phiếu không tồn tại, chưa tải được hoặc bạn không có quyền xem."
        action={
          <Link className="primary" to="/library">
            Về thư viện của tôi
          </Link>
        }
      />
    );

  const n = daysUntil(loan.dueDate);

  return (
    <>
      <Link
        className="back-link"
        to={s.staff ? "/admin/borrowing" : "/library"}
      >
        <ArrowLeft size={15} />
        {s.staff ? "Quản lý mượn / trả" : "Thư viện của tôi"}
      </Link>
      <Heading
        title="Chi tiết phiếu mượn"
        subtitle="Theo dõi thời hạn và hành trình của cuốn sách bạn đã chọn."
      />
      <div className="detail-layout">
        <div>
          <section className="panel" id="loan-print-sheet">
            <div className="print-only">
              BOOKIA · BẢN IN PHIẾU MƯỢN THƯ VIỆN
            </div>
            <LoanSummary loan={loan} />
          </section>
          <section className="panel">
            <h3>Hành trình phiếu mượn</h3>
            <ol className="timeline">
              {(
                loan.events ?? [
                  { date: loan.borrowDate, label: "Đã mượn sách" },
                  ...(loan.returnDate
                    ? [{ date: loan.returnDate, label: "Đã trả sách" }]
                    : []),
                ]
              ).map((event, i) => (
                <li key={i}>
                  <span className="timeline-dot">
                    <Check size={13} />
                  </span>
                  <div>
                    <b>{event.label}</b>
                    <p>{formatDate(event.date)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div>
          <section className="panel">
            <div
              className={
                "due-callout " + (loanStatus(loan) === "OVERDUE" ? "red" : "")
              }
            >
              <Clock3 size={25} />
              <div>
                <h3>
                  {loan.status === "RETURNED"
                    ? "Hành trình đã hoàn tất"
                    : n < 0
                      ? `Phiếu đã quá hạn ${-n} ngày`
                      : n === 0
                        ? "Hôm nay là hạn trả sách"
                        : `Còn ${n} ngày để thưởng thức`}
                </h3>
                <p>
                  {loan.status === "RETURNED"
                    ? `Sách đã được nhận trả vào ${formatDate(loan.returnDate ?? "")}.`
                    : `Hạn trả được ghi nhận là ${formatDate(loan.dueDate)}.`}
                </p>
              </div>
            </div>
            <div className="detail-side-actions">
              {s.payments[String(loan.id)]?.status !== "PAID" && (
                <button
                  className="soft-button accent full-width"
                  onClick={() => setPaying(true)}
                >
                  <QrCode size={16} />
                  Thanh toán phí mượn bằng QR
                </button>
              )}
              {canExtend(loan) && (
                <button
                  className="soft-button accent full-width"
                  onClick={() => setAction("extend")}
                >
                  <RefreshCw size={16} />
                  Gia hạn mượn sách
                </button>
              )}
              {s.staff && loan.status !== "RETURNED" && (
                <button
                  className="primary full-width"
                  onClick={() => setAction("return")}
                >
                  <Check size={16} />
                  Xác nhận nhận trả sách
                </button>
              )}
              <button
                className="soft-button full-width"
                onClick={() => window.print()}
              >
                <Printer size={16} />
                In phiếu tham khảo
              </button>
            </div>
          </section>
        </div>
      </div>
      <AnimatePresence>
        {paying && (
          <PaymentDialog loan={payTarget(loan)} onClose={() => setPaying(false)} />
        )}
        {action && (
          <LoanAction
            loan={loan}
            type={action}
            onClose={() => setAction(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function LoanAction({
  loan,
  type,
  onClose,
}: {
  loan: Loan;
  type: "extend" | "return";
  onClose: () => void;
}) {
  const s = useLibrary();
  const [days, setDays] = useState(7);
  const [damaged, setDamaged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <Dialog
      title={
        type === "extend"
          ? "Gia hạn mượn sách"
          : "Xác nhận nhận trả sách"
      }
      onClose={() => { if (!busy) onClose(); }}
    >
      <div className="selection-summary">
        <BookOpen size={22} />
        <div>
          <b>{loan.bookTitle}</b>
          <p>
            {loanCode(loan.id)} · {loan.readerName}
          </p>
        </div>
      </div>
      {type === "extend" ? (
        <>
          <label className="field-label">
            Số ngày gia hạn
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={7}>Thêm 7 ngày</option>
              <option value={14}>Thêm 14 ngày</option>
            </select>
          </label>
          <p className="muted">
            Hạn trả được tính thêm từ hạn hiện tại: {formatDate(loan.dueDate)}.
          </p>
        </>
      ) : (
        <>
          <p>Chỉ xác nhận sau khi đã kiểm tra và nhận lại đúng bản sách từ độc giả.</p>
          <label className="field-label">
            Tình trạng sách khi nhận lại
            <select
              value={String(damaged)}
              disabled={busy}
              onChange={(e) => setDamaged(e.target.value === "true")}
            >
              <option value="false">Nguyên vẹn · Có thể cho mượn tiếp</option>
              <option value="true">Hư hỏng · Cần đánh giá bồi thường</option>
            </select>
          </label>
        </>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button disabled={busy} onClick={onClose}>Hủy</button>
        <button
          className="primary"
          disabled={busy || !s.canWrite}
          onClick={async () => {
            setBusy(true);
            try {
              if (type === "extend") await s.extendLoan(loan.id, days);
              else await s.returnLoan(loan.id, damaged);
              s.notify(
                type === "extend"
                  ? "Đã cập nhật gia hạn hạn trả."
                  : "Đã xác nhận trả sách thành công.",
              );
              onClose();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy
            ? "Đang xử lý…"
            : type === "extend"
              ? "Xác nhận gia hạn"
              : "Xác nhận nhận trả"}
          <Check size={16} />
        </button>
      </div>
    </Dialog>
  );
}

export function BorrowWizard({
  onClose,
  bookId,
}: {
  onClose: () => void;
  bookId?: number;
}) {
  const s = useLibrary();
  const navigate = useNavigate();

  // For Client: auto readerId is s.reader.id. No need for step 0 (choose reader).
  // If bookId is passed: Client starts at choosing days (step 1 if staff, step 0 if client).
  const isClient = !s.staff;
  const initialReaderId = isClient ? (s.reader?.id ?? 0) : 0;
  const [readerId, setReaderId] = useState(initialReaderId);
  const [selectedBook, setSelectedBook] = useState(bookId ?? 0);
  const [days, setDays] = useState(14);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState<{ target: PayTarget; id: number } | null>(null);

  // Steps definition:
  // If Staff: [0: "Độc giả", 1: "Chọn sách", 2: "Thời gian", 3: "Xác nhận"]
  // If Client: [0: "Chọn sách", 1: "Thời gian", 2: "Xác nhận"] (or if bookId given: [0: "Thời gian", 1: "Xác nhận"])
  const [step, setStep] = useState(() => {
    if (s.staff) return 0;
    if (bookId) return 1; // days step
    return 0; // choose book step
  });

  const reader = isClient
    ? s.reader
    : s.readers.find((r) => r.id === readerId);

  const book = s.books.find((b) => b.id === selectedBook);

  function next() {
    setError("");
    if (s.staff && step === 0) {
      if (!readerId) {
        setError("Vui lòng chọn một độc giả.");
        return;
      }
      if (readerIssue(reader)) {
        setError(readerIssue(reader));
        return;
      }
    }
    if ((s.staff && step === 1) || (!s.staff && !bookId && step === 0)) {
      if (!selectedBook) {
        setError("Hãy chọn một cuốn sách.");
        return;
      }
    }
    setStep(step + 1);
    setSearch("");
  }

  const finalStep = s.staff ? 3 : bookId ? 2 : 2;

  // Sau khi tạo phiếu: hiện mã QR thanh toán phí mượn.
  if (paying)
    return (
      <PaymentDialog
        loan={paying.target}
        onClose={() => {
          onClose();
          if (!s.staff) navigate("/loans/" + paying.id);
        }}
      />
    );

  return (
    <Dialog
      wide
      title={s.staff ? "Tạo phiếu mượn mới" : "Mượn một cuốn sách"}
      onClose={() => { if (!busy) onClose(); }}
    >
      <div className="wizard-steps">
        {(s.staff
          ? ["Độc giả", "Chọn sách", "Thời gian", "Xác nhận"]
          : bookId
            ? ["Thời gian", "Xác nhận"]
            : ["Chọn sách", "Thời gian", "Xác nhận"]
        ).map((label, i) => (
          <div
            key={label}
            className={i === step ? "active" : i < step ? "complete" : ""}
          >
            <span>{i < step ? <Check size={13} /> : i + 1}</span>
            {label}
          </div>
        ))}
      </div>

      {/* Staff: Step 0 - Choose Reader */}
      {s.staff && step === 0 && (
        <>
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Tìm tên, mã thẻ, email độc giả…"
          />
          <div className="selection-list">
            {s.readers
              .filter((r) =>
                `${r.fullName} ${r.cardNumber} ${r.email}`
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((r) => (
                <button
                  className={readerId === r.id ? "selected" : ""}
                  key={r.id}
                  onClick={() => setReaderId(r.id)}
                >
                  <span className="initial-avatar">
                    {r.fullName.split(" ").at(-1)?.slice(0, 1)}
                  </span>
                  <span>
                    <b>{r.fullName}</b>
                    <small>
                      {r.cardNumber} · {r.currentBorrowed}/{r.maxBorrowLimit} cuốn
                    </small>
                  </span>
                  {readerId === r.id && <Check size={17} />}
                </button>
              ))}
          </div>
        </>
      )}

      {/* Choose Book: Step 1 for staff, Step 0 for client without bookId */}
      {((s.staff && step === 1) || (!s.staff && !bookId && step === 0)) && (
        <>
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Tìm sách theo tên hoặc tác giả…"
          />
          <div className="selection-list book-selections">
            {s.books
              .filter((b) =>
                `${b.title} ${b.author}`
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((b) => (
                <button
                  className={selectedBook === b.id ? "selected" : ""}
                  key={b.id}
                  disabled={b.availableCopies === 0}
                  onClick={() => setSelectedBook(b.id)}
                >
                  <Cover small book={b} />
                  <span>
                    <b>{b.title}</b>
                    <small>
                      {b.author} ·{" "}
                      {b.availableCopies === undefined
                        ? "Xem chi tiết"
                        : `Còn ${b.availableCopies} bản`}
                    </small>
                  </span>
                  {selectedBook === b.id && <Check size={17} />}
                </button>
              ))}
          </div>
        </>
      )}

      {/* Choose Days: Step 2 for staff, Step 1 for client */}
      {((s.staff && step === 2) || (!s.staff && (bookId ? step === 1 : step === 1))) && (
        <div className="wizard-period">
          {book && (
            <div className="selection-summary">
              <Cover small book={book} />
              <div>
                <b>{book.title}</b>
                <p>{book.author}</p>
              </div>
            </div>
          )}
          <label className="field-label">
            Số ngày mượn
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              {[7, 14, 21, 30].map((n) => (
                <option key={n} value={n}>
                  {n} ngày
                </option>
              ))}
            </select>
          </label>
          <p className="muted">
            Ngày mượn dự kiến: {formatDate(dateKey())}. Hạn trả sẽ được hệ thống tính toán tự động.
          </p>
        </div>
      )}

      {/* Review: Final Step */}
      {step === finalStep && (
        <div className="panel compact wizard-review">
          <h3>Kiểm tra thông tin phiếu</h3>
          <dl className="info-list">
            <div>
              <dt>Độc giả</dt>
              <dd>{reader?.fullName ?? "Chưa có hồ sơ"}</dd>
            </div>
            {reader && (
              <div>
                <dt>Mã thẻ</dt>
                <dd>{reader.cardNumber}</dd>
              </div>
            )}
            <div>
              <dt>Cuốn sách</dt>
              <dd>{book?.title}</dd>
            </div>
            <div>
              <dt>Thời gian mượn</dt>
              <dd>{days} ngày</dd>
            </div>
            <div>
              <dt>Phí mượn</dt>
              <dd>
                <b>{money(borrowFee(book?.price ?? 0, days))}</b>
              </dd>
            </div>
          </dl>
          <p className="muted">
            Sau khi tạo phiếu, hệ thống hiện mã QR để thanh toán phí mượn.
          </p>
        </div>
      )}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <div className="dialog-actions">
        <button
          disabled={busy}
          onClick={() => {
            const minStep = s.staff ? 0 : bookId ? 1 : 0;
            if (step > minStep) setStep(step - 1);
            else onClose();
          }}
        >
          {step > (s.staff ? 0 : bookId ? 1 : 0) ? "Quay lại" : "Hủy"}
        </button>

        {step < finalStep ? (
          <button className="primary" onClick={next}>
            Tiếp tục
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy || !s.canWrite || !readerId || !selectedBook}
            onClick={async () => {
              setBusy(true);
              try {
                const id = await s.createLoan(readerId, selectedBook, days);
                s.notify("Đã tạo phiếu mượn. Vui lòng thanh toán phí mượn.");
                setPaying({
                  id,
                  target: {
                    id,
                    bookId: selectedBook,
                    bookTitle: book?.title ?? "",
                    readerName: reader?.fullName ?? "",
                    borrowDays: days,
                  },
                });
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Đang tạo…" : "Xác nhận mượn sách"}
            <Check size={16} />
          </button>
        )}
      </div>
    </Dialog>
  );
}
