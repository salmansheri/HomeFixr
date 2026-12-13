package com.homefixr.backend.catalog.internal;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HomeServiceRepository extends JpaRepository<HomeService, Long> {

    List<HomeService> findByCategoryIdAndActiveTrueOrderBySortOrderAscNameAsc(Long categoryId);

    List<HomeService> findAllByOrderByCategoryIdAscSortOrderAscNameAsc();

    List<HomeService> findByCategoryIdOrderBySortOrderAscNameAsc(Long categoryId);

    long countByCategoryId(Long categoryId);

    boolean existsBySlug(String slug);

    /** Active services in active categories whose name, description or category name contains {@code pattern}. */
    @Query("""
            select s from HomeService s, Category c
            where c.id = s.categoryId and s.active and c.active
              and (lower(s.name) like :pattern escape '\\'
                   or lower(coalesce(s.description, '')) like :pattern escape '\\'
                   or lower(c.name) like :pattern escape '\\')
            order by c.sortOrder, s.sortOrder, s.name
            """)
    List<HomeService> search(@Param("pattern") String pattern);

    @Query("select s.categoryId, count(s) from HomeService s group by s.categoryId")
    List<Object[]> countPerCategory();
}
