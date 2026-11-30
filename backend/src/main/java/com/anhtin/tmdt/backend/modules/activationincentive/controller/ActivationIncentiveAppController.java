package com.anhtin.tmdt.backend.modules.activationincentive.controller;

import com.anhtin.tmdt.backend.modules.activationincentive.dto.ParticipantDetailDTO;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveParticipant;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveProgram;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentiveEvaluationService;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentivePayoutService;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/app/activation-incentives")
@SuppressWarnings("null")
public class ActivationIncentiveAppController {

    @Autowired
    private ActivationIncentiveEvaluationService evaluationService;

    @Autowired
    private ActivationIncentivePayoutService payoutService;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private UserRepository userRepository;

    private Long resolveAgencyId(Authentication auth, Long requestedAgencyId) {
        if (requestedAgencyId != null && requestedAgencyId > 0) {
            return requestedAgencyId;
        }
        if (auth == null) return 1L;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        }
        return 1L;
    }

    /**
     * Lấy thông tin chương trình và tiến trình ưu đãi kích hoạt của đại lý hiện tại.
     */
    @GetMapping("/my-incentive")
    public ResponseEntity<?> getMyIncentive(
            Authentication auth,
            @RequestParam(required = false) Long agencyId) {

        Long resolvedAgencyId = resolveAgencyId(auth, agencyId);
        Optional<ActivationIncentiveParticipant> opt = evaluationService.getParticipantByAgencyId(resolvedAgencyId);

        if (opt.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "hasIncentive", false,
                    "message", "Đại lý chưa tham gia hoặc chưa thỏa điều kiện chương trình Ưu đãi kích hoạt nào."
            ));
        }

        ActivationIncentiveParticipant p = opt.get();
        ActivationIncentiveProgram prog = p.getProgram();

        LocalDate today = LocalDate.now();
        long daysRemaining = 0;
        if (p.getEndDate() != null && !p.getEndDate().isBefore(today)) {
            daysRemaining = ChronoUnit.DAYS.between(today, p.getEndDate());
        }

        Map<String, Object> res = new HashMap<>();
        res.put("hasIncentive", true);
        res.put("participantId", p.getId());
        res.put("programId", prog.getId());
        res.put("programCode", prog.getCode());
        res.put("programName", prog.getName());
        res.put("evaluationDays", prog.getEvaluationDays());
        res.put("minOrders", prog.getMinOrders());
        res.put("rewardRate", prog.getRewardRate());
        res.put("maxRewardAmount", prog.getMaxRewardAmount());
        res.put("startDate", p.getStartDate());
        res.put("endDate", p.getEndDate());
        res.put("daysRemaining", Math.max(0, daysRemaining));
        res.put("participatingOrders", p.getParticipatingOrders());
        res.put("accumulatedRevenue", p.getAccumulatedRevenue());
        res.put("estimatedReward", p.getEstimatedReward());
        res.put("eligibleReward", p.getEligibleReward());
        res.put("validityStatus", p.getValidityStatus().name());
        res.put("processingStatus", p.getProcessingStatus().name());
        res.put("payoutConfirmedBy", p.getPayoutConfirmedBy());
        res.put("payoutConfirmedAt", p.getPayoutConfirmedAt());

        return ResponseEntity.ok(res);
    }

    /**
     * Lấy sổ phụ danh sách đơn hàng & công nợ đóng góp doanh thu của đại lý.
     */
    @GetMapping("/my-incentive/ledger")
    public ResponseEntity<?> getMyIncentiveLedger(
            Authentication auth,
            @RequestParam(required = false) Long agencyId) {

        Long resolvedAgencyId = resolveAgencyId(auth, agencyId);
        Optional<ActivationIncentiveParticipant> opt = evaluationService.getParticipantByAgencyId(resolvedAgencyId);

        if (opt.isEmpty()) {
            return ResponseEntity.ok(Map.of("ledgerEntries", java.util.List.of()));
        }

        ActivationIncentiveParticipant p = opt.get();
        ParticipantDetailDTO detail = payoutService.getParticipantDetail(p.getId());
        return ResponseEntity.ok(detail);
    }
}
