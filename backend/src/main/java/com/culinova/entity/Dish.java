package com.culinova.entity;

import com.culinova.entity.enums.CuisineType;
import com.culinova.entity.enums.DishMode;
import com.culinova.entity.enums.DishStatus;
import com.culinova.entity.enums.ItemType;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "dishes")
public class Dish {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_type", nullable = false, length = 10)
    private ItemType itemType = ItemType.FOOD;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "cuisine_type", nullable = false, columnDefinition = "cuisine_type")
    private CuisineType cuisineType = CuisineType.VIET;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "dish_mode")
    private DishMode mode;

    @Column(name = "estimated_cook_price_vnd", precision = 12, scale = 2)
    private BigDecimal estimatedCookPriceVnd;

    @Column(name = "eat_out_min_price_vnd", precision = 12, scale = 2)
    private BigDecimal eatOutMinPriceVnd;

    @Column(name = "eat_out_max_price_vnd", precision = 12, scale = 2)
    private BigDecimal eatOutMaxPriceVnd;

    @Column(name = "prep_time_mins")
    private Integer prepTimeMins;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> instructions;

    @Column(name = "is_representative", nullable = false)
    private boolean representative = false;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "dish_status")
    private DishStatus status = DishStatus.PENDING;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "avg_rating", nullable = false, precision = 3, scale = 2)
    private BigDecimal avgRating = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public User getAuthor() { return author; }
    public ItemType getItemType() { return itemType; }
    public String getName() { return name; }
    public String getImageUrl() { return imageUrl; }
    public CuisineType getCuisineType() { return cuisineType; }
    public DishMode getMode() { return mode; }
    public BigDecimal getEstimatedCookPriceVnd() { return estimatedCookPriceVnd; }
    public BigDecimal getEatOutMinPriceVnd() { return eatOutMinPriceVnd; }
    public BigDecimal getEatOutMaxPriceVnd() { return eatOutMaxPriceVnd; }
    public Integer getPrepTimeMins() { return prepTimeMins; }
    public List<String> getInstructions() { return instructions; }
    public boolean isRepresentative() { return representative; }
    public DishStatus getStatus() { return status; }
    public String getRejectReason() { return rejectReason; }
    public BigDecimal getAvgRating() { return avgRating; }
    public Integer getReviewCount() { return reviewCount; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setAuthor(User author) { this.author = author; }
    public void setItemType(ItemType itemType) { this.itemType = itemType; }
    public void setName(String name) { this.name = name; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public void setCuisineType(CuisineType cuisineType) { this.cuisineType = cuisineType; }
    public void setMode(DishMode mode) { this.mode = mode; }
    public void setEstimatedCookPriceVnd(BigDecimal estimatedCookPriceVnd) { this.estimatedCookPriceVnd = estimatedCookPriceVnd; }
    public void setEatOutMinPriceVnd(BigDecimal eatOutMinPriceVnd) { this.eatOutMinPriceVnd = eatOutMinPriceVnd; }
    public void setEatOutMaxPriceVnd(BigDecimal eatOutMaxPriceVnd) { this.eatOutMaxPriceVnd = eatOutMaxPriceVnd; }
    public void setPrepTimeMins(Integer prepTimeMins) { this.prepTimeMins = prepTimeMins; }
    public void setInstructions(List<String> instructions) { this.instructions = instructions; }
    public void setRepresentative(boolean representative) { this.representative = representative; }
    public void setStatus(DishStatus status) { this.status = status; }
    public void setRejectReason(String rejectReason) { this.rejectReason = rejectReason; }
    public void setAvgRating(BigDecimal avgRating) { this.avgRating = avgRating; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
}

