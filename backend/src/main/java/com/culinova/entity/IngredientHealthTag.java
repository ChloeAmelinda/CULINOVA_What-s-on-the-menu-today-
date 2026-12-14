package com.culinova.entity;

import com.culinova.entity.enums.SeverityLevel;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "ingredient_health_tags")
@IdClass(IngredientHealthTag.Pk.class)
public class IngredientHealthTag {

    @Id
    @Column(name = "ingredient_id")
    private Long ingredientId;

    @Id
    @Column(name = "health_tag_id")
    private Long healthTagId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "severity_level")
    private SeverityLevel severity;

    public IngredientHealthTag() {}

    public IngredientHealthTag(Long ingredientId, Long healthTagId, SeverityLevel severity) {
        this.ingredientId = ingredientId;
        this.healthTagId = healthTagId;
        this.severity = severity;
    }

    public Long getIngredientId() { return ingredientId; }
    public Long getHealthTagId() { return healthTagId; }
    public SeverityLevel getSeverity() { return severity; }

    public static class Pk implements Serializable {
        private Long ingredientId;
        private Long healthTagId;

        public Pk() {}
        public Pk(Long ingredientId, Long healthTagId) {
            this.ingredientId = ingredientId;
            this.healthTagId = healthTagId;
        }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Pk pk)) return false;
            return Objects.equals(ingredientId, pk.ingredientId) && Objects.equals(healthTagId, pk.healthTagId);
        }
        @Override public int hashCode() { return Objects.hash(ingredientId, healthTagId); }
    }
}

