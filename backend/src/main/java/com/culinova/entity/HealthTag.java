package com.culinova.entity;

import com.culinova.entity.enums.TagType;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "health_tags")
public class HealthTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "tag_type")
    private TagType type;

    @Column(name = "warning_message", columnDefinition = "TEXT")
    private String warningMessage;

    public Long getId() { return id; }
    public String getName() { return name; }
    public TagType getType() { return type; }
    public String getWarningMessage() { return warningMessage; }
}

