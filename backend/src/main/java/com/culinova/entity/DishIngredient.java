package com.culinova.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "dish_ingredients")
public class DishIngredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dish_id", nullable = false)
    private Long dishId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    @Column(nullable = false, length = 30)
    private String unit;

    @Column(name = "estimated_price_vnd", nullable = false, precision = 12, scale = 2)
    private BigDecimal estimatedPriceVnd;

    public Long getId() { return id; }
    public Long getDishId() { return dishId; }
    public Ingredient getIngredient() { return ingredient; }
    public BigDecimal getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public BigDecimal getEstimatedPriceVnd() { return estimatedPriceVnd; }

    public void setDishId(Long dishId) { this.dishId = dishId; }
    public void setIngredient(Ingredient ingredient) { this.ingredient = ingredient; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    public void setUnit(String unit) { this.unit = unit; }
    public void setEstimatedPriceVnd(BigDecimal estimatedPriceVnd) { this.estimatedPriceVnd = estimatedPriceVnd; }
}

