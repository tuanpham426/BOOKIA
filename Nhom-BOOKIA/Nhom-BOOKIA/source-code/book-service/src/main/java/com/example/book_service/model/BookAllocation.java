package com.example.book_service.model;

import jakarta.persistence.*;

@Entity
@Table(name = "book_allocations")
public class BookAllocation {
  @Id
  @Column(length = 36)
  private String operationId;

  @Column(nullable = false)
  private Long bookId;

  private Long copyId;

  @Column(length = 40)
  private String barcode;

  private String title;

  @Column(nullable = false)
  private boolean released;

  @Column(nullable = false)
  private boolean damaged;

  public BookAllocation() {}

  public String getOperationId() { return operationId; }
  public void setOperationId(String operationId) { this.operationId = operationId; }
  public Long getBookId() { return bookId; }
  public void setBookId(Long bookId) { this.bookId = bookId; }
  public Long getCopyId() { return copyId; }
  public void setCopyId(Long copyId) { this.copyId = copyId; }
  public String getBarcode() { return barcode; }
  public void setBarcode(String barcode) { this.barcode = barcode; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public boolean isReleased() { return released; }
  public void setReleased(boolean released) { this.released = released; }
  public boolean isDamaged() { return damaged; }
  public void setDamaged(boolean damaged) { this.damaged = damaged; }
}
