package com.culinova.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "ingredients")
public class Ingredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String name;

    @Column(length = 100)
    private String category;

    @Column(name = "default_unit", length = 30)
    private String defaultUnit;

    @Column(name = "reference_price_vnd", nullable = false, precision = 12, scale = 2)
    private BigDecimal referencePriceVnd;

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getDefaultUnit() { return defaultUnit; }
    public BigDecimal getReferencePriceVnd() { return referencePriceVnd; }

    public void setName(String name) { this.name = name; }
    public void setCategory(String category) { this.category = category; }
    public void setDefaultUnit(String defaultUnit) { this.defaultUnit = defaultUnit; }
    public void setReferencePriceVnd(BigDecimal referencePriceVnd) { this.referencePriceVnd = referencePriceVnd; }
}

