package com.anhtin.tmdt.backend.modules.loyalty.service;

import com.anhtin.tmdt.backend.modules.common.dto.LoyaltyPointDTO;
import com.anhtin.tmdt.backend.modules.loyalty.dto.*;
import com.anhtin.tmdt.backend.modules.loyalty.entity.*;
import com.anhtin.tmdt.backend.modules.loyalty.repository.*;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.loyalty.entity.PointTransactionType;

import jakarta.annotation.PostConstruct;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class LoyaltyService {

    @Autowired
    private LoyaltyPointRepository loyaltyPointRepository;

    @Autowired
    private PointTransactionRepository pointTransactionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private GamificationRuleEngineService ruleEngineService;

    @Autowired
    private CustomerBadgeRepository customerBadgeRepository;

    @Autowired
    private CustomerTitleRepository customerTitleRepository;

    @Autowired
    private CustomerCertificateRepository customerCertificateRepository;

    @Autowired
    private MembershipLevelRepository membershipLevelRepository;

    @Autowired
    private com.anhtin.tmdt.backend.modules.order.repository.OrderRepository orderRepository;

    // Tỷ lệ quy đổi khi REDEEM (1 điểm = 1000đ) - giữ nguyên
    private static final double POINT_VALUE = 1000.0;

    @PostConstruct
    public void initDefaultLevels() {
        if (membershipLevelRepository.count() == 0) {
            membershipLevelRepository.save(new MembershipLevel(1, "Hội viên Đồng", 0, 0, 0.0));
            membershipLevelRepository.save(new MembershipLevel(2, "Hội viên Bạc", 1000, 5, 5_000_000.0));
            membershipLevelRepository.save(new MembershipLevel(3, "Hội viên Vàng", 5000, 20, 25_000_000.0));
            membershipLevelRepository.save(new MembershipLevel(4, "Hội viên Kim Cương", 15000, 50, 100_000_000.0));
        }
    }

    public LoyaltyPointDTO getBalance(Long customerId) {
        LoyaltyPoint lp = getOrCreateLoyaltyPoint(customerId);
        return new LoyaltyPointDTO(customerId, lp.getPointsBalance(), lp.getTotalEarned());
    }

    public Page<PointTransaction> getHistory(Long customerId, Pageable pageable) {
        return pointTransactionRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable);
    }

    /**
     * Tích điểm khi thanh toán đơn hàng thành công (PAID).
     * Công thức tích điểm được lấy động từ SystemConfig (gamification.points.formula).
     * Sau khi cộng điểm, kích hoạt Rule Engine với sự kiện "PAID".
     */
    @Transactional
    public void earnPoints(Long customerId, Order order) {
        int pointsEarned = ruleEngineService.calculatePoints(order.getTotalAmount());
        if (pointsEarned <= 0) return;

        LoyaltyPoint lp = getOrCreateLoyaltyPoint(customerId);
        lp.setPointsBalance(lp.getPointsBalance() + pointsEarned);
        lp.setTotalEarned(lp.getTotalEarned() + pointsEarned);
        lp.setTotalRevenue(lp.getTotalRevenue() + order.getTotalAmount());
        lp.setUpdatedAt(java.time.LocalDateTime.now());
        loyaltyPointRepository.save(lp);

        // Ghi log giao dịch điểm
        PointTransaction pt = new PointTransaction();
        pt.setAgency(lp.getAgency());
        pt.setPoints(pointsEarned);
        pt.setTransactionType(PointTransactionType.EARN);
        pt.setOrder(order);
        pt.setDescription("Tích điểm đơn hàng #" + order.getId()
                + " (Công thức: " + ruleEngineService.calculatePoints(1000) + "đ/1000đ)");
        pointTransactionRepository.save(pt);

        // Kích hoạt Rule Engine sự kiện PAID
        ruleEngineService.evaluate(customerId, "PAID");
    }

    /**
     * Kích hoạt Rule Engine với sự kiện "COMPLETED" khi đơn hàng hoàn thành.
     * Không cộng thêm điểm tích lũy ở giai đoạn này nhưng đánh giá các luật thi đua
     * yêu cầu đơn hàng phải ở trạng thái hoàn thành.
     */
    @Transactional
    public void onOrderCompleted(Long customerId) {
        ruleEngineService.evaluate(customerId, "COMPLETED");
    }

    /**
     * Kích hoạt Rule Engine với sự kiện "ORDER_CREATED" khi đơn hàng được tạo thành công.
     * Tăng totalOrders trước khi evaluate để các luật có điều kiện #totalOrders >= 1 hoạt động đúng.
     */
    @Transactional
    public void onOrderCreated(Long customerId) {
        LoyaltyPoint lp = getOrCreateLoyaltyPoint(customerId);
        lp.setTotalOrders(lp.getTotalOrders() + 1);
        lp.setUpdatedAt(java.time.LocalDateTime.now());
        loyaltyPointRepository.save(lp);
        ruleEngineService.evaluate(customerId, "ORDER_CREATED");
    }

    /**
     * Đổi trừ điểm khi đặt hàng.
     * @return Số tiền được giảm từ điểm
     */
    @Transactional
    public double redeemPoints(Long customerId, int pointsToRedeem, Order order) {
        LoyaltyPoint lp = getOrCreateLoyaltyPoint(customerId);

        if (lp.getPointsBalance() < pointsToRedeem) {
            throw new RuntimeException("Không đủ điểm. Số dư: " + lp.getPointsBalance());
        }

        lp.setPointsBalance(lp.getPointsBalance() - pointsToRedeem);
        lp.setUpdatedAt(java.time.LocalDateTime.now());
        loyaltyPointRepository.save(lp);

        // Ghi log giao dịch
        PointTransaction pt = new PointTransaction();
        pt.setAgency(lp.getAgency());
        pt.setPoints(-pointsToRedeem);
        pt.setTransactionType(PointTransactionType.REDEEM);
        pt.setOrder(order);
        pt.setDescription("Đổi trừ điểm đơn hàng #" + order.getId());
        pointTransactionRepository.save(pt);

        return pointsToRedeem * POINT_VALUE;
    }

    /**
     * Lấy hồ sơ Gamification đầy đủ của một đại lý.
     */
    public GamificationProfileDTO getProfile(Long customerId) {
        if (customerId == null || customerId == 0L) {
            // Mặc định lấy đại lý có điểm cao nhất hoặc đại lý đầu tiên
            LoyaltyPoint top = loyaltyPointRepository.findAll(PageRequest.of(0, 1, Sort.by(Sort.Direction.DESC, "totalEarned")))
                    .stream().findFirst().orElse(null);
            if (top != null && top.getAgency() != null) {
                customerId = top.getAgency().getId();
            } else {
                Agency firstAgency = agencyRepository.findAll().stream().findFirst().orElse(null);
                if (firstAgency != null) customerId = firstAgency.getId();
            }
        }
        if (customerId == null) customerId = 1L;

        Agency agency = agencyRepository.findById(customerId).orElse(null);
        String displayName = agency != null ? (agency.getName() != null ? agency.getName() : agency.getCode()) : "Đại lý #" + customerId;

        LoyaltyPoint lp = loyaltyPointRepository.findByCustomerId(customerId).orElse(null);
        if (lp == null && agency != null) {
            try {
                lp = getOrCreateLoyaltyPoint(customerId);
            } catch (Exception ignored) {}
        }

        GamificationProfileDTO dto = new GamificationProfileDTO();
        dto.setCustomerId(customerId);
        dto.setCustomerName(displayName);
        dto.setPointsBalance(lp != null ? lp.getPointsBalance() : 0);
        dto.setTotalEarned(lp != null ? lp.getTotalEarned() : 0);
        dto.setLevelNumber(lp != null ? lp.getLevelNumber() : 1);
        dto.setTotalOrders(lp != null ? lp.getTotalOrders() : 0);
        dto.setTotalRevenue(lp != null ? lp.getTotalRevenue() : 0.0);

        int currentLvl = lp != null && lp.getLevelNumber() != null ? lp.getLevelNumber() : 1;
        // Tên cấp bậc hiện tại
        membershipLevelRepository.findByLevelNumber(currentLvl)
                .ifPresentOrElse(
                        level -> dto.setLevelName(level.getName()),
                        () -> dto.setLevelName("Cấp " + currentLvl)
                );

        // Cấp bậc tiếp theo
        List<MembershipLevel> allLevels = membershipLevelRepository.findByActiveTrueOrderByLevelNumberAsc();
        allLevels.stream()
                .filter(l -> l.getLevelNumber() > currentLvl)
                .findFirst()
                .ifPresent(next -> {
                    dto.setNextLevelName(next.getName());
                    dto.setNextLevelMinPoints(next.getMinPoints());
                    dto.setNextLevelMinOrders(next.getMinOrders());
                    dto.setNextLevelMinRevenue(next.getMinRevenue());
                });

        // Huy hiệu đã đạt được
        List<BadgeDTO> earnedBadges = customerBadgeRepository.findByCustomerId(customerId).stream()
                .map(cb -> new BadgeDTO(
                        cb.getBadge().getId(),
                        cb.getBadge().getName(),
                        cb.getBadge().getDescription(),
                        cb.getBadge().getIcon(),
                        cb.getBadge().getColorGradient(),
                        cb.getBadge().isActive(),
                        true,
                        cb.getEarnedAt()
                ))
                .collect(Collectors.toList());
        dto.setEarnedBadges(earnedBadges);

        // Danh hiệu
        List<String> titles = customerTitleRepository.findByCustomerId(customerId).stream()
                .map(CustomerTitle::getTitleName)
                .collect(Collectors.toList());
        dto.setTitles(titles);

        // Bằng khen
        final String certName = displayName;
        List<CertificateDTO> certs = customerCertificateRepository.findByCustomerIdOrderByEarnedAtDesc(customerId).stream()
                .map(cc -> new CertificateDTO(
                        cc.getId(),
                        cc.getTitle(),
                        cc.getReason(),
                        cc.getEarnedAt(),
                        certName
                ))
                .collect(Collectors.toList());
        dto.setCertificates(certs);

        // Tính xếp hạng hiện tại của đại lý trên toàn sàn
        int rank = 1;
        List<LoyaltyPoint> allPoints = loyaltyPointRepository.findAll(Sort.by(Sort.Direction.DESC, "totalEarned"));
        for (int i = 0; i < allPoints.size(); i++) {
            LoyaltyPoint p = allPoints.get(i);
            if (p.getAgency() != null && p.getAgency().getId().equals(customerId)) {
                rank = i + 1;
                break;
            }
        }
        dto.setRanking(rank);

        return dto;
    }

    /**
     * Lấy bảng xếp hạng top tích điểm.
     */
    public List<LeaderboardEntryDTO> getLeaderboard(int limit) {
        List<LoyaltyPoint> top = loyaltyPointRepository.findAll(
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "totalEarned"))
        ).getContent();

        // Tạo map levelNumber -> levelName
        java.util.Map<Integer, String> levelNames = membershipLevelRepository.findByActiveTrueOrderByLevelNumberAsc()
                .stream().collect(Collectors.toMap(MembershipLevel::getLevelNumber, MembershipLevel::getName, (a, b) -> a));

        java.util.concurrent.atomic.AtomicInteger rankCounter = new java.util.concurrent.atomic.AtomicInteger(1);
        return top.stream().map(lp -> {
            Long cid = lp.getAgency() != null ? lp.getAgency().getId() : 0L;
            String name = lp.getAgency() != null ? (lp.getAgency().getName() != null ? lp.getAgency().getName() : lp.getAgency().getCode()) : ("Đại lý #" + lp.getId());
            List<String> badges = cid != 0L ? customerBadgeRepository.findByCustomerId(cid).stream()
                    .map(cb -> cb.getBadge().getIcon() + " " + cb.getBadge().getName())
                    .collect(Collectors.toList()) : List.of();
            List<String> titles = cid != 0L ? customerTitleRepository.findByCustomerId(cid).stream()
                    .map(CustomerTitle::getTitleName).collect(Collectors.toList()) : List.of();
            int lvl = lp.getLevelNumber() != null ? lp.getLevelNumber() : 1;
            String levelName = levelNames.getOrDefault(lvl, "Cấp " + lvl);
            LeaderboardEntryDTO entry = new LeaderboardEntryDTO(
                    cid,
                    name,
                    lp.getPointsBalance() != null ? lp.getPointsBalance() : 0,
                    lp.getTotalEarned() != null ? lp.getTotalEarned() : 0,
                    lvl,
                    levelName,
                    badges,
                    titles
            );
            entry.setRanking(rankCounter.getAndIncrement());
            return entry;
        }).collect(Collectors.toList());
    }

    public LoyaltyPoint getOrCreateLoyaltyPoint(Long agencyId) {
        return loyaltyPointRepository.findByCustomerId(agencyId)
                .orElseGet(() -> {
                    if (agencyId == null) throw new RuntimeException("Agency ID is required");
                    Agency agency = agencyRepository.findById(agencyId).orElse(null);
                    if (agency == null) {
                        agency = agencyRepository.findAll().stream().findFirst().orElse(null);
                    }
                    if (agency == null) {
                        throw new RuntimeException("Đại lý không tồn tại");
                    }
                    LoyaltyPoint lp = new LoyaltyPoint();
                    lp.setAgency(agency);
                    return loyaltyPointRepository.save(lp);
                });
    }

    /**
     * Đồng bộ hồi tố đơn hàng vào hệ thống Tích điểm & Thi đua cho từng Đại lý riêng biệt
     */
    @Transactional
    public java.util.Map<String, Object> syncHistoricalOrdersToLoyalty(Long targetAgencyId) {
        List<Agency> agenciesToSync = new ArrayList<>();
        if (targetAgencyId != null && targetAgencyId > 0 && agencyRepository.existsById(targetAgencyId)) {
            agencyRepository.findById(targetAgencyId).ifPresent(agenciesToSync::add);
        } else {
            agenciesToSync = agencyRepository.findAll();
        }

        int totalAgenciesSynced = 0;
        int grandTotalOrders = 0;
        double grandTotalRev = 0.0;
        int grandTotalPoints = 0;

        for (Agency ag : agenciesToSync) {
            final Long aid = ag.getId();
            List<Order> orders = orderRepository.findAll().stream()
                    .filter(o -> !"CANCELLED".equalsIgnoreCase(o.getStatus()))
                    .filter(o -> o.getAgency() != null && aid.equals(o.getAgency().getId()))
                    .toList();

            if (orders.isEmpty() && targetAgencyId == null) {
                continue;
            }

            LoyaltyPoint lp = getOrCreateLoyaltyPoint(aid);
            int ordersCount = orders.size();
            double rev = 0.0;
            int pts = 0;

            for (Order o : orders) {
                double amt = o.getTotalAmount() != null ? o.getTotalAmount() : 0.0;
                rev += amt;
                int p = ruleEngineService.calculatePoints(amt);
                pts += p;

                if (!pointTransactionRepository.existsByOrderId(o.getId())) {
                    PointTransaction pt = new PointTransaction();
                    pt.setAgency(ag);
                    pt.setPoints(p);
                    pt.setTransactionType(PointTransactionType.EARN);
                    pt.setOrder(o);
                    pt.setDescription("Tích điểm đơn hàng #" + o.getId() + (o.getOrderCode() != null ? " (" + o.getOrderCode() + ")" : ""));
                    pointTransactionRepository.save(pt);
                }
            }

            lp.setTotalOrders(ordersCount);
            lp.setTotalRevenue(rev);
            lp.setTotalEarned(pts);
            lp.setPointsBalance(pts);
            lp.setUpdatedAt(java.time.LocalDateTime.now());
            loyaltyPointRepository.save(lp);

            // Kích hoạt đánh giá Rule Engine và cập nhật Cấp bậc
            ruleEngineService.evaluate(aid, "ORDER_CREATED");
            ruleEngineService.evaluate(aid, "COMPLETED");

            totalAgenciesSynced++;
            grandTotalOrders += ordersCount;
            grandTotalRev += rev;
            grandTotalPoints += pts;
        }

        java.util.Map<String, Object> res = new java.util.LinkedHashMap<>();
        res.put("status", "SUCCESS");
        res.put("totalAgencies", totalAgenciesSynced);
        res.put("totalOrders", grandTotalOrders);
        res.put("totalRevenue", grandTotalRev);
        res.put("pointsBalance", grandTotalPoints);
        return res;
    }
}
