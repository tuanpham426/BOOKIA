import test from "node:test";
import assert from "node:assert/strict";
import {
  PRICE_TIERS,
  borrowFee,
  loanDays,
  paymentReference,
  priceTierOf,
  vietQrUrl,
} from "../src/domain/rules.mjs";

test("phí mượn: 3% giá/tuần, tối thiểu 3.000đ, làm tròn lên 1.000đ", () => {
  assert.equal(borrowFee(189000, 14), 12000); // 5.670 × 2 tuần = 11.340 → 12.000
  assert.equal(borrowFee(65000, 7), 3000); // 1.950 < mức tối thiểu
  assert.equal(borrowFee(320000, 30), 48000); // 9.600 × 5 tuần
  assert.equal(borrowFee(0, 0), 3000); // ít nhất 1 tuần
  assert.equal(borrowFee(100000, 7), 3000); // đúng mốc, không bị làm tròn lên do dấu phẩy động
  assert.equal(borrowFee(100001, 7), 4000);
});

test("phân loại giá theo khoảng, mốc biên thuộc khoảng cao hơn", () => {
  assert.equal(priceTierOf(86000), "lt100");
  assert.equal(priceTierOf(100000), "100-200");
  assert.equal(priceTierOf(299999), "200-300");
  assert.equal(priceTierOf(320000), "gt300");
  assert.equal(new Set(PRICE_TIERS.map((t) => t.id)).size, PRICE_TIERS.length);
});

test("mã tham chiếu và URL VietQR", () => {
  assert.equal(paymentReference(12), "BOOKIA PM00012");
  assert.equal(vietQrUrl({ bankBin: "", accountNo: "" }, 12000, "x"), "");
  const url = vietQrUrl(
    { bankBin: "970422", accountNo: "123456789", accountName: "THU VIEN" },
    12000,
    "BOOKIA PM00012",
  );
  assert.ok(url.startsWith("https://img.vietqr.io/image/970422-123456789-compact2.png?"));
  assert.ok(url.includes("amount=12000"));
  assert.ok(url.includes("addInfo=BOOKIA+PM00012"));
});

test("số ngày mượn dự phòng khi API không trả borrowDays", () => {
  assert.equal(loanDays({ borrowDays: 21 }), 21);
  assert.equal(loanDays({ borrowDate: "2026-11-01", dueDate: "2026-11-15" }), 14);
});
