import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy as CopyIcon,
  Search,
  X,
} from "lucide-react";
import { dateKey, daysUntil, loanStatus } from "../domain/rules.mjs";
import type { Book, Loan, LoanStatus } from "../types";
export const formatDate = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(value + (value.length === 10 ? "T12:00:00" : "")))
    : "—";
export const money = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    value,
  );
export const loanCode = (id: number) => `PM${String(id).padStart(5, "0")}`;
export const roleLabel = {
  CLIENT: "Độc giả",
  LIBRARIAN: "Thủ thư",
  ADMIN: "Quản trị viên",
};
export function Heading({
  title,
  subtitle,
  action,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <BookOpen size={28} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Tìm kiếm…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search-field">
      <Search size={17} />
      <input
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button
          type="button"
          className="icon-button"
          aria-label="Xóa tìm kiếm"
          onClick={() => onChange("")}
        >
          <X size={14} />
        </button>
      )}
    </label>
  );
}
export function Status({ loan }: { loan: Loan }) {
  if (loan.workflow === "RETURNING")
    return (
      <span className="badge amber">
        <i />
        Đang đồng bộ trả
      </span>
    );
  const status = loanStatus(loan) as LoanStatus;
  const soon =
    status !== "RETURNED" &&
    status !== "OVERDUE" &&
    daysUntil(loan.dueDate) <= 7;
  const labels: Record<LoanStatus, string> = {
    BORROWED: "Đang mượn",
    EXTENDED: "Đã gia hạn",
    OVERDUE: "Quá hạn",
    RETURNED: "Đã trả",
  };
  return (
    <span
      className={`badge ${soon ? "amber" : status === "BORROWED" ? "green" : status === "EXTENDED" ? "blue" : status === "OVERDUE" ? "red" : "neutral"}`}
    >
      <i />
      {soon ? "Sắp đến hạn" : labels[status]}
    </span>
  );
}
export function Due({ loan }: { loan: Loan }) {
  const n = daysUntil(loan.dueDate);
  return (
    <span
      className={
        loan.status !== "RETURNED" && n <= 7
          ? n < 0
            ? "text-danger"
            : "text-amber"
          : ""
      }
    >
      {formatDate(loan.dueDate)}
      {loan.status !== "RETURNED" && (
        <small>
          {n < 0
            ? `Quá hạn ${-n} ngày`
            : n === 0
              ? "Đến hạn hôm nay"
              : `Còn ${n} ngày`}
        </small>
      )}
    </span>
  );
}
export function Cover({
  book,
  small = false,
}: {
  book: Pick<Book, "id" | "title" | "author">;
  small?: boolean;
}) {
  return (
    <div
      className={`book-cover cover-${book.id % 6} ${small ? "small-cover" : ""}`}
      aria-label={"Bìa minh họa: " + book.title}
    >
      <span className="cover-imprint">BOOKIA EDITIONS</span>
      <strong>{book.title}</strong>
      <div className="cover-graphic" />
      <span className="cover-writer">{book.author}</span>
    </div>
  );
}
export function Stat({
  icon,
  label,
  value,
  detail,
  tone = "pink",
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  detail?: string;
  tone?: string;
}) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </article>
  );
}
export function Pager({
  page,
  total,
  setPage,
  size = 8,
}: {
  page: number;
  total: number;
  setPage: (p: number) => void;
  size?: number;
}) {
  const count = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pagination">
      <span>
        {total
          ? `${page * size + 1}–${Math.min(total, (page + 1) * size)}`
          : "0"}{" "}
        / {total} kết quả
      </span>
      <div>
        <button
          disabled={page <= 0}
          aria-label="Trang trước"
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          {page + 1} / {count}
        </span>
        <button
          disabled={page + 1 >= count}
          aria-label="Trang sau"
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
export function Skeletons() {
  return (
    <div className="skeleton-grid" aria-label="Đang tải dữ liệu">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  );
}
export function Dialog({
  title,
  onClose,
  children,
  drawer = false,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  drawer?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const id = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab") return;
      const items = Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea, a[href]",
        ) ?? [],
      );
      const first = items[0];
      const last = items.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <motion.div
      className={"overlay " + (drawer ? "drawer-overlay" : "")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className={`${drawer ? "drawer" : "dialog"} ${wide ? "wide-dialog" : ""}`}
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        initial={drawer ? { x: 60 } : { y: 16, scale: 0.98 }}
        animate={{ x: 0, y: 0, scale: 1 }}
        exit={drawer ? { x: 60 } : { y: 16, scale: 0.98 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-heading">
          <h2 id={id}>{title}</h2>
          <button
            className="icon-button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
export function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="icon-button"
      aria-label={"Sao chép " + value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? <Check size={14} /> : <CopyIcon size={14} />}
    </button>
  );
}
