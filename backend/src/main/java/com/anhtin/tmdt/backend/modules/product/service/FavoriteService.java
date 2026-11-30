package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyStaffRepository;
import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.product.dto.FavoriteStatsDTO;
import com.anhtin.tmdt.backend.modules.product.dto.FavoriteToggleResponse;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.entity.ProductFavorite;
import com.anhtin.tmdt.backend.modules.product.repository.ProductFavoriteRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class FavoriteService {

    @Autowired
    private ProductFavoriteRepository favoriteRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ProductService productService;

    @Autowired
    private PrincipalIdentityHelper principalIdentityHelper;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyStaffRepository agencyStaffRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public FavoriteToggleResponse toggleFavorite(Long productId, Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            throw new RuntimeException("Vui lòng đăng nhập để sử dụng tính năng yêu thích");
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));

        Optional<ProductFavorite> existing = favoriteRepository.findByProductIdAndPrincipalTypeAndPrincipalId(
                productId, identity.principalType(), identity.principalId());

        boolean favorited;
        if (existing.isPresent()) {
            favoriteRepository.delete(existing.get());
            favorited = false;
        } else {
            ProductFavorite fav = new ProductFavorite();
            fav.setProduct(product);
            fav.setPrincipalType(identity.principalType());
            fav.setPrincipalId(identity.principalId());
            favoriteRepository.save(fav);
            favorited = true;
        }

        int count = (int) favoriteRepository.countByProductId(productId);
        product.setFavoriteCount(count);
        productRepository.save(product);

        return new FavoriteToggleResponse(productId, favorited, count);
    }

    @Transactional
    public void removeFavorite(Long productId, Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            return;
        }
        favoriteRepository.findByProductIdAndPrincipalTypeAndPrincipalId(
                productId, identity.principalType(), identity.principalId()
        ).ifPresent(fav -> {
            favoriteRepository.delete(fav);
            productRepository.findById(productId).ifPresent(product -> {
                product.setFavoriteCount((int) favoriteRepository.countByProductId(productId));
                productRepository.save(product);
            });
        });
    }

    @Transactional(readOnly = true)
    public List<Long> getFavoriteIds(Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            return List.of();
        }
        return favoriteRepository.findProductIdsByPrincipal(identity.principalType(), identity.principalId());
    }

    @Transactional(readOnly = true)
    public Set<Long> getFavoritedIdSet(Authentication authentication) {
        List<Long> ids = getFavoriteIds(authentication);
        return ids.isEmpty() ? Collections.emptySet() : new HashSet<>(ids);
    }

    @Transactional(readOnly = true)
    public void markFavorites(List<ProductDTO> dtos, Authentication authentication) {
        if (dtos == null || dtos.isEmpty()) return;
        Set<Long> favIds = getFavoritedIdSet(authentication);
        if (favIds.isEmpty()) return;
        for (ProductDTO dto : dtos) {
            dto.setFavorited(favIds.contains(dto.getId()));
        }
    }

    @Transactional(readOnly = true)
    public void markFavorite(ProductDTO dto, Authentication authentication) {
        if (dto == null || dto.getId() == null) return;
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) return;
        dto.setFavorited(favoriteRepository.existsByProductIdAndPrincipalTypeAndPrincipalId(
                dto.getId(), identity.principalType(), identity.principalId()));
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getFavoriteProducts(Authentication authentication, Long agencyId, Long customerId) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            return List.of();
        }
        List<ProductFavorite> favs = favoriteRepository.findByPrincipalTypeAndPrincipalIdOrderByCreatedAtDesc(
                identity.principalType(), identity.principalId());
        if (favs.isEmpty()) {
            return List.of();
        }

        List<Product> products = favs.stream()
                .map(ProductFavorite::getProduct)
                .filter(Objects::nonNull)
                .toList();
        List<Long> productIds = products.stream().map(Product::getId).toList();
        Long effectiveAgencyId = agencyId != null ? agencyId : identity.agencyId();
        List<ProductDTO> dtos = productService.batchBuildProductDTOs(products, productIds, effectiveAgencyId, customerId);
        dtos.forEach(d -> d.setFavorited(true));
        return dtos;
    }

    @Transactional(readOnly = true)
    public FavoriteStatsDTO.Overview getOverviewStats(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        long totalFavorites = favoriteRepository.count();
        long favoritedProductCount = favoriteRepository.countDistinctFavoritedProducts();
        long uniquePrincipalCount = favoriteRepository.countDistinctPrincipals();

        List<Object[]> rawTop = favoriteRepository.findTopFavoritedProductCounts(PageRequest.of(0, safeLimit));
        if (rawTop.isEmpty()) {
            return new FavoriteStatsDTO.Overview(totalFavorites, favoritedProductCount, uniquePrincipalCount, List.of());
        }

        List<Long> orderedIds = new ArrayList<>();
        Map<Long, Long> countsById = new HashMap<>();
        for (Object[] row : rawTop) {
            Long productId = ((Number) row[0]).longValue();
            long favCount = ((Number) row[1]).longValue();
            orderedIds.add(productId);
            countsById.put(productId, favCount);
        }

        Map<Long, Product> productMap = productRepository.findAllById(orderedIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<FavoriteStatsDTO.TopProductItem> topProducts = new ArrayList<>();
        for (Long productId : orderedIds) {
            Product product = productMap.get(productId);
            if (product == null) continue;
            Category cat = product.getCategory();
            topProducts.add(new FavoriteStatsDTO.TopProductItem(
                    product.getId(),
                    product.getProductCode(),
                    product.getName(),
                    product.getImageUrl(),
                    cat != null ? cat.getName() : null,
                    product.getBasePrice(),
                    countsById.getOrDefault(productId, 0L),
                    product.getAverageRating() != null ? product.getAverageRating() : 0.0,
                    product.getReviewCount() != null ? product.getReviewCount() : 0
            ));
        }

        return new FavoriteStatsDTO.Overview(totalFavorites, favoritedProductCount, uniquePrincipalCount, topProducts);
    }

    @Transactional(readOnly = true)
    public FavoriteStatsDTO.ProductStats getProductFavoriteStats(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));

        List<ProductFavorite> favorites = favoriteRepository.findByProductIdWithProductOrderByCreatedAtDesc(productId);

        Map<String, Long> breakdown = new LinkedHashMap<>();
        breakdown.put("USER", 0L);
        breakdown.put("AGENCY", 0L);
        breakdown.put("AGENCY_STAFF", 0L);

        Set<Long> userIds = new HashSet<>();
        Set<Long> agencyIds = new HashSet<>();
        Set<Long> staffIds = new HashSet<>();

        for (ProductFavorite fav : favorites) {
            breakdown.merge(fav.getPrincipalType(), 1L, Long::sum);
            switch (fav.getPrincipalType()) {
                case "USER" -> userIds.add(fav.getPrincipalId());
                case "AGENCY" -> agencyIds.add(fav.getPrincipalId());
                case "AGENCY_STAFF" -> staffIds.add(fav.getPrincipalId());
                default -> {}
            }
        }

        Map<Long, User> userMap = userIds.isEmpty() ? Map.of()
                : userRepository.findAllById(userIds).stream()
                        .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<Long, Customer> customerByUserId = userIds.isEmpty() ? Map.of()
                : customerRepository.findByUserIdIn(userIds).stream()
                        .filter(c -> c.getUserId() != null)
                        .collect(Collectors.toMap(Customer::getUserId, Function.identity(), (a, b) -> a));
        Map<Long, Agency> agencyMap = agencyIds.isEmpty() ? Map.of()
                : agencyRepository.findAllById(agencyIds).stream()
                        .collect(Collectors.toMap(Agency::getId, Function.identity()));
        Map<Long, AgencyStaff> staffMap = staffIds.isEmpty() ? Map.of()
                : agencyStaffRepository.findAllById(staffIds).stream()
                        .collect(Collectors.toMap(AgencyStaff::getId, Function.identity()));

        List<FavoriteStatsDTO.FavoriteFanItem> fans = favorites.stream()
                .map(fav -> toFanItem(fav, userMap, customerByUserId, agencyMap, staffMap))
                .toList();

        return new FavoriteStatsDTO.ProductStats(
                product.getId(),
                product.getName(),
                favorites.size(),
                breakdown,
                fans
        );
    }

    @Transactional(readOnly = true)
    public FavoriteStatsDTO.PrincipalStats getCustomerFavoriteStats(Long customerId, Authentication authentication) {
        var identity = requireIdentity(authentication);
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Khách hàng không tồn tại"));

        if (!canAccessCustomer(identity, customer)) {
            throw new AccessDeniedException("Bạn không có quyền xem thống kê yêu thích của khách hàng này");
        }

        String displayName = customer.getOrganizationName() != null && !customer.getOrganizationName().isBlank()
                ? customer.getOrganizationName()
                : "Khách hàng #" + customerId;

        if (customer.getUserId() == null) {
            return new FavoriteStatsDTO.PrincipalStats(
                    "CUSTOMER", customerId, displayName, "NO_USER_LINK", 0L, 0L, List.of(), List.of()
            );
        }

        List<ProductFavorite> favs = favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc(
                "USER", List.of(customer.getUserId()));
        List<LabeledFavorite> labeled = favs.stream()
                .map(f -> new LabeledFavorite(f, displayName))
                .toList();

        return buildPrincipalStats("CUSTOMER", customerId, displayName, "DIRECT_USER", labeled);
    }

    @Transactional(readOnly = true)
    public FavoriteStatsDTO.PrincipalStats getAgencyFavoriteStats(Long agencyId, Authentication authentication) {
        var identity = requireIdentity(authentication);
        if (!identity.isAdmin() && !Objects.equals(identity.agencyId(), agencyId)) {
            throw new AccessDeniedException("Bạn không có quyền xem thống kê yêu thích của đại lý này");
        }

        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Đại lý không tồn tại"));

        List<LabeledFavorite> combined = new ArrayList<>();
        List<ProductFavorite> agencyFavs = favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc(
                "AGENCY", List.of(agencyId));
        for (ProductFavorite fav : agencyFavs) {
            combined.add(new LabeledFavorite(fav, "Đại lý chính"));
        }

        List<AgencyStaff> staffList = agencyStaffRepository.findByAgencyIdOrderByCreatedAtDesc(agencyId);
        if (!staffList.isEmpty()) {
            Map<Long, String> staffNames = staffList.stream()
                    .collect(Collectors.toMap(
                            AgencyStaff::getId,
                            s -> s.getFullName() != null && !s.getFullName().isBlank()
                                    ? s.getFullName()
                                    : "NV #" + s.getId(),
                            (a, b) -> a
                    ));
            List<ProductFavorite> staffFavs = favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc(
                    "AGENCY_STAFF", staffNames.keySet());
            for (ProductFavorite fav : staffFavs) {
                String label = staffNames.getOrDefault(fav.getPrincipalId(), "Nhân viên #" + fav.getPrincipalId());
                combined.add(new LabeledFavorite(fav, label));
            }
        }

        combined.sort(Comparator.comparing((LabeledFavorite l) -> l.favorite().getCreatedAt(),
                Comparator.nullsLast(Comparator.reverseOrder())));

        return buildPrincipalStats("AGENCY", agencyId, agency.getName(), "AGENCY_AGGREGATED", combined);
    }

    private PrincipalIdentityHelper.PrincipalIdentity requireIdentity(Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            throw new AccessDeniedException("Vui lòng đăng nhập");
        }
        return identity;
    }

    private boolean canAccessCustomer(PrincipalIdentityHelper.PrincipalIdentity identity, Customer customer) {
        if (identity.isAdmin()) {
            return true;
        }
        if ("USER".equals(identity.principalType()) && Objects.equals(customer.getUserId(), identity.principalId())) {
            return true;
        }
        if (identity.agencyId() != null) {
            if (Objects.equals(customer.getAgencyId(), identity.agencyId())) {
                return true;
            }
            return userRepository.findCustomersByAgencyId(identity.agencyId()).stream()
                    .anyMatch(c -> Objects.equals(c.getId(), customer.getId()));
        }
        return false;
    }

    private FavoriteStatsDTO.FavoriteFanItem toFanItem(
            ProductFavorite fav,
            Map<Long, User> userMap,
            Map<Long, Customer> customerByUserId,
            Map<Long, Agency> agencyMap,
            Map<Long, AgencyStaff> staffMap
    ) {
        String type = fav.getPrincipalType();
        Long pid = fav.getPrincipalId();
        String displayName = type + " #" + pid;
        String subLabel = null;
        Long customerId = null;
        Long agencyId = null;

        switch (type) {
            case "USER" -> {
                Customer customer = customerByUserId.get(pid);
                User user = userMap.get(pid);
                if (customer != null) {
                    customerId = customer.getId();
                }
                displayName = resolveUserDisplayName(customer, user, pid);
                if (user != null) {
                    subLabel = user.getPhone() != null && !user.getPhone().isBlank()
                            ? user.getPhone()
                            : user.getEmail();
                } else if (customer != null) {
                    subLabel = customer.getReceiverPhone();
                }
            }
            case "AGENCY" -> {
                Agency agency = agencyMap.get(pid);
                agencyId = pid;
                if (agency != null) {
                    displayName = agency.getName();
                    subLabel = agency.getPhone() != null ? agency.getPhone() : agency.getCode();
                } else {
                    displayName = "Đại lý #" + pid;
                }
            }
            case "AGENCY_STAFF" -> {
                AgencyStaff staff = staffMap.get(pid);
                if (staff != null) {
                    displayName = staff.getFullName();
                    Agency staffAgency = staff.getAgency();
                    if (staffAgency != null) {
                        agencyId = staffAgency.getId();
                        subLabel = staffAgency.getName() + (staff.getPhone() != null ? " • " + staff.getPhone() : "");
                    } else {
                        subLabel = staff.getPhone();
                    }
                } else {
                    displayName = "Nhân viên #" + pid;
                }
            }
            default -> {}
        }

        return new FavoriteStatsDTO.FavoriteFanItem(
                type,
                pid,
                displayName,
                subLabel,
                customerId,
                agencyId,
                fav.getCreatedAt()
        );
    }

    private String resolveUserDisplayName(Customer customer, User user, Long userId) {
        if (customer != null && customer.getOrganizationName() != null && !customer.getOrganizationName().isBlank()) {
            return customer.getOrganizationName();
        }
        if (user != null) {
            if (user.getOrganizationName() != null && !user.getOrganizationName().isBlank()) {
                return user.getOrganizationName();
            }
            if (user.getRepresentativeName() != null && !user.getRepresentativeName().isBlank()) {
                return user.getRepresentativeName();
            }
            if (user.getUsername() != null && !user.getUsername().isBlank()) {
                return user.getUsername();
            }
        }
        return "Khách hàng #" + userId;
    }

    private record LabeledFavorite(ProductFavorite favorite, String actorLabel) {}

    private FavoriteStatsDTO.PrincipalStats buildPrincipalStats(
            String targetType,
            Long targetId,
            String targetName,
            String sourceScope,
            List<LabeledFavorite> entries
    ) {
        if (entries.isEmpty()) {
            return new FavoriteStatsDTO.PrincipalStats(
                    targetType, targetId, targetName, sourceScope, 0L, 0L, List.of(), List.of()
            );
        }

        Set<Long> uniqueProductIds = new HashSet<>();
        Map<String, CategoryAccumulator> categoryCounts = new LinkedHashMap<>();
        List<FavoriteStatsDTO.FavoriteProductItem> items = new ArrayList<>();

        for (LabeledFavorite entry : entries) {
            ProductFavorite fav = entry.favorite();
            Product product = fav.getProduct();
            if (product == null) continue;

            uniqueProductIds.add(product.getId());
            Category cat = product.getCategory();
            Long catId = cat != null ? cat.getId() : null;
            String catName = cat != null && cat.getName() != null ? cat.getName() : "Chưa phân loại";
            String catKey = (catId != null ? catId.toString() : "NONE") + "::" + catName;
            categoryCounts.computeIfAbsent(catKey, k -> new CategoryAccumulator(catId, catName)).count++;

            items.add(new FavoriteStatsDTO.FavoriteProductItem(
                    product.getId(),
                    product.getProductCode(),
                    product.getName(),
                    product.getImageUrl(),
                    catId,
                    cat != null ? cat.getName() : null,
                    product.getBasePrice(),
                    product.getAverageRating() != null ? product.getAverageRating() : 0.0,
                    product.getReviewCount() != null ? product.getReviewCount() : 0,
                    product.getFavoriteCount() != null ? product.getFavoriteCount() : 0,
                    fav.getCreatedAt(),
                    entry.actorLabel()
            ));
        }

        List<FavoriteStatsDTO.CategoryStat> topCategories = categoryCounts.values().stream()
                .sorted((a, b) -> Long.compare(b.count, a.count))
                .map(c -> new FavoriteStatsDTO.CategoryStat(c.categoryId, c.categoryName, c.count))
                .toList();

        return new FavoriteStatsDTO.PrincipalStats(
                targetType,
                targetId,
                targetName,
                sourceScope,
                items.size(),
                uniqueProductIds.size(),
                topCategories,
                items
        );
    }

    private static final class CategoryAccumulator {
        final Long categoryId;
        final String categoryName;
        long count = 0;

        CategoryAccumulator(Long categoryId, String categoryName) {
            this.categoryId = categoryId;
            this.categoryName = categoryName;
        }
    }
}
