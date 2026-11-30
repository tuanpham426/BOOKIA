package com.example.book_service.model;

import jakarta.persistence.*;

@Entity
@Table(name = "book_copies")
public class BookCopy {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "book_id")
  private Book book;

  @Column(nullable = false, unique = true, length = 40)
  private String barcode;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 12)
  private CopyStatus status = CopyStatus.AVAILABLE;

  @Column(length = 36)
  private String activeOperationId;

  @Version private long version;

  public BookCopy() {}

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public Book getBook() { return book; }
  public void setBook(Book book) { this.book = book; }
  public String getBarcode() { return barcode; }
  public void setBarcode(String barcode) { this.barcode = barcode; }
  public CopyStatus getStatus() { return status; }
  public void setStatus(CopyStatus status) { this.status = status; }
  public String getActiveOperationId() { return activeOperationId; }
  public void setActiveOperationId(String activeOperationId) { this.activeOperationId = activeOperationId; }
  public long getVersion() { return version; }
  public void setVersion(long version) { this.version = version; }
}
