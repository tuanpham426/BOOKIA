import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import { Check, Clock3, QrCode, Wallet } from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { loanDays } from "../domain/rules.mjs";
import { BANKS, bankName } from "../services/payments";
import PaymentDialog, { PayBadge } from "../components/PaymentDialog";
import {
  Empty,
  Heading,
  Pager,
  SearchBox,
  Stat,
  formatDate,
  loanCode,
  money,
} from "../components/UI";
import type { Loan, PayTarget, PaymentSettings } from "../types";

const target = (l: Loan): PayTarget => ({
  id: l.id,
  bookId: l.bookId,
  bookTitle: l.bookTitle,
  readerName: l.readerName,
  borrowDays: loanDays(l),
});

export default function Payments() {
  const s = useLibrary();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [paying, setPaying] = useState<Loan | null>(null);
  const [form, setForm] = useState<PaymentSettings>(s.paySettings);
  const [saved, setSaved] = useState(false);

  const unrecorded = s.loans.filter((l) => !s.payments[String(l.id)]);
  const rows = useMemo(
    () =>
      s.loans
        .filter((l) => s.payments[String(l.id)])
        .filter((l) => {
          const p = s.payments[String(l.id)];
          return (
            (tab === "all" || p.status === tab) &&
            `${loanCode(l.id)} ${l.readerName} ${l.bookTitle}`
              .toLowerCase()
              .includes(search.toLowerCase())
          );
        })
        .sort((a, b) => b.id - a.id),
    [s.loans, s.payments, tab, search],
  );

  const all = Object.values(s.payments);
  const sum = (status: string) =>
    all.filter((p) => p.status === status).reduce((n, p) => n + p.amount, 0);
  const count = (status: string) => all.filter((p) => p.status === status).length;

  const tabs: [string, string][] = [
    ["all", "Tất cả"],
    ["UNPAID", "Chưa thanh toán"],
    ["PENDING", "Chờ xác nhận"],
    ["PAID", "Đã thanh toán"],
  ];

  return (
    <>
      <Heading
        eyebrow="Thu phí"
        title="Thanh toán & mã QR"
        subtitle="Theo dõi phí mượn sách, hiện mã QR cho độc giả và xác nhận khi tiền đã về."
      />
      <div className="stat-grid three">
        <Stat icon={<Check size={22} />} label="Đã thu" value={money(sum("PAID"))} detail={`${count("PAID")} phiếu`} tone="green" />
        <Stat icon={<Clock3 size={22} />} label="Chờ xác nhận" value={money(sum("PENDING"))} detail={`${count("PENDING")} phiếu`} tone="amber" />
        <Stat icon={<Wallet size={22} />} label="Chưa thanh toán" value={money(sum("UNPAID"))} detail={`${count("UNPAID")} phiếu`} tone="red" />
      </div>

      <section className="panel">
        <h3>Tài khoản nhận tiền (VietQR)</h3>
        {s.paySettingsSource === "server" ? (
          <>
            <dl className="info-list">
              <div><dt>Ngân hàng</dt><dd>{bankName(s.paySettings.bankBin)}</dd></div>
              <div><dt>Số tài khoản</dt><dd>{s.paySettings.accountNo}</dd></div>
              <div><dt>Chủ tài khoản</dt><dd>{s.paySettings.accountName}</dd></div>
            </dl>
            <p className="muted">
              Do server cấu hình (PAY_BANK_BIN, PAY_ACCOUNT_NO, PAY_ACCOUNT_NAME trong .env của Borrow Service) và áp dụng cho mọi thiết bị.
            </p>
          </>
        ) : (
          <>
        <form
          className="pay-settings"
          onSubmit={(e) => {
            e.preventDefault();
            s.setPaySettings({
              ...form,
              accountNo: form.accountNo.replace(/\s+/g, ""),
              accountName: form.accountName.trim().toUpperCase(),
            });
            setSaved(true);
          }}
        >
          <label className="field-label">
            Ngân hàng
            <select
              required
              value={form.bankBin}
              onChange={(e) => setForm({ ...form, bankBin: e.target.value })}
            >
              <option value="">Chọn ngân hàng…</option>
              {BANKS.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Số tài khoản
            <input
              required
              inputMode="numeric"
              pattern="[0-9 ]{6,20}"
              value={form.accountNo}
              onChange={(e) => setForm({ ...form, accountNo: e.target.value })}
            />
          </label>
          <label className="field-label">
            Tên chủ tài khoản
            <input
              required
              maxLength={50}
              value={form.accountName}
              onChange={(e) => setForm({ ...form, accountName: e.target.value })}
            />
          </label>
          <button className="primary" type="submit">
            Lưu tài khoản
            <Check size={16} />
          </button>
        </form>
          </>
        )}
        {saved && <p className="muted" role="status">Đã lưu trên trình duyệt này. Muốn mọi thiết bị dùng chung, điền VITE_PAY_* trong .env (xem docs/PAYMENT.md).</p>}
        {!s.paySettings.bankBin && !saved && s.paySettingsSource === "local" && (
          <p className="error-message" role="alert">
            Chưa cấu hình tài khoản: mã QR chưa thể hiển thị.
          </p>
        )}
      </section>

      <section className="panel catalog-panel">
        <div className="collection-toolbar">
          <div className="tabs" role="tablist" aria-label="Trạng thái thanh toán">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => {
                  setTab(key);
                  setPage(0);
                }}
              >
                {label}
                <span>{key === "all" ? all.length : count(key)}</span>
              </button>
            ))}
          </div>
          {unrecorded.length > 0 && (
            <button
              className="soft-button"
              onClick={async () => {
                try {
                  const r = await s.backfillPayments(unrecorded.map(target));
                  s.notify(
                    `Đã lập phí cho ${r.created} phiếu` +
                      (r.skipped ? `, bỏ qua ${r.skipped} phiếu chưa lấy được giá sách.` : "."),
                  );
                } catch (e) {
                  s.notify((e as Error).message);
                }
              }}
            >
              Lập phí cho {unrecorded.length} phiếu cũ
            </button>
          )}
        </div>
        <div className="collection-search">
          <SearchBox
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(0);
            }}
            placeholder="Tìm mã phiếu, độc giả, tên sách…"
          />
          <span className="muted">{rows.length} khoản phí</span>
        </div>

        {rows.length === 0 ? (
          <Empty
            title="Chưa có khoản phí nào"
            text="Phí mượn được lập tự động khi tạo phiếu mượn."
            action={
              <Link className="primary" to="/admin/borrowing">
                Đến mượn / trả
              </Link>
            }
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Mã phiếu</th>
                  <th>Độc giả</th>
                  <th>Sách</th>
                  <th>Ngày mượn</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                  <th>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(page * 8, page * 8 + 8).map((l) => {
                  const p = s.payments[String(l.id)];
                  return (
                    <tr key={l.id}>
                      <td>
                        <Link className="table-link" to={"/loans/" + l.id}>
                          {loanCode(l.id)}
                        </Link>
                      </td>
                      <td>{l.readerName}</td>
                      <td>{l.bookTitle}</td>
                      <td>{formatDate(l.borrowDate)}</td>
                      <td>{money(p.amount)}</td>
                      <td>
                        <PayBadge payment={p} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {p.status !== "PAID" && (
                            <>
                              <button className="soft-button" onClick={() => setPaying(l)}>
                                <QrCode size={15} />
                                Hiện QR
                              </button>
                              <button
                                className="soft-button accent"
                                onClick={async () => {
                                  try {
                                    await s.confirmPayment(l.id);
                                    s.notify("Đã xác nhận nhận " + money(p.amount) + ".");
                                  } catch (e) {
                                    s.notify((e as Error).message);
                                  }
                                }}
                              >
                                <Check size={15} />
                                Đã nhận tiền
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pager page={page} total={rows.length} setPage={setPage} />}
      </section>

      <AnimatePresence>
        {paying && <PaymentDialog loan={target(paying)} onClose={() => setPaying(null)} />}
      </AnimatePresence>
    </>
  );
}
