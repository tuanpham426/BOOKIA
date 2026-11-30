export function dateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function addDays(value, amount) {
  const date = new Date(value + "T12:00:00");
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}
export function daysUntil(due, today = dateKey()) {
  return Math.round(
    (Date.parse(due + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) /
      86400000,
  );
}
export function loanStatus(loan, today = dateKey()) {
  if (loan.status === "RETURNED") return "RETURNED";
  return daysUntil(loan.dueDate, today) < 0 ? "OVERDUE" : loan.status;
}
export function canExtend(loan, today = dateKey()) {
  return (
    (!loan.workflow || loan.workflow === "ACTIVE") &&
    loan.status !== "RETURNED" &&
    daysUntil(loan.dueDate, today) >= 0
  );
}
export function readerIssue(reader, today = dateKey()) {
  if (!reader)
    return "Tài khoản chưa có hồ sơ độc giả. Hãy liên hệ thủ thư để được cấp thẻ.";
  if (reader.status !== "ACTIVE") return "Thẻ độc giả đang tạm khóa.";
  if (reader.cardExpiryDate < today)
    return "Thẻ thư viện đã hết hạn. Hãy liên hệ thủ thư để gia hạn thẻ.";
  if (reader.currentBorrowed >= reader.maxBorrowLimit)
    return "Bạn đã đạt hạn mức mượn. Hãy trả sách trước khi mượn thêm.";
  return "";
}
export function connectionScope(connection) {
  return connection
    ? [
        connection.id,
        connection.url,
        connection.authUrl,
        connection.readerUrl,
        connection.borrowUrl,
        connection.access ?? "jwt",
      ].join("|")
    : "unconfigured";
}
export function nextId(items) {
  return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
}

export function newRequestId(source = globalThis.crypto) {
  if (source.randomUUID) return source.randomUUID();
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// ---------- Phí mượn, phân loại giá, mã QR thanh toán ----------
export const FEE_RATE_PER_WEEK = 0.03; // 3% giá bìa cho mỗi tuần mượn
export const MIN_WEEKLY_FEE = 3000;

/**
 * Phí mượn = max(3.000đ, 3% giá sách) × số tuần (làm tròn lên), làm tròn lên 1.000đ.
 * Tính bằng số nguyên (đơn vị 1/100 đồng) để khớp FeeCalculator.java của Borrow Service và
 * tránh sai số dấu phẩy động. Khi đã kết nối Borrow, số tiền thật do server quyết định.
 */
export function borrowFee(price, days) {
  const weeks = Math.max(1, Math.ceil((Number(days) || 0) / 7));
  const weekly = Math.max(MIN_WEEKLY_FEE * 100, Math.round(Number(price) || 0) * 3);
  return Math.ceil((weekly * weeks) / 100000) * 1000;
}

export const PRICE_TIERS = [
  { id: "lt100", label: "Dưới 100.000đ", min: 0, max: 100000 },
  { id: "100-200", label: "100.000đ – 200.000đ", min: 100000, max: 200000 },
  { id: "200-300", label: "200.000đ – 300.000đ", min: 200000, max: 300000 },
  { id: "gt300", label: "Từ 300.000đ trở lên", min: 300000, max: Infinity },
];
export function priceTierOf(price) {
  const value = Number(price) || 0;
  return (PRICE_TIERS.find((t) => value >= t.min && value < t.max) ?? PRICE_TIERS[0]).id;
}

export function paymentReference(loanId) {
  return `BOOKIA PM${String(loanId).padStart(5, "0")}`;
}

/** Ảnh VietQR (img.vietqr.io) — ngân hàng, số tiền và nội dung được điền sẵn khi quét. */
export function vietQrUrl(settings, amount, memo) {
  if (!settings?.bankBin || !settings?.accountNo) return "";
  const query = new URLSearchParams({
    amount: String(Math.round(amount)),
    addInfo: memo,
    accountName: settings.accountName || "",
  });
  return `https://img.vietqr.io/image/${settings.bankBin}-${settings.accountNo}-compact2.png?${query}`;
}

/** Số ngày mượn của phiếu; dự phòng bằng hạn trả − ngày mượn nếu API không trả borrowDays. */
export function loanDays(loan) {
  return Number(loan.borrowDays) || Math.max(1, daysUntil(loan.dueDate, loan.borrowDate));
}
