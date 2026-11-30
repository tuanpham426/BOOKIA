package com.example.reader_service.dto;

public final class OperationKey {
  private OperationKey() {}

  public static String require(String key) {
    if (key == null
        || !key.matches(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"))
      throw new IllegalArgumentException("Idempotency-Key phải là UUID đầy đủ");
    return key.toLowerCase(java.util.Locale.ROOT);
  }
}
