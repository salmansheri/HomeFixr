package com.homefixr.backend.catalog;

import com.homefixr.backend.catalog.internal.Category;
import com.homefixr.backend.catalog.internal.CategoryRepository;
import com.homefixr.backend.catalog.internal.HomeServiceRepository;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    public record CategoryInput(String name, String description, String icon, int sortOrder, boolean active) {}

    private final CategoryRepository categories;
    private final HomeServiceRepository services;

    CategoryService(CategoryRepository categories, HomeServiceRepository services) {
        this.categories = categories;
        this.services = services;
    }

    @Transactional(readOnly = true)
    public List<CategorySummary> active() {
        return categories.findByActiveTrueOrderBySortOrderAsc().stream().map(CategoryService::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public List<CategorySummary> byIds(Collection<Long> ids) {
        return ids.isEmpty() ? List.of()
                : categories.findByIdIn(ids).stream().map(CategoryService::toSummary).toList();
    }

    /** Throws VALIDATION_FAILED unless every id is an active category. */
    @Transactional(readOnly = true)
    public void requireActive(Set<Long> ids) {
        if (ids.isEmpty() || categories.countByIdInAndActiveTrue(ids) != ids.size()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Choose your skills from the list.");
        }
    }

    // --- Admin ---

    @Transactional(readOnly = true)
    public List<AdminCategoryView> listAll() {
        Map<Long, Long> counts = new HashMap<>();
        services.countPerCategory().forEach(row -> counts.put((Long) row[0], (Long) row[1]));
        return categories.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(c -> toAdminView(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminCategoryView create(CategoryInput in) {
        Category category = new Category(Slugs.unique(in.name(), 60, categories::existsBySlug));
        apply(category, in);
        return toAdminView(categories.save(category), 0);
    }

    @Transactional
    public AdminCategoryView update(Long id, CategoryInput in) {
        Category category = load(id);
        apply(category, in);
        return toAdminView(category, services.countByCategoryId(id));
    }

    /** Only categories nothing refers to can be deleted; otherwise hide them instead. */
    @Transactional
    public void delete(Long id) {
        Category category = load(id);
        if (services.countByCategoryId(id) > 0) {
            throw new ApiException(ErrorCode.CONFLICT,
                    "Delete or move this category's services first, or hide the category instead.");
        }
        try {
            categories.delete(category);
            categories.flush();
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.CONFLICT,
                    "Workers have this category as a skill. Hide the category instead.");
        }
    }

    /** The category, hidden or not, or 404. */
    Category load(Long id) {
        return categories.findById(id).orElseThrow(() -> new NotFoundException("Category not found."));
    }

    private static void apply(Category c, CategoryInput in) {
        c.update(in.name().strip(), blankToNull(in.description()), blankToNull(in.icon()), in.sortOrder(), in.active());
    }

    static CategorySummary toSummary(Category c) {
        return new CategorySummary(c.getId(), c.getSlug(), c.getName(), c.getIcon());
    }

    private static AdminCategoryView toAdminView(Category c, long serviceCount) {
        return new AdminCategoryView(c.getId(), c.getSlug(), c.getName(), c.getDescription(), c.getIcon(),
                c.getSortOrder(), c.isActive(), serviceCount);
    }

    static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
