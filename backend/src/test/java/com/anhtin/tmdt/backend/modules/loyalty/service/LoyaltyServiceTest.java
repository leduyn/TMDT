package com.anhtin.tmdt.backend.modules.loyalty.service;

import com.anhtin.tmdt.backend.modules.common.dto.LoyaltyPointDTO;
import com.anhtin.tmdt.backend.modules.loyalty.dto.*;
import com.anhtin.tmdt.backend.modules.loyalty.entity.*;
import com.anhtin.tmdt.backend.modules.loyalty.repository.*;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@SuppressWarnings("null")
public class LoyaltyServiceTest {

    @Autowired
    private LoyaltyService loyaltyService;

    @MockBean
    private LoyaltyPointRepository loyaltyPointRepository;

    @MockBean
    private PointTransactionRepository pointTransactionRepository;

    @MockBean
    private AgencyRepository agencyRepository;

    @MockBean
    private GamificationRuleEngineService ruleEngineService;

    @MockBean
    private CustomerBadgeRepository customerBadgeRepository;

    @MockBean
    private CustomerTitleRepository customerTitleRepository;

    @MockBean
    private CustomerCertificateRepository customerCertificateRepository;

    @MockBean
    private MembershipLevelRepository membershipLevelRepository;

    @Test
    public void testGetBalance() {
        Long customerId = 1L;
        Agency agency = new Agency();
        agency.setId(customerId);

        LoyaltyPoint lp = new LoyaltyPoint();
        lp.setAgency(agency);
        lp.setPointsBalance(120);
        lp.setTotalEarned(350);

        when(loyaltyPointRepository.findByCustomerId(customerId)).thenReturn(Optional.of(lp));

        LoyaltyPointDTO balance = loyaltyService.getBalance(customerId);
        assertNotNull(balance);
        assertEquals(120, balance.getPointsBalance());
        assertEquals(350, balance.getTotalEarned());
    }

    @Test
    public void testGetHistory() {
        Long customerId = 1L;
        Pageable pageable = PageRequest.of(0, 10);
        PointTransaction transaction = new PointTransaction();
        Page<PointTransaction> page = new PageImpl<>(Collections.singletonList(transaction));

        when(pointTransactionRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable)).thenReturn(page);

        Page<PointTransaction> history = loyaltyService.getHistory(customerId, pageable);
        assertNotNull(history);
        assertEquals(1, history.getTotalElements());
    }

    @Test
    public void testEarnPoints() {
        Long customerId = 1L;
        Agency agency = new Agency();
        agency.setId(customerId);
        agency.setName("Test Agency");

        Customer customer = new Customer();
        customer.setOrganizationName("Test Customer");

        Order order = new Order();
        order.setId(100L);
        order.setCustomer(customer);
        order.setTotalAmount(2000000.0);

        LoyaltyPoint lp = new LoyaltyPoint();
        lp.setAgency(agency);
        lp.setPointsBalance(100);
        lp.setTotalEarned(100);
        lp.setTotalOrders(2);
        lp.setTotalRevenue(5000000.0);

        when(loyaltyPointRepository.findByCustomerId(customerId)).thenReturn(Optional.of(lp));
        when(ruleEngineService.calculatePoints(2000000.0)).thenReturn(2000);

        // Act
        loyaltyService.earnPoints(customerId, order);

        // Assert updates
        assertEquals(2100, lp.getPointsBalance());
        assertEquals(2100, lp.getTotalEarned());
        assertEquals(7000000.0, lp.getTotalRevenue());

        verify(loyaltyPointRepository, times(1)).save(lp);
        verify(pointTransactionRepository, times(1)).save(any(PointTransaction.class));
        verify(ruleEngineService, times(1)).evaluate(customerId, "PAID");
    }

    @Test
    public void testOnOrderCompleted() {
        Long customerId = 1L;

        loyaltyService.onOrderCompleted(customerId);

        verify(ruleEngineService, times(1)).evaluate(customerId, "COMPLETED");
    }

    @Test
    public void testRedeemPoints_Success() {
        Long customerId = 1L;
        Agency agency = new Agency();
        agency.setId(customerId);

        Customer customer = new Customer();
        customer.setOrganizationName("Test Customer");

        Order order = new Order();
        order.setId(100L);
        order.setCustomer(customer);

        LoyaltyPoint lp = new LoyaltyPoint();
        lp.setAgency(agency);
        lp.setPointsBalance(500);

        when(loyaltyPointRepository.findByCustomerId(customerId)).thenReturn(Optional.of(lp));

        double discount = loyaltyService.redeemPoints(customerId, 200, order);

        assertEquals(300, lp.getPointsBalance());
        assertEquals(200000.0, discount); // 200 * 1000.0 = 200,000

        verify(loyaltyPointRepository, times(1)).save(lp);
        verify(pointTransactionRepository, times(1)).save(any(PointTransaction.class));
    }

    @Test
    public void testRedeemPoints_InsufficientPoints() {
        Long customerId = 1L;
        Agency agency = new Agency();
        agency.setId(customerId);

        Customer customer = new Customer();
        customer.setOrganizationName("Test Customer");

        Order order = new Order();
        order.setId(100L);
        order.setCustomer(customer);

        LoyaltyPoint lp = new LoyaltyPoint();
        lp.setAgency(agency);
        lp.setPointsBalance(100);

        when(loyaltyPointRepository.findByCustomerId(customerId)).thenReturn(Optional.of(lp));

        assertThrows(RuntimeException.class, () -> {
            loyaltyService.redeemPoints(customerId, 200, order);
        });

        verify(loyaltyPointRepository, never()).save(any(LoyaltyPoint.class));
        verify(pointTransactionRepository, never()).save(any(PointTransaction.class));
    }

    @Test
    public void testGetProfile() {
        Long customerId = 1L;
        Agency agency = new Agency();
        agency.setId(customerId);
        agency.setName("testagency");

        LoyaltyPoint lp = new LoyaltyPoint();
        lp.setAgency(agency);
        lp.setPointsBalance(1500);
        lp.setTotalEarned(2000);
        lp.setLevelNumber(2);
        lp.setTotalOrders(12);
        lp.setTotalRevenue(15000000.0);

        when(agencyRepository.findById(customerId)).thenReturn(Optional.of(agency));
        when(loyaltyPointRepository.findByCustomerId(customerId)).thenReturn(Optional.of(lp));

        // MembershipLevel mocking
        MembershipLevel currentLevel = new MembershipLevel(2, "Bạc", 500, 5, 5000000.0);
        MembershipLevel nextLevel = new MembershipLevel(3, "Vàng", 3000, 20, 25000000.0);
        when(membershipLevelRepository.findByLevelNumber(2)).thenReturn(Optional.of(currentLevel));
        when(membershipLevelRepository.findByActiveTrueOrderByLevelNumberAsc())
                .thenReturn(Arrays.asList(new MembershipLevel(1, "Đồng", 0, 0, 0.0), currentLevel, nextLevel));

        // Badge mocking
        Badge badge = new Badge("badge_pro", "Huy hiệu VIP", "Mô tả", "👑", "gradient");
        CustomerBadge cb = new CustomerBadge(agency, badge);
        when(customerBadgeRepository.findByCustomerId(customerId)).thenReturn(Collections.singletonList(cb));

        // Title mocking
        CustomerTitle ct = new CustomerTitle(agency, "Chuyên gia Mua hàng");
        when(customerTitleRepository.findByCustomerId(customerId)).thenReturn(Collections.singletonList(ct));

        // Certificate mocking
        CustomerCertificate cc = new CustomerCertificate(agency, "Chứng nhận Vàng", "Đóng góp xuất sắc");
        when(customerCertificateRepository.findByCustomerIdOrderByEarnedAtDesc(customerId)).thenReturn(Collections.singletonList(cc));

        // Act
        GamificationProfileDTO profile = loyaltyService.getProfile(customerId);

        // Assert
        assertNotNull(profile);
        assertEquals(customerId, profile.getCustomerId());
        assertEquals("testagency", profile.getCustomerName());
        assertEquals(1500, profile.getPointsBalance());
        assertEquals(2000, profile.getTotalEarned());
        assertEquals(2, profile.getLevelNumber());
        assertEquals("Bạc", profile.getLevelName());
        assertEquals("Vàng", profile.getNextLevelName());
        assertEquals(3000, profile.getNextLevelMinPoints());
        assertEquals(20, profile.getNextLevelMinOrders());
        assertEquals(25000000.0, profile.getNextLevelMinRevenue());

        assertEquals(1, profile.getEarnedBadges().size());
        assertEquals("badge_pro", profile.getEarnedBadges().get(0).getId());

        assertEquals(1, profile.getTitles().size());
        assertEquals("Chuyên gia Mua hàng", profile.getTitles().get(0));

        assertEquals(1, profile.getCertificates().size());
        assertEquals("Chứng nhận Vàng", profile.getCertificates().get(0).getTitle());
    }

    @Test
    public void testGetLeaderboard() {
        Long c1 = 1L;
        Agency agency1 = new Agency();
        agency1.setId(c1);
        agency1.setName("User 1");

        Long c2 = 2L;
        Agency agency2 = new Agency();
        agency2.setId(c2);
        agency2.setName("User 2");

        LoyaltyPoint lp1 = new LoyaltyPoint();
        lp1.setAgency(agency1);
        lp1.setTotalEarned(5000);
        lp1.setPointsBalance(3000);
        lp1.setLevelNumber(3);

        LoyaltyPoint lp2 = new LoyaltyPoint();
        lp2.setAgency(agency2);
        lp2.setTotalEarned(3000);
        lp2.setPointsBalance(1000);
        lp2.setLevelNumber(2);

        Page<LoyaltyPoint> page = new PageImpl<>(Arrays.asList(lp1, lp2));
        when(loyaltyPointRepository.findAll(any(PageRequest.class))).thenReturn(page);
        when(membershipLevelRepository.findByActiveTrueOrderByLevelNumberAsc())
                .thenReturn(Arrays.asList(
                        new MembershipLevel(1, "Đồng", 0, 0, 0.0),
                        new MembershipLevel(2, "Bạc", 500, 5, 5000000.0),
                        new MembershipLevel(3, "Vàng", 3000, 20, 25000000.0)
                ));

        Badge badge = new Badge("badge1", "Thân thiết", "Mô tả", "⭐", "gradient");
        when(customerBadgeRepository.findByCustomerId(c1)).thenReturn(Collections.singletonList(new CustomerBadge(agency1, badge)));
        when(customerBadgeRepository.findByCustomerId(c2)).thenReturn(Collections.emptyList());

        when(customerTitleRepository.findByCustomerId(c1)).thenReturn(Collections.singletonList(new CustomerTitle(agency1, "VIP")));
        when(customerTitleRepository.findByCustomerId(c2)).thenReturn(Collections.emptyList());

        List<LeaderboardEntryDTO> leaderboard = loyaltyService.getLeaderboard(10);

        assertNotNull(leaderboard);
        assertEquals(2, leaderboard.size());

        LeaderboardEntryDTO top1 = leaderboard.get(0);
        assertEquals(c1, top1.getCustomerId());
        assertEquals("User 1", top1.getCustomerName());
        assertEquals(5000, top1.getTotalEarned());
        assertEquals("Vàng", top1.getLevelName());
        assertEquals(1, top1.getBadges().size());
        assertEquals(1, top1.getTitles().size());

        LeaderboardEntryDTO top2 = leaderboard.get(1);
        assertEquals(c2, top2.getCustomerId());
        assertEquals("User 2", top2.getCustomerName());
        assertEquals(3000, top2.getTotalEarned());
        assertEquals("Bạc", top2.getLevelName());
    }
}
