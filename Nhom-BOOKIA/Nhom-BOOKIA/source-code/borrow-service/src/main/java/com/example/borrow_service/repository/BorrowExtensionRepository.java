package com.example.borrow_service.repository;

import com.example.borrow_service.model.BorrowExtension;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BorrowExtensionRepository extends JpaRepository<BorrowExtension, String> {}
