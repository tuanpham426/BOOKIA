package com.example.reader_service.model;

import jakarta.persistence.*;

@Entity
@Table(name = "reader_reservations")
public class ReaderReservation {
  @Id
  @Column(length = 36)
  private String operationId;

  @Column(nullable = false)
  private Long readerId;

  @Column(nullable = false)
  private boolean reserved;

  @Column(nullable = false)
  private boolean released;

  public ReaderReservation() {}

  public ReaderReservation(String operationId, Long readerId, boolean reserved, boolean released) {
    this.operationId = operationId;
    this.readerId = readerId;
    this.reserved = reserved;
    this.released = released;
  }

  public String getOperationId() { return operationId; }
  public void setOperationId(String operationId) { this.operationId = operationId; }
  public Long getReaderId() { return readerId; }
  public void setReaderId(Long readerId) { this.readerId = readerId; }
  public boolean isReserved() { return reserved; }
  public void setReserved(boolean reserved) { this.reserved = reserved; }
  public boolean isReleased() { return released; }
  public void setReleased(boolean released) { this.released = released; }
}
