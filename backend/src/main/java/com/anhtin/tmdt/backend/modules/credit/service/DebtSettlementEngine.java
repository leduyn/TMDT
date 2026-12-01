package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.entity.*;
import com.anhtin.tmdt.backend.modules.credit.repository.*;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class DebtSettlementEngine {

    @Autowired
    private AgencyDebtRepository agencyDebtRepository;

    @Autowired
    private AgentCreditRepository agentCreditRepository;

    @Autowired
    private GuaranteeTransactionRepository guaranteeTransactionRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private DebtPaymentAllocationRepository allocationRepository;

    @Autowired
    private FinancialAuditLedgerService ledgerService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.notification.service.NotificationService notificationService;

    /**
     * Xử lý thanh toán / giảm công nợ cho cặp KH - NM theo nguyên tắc cuốn chiếu V7/V8/V9
     */
    public void processPaymentOrDecrease(
            Long agencyId,
            Long customerId,
            Double paymentAmount,
            String sourceTransactionCode,
            String jobCategory
    ) {
        processPaymentOrDecreaseWithTransaction(agencyId, customerId, paymentAmount, sourceTransactionCode, jobCategory, null);
    }

    /**
     * Xử lý thanh toán / giảm công nợ kèm lưu vết chi tiết giao dịch nguồn (Allocation & Audit Ledger)
     */
    public void processPaymentOrDecreaseWithTransaction(
            Long agencyId,
            Long customerId,
            Double paymentAmount,
            String sourceTransactionCode,
            String jobCategory,
            DebtTransaction sourceTransaction
    ) {
        if (paymentAmount == null || paymentAmount <= 0) return;

        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Khách hàng #" + agencyId));
        Customer customer = customerId != null ? customerRepository.findById(customerId).orElse(null) : null;
        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);

        boolean isWholesale = agency.getType() == AgencyType.WHOLESALE;
        boolean isSellToOtherBuyer = isWholesale && customer != null; // Tôi bán
        LocalDateTime now = LocalDateTime.now();

        // Bước 1: Trừ cuốn chiếu các khoản nợ của cặp KH-NM với Công ty theo thứ tự thời gian đến hạn
        List<AgencyDebt> unpaidDebts;
        if (customer != null) {
            unpaidDebts = agencyDebtRepository.findUnpaidByAgencyAndCustomer(agencyId, customer.getId());
        } else {
            unpaidDebts = agencyDebtRepository.findUnpaidForAgencySelf(agencyId);
        }

        double remainingPayment = paymentAmount;
        for (AgencyDebt debt : unpaidDebts) {
            if (remainingPayment <= 0) break;
            double remainingToCollect = debt.getRemainingToCollect() != null ? debt.getRemainingToCollect() : 0.0;
            if (remainingToCollect <= 0) continue;

            double pay = Math.min(remainingPayment, remainingToCollect);
            debt.setPaidValue((debt.getPaidValue() != null ? debt.getPaidValue() : 0.0) + pay);
            debt.updateRemaining();
            debt.setPaymentDate(now);
            agencyDebtRepository.save(debt);

            // Ghi nhận phân bổ chi tiết nếu có sourceTransaction
            if (sourceTransaction != null) {
                DebtPaymentAllocation alloc = DebtPaymentAllocation.builder()
                        .transaction(sourceTransaction)
                        .debt(debt)
                        .order(debt.getOrderId() != null ? orderRepository.findById(debt.getOrderId()).orElse(null) : null)
                        .paymentSourceType(sourceTransaction.getPaymentSourceType() != null ? sourceTransaction.getPaymentSourceType() : "BANK_TRANSFER")
                        .bankName(sourceTransaction.getBankName())
                        .bankAccountNumber(sourceTransaction.getBankAccountNumber())
                        .bankReferenceCode(sourceTransaction.getBankReferenceCode())
                        .receiptAttachmentUrl(sourceTransaction.getReceiptAttachmentUrl())
                        .allocatedAmount(pay)
                        .debtRemainingBefore(remainingToCollect)
                        .debtRemainingAfter(debt.getRemainingToCollect())
                        .createdAt(now)
                        .createdBy(sourceTransaction.getConfirmedBy() != null ? sourceTransaction.getConfirmedBy() : "SYSTEM")
                        .build();
                allocationRepository.save(alloc);
            }

            remainingPayment -= pay;
        }

        // Bước 2: Xử lý tiền thanh toán dư
        if (remainingPayment > 0) {
            // Trường hợp 3: Khách bán Sỉ đặt giao cho Người mua khác (Tôi bán)
            if (isSellToOtherBuyer && credit != null) {
                // Kiểm tra xem cặp KH - NM này có khoản NM nợ KH do từng cấn trừ TBL không
                List<AgencyDebt> debtsWithBuyerDebt = agencyDebtRepository.findBuyerDebtsToRestore(agencyId, customer.getId());
                double totalBuyerDebt = debtsWithBuyerDebt.stream()
                        .mapToDouble(d -> d.getBuyerDebtToCustomer() != null ? d.getBuyerDebtToCustomer() : 0.0)
                        .sum();

                if (totalBuyerDebt > 0) {
                    // Thực hiện Khôi phục Tiền bảo lãnh (TBL)
                    double restoreAmount = Math.min(remainingPayment, totalBuyerDebt);
                    double leftToRestore = restoreAmount;

                    for (AgencyDebt d : debtsWithBuyerDebt) {
                        if (leftToRestore <= 0) break;
                        double bd = d.getBuyerDebtToCustomer() != null ? d.getBuyerDebtToCustomer() : 0.0;
                        if (bd <= 0) continue;

                        double r = Math.min(leftToRestore, bd);
                        d.setBuyerDebtToCustomer(bd - r);
                        d.setGuaranteeRestoredValue((d.getGuaranteeRestoredValue() != null ? d.getGuaranteeRestoredValue() : 0.0) + r);
                        agencyDebtRepository.save(d);
                        leftToRestore -= r;
                    }

                    // Tăng số dư TBL của Khách bán Sỉ
                    double currentBal = credit.getGuaranteeBalance() != null ? credit.getGuaranteeBalance() : 0.0;
                    credit.setGuaranteeBalance(currentBal + restoreAmount);
                    double currentBuyerDebt = credit.getTotalBuyerDebt() != null ? credit.getTotalBuyerDebt() : 0.0;
                    credit.setTotalBuyerDebt(Math.max(0.0, currentBuyerDebt - restoreAmount));
                    agentCreditRepository.save(credit);

                    // Tự động sinh giao dịch TBL (Khôi phục TBL)
                    GuaranteeTransaction gt = new GuaranteeTransaction();
                    Long nextId = guaranteeTransactionRepository.getMaxId();
                    long seq = (nextId != null ? nextId : 0L) + 1;
                    gt.setTransactionCode("TBL" + seq);
                    gt.setAgency(agency);
                    gt.setCustomer(customer);
                    gt.setAgencyCode(agency.getCode());
                    gt.setAgencyName(agency.getName());
                    gt.setCustomerCode(customer.getTaxCode() != null ? customer.getTaxCode() : String.valueOf(customer.getId()));
                    gt.setCustomerName(customer.getOrganizationName());
                    gt.setDebtCode(sourceTransactionCode);
                    gt.setTransactionType(GuaranteeTransactionType.INCREASE_TBL);
                    gt.setJobCategory(GuaranteeJobCategory.RESTORE);
                    gt.setAmount(restoreAmount);
                    gt.setAffectsCashInflow(ImpactType.DECREASE); // [BR-CN-TBGD-014] Giảm tiền thu
                    gt.setContent("Hệ thống tự động khôi phục Tiền bảo lãnh từ khoản thanh toán dư của " + customer.getOrganizationName());
                    gt.setStatus(TransactionStatus.CONFIRMED);
                    gt.setConfirmedAt(now);
                    gt.setConfirmedBy("SYSTEM");
                    gt.setCreatedBy("SYSTEM");
                    guaranteeTransactionRepository.save(gt);

                    remainingPayment -= restoreAmount;
                }
            }

            // Nếu sau các bước trên vẫn còn dư tiền -> Ghi nhận "Thanh toán dư" (công nợ âm) cho cặp KH - NM
            if (remainingPayment > 0) {
                AgencyDebt excessDebt = new AgencyDebt();
                excessDebt.setAgency(agency);
                excessDebt.setCustomer(customer);
                excessDebt.setAgencyCode(agency.getCode());
                excessDebt.setAgencyName(agency.getName());
                if (customer != null) {
                    excessDebt.setCustomerCode(customer.getTaxCode());
                    excessDebt.setCustomerName(customer.getOrganizationName());
                }
                excessDebt.setDebtCode("EXCESS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
                excessDebt.setDebtType(AgencyDebt.DebtType.PAYMENT);
                excessDebt.setJobCategory("Thanh toán dư");
                excessDebt.setDebtTermDays(0);
                excessDebt.setValue(-remainingPayment); // Ghi nhận âm
                excessDebt.setPaidValue(0.0);
                excessDebt.setGuaranteeOffsetValue(0.0);
                excessDebt.setGuaranteeRestoredValue(0.0);
                excessDebt.setBuyerDebtToCustomer(0.0);
                excessDebt.setAgencyTypeSnapshot(agency.getType().name());
                excessDebt.setRecordingDate(now);
                excessDebt.setDueDate(now);
                excessDebt.setRemainingToCollect(-remainingPayment);
                agencyDebtRepository.save(excessDebt);
            }
        }

        // Ghi sổ biến động tài chính vào Ledger nếu có sourceTransaction
        if (sourceTransaction != null) {
            double debtDelta = -paymentAmount;
            double revDelta = 0.0;
            if (sourceTransaction.getAffectsRevenue() == ImpactType.INCREASE) revDelta = paymentAmount;
            else if (sourceTransaction.getAffectsRevenue() == ImpactType.DECREASE) revDelta = -paymentAmount;

            double cashDelta = 0.0;
            if (sourceTransaction.getAffectsCashInflow() == ImpactType.INCREASE) cashDelta = paymentAmount;
            else if (sourceTransaction.getAffectsCashInflow() == ImpactType.DECREASE) cashDelta = -paymentAmount;

            double nonCash = 0.0;
            String srcType = sourceTransaction.getPaymentSourceType();
            if ("CẤN_TRỪ_TBL".equalsIgnoreCase(srcType) || "GUARANTEE_OFFSET".equalsIgnoreCase(srcType) || "PREPAID_CREDIT".equalsIgnoreCase(srcType)) {
                nonCash = paymentAmount;
            }

            ledgerService.recordEntry(
                    now,
                    agency,
                    customer,
                    "DEBT_PAYMENT",
                    sourceTransaction.getId(),
                    sourceTransaction.getTransactionCode(),
                    jobCategory != null ? jobCategory : "Khoản thanh toán của người mua",
                    debtDelta,
                    revDelta,
                    cashDelta,
                    nonCash,
                    sourceTransaction.getContent(),
                    sourceTransaction.getConfirmedBy()
            );
        }

        // Cập nhật lại tổng nợ trong AgentCredit
        updateTotalDebtInAgentCredit(agencyId);
    }

    /**
     * Cấn trừ Tiền bảo lãnh (TBL) tự động
     * @param includeDueToday nếu true: cấn trừ cả nợ đến hạn (chạy lúc 23:00); nếu false: chỉ cấn trừ nợ quá hạn
     */
    public void executeGuaranteeOffset(Long agencyId, boolean includeDueToday) {
        Agency agency = agencyRepository.findById(agencyId).orElse(null);
        if (agency == null || agency.getType() != AgencyType.WHOLESALE) return; // Chỉ áp dụng Khách bán Sỉ

        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);
        if (credit == null || credit.getGuaranteeBalance() == null || credit.getGuaranteeBalance() <= 0) return;

        LocalDateTime cutoff;
        if (includeDueToday) {
            cutoff = LocalDateTime.of(LocalDate.now(), LocalTime.of(23, 59, 59));
        } else {
            cutoff = LocalDateTime.of(LocalDate.now(), LocalTime.MIN);
        }

        List<AgencyDebt> debtsToOffset = agencyDebtRepository.findDueOrOverdueDebts(agencyId, cutoff);
        LocalDateTime now = LocalDateTime.now();

        for (AgencyDebt debt : debtsToOffset) {
            double currentBal = credit.getGuaranteeBalance() != null ? credit.getGuaranteeBalance() : 0.0;
            if (currentBal <= 0) break;

            double remainingToCollect = debt.getRemainingToCollect() != null ? debt.getRemainingToCollect() : 0.0;
            if (remainingToCollect <= 0) continue;

            double offsetAmount = Math.min(currentBal, remainingToCollect);

            // Cập nhật khoản nợ
            debt.setGuaranteeOffsetValue((debt.getGuaranteeOffsetValue() != null ? debt.getGuaranteeOffsetValue() : 0.0) + offsetAmount);
            debt.updateRemaining();

            // Nếu là đơn Tôi bán (customer != null) -> ghi nhận NM nợ KH [BR-CN-CAN-010]
            if (debt.getCustomer() != null) {
                debt.setBuyerDebtToCustomer((debt.getBuyerDebtToCustomer() != null ? debt.getBuyerDebtToCustomer() : 0.0) + offsetAmount);
                credit.setTotalBuyerDebt((credit.getTotalBuyerDebt() != null ? credit.getTotalBuyerDebt() : 0.0) + offsetAmount);
            }

            agencyDebtRepository.save(debt);

            // Giảm số dư TBL của khách bán Sỉ
            credit.setGuaranteeBalance(currentBal - offsetAmount);
            agentCreditRepository.save(credit);

            // Ghi nhận giao dịch TBL (Cấn trừ TBL)
            GuaranteeTransaction gt = new GuaranteeTransaction();
            Long nextId = guaranteeTransactionRepository.getMaxId();
            long seq = (nextId != null ? nextId : 0L) + 1;
            gt.setTransactionCode("TBL" + seq);
            gt.setAgency(agency);
            gt.setCustomer(debt.getCustomer());
            gt.setAgencyCode(agency.getCode());
            gt.setAgencyName(agency.getName());
            if (debt.getCustomer() != null) {
                gt.setCustomerCode(debt.getCustomer().getTaxCode());
                gt.setCustomerName(debt.getCustomer().getOrganizationName());
            }
            gt.setDebtCode(debt.getDebtCode());
            gt.setTransactionType(GuaranteeTransactionType.DECREASE_TBL);
            gt.setJobCategory(GuaranteeJobCategory.OFFSET);
            gt.setAmount(offsetAmount);
            gt.setAffectsCashInflow(ImpactType.INCREASE); // [BR-CN-TBGD-007] Tăng tiền thu
            gt.setContent("Hệ thống tự động cấn trừ Tiền bảo lãnh cho khoản nợ " + debt.getDebtCode());
            gt.setStatus(TransactionStatus.CONFIRMED);
            gt.setConfirmedAt(now);
            gt.setConfirmedBy("SYSTEM");
            gt.setCreatedBy("SYSTEM");
            guaranteeTransactionRepository.save(gt);

            // Ghi nhận phân bổ cấn trừ TBL và sổ cái đối soát
            DebtPaymentAllocation alloc = DebtPaymentAllocation.builder()
                    .debt(debt)
                    .order(debt.getOrderId() != null ? orderRepository.findById(debt.getOrderId()).orElse(null) : null)
                    .paymentSourceType("GUARANTEE_OFFSET")
                    .bankName("TBL - Quỹ bảo lãnh")
                    .allocatedAmount(offsetAmount)
                    .debtRemainingBefore(remainingToCollect)
                    .debtRemainingAfter(debt.getRemainingToCollect())
                    .createdAt(now)
                    .createdBy("SYSTEM")
                    .build();
            allocationRepository.save(alloc);

            ledgerService.recordEntry(
                    now,
                    agency,
                    debt.getCustomer(),
                    "GUARANTEE_OFFSET",
                    gt.getId(),
                    gt.getTransactionCode(),
                    "Cấn trừ Tiền bảo lãnh",
                    -offsetAmount,
                    0.0,
                    0.0,
                    offsetAmount,
                    "Tự động cấn trừ TBL cho khoản nợ " + debt.getDebtCode(),
                    "SYSTEM"
            );

            notificationService.publish(
                    com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent.forAgency(
                            agencyId,
                            com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory.DEBT,
                            "GUARANTEE_OFFSET_EXECUTED",
                            "Đã cấn trừ công nợ từ Tiền bảo lãnh",
                            String.format("Hệ thống đã tự động cấn trừ %,.0fđ từ Tiền bảo lãnh để thanh toán khoản nợ %s.",
                                    offsetAmount, debt.getDebtCode()),
                            "GUARANTEE",
                            gt.getId(),
                            "Debt"
                    )
            );
        }

        updateTotalDebtInAgentCredit(agencyId);
    }

    /**
     * Lấy số liệu tổng công nợ chưa thu, số dư Tiền bảo lãnh (TBL) và dự kiến cấn trừ TBL.
     */
    @Transactional(readOnly = true)
    public java.util.Map<String, Double> getAgencyDebtAndGuaranteeSnapshot(Long agencyId) {
        Double rawDebt = agencyDebtRepository.sumTotalRemainingByAgency(agencyId);
        double totalDebt = rawDebt != null ? Math.max(0.0, rawDebt) : 0.0;

        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);
        double guaranteeBalance = (credit != null && credit.getGuaranteeBalance() != null)
                ? Math.max(0.0, credit.getGuaranteeBalance())
                : 0.0;

        double estimatedOffset = Math.min(totalDebt, guaranteeBalance);
        double remainingDebtAfterOffset = Math.max(0.0, totalDebt - estimatedOffset);

        java.util.Map<String, Double> map = new java.util.LinkedHashMap<>();
        map.put("totalDebt", totalDebt);
        map.put("guaranteeBalance", guaranteeBalance);
        map.put("estimatedOffsetAmount", estimatedOffset);
        map.put("remainingDebtAfterOffset", remainingDebtAfterOffset);
        return map;
    }

    /**
     * Cấn trừ toàn bộ Tiền bảo lãnh (TBL) vào TẤT CẢ các khoản công nợ còn phải thu (kể cả nợ chưa đến hạn)
     * phục vụ nghiệp vụ chuyển đổi từ Khách sỉ (WHOLESALE) về Khách lẻ (RETAIL).
     */
    public java.util.Map<String, Double> executeFullGuaranteeOffsetForDowngrade(Long agencyId, String actorName) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Đại lý #" + agencyId));
        String actor = (actorName != null && !actorName.isBlank()) ? actorName : "SYSTEM";

        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);
        List<AgencyDebt> unpaidDebts = agencyDebtRepository.findAllUnpaidByAgency(agencyId);
        LocalDateTime now = LocalDateTime.now();

        double totalOffset = 0.0;
        if (credit != null && credit.getGuaranteeBalance() != null && credit.getGuaranteeBalance() > 0 && !unpaidDebts.isEmpty()) {
            for (AgencyDebt debt : unpaidDebts) {
                double currentBal = credit.getGuaranteeBalance() != null ? credit.getGuaranteeBalance() : 0.0;
                if (currentBal <= 0) break;

                double remainingToCollect = debt.getRemainingToCollect() != null ? debt.getRemainingToCollect() : 0.0;
                if (remainingToCollect <= 0) continue;

                double offsetAmount = Math.min(currentBal, remainingToCollect);

                debt.setGuaranteeOffsetValue((debt.getGuaranteeOffsetValue() != null ? debt.getGuaranteeOffsetValue() : 0.0) + offsetAmount);
                debt.updateRemaining();

                if (debt.getCustomer() != null) {
                    debt.setBuyerDebtToCustomer((debt.getBuyerDebtToCustomer() != null ? debt.getBuyerDebtToCustomer() : 0.0) + offsetAmount);
                    credit.setTotalBuyerDebt((credit.getTotalBuyerDebt() != null ? credit.getTotalBuyerDebt() : 0.0) + offsetAmount);
                }

                agencyDebtRepository.save(debt);

                credit.setGuaranteeBalance(currentBal - offsetAmount);
                agentCreditRepository.save(credit);

                GuaranteeTransaction gt = new GuaranteeTransaction();
                Long nextId = guaranteeTransactionRepository.getMaxId();
                long seq = (nextId != null ? nextId : 0L) + 1;
                gt.setTransactionCode("TBL" + seq);
                gt.setAgency(agency);
                gt.setCustomer(debt.getCustomer());
                gt.setAgencyCode(agency.getCode());
                gt.setAgencyName(agency.getName());
                if (debt.getCustomer() != null) {
                    gt.setCustomerCode(debt.getCustomer().getTaxCode());
                    gt.setCustomerName(debt.getCustomer().getOrganizationName());
                }
                gt.setDebtCode(debt.getDebtCode());
                gt.setTransactionType(GuaranteeTransactionType.DECREASE_TBL);
                gt.setJobCategory(GuaranteeJobCategory.OFFSET);
                gt.setAmount(offsetAmount);
                gt.setAffectsCashInflow(ImpactType.INCREASE);
                gt.setContent("Cấn trừ Tiền bảo lãnh tất toán công nợ chuyển về Khách lẻ - " + debt.getDebtCode());
                gt.setStatus(TransactionStatus.CONFIRMED);
                gt.setConfirmedAt(now);
                gt.setConfirmedBy(actor);
                gt.setCreatedBy(actor);
                guaranteeTransactionRepository.save(gt);

                DebtPaymentAllocation alloc = DebtPaymentAllocation.builder()
                        .debt(debt)
                        .order(debt.getOrderId() != null ? orderRepository.findById(debt.getOrderId()).orElse(null) : null)
                        .paymentSourceType("GUARANTEE_OFFSET")
                        .bankName("TBL - Quỹ bảo lãnh")
                        .allocatedAmount(offsetAmount)
                        .debtRemainingBefore(remainingToCollect)
                        .debtRemainingAfter(debt.getRemainingToCollect())
                        .createdAt(now)
                        .createdBy(actor)
                        .build();
                allocationRepository.save(alloc);

                ledgerService.recordEntry(
                        now,
                        agency,
                        debt.getCustomer(),
                        "GUARANTEE_OFFSET",
                        gt.getId(),
                        gt.getTransactionCode(),
                        "Cấn trừ TBL chuyển về Khách lẻ",
                        -offsetAmount,
                        0.0,
                        0.0,
                        offsetAmount,
                        "Cấn trừ TBL cho khoản nợ " + debt.getDebtCode() + " khi chuyển từ Khách sỉ về Khách lẻ",
                        actor
                );

                totalOffset += offsetAmount;
            }
            updateTotalDebtInAgentCredit(agencyId);
        }

        Double remainingRaw = agencyDebtRepository.sumTotalRemainingByAgency(agencyId);
        double remainingDebt = remainingRaw != null ? Math.max(0.0, remainingRaw) : 0.0;
        double remainingGuarantee = (credit != null && credit.getGuaranteeBalance() != null)
                ? Math.max(0.0, credit.getGuaranteeBalance())
                : 0.0;

        java.util.Map<String, Double> res = new java.util.LinkedHashMap<>();
        res.put("totalOffsetAmount", totalOffset);
        res.put("remainingDebtAfterOffset", remainingDebt);
        res.put("remainingGuaranteeBalance", remainingGuarantee);
        return res;
    }

    public static final List<String> PENDING_ORDER_STATUSES = List.of(
            "PENDING_CONFIRMATION", "PENDING_APPROVAL", "CONFIRMED", "PACKING",
            "PROCESSING", "PENDING_PAYMENT", "PENDING", "NEW"
    );

    /**
     * Tính Hạn mức khả dụng (HMKD) theo đúng công thức V7/V8/V9
     */
    @Transactional(readOnly = true)
    public double calculateHMKD(Long agencyId) {
        return calculateHMKD(agencyId, null);
    }

    @Transactional(readOnly = true)
    public double calculateHMKD(Long agencyId, Long excludeOrderId) {
        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Khách hàng #" + agencyId));
        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);

        double creditLimit = credit != null && credit.getCreditLimit() != null ? credit.getCreditLimit() : 0.0;
        double guaranteeBalance = (credit != null && credit.getGuaranteeBalance() != null) ? credit.getGuaranteeBalance() : 0.0;

        List<AgencyDebt> allDebts = agencyDebtRepository.findByAgencyIdOrderByRecordingDateDesc(agencyId);

        // Công nợ hiện tại: tổng các khoản nợ còn phải thu (dương)
        double currentDebt = allDebts.stream()
                .filter(d -> d.getRemainingToCollect() != null && d.getRemainingToCollect() > 0)
                .mapToDouble(AgencyDebt::getRemainingToCollect)
                .sum();

        // Thanh toán dư: tổng các khoản công nợ âm
        double excessPayments = allDebts.stream()
                .filter(d -> d.getRemainingToCollect() != null && d.getRemainingToCollect() < 0)
                .mapToDouble(d -> Math.abs(d.getRemainingToCollect()))
                .sum();

        // Đơn hàng đang giữ tồn kho chưa ghi nhận công nợ
        Double pendingSum = orderRepository.sumPendingOrdersAmount(agencyId, PENDING_ORDER_STATUSES, excludeOrderId);
        double pendingOrders = pendingSum != null ? pendingSum : 0.0;

        if (agency.getType() == AgencyType.WHOLESALE) {
            // HMKD_Sỉ = (Số dư TBL + HMN + Thanh toán dư) – (Công nợ hiện tại + ĐH đang giữ tồn)
            return (guaranteeBalance + creditLimit + excessPayments) - (currentDebt + pendingOrders);
        } else {
            // HMKD_Lẻ = (HMN + Thanh toán dư) – (Công nợ hiện tại + ĐH đang giữ tồn)
            return (creditLimit + excessPayments) - (currentDebt + pendingOrders);
        }
    }

    private void updateTotalDebtInAgentCredit(Long agencyId) {
        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);
        if (credit == null) return;

        List<AgencyDebt> allDebts = agencyDebtRepository.findByAgencyIdOrderByRecordingDateDesc(agencyId);
        double totalRemaining = allDebts.stream()
                .filter(d -> d.getRemainingToCollect() != null)
                .mapToDouble(AgencyDebt::getRemainingToCollect)
                .sum();

        credit.setTotalDebt(Math.max(0.0, totalRemaining));
        agentCreditRepository.save(credit);
    }
}

