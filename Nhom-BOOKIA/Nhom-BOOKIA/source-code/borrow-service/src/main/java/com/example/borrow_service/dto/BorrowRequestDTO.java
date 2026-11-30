package com.example.borrow_service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class BorrowRequestDTO {
  @NotNull(message = "ID độc giả không được để trống")
  @jakarta.validation.constraints.Positive
  private Long readerId;

  @NotNull(message = "ID sách không được để trống")
  @jakarta.validation.constraints.Positive
  private Long bookId;

  @NotNull(message = "Số ngày mượn không được để trống")
  @Min(value = 1, message = "Số ngày mượn tối thiểu là 1 ngày")
  @Max(value = 30, message = "Số ngày mượn tối đa là 30 ngày")
  private Integer borrowDays;

  public Long getReaderId() {
    return readerId;
  }

  public void setReaderId(Long readerId) {
    this.readerId = readerId;
  }

  public Long getBookId() {
    return bookId;
  }

  public void setBookId(Long bookId) {
    this.bookId = bookId;
  }

  public Integer getBorrowDays() {
    return borrowDays;
  }

  public void setBorrowDays(Integer borrowDays) {
    this.borrowDays = borrowDays;
  }
}
