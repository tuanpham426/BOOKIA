package com.example.auth_service.repository;

import com.example.auth_service.model.Account;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, Long> {
  Optional<Account> findByUsername(String username);

  boolean existsByUsername(String username);
}
