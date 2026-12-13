package com.homefixr.backend.catalog.internal;

import com.homefixr.backend.catalog.PriceUnit;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** A bookable service within a category, with its base price in INR. */
@Entity
@Table(name = "services")
public class HomeService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(nullable = false, unique = true, length = 80, updatable = false)
    private String slug;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(columnDefinition = "text")
    private String description;

    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", nullable = false, length = 10)
    private PriceUnit priceUnit;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected HomeService() {}

    public HomeService(String slug) {
        this.slug = slug;
    }

    public void update(Long categoryId, String name, String description, BigDecimal basePrice, PriceUnit priceUnit,
                       int sortOrder, boolean active) {
        this.categoryId = categoryId;
        this.name = name;
        this.description = description;
        this.basePrice = basePrice;
        this.priceUnit = priceUnit;
        this.sortOrder = sortOrder;
        this.active = active;
    }

    public Long getId() { return id; }
    public Long getCategoryId() { return categoryId; }
    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public BigDecimal getBasePrice() { return basePrice; }
    public PriceUnit getPriceUnit() { return priceUnit; }
    public int getSortOrder() { return sortOrder; }
    public boolean isActive() { return active; }
    public Instant getUpdatedAt() { return updatedAt; }
}
