package com.anhtin.tmdt.backend.modules.activationincentive.controller;

import com.anhtin.tmdt.backend.modules.activationincentive.dto.*;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProcessingStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ValidityStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentivePayoutService;
import com.anhtin.tmdt.backend.modules.activationincentive.service.ActivationIncentiveProgramService;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin/activation-incentives")
@PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
@SuppressWarnings("null")
public class ActivationIncentiveAdminController {

    @Autowired
    private ActivationIncentiveProgramService programService;

    @Autowired
    private ActivationIncentivePayoutService payoutService;

    private Long getUserId(Authentication auth) {
        if (auth != null && auth.getPrincipal() instanceof UserDetailsImpl) {
            return ((UserDetailsImpl) auth.getPrincipal()).getId();
        }
        return 1L;
    }

    /**
     * Danh sách tất cả chương trình ưu đãi kích hoạt.
     */
    @GetMapping
    public ResponseEntity<List<ProgramResponseDTO>> getAllPrograms() {
        return ResponseEntity.ok(programService.getAllPrograms());
    }

    /**
     * Chi tiết một chương trình.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ProgramResponseDTO> getProgramById(@PathVariable Long id) {
        return ResponseEntity.ok(programService.getProgramById(id));
    }

    /**
     * Tạo mới chương trình ở trạng thái NHÁP (DRAFT).
     */
    @PostMapping
    public ResponseEntity<ProgramResponseDTO> createProgram(
            @Valid @RequestBody ProgramRequestDTO request,
            Authentication auth) {
        return ResponseEntity.ok(programService.createProgram(request, getUserId(auth)));
    }

    /**
     * Cập nhật / Điều chỉnh chương trình.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ProgramResponseDTO> updateProgram(
            @PathVariable Long id,
            @Valid @RequestBody ProgramRequestDTO request,
            Authentication auth) {
        return ResponseEntity.ok(programService.updateProgram(id, request, getUserId(auth)));
    }

    /**
     * Kích hoạt chương trình (DRAFT -> ACTIVATED / RUNNING).
     */
    @PatchMapping("/{id}/activate")
    public ResponseEntity<ProgramResponseDTO> activateProgram(@PathVariable Long id) {
        return ResponseEntity.ok(programService.activateProgram(id));
    }

    /**
     * Hủy chương trình (DRAFT/ACTIVATED -> CANCELLED).
     */
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ProgramResponseDTO> cancelProgram(@PathVariable Long id) {
        return ResponseEntity.ok(programService.cancelProgram(id));
    }

    /**
     * Dừng chương trình (RUNNING -> STOPPED).
     */
    @PatchMapping("/{id}/stop")
    public ResponseEntity<ProgramResponseDTO> stopProgram(@PathVariable Long id) {
        return ResponseEntity.ok(programService.stopProgram(id));
    }

    /**
     * Nhân bản chương trình (sao chép sang bản ghi DRAFT mới).
     */
    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ProgramResponseDTO> duplicateProgram(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(programService.duplicateProgram(id, getUserId(auth)));
    }

    /**
     * Xóa chương trình (chỉ áp dụng cho bản NHÁP).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProgram(@PathVariable Long id) {
        programService.deleteProgram(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Lịch sử các lần điều chỉnh chương trình.
     */
    @GetMapping("/{id}/histories")
    public ResponseEntity<?> getProgramHistories(@PathVariable Long id) {
        return ResponseEntity.ok(programService.getProgramHistories(id));
    }

    /**
     * Thống kê KPI tổng quan của chương trình (Thẻ chỉ số).
     */
    @GetMapping("/{id}/stats")
    public ResponseEntity<ProgramSummaryStatsDTO> getSummaryStats(@PathVariable Long id) {
        return ResponseEntity.ok(payoutService.getProgramSummaryStats(id));
    }

    /**
     * Danh sách phân trang các đại lý tham gia và tiến trình.
     */
    @GetMapping("/{id}/participants")
    public ResponseEntity<Page<ParticipantStatsDTO>> getParticipants(
            @PathVariable Long id,
            @RequestParam(required = false) ProcessingStatus processingStatus,
            @RequestParam(required = false) ValidityStatus validityStatus,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction) {

        Sort sort = direction.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return ResponseEntity.ok(payoutService.searchParticipants(id, processingStatus, validityStatus, search, pageable));
    }

    /**
     * Xem chi tiết tiến trình và sổ phụ đóng góp (đơn hàng, công nợ) của 1 đại lý trong chương trình.
     */
    @GetMapping("/{id}/participants/{participantId}")
    public ResponseEntity<ParticipantDetailDTO> getParticipantDetail(
            @PathVariable Long id,
            @PathVariable Long participantId) {
        return ResponseEntity.ok(payoutService.getParticipantDetail(participantId));
    }

    /**
     * Xác nhận chi ưu đãi (đơn lẻ hoặc hàng loạt).
     */
    @PostMapping("/{id}/payout/confirm")
    public ResponseEntity<Void> confirmPayout(
            @PathVariable Long id,
            @RequestBody ConfirmPayoutRequestDTO request,
            Authentication auth) {
        payoutService.confirmPayout(request.getParticipantIds(), getUserId(auth));
        return ResponseEntity.ok().build();
    }

    /**
     * Xuất danh sách kết quả ưu đãi ra định dạng CSV/Excel.
     */
    @GetMapping("/{id}/payout/export")
    public ResponseEntity<byte[]> exportParticipantsCsv(
            @PathVariable Long id,
            @RequestParam(required = false) ProcessingStatus processingStatus,
            @RequestParam(required = false) ValidityStatus validityStatus,
            @RequestParam(required = false) String search) {

        String csvString = payoutService.exportToCsv(id, processingStatus, validityStatus, search);
        byte[] csvBytes = csvString.getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"activation_incentive_" + id + ".csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csvBytes);
    }
}
