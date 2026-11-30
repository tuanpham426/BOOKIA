package com.example.borrow_service.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "borrow_extensions")
public class BorrowExtension {
  @Id
  @Column(length = 36)
  private String operationId;

  @Column(nullable = false)
  private Long loanId;

  @Column(nullable = false)
  private int days;

  @Column(nullable = false)
  private LocalDate dueDate;

  public BorrowExtension() {}

  public String getOperationId() { return operationId; }
  public void setOperationId(String operationId) { this.operationId = operationId; }
  public Long getLoanId() { return loanId; }
  public void setLoanId(Long loanId) { this.loanId = loanId; }
  public int getDays() { return days; }
  public void setDays(int days) { this.days = days; }
  public LocalDate getDueDate() { return dueDate; }
  public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
}
