package com.culinova.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "daily_visits")
public class DailyVisit {

    @Id
    @Column(name = "visit_date")
    private LocalDate visitDate;

    @Column(name = "total_views", nullable = false)
    private int totalViews = 0;

    @Column(name = "unique_visitors", nullable = false)
    private int uniqueVisitors = 0;

    public DailyVisit() {}

    public DailyVisit(LocalDate visitDate, int totalViews, int uniqueVisitors) {
        this.visitDate = visitDate;
        this.totalViews = totalViews;
        this.uniqueVisitors = uniqueVisitors;
    }

    public LocalDate getVisitDate() { return visitDate; }
    public int getTotalViews() { return totalViews; }
    public int getUniqueVisitors() { return uniqueVisitors; }

    public void setVisitDate(LocalDate visitDate) { this.visitDate = visitDate; }
    public void setTotalViews(int totalViews) { this.totalViews = totalViews; }
    public void setUniqueVisitors(int uniqueVisitors) { this.uniqueVisitors = uniqueVisitors; }
}

