import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, QrCode, TriangleAlert } from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { vietQrUrl } from "../domain/rules.mjs";
import { bankName } from "../services/payments";
import { CopyValue, Dialog, formatDate, loanCode, money } from "./UI";
import type { PayTarget, Payment } from "../types";

export function PayBadge({ payment }: { payment?: Payment }) {
  if (!payment)
    return (
      <span className="badge neutral">
        <i />
        Chưa lập phí
      </span>
    );
  const map = {
    UNPAID: ["red", "Chưa thanh toán"],
    PENDING: ["amber", "Chờ xác nhận"],
    PAID: ["green", "Đã thanh toán"],
  } as const;
  const [tone, label] = map[payment.status];
  return (
    <span className={`badge ${tone}`}>
      <i />
      {label}
    </span>
  );
}

export default function PaymentDialog({
  loan,
  onClose,
}: {
  loan: PayTarget;
  onClose: () => void;
}) {
  const s = useLibrary();
  const [qrFailed, setQrFailed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const payment = s.previewPayment(loan);
  const settings = s.paySettings;
  const qr = vietQrUrl(settings, payment.amount, payment.reference);

  // Lưu bản ghi phí ngay khi mở hộp thoại để thủ thư thấy trong danh sách thu phí.
  useEffect(() => {
    s.ensurePayments([loan]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loan.id]);

  const rows: [string, string][] = [
    ["Ngân hàng", bankName(settings.bankBin)],
    ["Số tài khoản", settings.accountNo],
    ["Chủ tài khoản", settings.accountName],
    ["Số tiền", String(payment.amount)],
    ["Nội dung chuyển khoản", payment.reference],
  ];

  return (
    <Dialog wide title="Thanh toán phí mượn sách" onClose={onClose}>
      <div className="selection-summary">
        <QrCode size={22} />
        <div>
          <b>{loan.bookTitle || "Sách đã mượn"}</b>
          <p>
            {loanCode(loan.id)}
            {loan.readerName ? ` · ${loan.readerName}` : ""}
          </p>
        </div>
      </div>

      <div className="pay-amount">
        <span>Số tiền cần thanh toán</span>
        <strong>{money(payment.amount)}</strong>
        <small>Phí mượn {loan.borrowDays} ngày</small>
      </div>

      {payment.status === "PAID" ? (
        <div className="pay-done" role="status">
          <Check size={26} />
          <div>
            <b>Đã thanh toán</b>
            <p>
              Thủ thư xác nhận đã nhận tiền
              {payment.paidAt ? ` ngày ${formatDate(payment.paidAt)}` : ""}.
            </p>
          </div>
        </div>
      ) : (
        <div className="pay-layout">
          <div className="pay-qr">
            {qr && !qrFailed ? (
              <img
                src={qr}
                alt={`Mã QR chuyển khoản ${money(payment.amount)}`}
                onError={() => setQrFailed(true)}
              />
            ) : (
              <div className="pay-qr-empty" role="alert">
                <TriangleAlert size={22} />
                <p>
                  {qr
                    ? "Không tải được mã QR (cần kết nối Internet). Hãy chuyển khoản theo thông tin bên cạnh."
                    : "Thư viện chưa cấu hình tài khoản nhận tiền."}
                </p>
                {!qr && s.staff && (
                  <Link className="soft-button" to="/admin/payments">
                    Cấu hình tài khoản
                  </Link>
                )}
              </div>
            )}
            <small>Quét bằng ứng dụng ngân hàng — số tiền và nội dung đã điền sẵn.</small>
          </div>
          <dl className="info-list pay-info">
            {rows.map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {label === "Số tiền" ? money(Number(value)) : value}
                    <CopyValue value={value} />
                  </dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      )}

      {payment.status === "PENDING" && (
        <p className="muted">
          Đã ghi nhận bạn chuyển khoản. Thủ thư sẽ xác nhận khi tiền về tài khoản.
        </p>
      )}
      <p className="muted">
        Hệ thống chưa tự đối soát giao dịch ngân hàng: trạng thái “Đã thanh toán” do thủ thư xác nhận sau khi kiểm tra tiền đã về.
      </p>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <div className="dialog-actions">
        <button onClick={onClose}>{payment.status === "PAID" ? "Đóng" : "Thanh toán sau"}</button>
        {payment.status !== "PAID" && s.staff && (
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await s.confirmPayment(loan.id);
                s.notify("Đã xác nhận nhận tiền " + money(payment.amount) + ".");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Xác nhận đã nhận tiền
            <Check size={16} />
          </button>
        )}
        {payment.status === "UNPAID" && !s.staff && (
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await s.markPaymentPending(loan.id);
                s.notify("Đã ghi nhận chuyển khoản. Chờ thủ thư xác nhận.");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Tôi đã chuyển khoản
            <Check size={16} />
          </button>
        )}
      </div>
    </Dialog>
  );
}
