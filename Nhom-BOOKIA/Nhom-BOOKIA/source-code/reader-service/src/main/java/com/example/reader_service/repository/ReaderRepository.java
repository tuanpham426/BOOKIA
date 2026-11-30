package com.example.reader_service.repository;

import com.example.reader_service.model.Reader;
import com.example.reader_service.model.ReaderStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReaderRepository extends JpaRepository<Reader, Long> {
  @Query(
      """
      select r from Reader r
      where (:q = '' or lower(r.fullName) like lower(concat('%', :q, '%'))
                     or lower(r.email) like lower(concat('%', :q, '%'))
                     or lower(r.cardNumber) like lower(concat('%', :q, '%')))
        and (:status is null or r.status = :status)
      """)
  Page<Reader> search(
      @Param("q") String q, @Param("status") ReaderStatus status, Pageable pageable);

  Optional<Reader> findByUserId(String userId);

  boolean existsByEmail(String email);

  boolean existsByEmailAndIdNot(String email, Long id);

  boolean existsByUserId(String userId);

  boolean existsByUserIdAndIdNot(String userId, Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<Reader> findWithLockById(Long id);
}
