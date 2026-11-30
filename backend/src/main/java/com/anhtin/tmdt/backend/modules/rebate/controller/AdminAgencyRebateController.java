package com.anhtin.tmdt.backend.modules.rebate.controller;

import com.anhtin.tmdt.backend.modules.rebate.dto.*;
import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebatePayment;
import com.anhtin.tmdt.backend.modules.rebate.service.AgencyRebateEvaluationService;
import com.anhtin.tmdt.backend.modules.rebate.service.AgencyRebatePayoutService;
import com.anhtin.tmdt.backend.modules.rebate.service.AgencyRebateProgramService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/agency-rebates")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@PreAuthorize("hasAnyRole('COMPANY', 'ADMIN', 'EMPLOYEE', 'MANAGER', 'ACCOUNTANT')")
public class AdminAgencyRebateController {

    private final AgencyRebateProgramService programService;
    private final AgencyRebatePayoutService payoutService;
    private final AgencyRebateEvaluationService evaluationService;

    @GetMapping
    public ResponseEntity<List<AgencyRebateProgramDTO>> getAllPrograms() {
        return ResponseEntity.ok(programService.getAllPrograms());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AgencyRebateProgramDTO> getProgramById(@PathVariable Long id) {
        return ResponseEntity.ok(programService.getProgramById(id));
    }

    @PostMapping
    public ResponseEntity<AgencyRebateProgramDTO> createProgram(@RequestBody AgencyRebateProgramDTO dto) {
        return ResponseEntity.ok(programService.createProgram(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AgencyRebateProgramDTO> updateProgram(@PathVariable Long id, @RequestBody AgencyRebateProgramDTO dto) {
        return ResponseEntity.ok(programService.updateProgram(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProgram(@PathVariable Long id) {
        programService.deleteProgram(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/participants")
    public ResponseEntity<List<RebateParticipantSummaryDTO>> getParticipants(@PathVariable Long id) {
        return ResponseEntity.ok(programService.getParticipantsByProgramId(id));
    }

    @GetMapping("/participants/{participantId}")
    public ResponseEntity<RebateParticipantDetailDTO> getParticipantDetail(@PathVariable Long participantId) {
        return ResponseEntity.ok(programService.getParticipantDetail(participantId));
    }

    @PostMapping("/{id}/sync-orders")
    public ResponseEntity<Map<String, Object>> syncOrders(@PathVariable Long id) {
        return ResponseEntity.ok(evaluationService.syncHistoricalOrdersForProgram(id));
    }

    @PostMapping("/payout")
    public ResponseEntity<AgencyRebatePayment> processPayout(
            @RequestBody RebatePayoutRequestDTO request,
            Authentication authentication
    ) {
        String username = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(payoutService.processPayout(request, username));
    }
}
