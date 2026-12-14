package com.culinova.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "user_health_profiles")
@IdClass(UserHealthProfile.Pk.class)
public class UserHealthProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Column(name = "health_tag_id")
    private Long healthTagId;

    public UserHealthProfile() {}

    public UserHealthProfile(Long userId, Long healthTagId) {
        this.userId = userId;
        this.healthTagId = healthTagId;
    }

    public Long getUserId() { return userId; }
    public Long getHealthTagId() { return healthTagId; }

    public static class Pk implements Serializable {
        private Long userId;
        private Long healthTagId;

        public Pk() {}
        public Pk(Long userId, Long healthTagId) {
            this.userId = userId;
            this.healthTagId = healthTagId;
        }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Pk pk)) return false;
            return Objects.equals(userId, pk.userId) && Objects.equals(healthTagId, pk.healthTagId);
        }
        @Override public int hashCode() { return Objects.hash(userId, healthTagId); }
    }
}

