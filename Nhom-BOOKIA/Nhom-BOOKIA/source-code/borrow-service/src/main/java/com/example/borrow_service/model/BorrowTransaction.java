package com.example.borrow_service.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "borrow_transactions")
public class BorrowTransaction {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true, length = 36)
  private String operationId;

  @Column(nullable = false)
  private Long readerId;

  private String readerName;

  @Column(nullable = false)
  private Long bookId;

  private String bookTitle;
  private Long copyId;
  private LocalDate borrowDate;
  private LocalDate dueDate;
  private LocalDate returnDate;

  @Column(nullable = false)
  private Integer borrowDays;

  @Column(nullable = false)
  private Integer requestedDays;

  @Column(nullable = false)
  private boolean extended;

  @Column(nullable = false)
  private boolean damaged;

  @Column(nullable = false)
  private boolean confirmed;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private Workflow workflow;

  @Column(length = 1000)
  private String lastError;

  private Integer failureStatus;

  @Column(length = 1000)
  private String failureMessage;

  @Version private long version;

  public enum Workflow {
    CREATING,
    ACTIVE,
    CANCELLING,
    CANCELLED,
    RETURNING,
    RETURNED
  }

  public BorrowTransaction() {}

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public String getOperationId() { return operationId; }
  public void setOperationId(String operationId) { this.operationId = operationId; }
  public Long getReaderId() { return readerId; }
  public void setReaderId(Long readerId) { this.readerId = readerId; }
  public String getReaderName() { return readerName; }
  public void setReaderName(String readerName) { this.readerName = readerName; }
  public Long getBookId() { return bookId; }
  public void setBookId(Long bookId) { this.bookId = bookId; }
  public String getBookTitle() { return bookTitle; }
  public void setBookTitle(String bookTitle) { this.bookTitle = bookTitle; }
  public Long getCopyId() { return copyId; }
  public void setCopyId(Long copyId) { this.copyId = copyId; }
  public LocalDate getBorrowDate() { return borrowDate; }
  public void setBorrowDate(LocalDate borrowDate) { this.borrowDate = borrowDate; }
  public LocalDate getDueDate() { return dueDate; }
  public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
  public LocalDate getReturnDate() { return returnDate; }
  public void setReturnDate(LocalDate returnDate) { this.returnDate = returnDate; }
  public Integer getBorrowDays() { return borrowDays; }
  public void setBorrowDays(Integer borrowDays) { this.borrowDays = borrowDays; }
  public Integer getRequestedDays() { return requestedDays; }
  public void setRequestedDays(Integer requestedDays) { this.requestedDays = requestedDays; }
  public boolean isExtended() { return extended; }
  public void setExtended(boolean extended) { this.extended = extended; }
  public boolean isDamaged() { return damaged; }
  public void setDamaged(boolean damaged) { this.damaged = damaged; }
  public boolean isConfirmed() { return confirmed; }
  public void setConfirmed(boolean confirmed) { this.confirmed = confirmed; }
  public Workflow getWorkflow() { return workflow; }
  public void setWorkflow(Workflow workflow) { this.workflow = workflow; }
  public String getLastError() { return lastError; }
  public void setLastError(String lastError) { this.lastError = lastError; }
  public Integer getFailureStatus() { return failureStatus; }
  public void setFailureStatus(Integer failureStatus) { this.failureStatus = failureStatus; }
  public String getFailureMessage() { return failureMessage; }
  public void setFailureMessage(String failureMessage) { this.failureMessage = failureMessage; }
  public long getVersion() { return version; }
  public void setVersion(long version) { this.version = version; }
}
