package com.culinova.repository;

import com.culinova.entity.HealthTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HealthTagRepository extends JpaRepository<HealthTag, Long> {
    List<HealthTag> findAllByOrderByTypeAscIdAsc();
}

