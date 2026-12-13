package com.homefixr.backend.catalog;

import com.homefixr.backend.catalog.internal.Category;
import com.homefixr.backend.catalog.internal.CategoryRepository;
import com.homefixr.backend.catalog.internal.HomeService;
import com.homefixr.backend.catalog.internal.HomeServiceRepository;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Bookable services and their base prices. */
@Service
public class ServiceCatalog {

    public record ServiceInput(Long categoryId, String name, String description, BigDecimal basePrice,
                               PriceUnit priceUnit, int sortOrder, boolean active) {}

    private final HomeServiceRepository services;
    private final CategoryRepository categories;
    private final CategoryService categoryService;

    ServiceCatalog(HomeServiceRepository services, CategoryRepository categories, CategoryService categoryService) {
        this.services = services;
        this.categories = categories;
        this.categoryService = categoryService;
    }

    /** Active services of an active category. 404 if the category is hidden or missing. */
    @Transactional(readOnly = true)
    public List<ServiceSummary> activeInCategory(Long categoryId) {
        Category category = categoryService.load(categoryId);
        if (!category.isActive()) {
            throw new NotFoundException("Category not found.");
        }
        CategorySummary summary = CategoryService.toSummary(category);
        return services.findByCategoryIdAndActiveTrueOrderBySortOrderAscNameAsc(categoryId).stream()
                .map(s -> toSummary(s, summary))
                .toList();
    }

    /** Active services matching a free-text query (service name, description or category name). */
    @Transactional(readOnly = true)
    public List<ServiceSummary> search(String query) {
        String pattern = "%" + query.strip().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return withCategories(services.search(pattern));
    }

    /** An active service in an active category, or 404. Other modules use this before matching workers. */
    @Transactional(readOnly = true)
    public ServiceSummary getActive(Long serviceId) {
        HomeService service = services.findById(serviceId).filter(HomeService::isActive)
                .orElseThrow(() -> new NotFoundException("Service not found."));
        Category category = categoryService.load(service.getCategoryId());
        if (!category.isActive()) {
            throw new NotFoundException("Service not found.");
        }
        return toSummary(service, CategoryService.toSummary(category));
    }

    // --- Admin ---

    @Transactional(readOnly = true)
    public List<AdminServiceView> listAll(Long categoryId) {
        List<HomeService> list = categoryId == null
                ? services.findAllByOrderByCategoryIdAscSortOrderAscNameAsc()
                : services.findByCategoryIdOrderBySortOrderAscNameAsc(categoryId);
        Map<Long, Category> byId = categoriesOf(list);
        return list.stream().map(s -> toAdminView(s, byId.get(s.getCategoryId()))).toList();
    }

    @Transactional
    public AdminServiceView create(ServiceInput in) {
        Category category = requireCategory(in.categoryId());
        HomeService service = new HomeService(Slugs.unique(in.name(), 80, services::existsBySlug));
        apply(service, in);
        return toAdminView(services.saveAndFlush(service), category);
    }

    @Transactional
    public AdminServiceView update(Long id, ServiceInput in) {
        Category category = requireCategory(in.categoryId());
        HomeService service = load(id);
        apply(service, in);
        return toAdminView(services.saveAndFlush(service), category);
    }

    @Transactional
    public void delete(Long id) {
        HomeService service = load(id);
        try {
            services.delete(service);
            services.flush();
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.CONFLICT, "This service has bookings. Hide it instead.");
        }
    }

    private HomeService load(Long id) {
        return services.findById(id).orElseThrow(() -> new NotFoundException("Service not found."));
    }

    private Category requireCategory(Long categoryId) {
        return categories.findById(categoryId)
                .orElseThrow(() -> new ApiException(ErrorCode.VALIDATION_FAILED, "Choose a category."));
    }

    private static void apply(HomeService s, ServiceInput in) {
        s.update(in.categoryId(), in.name().strip(), CategoryService.blankToNull(in.description()),
                in.basePrice(), in.priceUnit(), in.sortOrder(), in.active());
    }

    private List<ServiceSummary> withCategories(List<HomeService> list) {
        Map<Long, Category> byId = categoriesOf(list);
        return list.stream()
                .map(s -> toSummary(s, CategoryService.toSummary(byId.get(s.getCategoryId()))))
                .toList();
    }

    private Map<Long, Category> categoriesOf(Collection<HomeService> list) {
        List<Long> ids = list.stream().map(HomeService::getCategoryId).distinct().toList();
        return ids.isEmpty() ? Map.of()
                : categories.findByIdIn(ids).stream().collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    private static ServiceSummary toSummary(HomeService s, CategorySummary category) {
        return new ServiceSummary(s.getId(), s.getSlug(), s.getName(), s.getDescription(), s.getBasePrice(),
                s.getPriceUnit(), category);
    }

    private static AdminServiceView toAdminView(HomeService s, Category c) {
        return new AdminServiceView(s.getId(), s.getCategoryId(), c.getName(), s.getSlug(), s.getName(),
                s.getDescription(), s.getBasePrice(), s.getPriceUnit(), s.getSortOrder(), s.isActive(),
                s.getUpdatedAt());
    }
}
