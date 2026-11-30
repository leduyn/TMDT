package com.anhtin.tmdt.backend.modules.inventory.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryDocumentDTO;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType;
import com.anhtin.tmdt.backend.modules.inventory.service.InventoryDocumentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/inventory/documents")
public class InventoryDocumentController {

    @Autowired
    private InventoryDocumentService documentService;

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping
    public ResponseEntity<Page<InventoryDocumentDTO.DocumentSummary>> listDocuments(
            @RequestParam(required = false) InventoryDocType docType,
            @RequestParam(required = false) InventoryDocStatus status,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        LocalDateTime fromDt = fromDate != null ? fromDate.atStartOfDay() : null;
        LocalDateTime toDt = toDate != null ? toDate.atTime(LocalTime.MAX) : null;
        PageRequest pageable = PageRequest.of(
                Math.max(0, page),
                Math.max(1, Math.min(size, 100)),
                Sort.by(Sort.Order.desc("docDate"), Sort.Order.desc("id"))
        );
        return ResponseEntity.ok(documentService.listDocuments(docType, status, warehouseId, fromDt, toDt, search, pageable));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/{id}")
    public ResponseEntity<?> getDocumentDetail(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(documentService.getDocumentDetail(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/by-order/{orderId}")
    public ResponseEntity<List<InventoryDocumentDTO.DocumentSummary>> getDocumentsByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(documentService.getDocumentsForOrder(orderId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PostMapping
    public ResponseEntity<?> createDocument(
            @RequestBody InventoryDocumentDTO.CreateRequest request,
            Authentication authentication
    ) {
        try {
            return ResponseEntity.ok(documentService.createDocument(request, authentication));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmDocument(
            @PathVariable Long id,
            Authentication authentication
    ) {
        try {
            return ResponseEntity.ok(documentService.confirmDocument(id, authentication));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelDocument(@PathVariable Long id) {
        try {
            documentService.cancelDocument(id);
            return ResponseEntity.ok(new MessageResponse("Đã hủy phiếu kho"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }
}

