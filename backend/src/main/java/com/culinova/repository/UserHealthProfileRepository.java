package com.culinova.repository;

import com.culinova.entity.UserHealthProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserHealthProfileRepository extends JpaRepository<UserHealthProfile, UserHealthProfile.Pk> {

    @Query("SELECT u.healthTagId FROM UserHealthProfile u WHERE u.userId = :userId")
    List<Long> findHealthTagIdsByUserId(@Param("userId") Long userId);

    void deleteByUserId(Long userId);
}

