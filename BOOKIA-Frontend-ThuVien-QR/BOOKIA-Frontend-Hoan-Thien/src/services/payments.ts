import type { PaymentSettings } from "../types";

export const BANKS = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970418", name: "BIDV" },
  { bin: "970405", name: "Agribank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MB Bank" },
  { bin: "970416", name: "ACB" },
  { bin: "970432", name: "VPBank" },
  { bin: "970423", name: "TPBank" },
  { bin: "970403", name: "Sacombank" },
] as const;

/** Mặc định lấy từ .env để mọi thiết bị dùng chung tài khoản nhận tiền; cài đặt trong giao diện sẽ ghi đè. */
export const defaultPaymentSettings: PaymentSettings = {
  bankBin: import.meta.env.VITE_PAY_BANK_BIN || "",
  accountNo: import.meta.env.VITE_PAY_ACCOUNT_NO || "",
  accountName: import.meta.env.VITE_PAY_ACCOUNT_NAME || "",
};

export const bankName = (bin: string) =>
  BANKS.find((b) => b.bin === bin)?.name ?? bin;
