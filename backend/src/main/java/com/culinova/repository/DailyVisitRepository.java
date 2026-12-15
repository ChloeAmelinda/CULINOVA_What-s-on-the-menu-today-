package com.culinova.repository;

import com.culinova.entity.DailyVisit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface DailyVisitRepository extends JpaRepository<DailyVisit, LocalDate> {

    @Modifying
    @Query(value = """
            INSERT INTO daily_visits (visit_date, total_views, unique_visitors)
            VALUES (:visitDate, 1, :uniqueDelta)
            ON CONFLICT (visit_date) DO UPDATE
            SET total_views = daily_visits.total_views + 1,
                unique_visitors = daily_visits.unique_visitors + EXCLUDED.unique_visitors
            """, nativeQuery = true)
    void recordVisit(@Param("visitDate") LocalDate visitDate, @Param("uniqueDelta") int uniqueDelta);

    List<DailyVisit> findByVisitDateBetweenOrderByVisitDateAsc(LocalDate from, LocalDate to);

    @Query("SELECT COALESCE(SUM(d.totalViews), 0) FROM DailyVisit d")
    long sumAllTotalViews();

    @Query("SELECT COALESCE(SUM(d.uniqueVisitors), 0) FROM DailyVisit d")
    long sumAllUniqueVisitors();
}

