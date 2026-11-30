package com.example.book_service.repository;

import com.example.book_service.model.BookAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookAllocationRepository extends JpaRepository<BookAllocation, String> {
  boolean existsByBookIdAndCopyIdIsNotNull(Long bookId);

  boolean existsByCopyId(Long copyId);
}
