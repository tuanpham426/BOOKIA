package com.example.book_service.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "books")
public class Book {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String title;
  private String author;
  private String category;
  private Integer publishedYear;
  private Double price;

  public Book() {}

  public Book(Long id, String title, String author, String category, Integer publishedYear, Double price) {
    this.id = id;
    this.title = title;
    this.author = author;
    this.category = category;
    this.publishedYear = publishedYear;
    this.price = price;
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
}
