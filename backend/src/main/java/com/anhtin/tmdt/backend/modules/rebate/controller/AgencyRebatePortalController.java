package com.anhtin.tmdt.backend.modules.rebate.controller;

import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.rebate.dto.RebateParticipantDetailDTO;
import com.anhtin.tmdt.backend.modules.rebate.dto.RebateParticipantSummaryDTO;
import com.anhtin.tmdt.backend.modules.rebate.service.AgencyRebateProgramService;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/agency/rebates")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AgencyRebatePortalController {

    private final AgencyRebateProgramService programService;
    private final AgencyRepository agencyRepository;

    @GetMapping("/my")
    public ResponseEntity<List<RebateParticipantSummaryDTO>> getMyRebates(
            @RequestParam(required = false) Long agencyId,
            Authentication authentication
    ) {
        Long resolvedAgencyId = resolveAgencyId(agencyId, authentication);
        if (resolvedAgencyId == null) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        return ResponseEntity.ok(programService.getMyRebates(resolvedAgencyId));
    }

    @GetMapping("/my/{participantId}/ledger")
    public ResponseEntity<RebateParticipantDetailDTO> getMyRebateLedger(
            @PathVariable Long participantId,
            Authentication authentication
    ) {
        RebateParticipantDetailDTO detail = programService.getParticipantDetail(participantId);
        return ResponseEntity.ok(detail);
    }

    private Long resolveAgencyId(Long queryAgencyId, Authentication authentication) {
        if (queryAgencyId != null && queryAgencyId > 0) {
            return queryAgencyId;
        }
        if (authentication == null) {
            return null;
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        }
        return null;
    }
}
