package com.example.book_service.dto;

public class BookResponseDTO {
  private Long id;
  private String title;
  private String author;
  private String category;
  private Integer publishedYear;
  private Double price;
  private Long totalCopies;
  private Long availableCopies;

  public BookResponseDTO() {}

  public BookResponseDTO(Long id, String title, String author, String category, Integer publishedYear, Double price, Long totalCopies, Long availableCopies) {
    this.id = id;
    this.title = title;
    this.author = author;
    this.category = category;
    this.publishedYear = publishedYear;
    this.price = price;
    this.totalCopies = totalCopies;
    this.availableCopies = availableCopies;
  }

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getAuthor() { return author; }
  public void setAuthor(String author) { this.author = author; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public Integer getPublishedYear() { return publishedYear; }
  public void setPublishedYear(Integer publishedYear) { this.publishedYear = publishedYear; }
  public Double getPrice() { return price; }
  public void setPrice(Double price) { this.price = price; }
  public Long getTotalCopies() { return totalCopies; }
  public void setTotalCopies(Long totalCopies) { this.totalCopies = totalCopies; }
  public Long getAvailableCopies() { return availableCopies; }
  public void setAvailableCopies(Long availableCopies) { this.availableCopies = availableCopies; }
}
