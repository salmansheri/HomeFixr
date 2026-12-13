package com.homefixr.backend.catalog;

import com.homefixr.backend.catalog.internal.Category;
import com.homefixr.backend.catalog.internal.CategoryRepository;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categories;

    CategoryService(CategoryRepository categories) {
        this.categories = categories;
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

    private static CategorySummary toSummary(Category c) {
        return new CategorySummary(c.getId(), c.getSlug(), c.getName(), c.getIcon());
    }
}
