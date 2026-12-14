package com.culinova.repository;

import com.culinova.entity.ExchangeRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExchangeRateRepository extends JpaRepository<ExchangeRate, String> {
    List<ExchangeRate> findAllByOrderByCurrencyCodeAsc();
}

