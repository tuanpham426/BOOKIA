package com.example.reader_service.repository;

import com.example.reader_service.model.ReaderReservation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReaderReservationRepository extends JpaRepository<ReaderReservation, String> {
  boolean existsByReaderIdAndReservedTrue(Long readerId);
}
