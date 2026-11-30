package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyReviewRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyStaffRepository;
import com.anhtin.tmdt.backend.modules.common.dto.ReviewDTO;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.dto.FavoriteStatsDTO;
import com.anhtin.tmdt.backend.modules.product.dto.FavoriteToggleResponse;
import com.anhtin.tmdt.backend.modules.product.dto.ProductReviewSummaryDTO;
import com.anhtin.tmdt.backend.modules.product.dto.ReviewRequest;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.entity.ProductFavorite;
import com.anhtin.tmdt.backend.modules.product.entity.ProductReview;
import com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus;
import com.anhtin.tmdt.backend.modules.product.repository.ProductFavoriteRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductReviewRepository;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class ProductReviewAndFavoriteServiceTest {

    @Mock
    private ProductReviewRepository productReviewRepository;
    @Mock
    private AgencyReviewRepository agencyReviewRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private AgencyRepository agencyRepository;
    @Mock
    private AgencyStaffRepository agencyStaffRepository;
    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private ProductFavoriteRepository favoriteRepository;
    @Mock
    private ProductService productService;
    @Mock
    private PrincipalIdentityHelper principalIdentityHelper;

    @InjectMocks
    private ReviewService reviewService;

    @InjectMocks
    private FavoriteService favoriteService;

    @Test
    void agencyCanCreateReviewWithVerifiedPurchaseAndUpdatesProductStats() {
        Authentication auth = new TestingAuthenticationToken("agency", "pass", "ROLE_AGENCY");
        var identity = new PrincipalIdentityHelper.PrincipalIdentity("AGENCY", 10L, null, 10L, "Đại lý ABC", false);
        when(principalIdentityHelper.resolve(auth)).thenReturn(identity);

        Product product = new Product();
        product.setId(5L);
        product.setName("Sản phẩm Test");

        when(productReviewRepository.findFirstByProductIdAndReviewerTypeAndReviewerId(5L, "AGENCY", 10L))
                .thenReturn(Optional.empty());
        when(productRepository.findById(5L)).thenReturn(Optional.of(product));
        when(orderRepository.existsCompletedPurchaseByAgency(10L, 5L)).thenReturn(true);
        when(productReviewRepository.save(any(ProductReview.class))).thenAnswer(inv -> {
            ProductReview r = inv.getArgument(0);
            r.setId(99L);
            return r;
        });
        when(productReviewRepository.getVisibleRatingStats(5L))
                .thenReturn(List.<Object[]>of(new Object[]{5.0, 1L}));

        ReviewRequest req = new ReviewRequest();
        req.setRating(5);
        req.setComment("Hàng chuẩn, giao nhanh");
        req.setMediaUrls(List.of("/uploads/r1.jpg"));

        ReviewDTO dto = reviewService.createProductReview(auth, 5L, req);

        assertEquals(99L, dto.getId());
        assertEquals("AGENCY", dto.getReviewerType());
        assertEquals("Đại lý ABC", dto.getCustomerName());
        assertTrue(dto.isVerifiedPurchase());
        assertEquals(List.of("/uploads/r1.jpg"), dto.getMediaUrls());
        assertEquals(5.0, product.getAverageRating());
        assertEquals(1, product.getReviewCount());
    }

    @Test
    void toggleFavoriteAddsThenRemovesAndSyncsCount() {
        Authentication auth = new TestingAuthenticationToken("staff", "pass", "ROLE_AGENCY");
        var identity = new PrincipalIdentityHelper.PrincipalIdentity("AGENCY_STAFF", 21L, null, 10L, "NV Kinh doanh", false);
        when(principalIdentityHelper.resolve(auth)).thenReturn(identity);

        Product product = new Product();
        product.setId(7L);
        when(productRepository.findById(7L)).thenReturn(Optional.of(product));

        // 1st call: not favorited yet -> add
        when(favoriteRepository.findByProductIdAndPrincipalTypeAndPrincipalId(7L, "AGENCY_STAFF", 21L))
                .thenReturn(Optional.empty());
        when(favoriteRepository.countByProductId(7L)).thenReturn(1L);

        FavoriteToggleResponse added = favoriteService.toggleFavorite(7L, auth);
        assertTrue(added.isFavorited());
        assertEquals(1, added.getFavoriteCount());
        assertEquals(1, product.getFavoriteCount());

        // 2nd call: already favorited -> remove
        ProductFavorite fav = new ProductFavorite();
        fav.setId(1L);
        fav.setProduct(product);
        when(favoriteRepository.findByProductIdAndPrincipalTypeAndPrincipalId(7L, "AGENCY_STAFF", 21L))
                .thenReturn(Optional.of(fav));
        when(favoriteRepository.countByProductId(7L)).thenReturn(0L);

        FavoriteToggleResponse removed = favoriteService.toggleFavorite(7L, auth);
        assertFalse(removed.isFavorited());
        assertEquals(0, removed.getFavoriteCount());
        assertEquals(0, product.getFavoriteCount());
    }

    @Test
    void summaryBuildsFiveToOneStarBreakdown() {
        when(principalIdentityHelper.resolve(null)).thenReturn(null);
        when(productReviewRepository.getVisibleRatingStats(3L))
                .thenReturn(List.<Object[]>of(new Object[]{4.5, 4L}));
        when(productReviewRepository.countVisibleVerified(3L)).thenReturn(3L);
        when(productReviewRepository.countVisibleWithMedia(3L)).thenReturn(2L);
        when(productReviewRepository.getRatingBreakdownByProductId(3L))
                .thenReturn(List.of(new Object[]{5, 3L}, new Object[]{3, 1L}));

        ProductReviewSummaryDTO summary = reviewService.getProductReviewSummary(3L, null);

        assertEquals(4.5, summary.getAverageRating());
        assertEquals(4L, summary.getTotalReviews());
        assertEquals(5, summary.getBreakdown().size());
        assertEquals(75, summary.getBreakdown().get(0).getPercent()); // 5 stars: 3/4 = 75%
        assertEquals(25, summary.getBreakdown().get(2).getPercent()); // 3 stars: 1/4 = 25%
    }

    @Test
    void hidingReviewRecalculatesProductMetrics() {
        Product product = new Product();
        product.setId(8L);
        ProductReview review = new ProductReview();
        review.setId(55L);
        review.setProduct(product);
        review.setStatus(ReviewStatus.VISIBLE);

        when(productReviewRepository.findById(55L)).thenReturn(Optional.of(review));
        when(productReviewRepository.save(any(ProductReview.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.findById(8L)).thenReturn(Optional.of(product));
        when(productReviewRepository.getVisibleRatingStats(8L))
                .thenReturn(List.<Object[]>of(new Object[]{0.0, 0L}));

        ReviewDTO updated = reviewService.updateReviewStatus(55L, ReviewStatus.HIDDEN);

        assertEquals("HIDDEN", updated.getStatus());
        assertEquals(0.0, product.getAverageRating());
        assertEquals(0, product.getReviewCount());
    }

    @Test
    void overviewAndProductFavoriteStatsAggregateCountsAndFans() {
        Category cat = new Category();
        cat.setId(1L);
        cat.setName("Máy khoan");

        Product product = new Product();
        product.setId(12L);
        product.setName("Khoan pin 18V");
        product.setProductCode("KP-18V");
        product.setCategory(cat);
        product.setBasePrice(2500000.0);
        product.setAverageRating(4.8);
        product.setReviewCount(10);

        when(favoriteRepository.count()).thenReturn(2L);
        when(favoriteRepository.countDistinctFavoritedProducts()).thenReturn(1L);
        when(favoriteRepository.countDistinctPrincipals()).thenReturn(2L);
        when(favoriteRepository.findTopFavoritedProductCounts(PageRequest.of(0, 5)))
                .thenReturn(List.<Object[]>of(new Object[]{12L, 2L}));
        when(productRepository.findAllById(List.of(12L))).thenReturn(List.of(product));

        FavoriteStatsDTO.Overview overview = favoriteService.getOverviewStats(5);
        assertEquals(2L, overview.totalFavorites());
        assertEquals(1L, overview.favoritedProductCount());
        assertEquals(2L, overview.uniquePrincipalCount());
        assertEquals(1, overview.topProducts().size());
        assertEquals("KP-18V", overview.topProducts().get(0).productCode());

        ProductFavorite userFav = new ProductFavorite();
        userFav.setProduct(product);
        userFav.setPrincipalType("USER");
        userFav.setPrincipalId(101L);
        userFav.setCreatedAt(LocalDateTime.now());

        ProductFavorite agencyFav = new ProductFavorite();
        agencyFav.setProduct(product);
        agencyFav.setPrincipalType("AGENCY");
        agencyFav.setPrincipalId(202L);
        agencyFav.setCreatedAt(LocalDateTime.now().minusHours(1));

        Customer cust = new Customer();
        cust.setId(501L);
        cust.setUserId(101L);
        cust.setOrganizationName("Công ty Xây dựng An Phát");

        User u = new User();
        u.setId(101L);
        u.setPhone("0901234567");

        Agency ag = new Agency();
        ag.setId(202L);
        ag.setName("Đại lý Miền Nam");
        ag.setPhone("0988777666");

        when(productRepository.findById(12L)).thenReturn(Optional.of(product));
        when(favoriteRepository.findByProductIdWithProductOrderByCreatedAtDesc(12L))
                .thenReturn(List.of(userFav, agencyFav));
        when(userRepository.findAllById(any())).thenReturn(List.of(u));
        when(customerRepository.findByUserIdIn(any())).thenReturn(List.of(cust));
        when(agencyRepository.findAllById(any())).thenReturn(List.of(ag));

        FavoriteStatsDTO.ProductStats productStats = favoriteService.getProductFavoriteStats(12L);
        assertEquals(2L, productStats.favoriteCount());
        assertEquals(1L, productStats.breakdownByType().get("USER"));
        assertEquals(1L, productStats.breakdownByType().get("AGENCY"));
        assertEquals("Công ty Xây dựng An Phát", productStats.fans().get(0).displayName());
        assertEquals(501L, productStats.fans().get(0).customerId());
        assertEquals("Đại lý Miền Nam", productStats.fans().get(1).displayName());
    }

    @Test
    void customerAndAgencyFavoriteStatsEnforceAccessAndAggregateStaff() {
        Authentication adminAuth = new TestingAuthenticationToken("admin", "pass", "ROLE_COMPANY");
        when(principalIdentityHelper.resolve(adminAuth))
                .thenReturn(new PrincipalIdentityHelper.PrincipalIdentity("USER", 1L, 1L, null, "Admin", true));

        Category cat = new Category();
        cat.setId(3L);
        cat.setName("Vật tư");

        Product prod = new Product();
        prod.setId(30L);
        prod.setProductCode("VT-30");
        prod.setName("Đá cắt sắt");
        prod.setCategory(cat);
        prod.setBasePrice(15000.0);

        Customer customer = new Customer();
        customer.setId(77L);
        customer.setAgencyId(99L);
        customer.setUserId(303L);
        customer.setOrganizationName("Cơ khí Hòa Bình");
        when(customerRepository.findById(77L)).thenReturn(Optional.of(customer));

        ProductFavorite custFav = new ProductFavorite();
        custFav.setProduct(prod);
        custFav.setPrincipalType("USER");
        custFav.setPrincipalId(303L);
        custFav.setCreatedAt(LocalDateTime.now());
        when(favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc("USER", List.of(303L)))
                .thenReturn(List.of(custFav));

        FavoriteStatsDTO.PrincipalStats customerStats = favoriteService.getCustomerFavoriteStats(77L, adminAuth);
        assertEquals("DIRECT_USER", customerStats.sourceScope());
        assertEquals(1L, customerStats.totalFavorites());
        assertEquals("Vật tư", customerStats.topCategories().get(0).categoryName());

        // Another unrelated agency should be denied
        Authentication otherAgencyAuth = new TestingAuthenticationToken("ag2", "pass", "ROLE_AGENCY");
        when(principalIdentityHelper.resolve(otherAgencyAuth))
                .thenReturn(new PrincipalIdentityHelper.PrincipalIdentity("AGENCY", 88L, null, 88L, "ĐL Khác", false));
        when(userRepository.findCustomersByAgencyId(88L)).thenReturn(List.of());
        assertThrows(AccessDeniedException.class, () -> favoriteService.getCustomerFavoriteStats(77L, otherAgencyAuth));

        // Agency stats aggregates AGENCY + AGENCY_STAFF
        Agency agency = new Agency();
        agency.setId(99L);
        agency.setName("Đại lý Đông Á");
        when(agencyRepository.findById(99L)).thenReturn(Optional.of(agency));

        AgencyStaff staff = new AgencyStaff();
        staff.setId(401L);
        staff.setFullName("Nguyễn Văn A");
        when(agencyStaffRepository.findByAgencyIdOrderByCreatedAtDesc(99L)).thenReturn(List.of(staff));

        ProductFavorite agFav = new ProductFavorite();
        agFav.setProduct(prod);
        agFav.setPrincipalType("AGENCY");
        agFav.setPrincipalId(99L);
        agFav.setCreatedAt(LocalDateTime.now().minusMinutes(10));

        ProductFavorite stFav = new ProductFavorite();
        stFav.setProduct(prod);
        stFav.setPrincipalType("AGENCY_STAFF");
        stFav.setPrincipalId(401L);
        stFav.setCreatedAt(LocalDateTime.now());

        when(favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc("AGENCY", List.of(99L)))
                .thenReturn(List.of(agFav));
        when(favoriteRepository.findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc(eq("AGENCY_STAFF"), any()))
                .thenReturn(List.of(stFav));

        FavoriteStatsDTO.PrincipalStats agencyStats = favoriteService.getAgencyFavoriteStats(99L, adminAuth);
        assertEquals(2L, agencyStats.totalFavorites());
        assertEquals(1L, agencyStats.uniqueProductCount());
        assertEquals("Nguyễn Văn A", agencyStats.items().get(0).actorLabel());
        assertEquals("Đại lý chính", agencyStats.items().get(1).actorLabel());
    }
}
