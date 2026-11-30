package com.example.reader_service.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/** Hồ sơ độc giả + thẻ thư viện + hạn mức mượn. */
@Entity
@Table(name = "readers")
public class Reader {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  /** id tài khoản bên Auth Service (bạn 3). Có thể null nếu độc giả chưa có tài khoản. */
  @Column(unique = true, length = 64)
  private String userId;

  @Column(nullable = false, length = 150)
  private String fullName;

  @Column(nullable = false, unique = true, length = 150)
  private String email;

  @Column(length = 20)
  private String phone;

  @Column(length = 255)
  private String address;

  @Column(unique = true, length = 20)
  private String cardNumber;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 12)
  private ReaderStatus status = ReaderStatus.ACTIVE;

  @Column(nullable = false)
  private LocalDate cardIssuedDate;

  @Column(nullable = false)
  private LocalDate cardExpiryDate;

  @Column(nullable = false)
  private int maxBorrowLimit = 5;

  @Column(nullable = false)
  private int currentBorrowed = 0;

  @Version private long version;

  public Long getId() {
    return id;
  }

  public String getUserId() {
    return userId;
  }

  public void setUserId(String userId) {
    this.userId = userId;
  }

  public String getFullName() {
    return fullName;
  }

  public void setFullName(String fullName) {
    this.fullName = fullName;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String email) {
    this.email = email;
  }

  public String getPhone() {
    return phone;
  }

  public void setPhone(String phone) {
    this.phone = phone;
  }

  public String getAddress() {
    return address;
  }

  public void setAddress(String address) {
    this.address = address;
  }

  public String getCardNumber() {
    return cardNumber;
  }

  public void setCardNumber(String cardNumber) {
    this.cardNumber = cardNumber;
  }

  public ReaderStatus getStatus() {
    return status;
  }

  public void setStatus(ReaderStatus status) {
    this.status = status;
  }

  public LocalDate getCardIssuedDate() {
    return cardIssuedDate;
  }

  public void setCardIssuedDate(LocalDate d) {
    this.cardIssuedDate = d;
  }

  public LocalDate getCardExpiryDate() {
    return cardExpiryDate;
  }

  public void setCardExpiryDate(LocalDate d) {
    this.cardExpiryDate = d;
  }

  public int getMaxBorrowLimit() {
    return maxBorrowLimit;
  }

  public void setMaxBorrowLimit(int v) {
    this.maxBorrowLimit = v;
  }

  public int getCurrentBorrowed() {
    return currentBorrowed;
  }

  public void setCurrentBorrowed(int v) {
    this.currentBorrowed = v;
  }
}
