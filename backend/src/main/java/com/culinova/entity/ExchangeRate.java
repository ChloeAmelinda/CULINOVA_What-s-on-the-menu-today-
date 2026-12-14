package com.culinova.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "exchange_rates")
public class ExchangeRate {

    @Id
    @Column(name = "currency_code", length = 10)
    private String currencyCode;

    @Column(name = "rate_to_vnd", nullable = false, precision = 15, scale = 4)
    private BigDecimal rateToVnd;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ExchangeRate() {}

    public ExchangeRate(String currencyCode, BigDecimal rateToVnd, LocalDateTime updatedAt) {
        this.currencyCode = currencyCode;
        this.rateToVnd = rateToVnd;
        this.updatedAt = updatedAt;
    }

    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public BigDecimal getRateToVnd() { return rateToVnd; }
    public void setRateToVnd(BigDecimal rateToVnd) { this.rateToVnd = rateToVnd; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

