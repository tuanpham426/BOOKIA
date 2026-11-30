package com.example.borrow_service.repository;

import com.example.borrow_service.model.BorrowTransaction;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BorrowRepository extends JpaRepository<BorrowTransaction, Long> {
  Optional<BorrowTransaction> findByOperationId(String operationId);

  List<BorrowTransaction> findByReaderIdOrderByIdDesc(Long readerId);

  List<BorrowTransaction> findByWorkflowInOrderByIdAsc(
      Collection<BorrowTransaction.Workflow> states);
}
