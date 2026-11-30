import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronRight,
  Grid2X2,
  Library,
  List,
  Pencil,
  Plus,
  Trash2,
  UserRound as UserIcon,
  CalendarDays as CalendarIcon,
} from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import {
  Cover,
  Dialog,
  Empty,
  Heading,
  Pager,
  SearchBox,
  Skeletons,
  money,
} from "../components/UI";
import { PRICE_TIERS, priceTierOf, readerIssue } from "../domain/rules.mjs";
import { api } from "../services/backend";
import { BorrowWizard } from "./Loans";
import ReadingOverview from "../components/ReadingOverview";
import type { Book, BookInput, Copy } from "../types";

export default function Catalog({
  home = false,
  saved = false,
  management = false,
}: {
  home?: boolean;
  saved?: boolean;
  management?: boolean;
}) {
  const s = useLibrary();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [priceTier, setPriceTier] = useState(params.get("price") ?? "");
  const [sort, setSort] = useState("id");
  const [page, setPage] = useState(0);
  const [list, setList] = useState(false);
  const [editing, setEditing] = useState<Book | null | undefined>();
  const [deleting, setDeleting] = useState<Book | null>(null);
  const [copies, setCopies] = useState<Book | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setSearch(params.get("q") ?? ""), [params]);
  useEffect(() => setPage(0), [search, category, priceTier, sort, saved]);

  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 280);
    return () => clearTimeout(timer);
  }, [search]);

  // Load backend statistics to get all categories
  const statsQuery = useQuery({
    queryKey: ["stats-categories", s.scope],
    enabled: !!s.connection,
    queryFn: ({ signal }) => api.statistics(s.connection, signal),
  });

  const allCategories = Array.from(
    new Set([
      ...Object.keys(statsQuery.data?.booksByCategory ?? {}),
      ...s.books.map((b) => b.category),
    ]),
  ).filter(Boolean);

  // API Book chưa lọc theo giá: khi chọn khoảng giá, lọc phía client trên danh sách đã tải.
  const serverPaging = !!s.connection && !saved && !priceTier;

  const remote = useQuery({
    queryKey: ["catalog-page-v4", s.scope, debouncedSearch, category, sort, page],
    enabled: serverPaging,
    queryFn: ({ signal }) =>
      api.bookPage(
        s.connection,
        {
          title: debouncedSearch,
          category,
          page,
          size: 8,
          sort:
            sort === "year"
              ? "publishedYear,desc"
              : sort === "price"
                ? "price,asc"
                : sort === "priceDesc"
                  ? "price,desc"
                : sort === "title"
                  ? "title,asc"
                  : "id,asc",
        },
        signal,
      ),
  });

  const filtered = s.books
    .filter(
      (b) =>
        (!saved || s.savedIds.includes(b.id)) &&
        `${b.title} ${b.author}`.toLowerCase().includes(search.toLowerCase()) &&
        (!category || b.category === category) &&
        (!priceTier || priceTierOf(b.price) === priceTier),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title, "vi")
        : sort === "year"
          ? b.publishedYear - a.publishedYear
          : sort === "price"
            ? a.price - b.price
            : sort === "priceDesc"
              ? b.price - a.price
              : a.id - b.id,
    );

  const total = serverPaging ? remote.data?.totalElements ?? 0 : filtered.length;
  const lastPage = Math.max(0, Math.ceil(total / 8) - 1);

  useEffect(() => {
    if ((!serverPaging || remote.data) && page > lastPage) setPage(lastPage);
  }, [lastPage, page, serverPaging, remote.data]);

  const rows = serverPaging
    ? remote.data?.content ?? []
    : filtered.slice(page * 8, page * 8 + 8);
  const loading = serverPaging ? remote.isPending : s.loading;
  const loadError = serverPaging ? remote.error?.message : s.error;
  const writable = s.canWrite && s.staff;

  return (
    <>
      <Heading
        title={
          management
            ? "Quản lý sách"
            : saved
              ? "Kệ sách đã lưu"
              : home
                ? "Một trang sách, một thế giới."
                : "Khám phá sách"
        }
        subtitle={
          management
            ? "Đầu sách, từng bản sách và những hành trình tiếp nối."
            : saved
              ? "Giữ lại những cuốn sách bạn muốn gặp lại."
              : home
                ? "Một không gian nhỏ, mở ra những chân trời lớn."
                : "Tìm một ý tưởng mới, một cuộc phiêu lưu hay một khoảng lặng."
        }
        action={
          management && (
            <button
              className="primary"
              disabled={!writable}
              onClick={() => setEditing(null)}
            >
              <Plus size={17} />
              Thêm sách
            </button>
          )
        }
      />
      {home && (
        <section className="hero">
          <div>
            <span className="eyebrow">DÀNH CHO NHỮNG TÂM HỒN TÒ MÒ</span>
            <h2>
              Thế giới rộng lớn.
              <br />
              Bắt đầu từ <em>một trang.</em>
            </h2>
            <p>
              Tìm cuốn sách khiến bạn muốn đọc thêm.
              <br />
              Một chương mới đang chờ bạn.
            </p>
            <Link className="primary" to="/explore">
              Khám phá bộ sưu tập
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="orbit" />
            <div className="hero-book back">
              THE ART
              <br />
              OF WONDER<small>A NEW PERSPECTIVE</small>
            </div>
            <div className="hero-book front">
              <small>BOOKIA EDITIONS</small>
              <strong>
                STAY
                <br />
                <em>curious.</em>
              </strong>
              <i />
              <small>THERE IS ALWAYS MORE</small>
            </div>
            <span className="hero-spark">✦</span>
          </div>
        </section>
      )}
      {home && <ReadingOverview />}
      {saved && (
        <p className="muted">
          Sách được lưu trên thiết bị của bạn.
        </p>
      )}
      {loadError && (
        <div className="error-message" role="alert">
          {loadError}
          <button className="text-button" onClick={() => void s.invalidate()}>
            Thử lại
          </button>
        </div>
      )}
      <section className="panel catalog-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {home ? "MỘT CHÚT CẢM HỨNG" : "BỘ SƯU TẬP BOOKIA"}
            </span>
            <h2>
              {home
                ? "Trên kệ sách hôm nay"
                : saved
                  ? "Những cuốn sách của riêng bạn"
                  : "Tất cả sách"}
              <span className="count">{total}</span>
            </h2>
          </div>
          {!management && (
            <div className="segmented">
              <button
                aria-label="Hiển thị dạng lưới"
                aria-pressed={!list}
                className={!list ? "selected" : ""}
                onClick={() => setList(false)}
              >
                <Grid2X2 size={16} />
              </button>
              <button
                aria-label="Hiển thị dạng danh sách"
                aria-pressed={list}
                className={list ? "selected" : ""}
                onClick={() => setList(true)}
              >
                <List size={17} />
              </button>
            </div>
          )}
        </div>
        <div className="filter-row">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder={serverPaging ? "Tìm theo tên sách…" : "Tìm tên sách hoặc tác giả…"}
          />
          <select
            aria-label="Lọc thể loại"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Tất cả thể loại</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Lọc theo giá"
            value={priceTier}
            onChange={(e) => setPriceTier(e.target.value)}
          >
            <option value="">Mọi mức giá</option>
            {PRICE_TIERS.map((tier) => (
              <option key={tier.id} value={tier.id}>{tier.label}</option>
            ))}
          </select>
          <select
            aria-label="Sắp xếp sách"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="id">Thứ tự mặc định</option>
            <option value="title">Tên sách A → Z</option>
            <option value="year">Năm xuất bản mới nhất</option>
            <option value="price">Giá tăng dần</option>
            <option value="priceDesc">Giá giảm dần</option>
          </select>
        </div>
        {allCategories.length > 0 && (
          <div className="chip-row" role="group" aria-label="Thể loại">
            <button
              className={!category ? "selected" : ""}
              aria-pressed={!category}
              onClick={() => setCategory("")}
            >
              Tất cả <span>{s.books.length}</span>
            </button>
            {allCategories.map((c) => (
              <button
                key={c}
                className={category === c ? "selected" : ""}
                aria-pressed={category === c}
                onClick={() => setCategory(category === c ? "" : c)}
              >
                {c} <span>{s.books.filter((b) => b.category === c).length}</span>
              </button>
            ))}
          </div>
        )}
        {loading ? (
          <Skeletons />
        ) : total === 0 ? (
          <Empty
            title={
              saved
                ? "Kệ sách đang chờ một lựa chọn"
                : "Chưa tìm thấy cuốn sách phù hợp"
            }
            text={
              saved
                ? "Nhấn biểu tượng đánh dấu trên sách để lưu vào đây."
                : "Thử đổi từ khóa hoặc chọn thể loại khác."
            }
            action={
              saved && (
                <Link className="primary" to="/explore">
                  Khám phá sách
                  <ArrowRight size={16} />
                </Link>
              )
            }
          />
        ) : management ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Đầu sách</th>
                  <th>Thể loại</th>
                  <th>Xuất bản</th>
                  <th>Bản sách</th>
                  <th>Giá tham khảo</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link className="book-cell" to={"/books/" + b.id}>
                        <Cover small book={b} />
                        <span>
                          <b>{b.title}</b>
                          <small>{b.author}</small>
                        </span>
                      </Link>
                    </td>
                    <td>{b.category}</td>
                    <td>{b.publishedYear}</td>
                    <td>
                      <button
                        className="table-link"
                        onClick={() => setCopies(b)}
                      >
                        {b.availableCopies ?? "—"} / {b.totalCopies ?? "—"} sẵn
                        sàng
                      </button>
                    </td>
                    <td>{money(b.price)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-button"
                          aria-label={"Sửa " + b.title}
                          disabled={!writable}
                          onClick={() => setEditing(b)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={"Quản lý bản sách " + b.title}
                          onClick={() => setCopies(b)}
                        >
                          <Library size={16} />
                        </button>
                        <button
                          className="icon-button danger-text"
                          aria-label={"Xóa " + b.title}
                          disabled={!writable}
                          onClick={() => setDeleting(b)}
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
        ) : (
          <div className={list ? "catalog-list" : "book-grid"}>
            {rows.map((b, index) => (
              <motion.article
                className="book-card"
                key={b.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.3) }}
                whileHover={{ y: -8 }}
              >
                <Link className="cover-link" to={"/books/" + b.id}>
                  <Cover book={b} />
                </Link>
                <div className="book-card-content">
                  <span className="book-category">{b.category}</span>
                  <h3>
                    <Link to={"/books/" + b.id}>{b.title}</Link>
                  </h3>
                  <p>{b.author}</p>
                  <div className="book-card-bottom">
                    <span>
                      {b.availableCopies === undefined
                        ? "Xem chi tiết"
                        : b.availableCopies
                          ? `Còn ${b.availableCopies} bản`
                          : "Tạm hết bản"}
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.82, rotate: -12 }}
                      whileHover={{ scale: 1.15 }}
                      className={
                        "icon-button " +
                        (s.savedIds.includes(b.id) ? "accent-text" : "")
                      }
                      aria-label={
                        s.savedIds.includes(b.id)
                          ? "Bỏ lưu " + b.title
                          : "Lưu " + b.title
                      }
                      aria-pressed={s.savedIds.includes(b.id)}
                      onClick={() => s.toggleSaved(b.id)}
                    >
                      <Bookmark
                        size={17}
                        fill={
                          s.savedIds.includes(b.id) ? "currentColor" : "none"
                        }
                      />
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
        {total > 0 && (
          <Pager page={page} total={total} setPage={setPage} />
        )}
      </section>
      <AnimatePresence>
        {editing !== undefined && (
          <Dialog
            title={editing ? "Chỉnh sửa đầu sách" : "Thêm một cuốn sách"}
            onClose={() => setEditing(undefined)}
          >
            <BookForm book={editing} onClose={() => setEditing(undefined)} />
          </Dialog>
        )}
        {copies && <CopyDialog book={copies} onClose={() => setCopies(null)} />}
        {deleting && (
          <Dialog title="Xóa đầu sách?" onClose={() => setDeleting(null)}>
            <p>
              “{deleting.title}” cùng các bản sách chưa được mượn sẽ bị xóa.
              Những đầu sách đã có lịch sử mượn sẽ được backend bảo vệ.
            </p>
            <div className="dialog-actions">
              <button onClick={() => setDeleting(null)}>Hủy</button>
              <button
                className="danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await s.deleteBook(deleting.id);
                    setDeleting(null);
                    s.notify("Đã xóa đầu sách.");
                  } catch (e) {
                    s.notify((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Xóa sách
              </button>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

export function BookDetail() {
  const s = useLibrary();
  const { id } = useParams();
  const [borrow, setBorrow] = useState(false);
  const bookId = Number(id);

  // Directly fetch book details by ID from backend
  const bookQuery = useQuery({
    queryKey: ["book", s.scope, bookId],
    enabled: !!s.connection && !isNaN(bookId),
    queryFn: ({ signal }) => api.book(s.connection, bookId, signal),
  });

  // Directly fetch copies from Book Service
  const copiesQuery = useQuery({
    queryKey: ["copies-v2", s.scope, bookId],
    enabled: !!s.connection && !isNaN(bookId),
    queryFn: ({ signal }) => api.copies(s.connection, bookId, signal),
  });

  const bookData = bookQuery.data ?? s.books.find((b) => b.id === bookId);
  const copies = copiesQuery.data ?? [];
  const availableCount = copies.length
    ? copies.filter((c) => c.status === "AVAILABLE").length
    : bookData?.availableCopies;
  const totalCount = copies.length ? copies.length : bookData?.totalCopies;

  const book = bookData
    ? {
        ...bookData,
        availableCopies: availableCount,
        totalCopies: totalCount,
      }
    : null;

  if (bookQuery.isPending && !book) return <Skeletons />;
  if (!book)
    return (
      <Empty
        title="Không tìm thấy sách"
        text={bookQuery.error?.message ?? s.error ?? "Sách chưa tải được hoặc đã được gỡ khỏi thư viện."}
        action={
          <Link className="primary" to="/explore">
            Về bộ sưu tập
          </Link>
        }
      />
    );

  const issue = !s.session
    ? null
    : !s.staff && !s.reader
      ? "Tài khoản chưa được cấp thẻ thư viện. Hãy liên hệ Thủ thư để được cấp thẻ."
      : readerIssue(s.reader);

  const noCopies = book.availableCopies === 0;

  return (
    <>
      <div className="breadcrumbs">
        <Link to="/explore">
          <ArrowLeft size={15} />
          Khám phá sách
        </Link>
        <ChevronRight size={13} />
        <span>{book.category}</span>
      </div>
      <div className="detail-layout book-detail-layout">
        <div>
          <section className="panel book-overview">
            <Cover book={book} />
            <div>
              <span className="category-pill">{book.category}</span>
              <h1>{book.title}</h1>
              <p className="author-line">
                <UserIcon />
                {book.author}
              </p>
              <div className="book-facts">
                <span>
                  <CalendarIcon />
                  {book.publishedYear}
                  <small>Năm xuất bản</small>
                </span>
                <span>
                  <BookOpen size={18} />
                  {book.category}
                  <small>Thể loại</small>
                </span>
              </div>
              {book.description ? (
                <p className="book-description">{book.description}</p>
              ) : (
                <p className="muted">
                  Thông tin giới thiệu đầu sách từ thư viện BOOKIA.
                </p>
              )}
              <button
                className="soft-button accent"
                aria-pressed={s.savedIds.includes(book.id)}
                onClick={() => s.toggleSaved(book.id)}
              >
                <Bookmark size={16} />
                {s.savedIds.includes(book.id)
                  ? "Đã lưu vào kệ sách"
                  : "Lưu vào kệ sách"}
              </button>
            </div>
          </section>
          <div className="two-column">
            <section className="panel compact">
              <h3>Khả năng cho mượn</h3>
              <div className="availability">
                <BookOpen size={24} />
                <div>
                  <strong>
                    {book.availableCopies ?? "—"}
                    <small> / {book.totalCopies ?? "—"} bản</small>
                  </strong>
                  <span>
                    {noCopies
                      ? "Hiện chưa có bản sẵn sàng"
                      : "Bản sách sẵn sàng cho mượn"}
                  </span>
                </div>
              </div>
            </section>
            <section className="panel compact">
              <h3>Giá sách tham khảo</h3>
              <strong className="price-display">{money(book.price)}</strong>
              <p className="muted">
                Thời hạn và điều kiện mượn theo quy định thư viện.
              </p>
            </section>
          </div>
          <section className="panel">
            <h3>Thông tin sách</h3>
            <dl className="info-list">
              <div>
                <dt>Tựa đề</dt>
                <dd>{book.title}</dd>
              </div>
              <div>
                <dt>Tác giả</dt>
                <dd>{book.author}</dd>
              </div>
              <div>
                <dt>Thể loại</dt>
                <dd>{book.category}</dd>
              </div>
              <div>
                <dt>Năm xuất bản</dt>
                <dd>{book.publishedYear}</dd>
              </div>
            </dl>
          </section>
        </div>
        <div>
          <section className="panel borrowing-panel">
            <div className="section-heading">
              <span className="feature-icon">
                <BookOpen size={26} />
              </span>
              <div>
                <h2>Một chương mới?</h2>
                <p className="muted">
                  Mang cuốn sách này vào hành trình của bạn.
                </p>
              </div>
            </div>
            <div className="selection-summary">
              <Cover small book={book} />
              <div>
                <b>{book.title}</b>
                <p>{book.author}</p>
              </div>
            </div>
            {noCopies ? (
              <div className="inline-notice warning">
                Tất cả bản sách hiện đã được mượn hoặc chưa sẵn sàng.
              </div>
            ) : !s.session ? (
              <div className="inline-notice">
                Đăng nhập để xem thẻ thư viện và mượn cuốn sách này.
              </div>
            ) : !s.staff && !s.reader ? (
              <div className="inline-notice warning">
                Tài khoản chưa có thẻ thư viện. Hãy đưa Mã tài khoản Auth (ID: <b>{s.account?.id}</b>) cho Thủ thư để kích hoạt thẻ.
              </div>
            ) : issue ? (
              <div className="inline-notice warning">{issue}</div>
            ) : (
              <div className="inline-notice success">
                <Check size={16} />
                Thẻ thư viện hợp lệ · còn {s.reader?.remainingSlots} lượt mượn
              </div>
            )}
            {!s.session ? (
              <Link className="primary full-width" to="/login">
                Đăng nhập để mượn sách
                <ArrowRight size={16} />
              </Link>
            ) : s.staff ? (
              <button
                className="primary full-width"
                disabled={noCopies}
                onClick={() => setBorrow(true)}
              >
                <BookOpen size={17} />
                Tạo phiếu mượn cho độc giả
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                className="primary full-width"
                disabled={!s.reader || !!issue || noCopies}
                onClick={() => setBorrow(true)}
              >
                <BookOpen size={17} />
                Mượn sách
                <ArrowRight size={16} />
              </button>
            )}
          </section>
          <section className="panel compact">
            <h3>Đọc sách, cùng nhau.</h3>
            <p className="muted">
              Hãy kiểm tra tình trạng sách khi nhận và giữ sách nguyên vẹn cho
              người đọc tiếp theo.
            </p>
            <Link className="text-button" to="/library">
              Xem thư viện của tôi
              <ArrowRight size={15} />
            </Link>
          </section>
        </div>
      </div>
      <AnimatePresence>
        {borrow && (
          <BorrowWizard bookId={book.id} onClose={() => setBorrow(false)} />
        )}
      </AnimatePresence>
    </>
  );
}

function BookForm({
  book,
  onClose,
}: {
  book: Book | null;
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
        const value: BookInput = {
          title: String(f.get("title")).trim(),
          author: String(f.get("author")).trim(),
          category: String(f.get("category")).trim(),
          publishedYear: Number(f.get("year")),
          price: Number(f.get("price")),
          ...(!book ? { copies: Number(f.get("copies")) } : {}),
        };
        if (value.title.length < 2 || !value.author || !value.category) {
          setError(
            "Tên sách ít nhất 2 ký tự. Tác giả và thể loại không được trống.",
          );
          return;
        }
        setBusy(true);
        try {
          await s.saveBook(value, book?.id);
          s.notify("Đã lưu đầu sách.");
          onClose();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Tên sách
        <input
          name="title"
          required
          minLength={2}
          maxLength={255}
          defaultValue={book?.title}
        />
      </label>
      <label>
        Tác giả
        <input name="author" required maxLength={255} defaultValue={book?.author} />
      </label>
      <label>
        Thể loại
        <input name="category" list="category-suggestions" required maxLength={255} defaultValue={book?.category} />
        <datalist id="category-suggestions">
          {Array.from(new Set(s.books.map((b) => b.category))).filter(Boolean).map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <div className="form-columns">
        <label>
          Năm xuất bản
          <input
            name="year"
            type="number"
            required
            min={1000}
            max={2100}
            defaultValue={book?.publishedYear ?? new Date().getFullYear()}
          />
        </label>
        <label>
          Giá tham khảo (VND)
          <input
            name="price"
            type="number"
            min={0}
            max={1000000000000}
            step="0.01"
            required
            defaultValue={book?.price ?? 0}
          />
        </label>
      </div>
      {!book && (
        <label>
          Số bản sách ban đầu
          <input
            name="copies"
            type="number"
            min={0}
            max={100}
            defaultValue={1}
            required
          />
        </label>
      )}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Đang lưu…" : "Lưu sách"}
        <Check size={16} />
      </button>
    </form>
  );
}

function CopyDialog({ book, onClose }: { book: Book; onClose: () => void }) {
  const s = useLibrary();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ["copies-v2", s.scope, book.id],
    enabled: !!s.connection,
    queryFn: ({ signal }) => api.copies(s.connection, book.id, signal),
  });

  const copies = query.data ?? [];
  const labels = {
    AVAILABLE: "Sẵn sàng",
    BORROWED: "Đang mượn",
    LOST: "Thất lạc",
    DAMAGED: "Hư hỏng",
  };
  const writable = s.canWrite && s.staff;

  return (
    <Dialog wide title={"Bản sách · " + book.title} onClose={() => !busy && onClose()}>
      <div className="section-heading">
        <p className="muted">Mỗi cuốn vật lý có một mã vạch riêng.</p>
        <button
          className="primary"
          disabled={busy || !writable}
          onClick={async () => {
            setBusy(true);
            try {
              await s.addCopy(book.id);
              s.notify("Đã thêm bản sách.");
            } catch (e) {
              s.notify((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Plus size={16} />
          Thêm bản
        </button>
      </div>
      {query.error && <p className="error-message">{query.error.message}</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Mã vạch</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {copies.map((c) => (
              <tr key={c.id}>
                <td>
                  <code>{c.barcode}</code>
                </td>
                <td>
                  {c.status === "BORROWED" ? (
                    <span className="badge blue">
                      <i />
                      Đang mượn
                    </span>
                  ) : (
                    <select
                      aria-label={"Trạng thái " + c.barcode}
                      disabled={busy || !writable}
                      value={c.status}
                      onChange={async (e) => {
                        const status = e.target.value as Copy["status"];
                        setBusy(true);
                        try {
                          await s.updateCopy(c.id, status);
                        } catch (err) {
                          s.notify((err as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {(["AVAILABLE", "LOST", "DAMAGED"] as const).map(
                        (status) => (
                          <option key={status} value={status}>
                            {labels[status]}
                          </option>
                        ),
                      )}
                    </select>
                  )}
                </td>
                <td>
                  {deleting === c.id ? (
                    <div className="row-actions">
                      <button className="text-button" disabled={busy} onClick={() => setDeleting(null)}>Hủy</button>
                      <button className="text-button" disabled={busy} onClick={async () => {
                        setBusy(true);
                        try {
                          await s.deleteCopy(c.id);
                          setDeleting(null);
                          s.notify("Đã xóa bản sách.");
                        } catch (error) {
                          s.notify((error as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}>Xác nhận xóa</button>
                    </div>
                  ) : (
                    <button
                      className="icon-button"
                      aria-label={"Xóa bản sách " + c.barcode}
                      disabled={busy || !writable || c.status === "BORROWED"}
                      onClick={() => setDeleting(c.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!copies.length && <p className="muted">Chưa có bản sách nào.</p>}
    </Dialog>
  );
}
