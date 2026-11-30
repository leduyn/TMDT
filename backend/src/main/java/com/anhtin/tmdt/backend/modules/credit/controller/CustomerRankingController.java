package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.dto.CustomerRankHistoryDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.RankingSettingDTO;
import com.anhtin.tmdt.backend.modules.credit.service.CustomerRankingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit/rankings")
public class CustomerRankingController {

    @Autowired
    private CustomerRankingService rankingService;

    @GetMapping("/setting")
    public ResponseEntity<RankingSettingDTO> getSetting() {
        return ResponseEntity.ok(rankingService.getRankingSetting());
    }

    @PutMapping("/setting")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY')")
    public ResponseEntity<RankingSettingDTO> updateSetting(@RequestBody Map<String, Integer> body) {
        Integer nextMonths = body.get("nextPeriodMonths");
        if (nextMonths == null || nextMonths <= 0) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(rankingService.updateNextPeriodMonths(nextMonths));
    }

    @GetMapping("/histories")
    public ResponseEntity<List<CustomerRankHistoryDTO>> getHistories(
            @RequestParam(required = false) Long agencyId
    ) {
        if (agencyId != null) {
            return ResponseEntity.ok(rankingService.getRankHistoriesByAgency(agencyId));
        }
        return ResponseEntity.ok(rankingService.getAllRankHistories());
    }

    @PostMapping("/evaluate")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY')")
    public ResponseEntity<?> triggerEvaluation(@RequestParam(defaultValue = "false") boolean isYearEnd) {
        rankingService.evaluateAllRanks(isYearEnd);
        return ResponseEntity.ok(Map.of("message", "Đã kích hoạt xét duyệt cấp bậc thành công"));
    }
}

