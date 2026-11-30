package com.example.borrow_service.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Khoản phí mượn của một phiếu. Số tiền do server tính, client không được gửi lên. */
@Entity
@Table(name = "borrow_payments")
public class BorrowPayment {
  public enum Status {
    UNPAID,
    PENDING,
    PAID
  }

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true)
  private Long loanId;

  @Column(nullable = false)
  private long amount;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 10)
  private Status status = Status.UNPAID;

  @Column(nullable = false, unique = true, length = 40)
  private String reference;

  @Column(nullable = false)
  private LocalDateTime createdAt;

  private LocalDateTime paidAt;

  @Column(length = 100)
  private String confirmedBy;

  @Version private long version;

  public BorrowPayment() {}

  public Long getId() { return id; }
  public Long getLoanId() { return loanId; }
  public void setLoanId(Long loanId) { this.loanId = loanId; }
  public long getAmount() { return amount; }
  public void setAmount(long amount) { this.amount = amount; }
  public Status getStatus() { return status; }
  public void setStatus(Status status) { this.status = status; }
  public String getReference() { return reference; }
  public void setReference(String reference) { this.reference = reference; }
  public LocalDateTime getCreatedAt() { return createdAt; }
  public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
  public LocalDateTime getPaidAt() { return paidAt; }
  public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }
  public String getConfirmedBy() { return confirmedBy; }
  public void setConfirmedBy(String confirmedBy) { this.confirmedBy = confirmedBy; }
  public long getVersion() { return version; }
  public void setVersion(long version) { this.version = version; }
}
