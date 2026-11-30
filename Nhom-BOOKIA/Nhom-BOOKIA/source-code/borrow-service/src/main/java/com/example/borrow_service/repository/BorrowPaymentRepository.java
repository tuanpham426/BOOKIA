package com.example.borrow_service.repository;

import com.example.borrow_service.model.BorrowPayment;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BorrowPaymentRepository extends JpaRepository<BorrowPayment, Long> {
  Optional<BorrowPayment> findByLoanId(Long loanId);

  List<BorrowPayment> findAllByOrderByIdDesc();

  List<BorrowPayment> findByStatusOrderByIdDesc(BorrowPayment.Status status);

  List<BorrowPayment> findByLoanIdInOrderByLoanIdDesc(Collection<Long> loanIds);
}
