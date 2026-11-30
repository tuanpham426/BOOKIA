package com.example.book_service.dto;

public class CheckoutResponseDTO {
  private Long copyId;
  private String barcode;
  private Long bookId;
  private String title;
  private Double price;

  public CheckoutResponseDTO() {}

  public CheckoutResponseDTO(Long copyId, String barcode, Long bookId, String title) {
    this(copyId, barcode, bookId, title, null);
  }

  public CheckoutResponseDTO(
      Long copyId, String barcode, Long bookId, String title, Double price) {
    this.copyId = copyId;
    this.barcode = barcode;
    this.bookId = bookId;
    this.title = title;
    this.price = price;
  }

  public Long getCopyId() { return copyId; }
  public void setCopyId(Long copyId) { this.copyId = copyId; }
  public String getBarcode() { return barcode; }
  public void setBarcode(String barcode) { this.barcode = barcode; }
  public Long getBookId() { return bookId; }
  public void setBookId(Long bookId) { this.bookId = bookId; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public Double getPrice() { return price; }
  public void setPrice(Double price) { this.price = price; }
}
