package com.example.book_service.dto;

public class CopyResponseDTO {
  private Long id;
  private Long bookId;
  private String barcode;
  private String status;

  public CopyResponseDTO() {}

  public CopyResponseDTO(Long id, Long bookId, String barcode, String status) {
    this.id = id;
    this.bookId = bookId;
    this.barcode = barcode;
    this.status = status;
  }

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public Long getBookId() { return bookId; }
  public void setBookId(Long bookId) { this.bookId = bookId; }
  public String getBarcode() { return barcode; }
  public void setBarcode(String barcode) { this.barcode = barcode; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
}
