package com.homefixr.backend.catalog.internal;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByActiveTrueOrderBySortOrderAsc();

    List<Category> findAllByOrderBySortOrderAscNameAsc();

    List<Category> findByIdIn(Collection<Long> ids);

    long countByIdInAndActiveTrue(Collection<Long> ids);

    boolean existsBySlug(String slug);
}
