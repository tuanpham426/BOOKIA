package com.example.book_service.repository;

import com.example.book_service.model.BookCopy;
import com.example.book_service.model.CopyStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

@Repository
public interface BookCopyRepository extends JpaRepository<BookCopy, Long> {

  List<BookCopy> findByBookIdOrderByIdAsc(Long bookId);

  long countByBookId(Long bookId);

  long countByBookIdAndStatus(Long bookId, CopyStatus status);

  long countByStatus(CopyStatus status);

  boolean existsByBarcode(String barcode);

  /** Khóa dòng để 2 người mượn cùng lúc không lấy trùng 1 cuốn. */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<BookCopy> findFirstByBookIdAndStatusOrderByIdAsc(Long bookId, CopyStatus status);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<BookCopy> findWithLockById(Long id);
}
