package com.example.borrow_service.service;

/**
 * Phí mượn = max(3.000đ, 3% giá sách) × số tuần (làm tròn lên), làm tròn lên 1.000đ. Dùng số
 * nguyên (đơn vị 1/100 đồng) để không bị sai số dấu phẩy động. Công thức phải khớp với hàm borrowFee
 * của frontend (src/domain/rules.mjs).
 */
public final class FeeCalculator {
  private static final long MIN_WEEKLY_HUNDREDTHS = 300_000L; // 3.000đ

  private FeeCalculator() {}

  public static long borrowFee(double price, int days) {
    long weeks = Math.max(1, (days + 6) / 7);
    long weekly = Math.max(MIN_WEEKLY_HUNDREDTHS, Math.round(price) * 3L);
    long total = weekly * weeks;
    return (total + 99_999L) / 100_000L * 1000L;
  }

  public static String reference(long loanId) {
    return String.format("BOOKIA PM%05d", loanId);
  }
}
