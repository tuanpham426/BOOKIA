package com.example.book_service.config;

import com.example.book_service.dto.BookRequestDTO;
import com.example.book_service.repository.BookRepository;
import com.example.book_service.service.BookService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * DB trống (máy mới) thì nạp vài sách mẫu. DB đã có sách (như của bạn) thì bỏ qua. Tắt bằng
 * app.seed=false.
 */
@Component
@Order(1)
public class DataSeeder implements CommandLineRunner {

  private final BookRepository bookRepository;
  private final BookService bookService;
  private final boolean seed;

  public DataSeeder(
      BookRepository bookRepository,
      BookService bookService,
      @Value("${app.seed:false}") boolean seed) {
    this.bookRepository = bookRepository;
    this.bookService = bookService;
    this.seed = seed;
  }

  @Override
  public void run(String... args) {
    if (!seed || bookRepository.count() > 0) return;
    add("Clean Code", "Robert C. Martin", "Công nghệ", 2008, 350000.0, 3);
    add("Lập trình Java cơ bản", "Nguyễn Văn A", "Công nghệ", 2020, 120000.0, 2);
    add("Dế Mèn phiêu lưu ký", "Tô Hoài", "Văn học", 1941, 65000.0, 4);
    add("Nhà giả kim", "Paulo Coelho", "Văn học", 1988, 89000.0, 2);
    add("Sapiens: Lược sử loài người", "Yuval Noah Harari", "Lịch sử", 2011, 199000.0, 2);
    add("Đắc nhân tâm", "Dale Carnegie", "Kỹ năng", 1936, 86000.0, 3);
    add("Cấu trúc dữ liệu và giải thuật", "Nguyễn Văn B", "Công nghệ", 2019, 150000.0, 2);
    add("Tuổi trẻ đáng giá bao nhiêu", "Rosie Nguyễn", "Kỹ năng", 2016, 80000.0, 2);
  }

  private void add(
      String title, String author, String category, int year, double price, int copies) {
    BookRequestDTO r = new BookRequestDTO();
    r.setTitle(title);
    r.setAuthor(author);
    r.setCategory(category);
    r.setPublishedYear(year);
    r.setPrice(price);
    r.setCopies(copies);
    bookService.createBook(r);
  }
}
