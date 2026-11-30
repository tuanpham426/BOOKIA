package com.example.book_service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class BookRequestDTO {

  @NotBlank(message = "Tên sách không được để trống")
  @Size(min = 2, max = 255, message = "Tên sách phải từ 2 đến 255 ký tự")
  private String title;

  @NotBlank(message = "Tác giả không được để trống")
  @Size(max = 255)
  private String author;

  @NotBlank(message = "Thể loại không được để trống")
  @Size(max = 255)
  private String category;

  @NotNull(message = "Năm xuất bản không được để trống")
  @Min(value = 1000, message = "Năm xuất bản không hợp lệ")
  @Max(value = 2100)
  private Integer publishedYear;

  @NotNull(message = "Giá sách không được để trống")
  @jakarta.validation.constraints.DecimalMin(value = "0.0", message = "Giá sách không được âm")
  @jakarta.validation.constraints.DecimalMax("1000000000000")
  private Double price;

  @Min(value = 0, message = "Số bản sách không được âm")
  @Max(value = 100, message = "Tối đa 100 bản mỗi lần tạo")
  private Integer copies;

  public BookRequestDTO() {}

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
  public Integer getCopies() { return copies; }
  public void setCopies(Integer copies) { this.copies = copies; }
}
