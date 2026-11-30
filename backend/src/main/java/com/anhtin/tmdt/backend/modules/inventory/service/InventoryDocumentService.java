package com.anhtin.tmdt.backend.modules.inventory.service;

import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryDocumentDTO;
import com.anhtin.tmdt.backend.modules.inventory.entity.*;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryDocumentRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryTransactionRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.entity.OrderItem;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.product.service.PrincipalIdentityHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@SuppressWarnings("null")
public class InventoryDocumentService {

    private static final DateTimeFormatter CODE_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    @Autowired
    private InventoryDocumentRepository documentRepository;

    @Autowired
    private InventoryTransactionRepository transactionRepository;

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PrincipalIdentityHelper principalIdentityHelper;

    @Transactional(readOnly = true)
    public Page<InventoryDocumentDTO.DocumentSummary> listDocuments(
            InventoryDocType docType,
            InventoryDocStatus status,
            Long warehouseId,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            String search,
            Pageable pageable
    ) {
        LocalDateTime effectiveFrom = fromDate != null ? fromDate : LocalDateTime.of(2020, 1, 1, 0, 0);
        LocalDateTime effectiveTo = toDate != null ? toDate : LocalDateTime.now().plusYears(10);
        String pattern = (search == null || search.isBlank()) ? "" : "%" + search.trim().toLowerCase() + "%";

        Page<InventoryDocument> page = documentRepository.searchDocuments(
                docType, status, warehouseId, effectiveFrom, effectiveTo, pattern, pageable);

        return page.map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public InventoryDocumentDTO.DocumentDetail getDocumentDetail(Long id) {
        InventoryDocument doc = documentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu kho #" + id));
        return toDetail(doc);
    }

    @Transactional(readOnly = true)
    public List<InventoryDocumentDTO.DocumentSummary> getDocumentsForOrder(Long orderId) {
        return documentRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public InventoryDocumentDTO.DocumentDetail createDocument(
            InventoryDocumentDTO.CreateRequest request,
            Authentication authentication
    ) {
        if (request.getDocType() == null) {
            throw new RuntimeException("Loại chứng từ không được để trống");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new RuntimeException("Vui lòng chọn ít nhất 1 sản phẩm");
        }

        Warehouse warehouse = resolveWarehouseOrDefault(request.getWarehouseId());
        Warehouse targetWarehouse = null;
        if (request.getDocType() == InventoryDocType.TRANSFER) {
            if (request.getTargetWarehouseId() == null) {
                throw new RuntimeException("Vui lòng chọn kho đích cho phiếu chuyển kho");
            }
            if (Objects.equals(warehouse.getId(), request.getTargetWarehouseId())) {
                throw new RuntimeException("Kho nguồn và kho đích không được trùng nhau");
            }
            targetWarehouse = warehouseRepository.findById(request.getTargetWarehouseId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy kho đích"));
        }

        var identity = principalIdentityHelper.resolve(authentication);
        InventoryDocument doc = new InventoryDocument();
        doc.setCode(generateUniqueCode(request.getDocType()));
        doc.setDocType(request.getDocType());
        doc.setReasonType(request.getReasonType() != null ? request.getReasonType() : defaultReasonFor(request.getDocType()));
        doc.setWarehouse(warehouse);
        doc.setTargetWarehouse(targetWarehouse);
        doc.setOrderId(request.getOrderId());
        doc.setDocDate(request.getDocDate() != null ? request.getDocDate() : LocalDateTime.now());
        doc.setNote(request.getNote());
        doc.setStatus(InventoryDocStatus.DRAFT);
        if (identity != null) {
            doc.setCreatedById(identity.principalId());
            doc.setCreatedByName(identity.displayName());
        } else {
            doc.setCreatedByName("Hệ thống");
        }

        // Aggregate duplicate product lines safely inside a single voucher
        Map<Long, InventoryDocumentDTO.CreateItemRequest> merged = new LinkedHashMap<>();
        for (var reqItem : request.getItems()) {
            if (reqItem.getProductId() == null) {
                throw new RuntimeException("Thiếu mã sản phẩm trong phiếu");
            }
            if (reqItem.getQuantity() == null || reqItem.getQuantity() <= 0) {
                throw new RuntimeException("Số lượng phải lớn hơn 0");
            }
            merged.merge(reqItem.getProductId(), reqItem, (a, b) -> {
                InventoryDocumentDTO.CreateItemRequest combined = new InventoryDocumentDTO.CreateItemRequest();
                combined.setProductId(a.getProductId());
                combined.setQuantity(a.getQuantity() + b.getQuantity());
                combined.setUnitCost(b.getUnitCost() != null ? b.getUnitCost() : a.getUnitCost());
                combined.setNote(b.getNote() != null ? b.getNote() : a.getNote());
                return combined;
            });
        }

        for (var reqItem : merged.values()) {
            Product product = productRepository.findById(reqItem.getProductId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm #" + reqItem.getProductId()));
            InventoryDocumentItem item = new InventoryDocumentItem();
            item.setDocument(doc);
            item.setProduct(product);
            item.setQuantity(reqItem.getQuantity());
            item.setUnitCost(reqItem.getUnitCost());
            item.setNote(reqItem.getNote());
            doc.getItems().add(item);
        }

        InventoryDocument saved = documentRepository.save(doc);
        if (Boolean.TRUE.equals(request.getConfirmImmediately())) {
            return confirmDocument(saved.getId(), authentication);
        }
        return toDetail(saved);
    }

    @Transactional
    public InventoryDocumentDTO.DocumentDetail confirmDocument(Long docId, Authentication authentication) {
        return confirmDocumentInternal(docId, authentication, null);
    }

    @Transactional
    public void cancelDocument(Long docId) {
        InventoryDocument doc = documentRepository.findById(docId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu kho #" + docId));
        if (doc.getStatus() != InventoryDocStatus.DRAFT) {
            throw new RuntimeException("Chỉ có thể hủy phiếu đang ở trạng thái Nháp");
        }
        doc.setStatus(InventoryDocStatus.CANCELLED);
        documentRepository.save(doc);
    }

    /**
     * Completes a sale export document automatically when an order finishes (COMPLETED).
     * Idempotent per order_id so re-triggering does not double deduct stock.
     */
    @Transactional
    public void autoCompleteSaleExportForOrder(Order order, String actorName, Long actorId) {
        if (order == null || order.getId() == null || order.getItems() == null || order.getItems().isEmpty()) {
            return;
        }
        Optional<InventoryDocument> existing = documentRepository.findFirstByOrderIdAndDocTypeAndStatus(
                order.getId(), InventoryDocType.EXPORT, InventoryDocStatus.COMPLETED);
        if (existing.isPresent()) {
            return;
        }

        Warehouse warehouse = resolveWarehouseOrDefault(order.getWarehouseId());
        InventoryDocument doc = new InventoryDocument();
        doc.setCode(generateUniqueCode(InventoryDocType.EXPORT));
        doc.setDocType(InventoryDocType.EXPORT);
        doc.setReasonType(InventoryReasonType.SALE_ORDER);
        doc.setWarehouse(warehouse);
        doc.setOrderId(order.getId());
        doc.setStatus(InventoryDocStatus.DRAFT);
        doc.setDocDate(LocalDateTime.now());
        doc.setNote("Xuất kho bán hàng tự động theo đơn #" + order.getId());
        doc.setCreatedById(actorId);
        doc.setCreatedByName(actorName != null ? actorName : "Hệ thống");

        Map<Long, Integer> qtyByProduct = new LinkedHashMap<>();
        Map<Long, Product> productMap = new HashMap<>();
        for (OrderItem oi : order.getItems()) {
            if (oi.getProduct() == null || oi.getQuantity() == null || oi.getQuantity() <= 0) continue;
            qtyByProduct.merge(oi.getProduct().getId(), oi.getQuantity(), Integer::sum);
            productMap.put(oi.getProduct().getId(), oi.getProduct());
        }
        if (qtyByProduct.isEmpty()) return;

        for (Map.Entry<Long, Integer> entry : qtyByProduct.entrySet()) {
            InventoryDocumentItem item = new InventoryDocumentItem();
            item.setDocument(doc);
            item.setProduct(productMap.get(entry.getKey()));
            item.setQuantity(entry.getValue());
            doc.getItems().add(item);
        }

        InventoryDocument saved = documentRepository.save(doc);
        confirmDocumentInternal(saved.getId(), null, LocalDateTime.now());
    }

    /**
     * Restocks order items via an IMPORT (CUSTOMER_RETURN) document ONLY if the order already had a COMPLETED export.
     * Prevents double-restocking orders cancelled while still PENDING / SHIPPING.
     */
    @Transactional
    public void autoImportReturnForOrder(Order order, String actorName, Long actorId) {
        if (order == null || order.getId() == null) {
            return;
        }
        Optional<InventoryDocument> completedExport = documentRepository.findFirstByOrderIdAndDocTypeAndStatus(
                order.getId(), InventoryDocType.EXPORT, InventoryDocStatus.COMPLETED);
        if (completedExport.isEmpty()) {
            // Order was not physically exported yet; changing order status automatically releases reservation.
            return;
        }
        Optional<InventoryDocument> existingReturn = documentRepository.findFirstByOrderIdAndDocTypeAndStatus(
                order.getId(), InventoryDocType.IMPORT, InventoryDocStatus.COMPLETED);
        if (existingReturn.isPresent()) {
            return;
        }

        Warehouse warehouse = completedExport.get().getWarehouse();
        InventoryDocument doc = new InventoryDocument();
        doc.setCode(generateUniqueCode(InventoryDocType.IMPORT));
        doc.setDocType(InventoryDocType.IMPORT);
        doc.setReasonType(InventoryReasonType.CUSTOMER_RETURN);
        doc.setWarehouse(warehouse);
        doc.setOrderId(order.getId());
        doc.setStatus(InventoryDocStatus.DRAFT);
        doc.setDocDate(LocalDateTime.now());
        doc.setNote("Nhập hoàn trả tự động theo đơn #" + order.getId());
        doc.setCreatedById(actorId);
        doc.setCreatedByName(actorName != null ? actorName : "Hệ thống");

        for (InventoryDocumentItem exportedItem : completedExport.get().getItems()) {
            InventoryDocumentItem returnItem = new InventoryDocumentItem();
            returnItem.setDocument(doc);
            returnItem.setProduct(exportedItem.getProduct());
            returnItem.setQuantity(exportedItem.getQuantity());
            returnItem.setUnitCost(exportedItem.getUnitCost());
            doc.getItems().add(returnItem);
        }

        InventoryDocument saved = documentRepository.save(doc);
        confirmDocumentInternal(saved.getId(), null, LocalDateTime.now());
    }

    @Transactional
    public void initializeOpeningStockForNewProduct(Product product, int initialQuantity) {
        if (product == null || product.getId() == null || initialQuantity <= 0) {
            return;
        }
        Warehouse defaultWh = warehouseRepository.findFirstByIsDefaultTrue().orElse(null);
        if (defaultWh == null) {
            return;
        }
        Optional<WarehouseStock> existing = warehouseStockRepository.findByWarehouseIdAndProductId(defaultWh.getId(), product.getId());
        if (existing.isPresent()) {
            return;
        }
        InventoryDocument doc = new InventoryDocument();
        doc.setCode(generateUniqueCode(InventoryDocType.IMPORT));
        doc.setDocType(InventoryDocType.IMPORT);
        doc.setReasonType(InventoryReasonType.OPENING_BALANCE);
        doc.setWarehouse(defaultWh);
        doc.setStatus(InventoryDocStatus.DRAFT);
        doc.setDocDate(LocalDateTime.now());
        doc.setNote("Khởi tạo tồn đầu khi tạo sản phẩm " + product.getProductCode());
        doc.setCreatedByName("Hệ thống");

        InventoryDocumentItem item = new InventoryDocumentItem();
        item.setDocument(doc);
        item.setProduct(product);
        item.setQuantity(initialQuantity);
        doc.getItems().add(item);

        InventoryDocument saved = documentRepository.save(doc);
        confirmDocumentInternal(saved.getId(), null, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public int getAvailableQuantityForProduct(Long productId) {
        int onHand = warehouseStockRepository.sumOnHandByProductId(productId);
        int reserved = sumTotalReservedForProducts(List.of(productId)).getOrDefault(productId, 0);
        return Math.max(0, onHand - reserved);
    }

    @Transactional
    public void syncProductAvailableStock(Collection<Long> productIds) {
        if (productIds == null || productIds.isEmpty()) return;
        Map<Long, Integer> reservedMap = sumTotalReservedForProducts(productIds);
        List<Product> products = productRepository.findAllById(productIds);
        for (Product p : products) {
            int onHand = warehouseStockRepository.sumOnHandByProductId(p.getId());
            int reserved = reservedMap.getOrDefault(p.getId(), 0);
            p.setStockQuantity(Math.max(0, onHand - reserved));
            productRepository.save(p);
        }
    }

    private InventoryDocumentDTO.DocumentDetail confirmDocumentInternal(
            Long docId,
            Authentication authentication,
            LocalDateTime customTimestamp
    ) {
        InventoryDocument doc = documentRepository.findByIdWithDetails(docId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu kho #" + docId));
        if (doc.getStatus() != InventoryDocStatus.DRAFT) {
            throw new RuntimeException("Phiếu kho không ở trạng thái Nháp nên không thể duyệt");
        }

        var identity = principalIdentityHelper.resolve(authentication);
        String actorName = identity != null ? identity.displayName() : (doc.getCreatedByName() != null ? doc.getCreatedByName() : "Hệ thống");
        Long actorId = identity != null ? identity.principalId() : doc.getCreatedById();
        LocalDateTime txTime = customTimestamp != null ? customTimestamp : LocalDateTime.now();

        Set<Long> touchedProductIds = new HashSet<>();
        for (InventoryDocumentItem item : doc.getItems()) {
            Product product = item.getProduct();
            touchedProductIds.add(product.getId());
            int qty = item.getQuantity();

            if (doc.getDocType() == InventoryDocType.IMPORT) {
                applyStockMutation(
                        doc.getWarehouse(), product, item, doc, qty,
                        doc.getReasonType().name(), actorId, actorName, txTime, true
                );
            } else if (doc.getDocType() == InventoryDocType.EXPORT) {
                applyStockMutation(
                        doc.getWarehouse(), product, item, doc, -qty,
                        doc.getReasonType().name(), actorId, actorName, txTime, true
                );
            } else if (doc.getDocType() == InventoryDocType.TRANSFER) {
                Warehouse targetWh = doc.getTargetWarehouse();
                if (targetWh == null) {
                    throw new RuntimeException("Phiếu chuyển kho thiếu kho đích");
                }
                // Lock lower warehouse ID first to prevent deadlocks
                if (doc.getWarehouse().getId() < targetWh.getId()) {
                    applyStockMutation(doc.getWarehouse(), product, item, doc, -qty, "TRANSFER_OUT", actorId, actorName, txTime, true);
                    applyStockMutation(targetWh, product, item, doc, qty, "TRANSFER_IN", actorId, actorName, txTime, false);
                } else {
                    applyStockMutation(targetWh, product, item, doc, qty, "TRANSFER_IN", actorId, actorName, txTime, false);
                    applyStockMutation(doc.getWarehouse(), product, item, doc, -qty, "TRANSFER_OUT", actorId, actorName, txTime, true);
                }
            } else if (doc.getDocType() == InventoryDocType.ADJUST) {
                // For ADJUST documents, treat item quantity vs before_quantity or fallback positive adjustment
                applyStockMutation(doc.getWarehouse(), product, item, doc, qty, "ADJUST", actorId, actorName, txTime, true);
            }
        }

        doc.setStatus(InventoryDocStatus.COMPLETED);
        doc.setConfirmedById(actorId);
        doc.setConfirmedByName(actorName);
        doc.setConfirmedAt(txTime);
        InventoryDocument saved = documentRepository.save(doc);

        syncProductAvailableStock(touchedProductIds);
        return toDetail(saved);
    }

    private void applyStockMutation(
            Warehouse warehouse,
            Product product,
            InventoryDocumentItem item,
            InventoryDocument doc,
            int delta,
            String txType,
            Long actorId,
            String actorName,
            LocalDateTime txTime,
            boolean updateItemSnapshot
    ) {
        WarehouseStock stock = warehouseStockRepository.findForUpdate(warehouse.getId(), product.getId())
                .orElseGet(() -> {
                    WarehouseStock created = new WarehouseStock();
                    created.setWarehouse(warehouse);
                    created.setProduct(product);
                    created.setOnHandQuantity(0);
                    created.setMinStockThreshold(0);
                    return warehouseStockRepository.save(created);
                });

        int before = stock.getOnHandQuantity() != null ? stock.getOnHandQuantity() : 0;
        int after = before + delta;
        if (after < 0) {
            throw new RuntimeException(
                    String.format("Kho %s không đủ tồn thực tế cho sản phẩm %s (hiện có %d, cần xuất %d)",
                            warehouse.getName(), product.getName(), before, Math.abs(delta))
            );
        }

        stock.setOnHandQuantity(after);
        warehouseStockRepository.save(stock);

        if (updateItemSnapshot) {
            item.setBeforeQuantity(before);
            item.setAfterQuantity(after);
        }

        InventoryTransaction tx = new InventoryTransaction();
        tx.setWarehouse(warehouse);
        tx.setProduct(product);
        tx.setDocument(doc);
        tx.setDocumentCode(doc.getCode());
        tx.setOrderId(doc.getOrderId());
        tx.setTxType(txType);
        tx.setQuantityChange(delta);
        tx.setBalanceAfter(after);
        tx.setActorId(actorId);
        tx.setActorName(actorName);
        tx.setNote(item.getNote() != null && !item.getNote().isBlank() ? item.getNote() : doc.getNote());
        tx.setCreatedAt(txTime);
        transactionRepository.save(tx);
    }

    private Map<Long, Integer> sumTotalReservedForProducts(Collection<Long> productIds) {
        Map<Long, Integer> result = new HashMap<>();
        if (productIds.isEmpty()) return result;
        List<Object[]> rows = orderRepository.sumReservedByProductIdsAndStatus(productIds, null, true);
        for (Object[] row : rows) {
            Long productId = ((Number) row[0]).longValue();
            int qty = ((Number) row[2]).intValue();
            result.merge(productId, qty, Integer::sum);
        }
        return result;
    }

    private Warehouse resolveWarehouseOrDefault(Long warehouseId) {
        if (warehouseId != null) {
            return warehouseRepository.findById(warehouseId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy kho #" + warehouseId));
        }
        return warehouseRepository.findFirstByIsDefaultTrue()
                .orElseGet(() -> warehouseRepository.findAllByOrderByIsDefaultDescIdAsc().stream()
                        .findFirst()
                        .orElseThrow(() -> new RuntimeException("Hệ thống chưa có kho hàng nào")));
    }

    private InventoryReasonType defaultReasonFor(InventoryDocType docType) {
        if (docType == InventoryDocType.IMPORT) return InventoryReasonType.PURCHASE;
        if (docType == InventoryDocType.EXPORT) return InventoryReasonType.INTERNAL_USE;
        if (docType == InventoryDocType.TRANSFER) return InventoryReasonType.TRANSFER;
        return InventoryReasonType.STOCK_COUNT;
    }

    private String generateUniqueCode(InventoryDocType docType) {
        String prefix = "PK";
        if (docType == InventoryDocType.IMPORT) prefix = "PNK";
        else if (docType == InventoryDocType.EXPORT) prefix = "PXK";
        else if (docType == InventoryDocType.TRANSFER) prefix = "PCK";
        else if (docType == InventoryDocType.ADJUST) prefix = "PKK";
        String base = prefix + "-" + LocalDateTime.now().format(CODE_DATE_FMT);
        String candidate = base;
        int suffix = 1;
        while (documentRepository.existsByCode(candidate)) {
            candidate = base + "-" + (suffix++);
        }
        return candidate;
    }

    private InventoryDocumentDTO.DocumentSummary toSummary(InventoryDocument doc) {
        int itemCount = doc.getItems() != null ? doc.getItems().size() : 0;
        int totalQty = doc.getItems() != null
                ? doc.getItems().stream().mapToInt(i -> i.getQuantity() != null ? i.getQuantity() : 0).sum()
                : 0;
        return new InventoryDocumentDTO.DocumentSummary(
                doc.getId(),
                doc.getCode(),
                doc.getDocType(),
                doc.getReasonType(),
                doc.getWarehouse() != null ? doc.getWarehouse().getId() : null,
                doc.getWarehouse() != null ? doc.getWarehouse().getName() : null,
                doc.getTargetWarehouse() != null ? doc.getTargetWarehouse().getId() : null,
                doc.getTargetWarehouse() != null ? doc.getTargetWarehouse().getName() : null,
                doc.getOrderId(),
                doc.getStatus(),
                doc.getDocDate(),
                doc.getNote(),
                doc.getCreatedByName(),
                doc.getConfirmedByName(),
                doc.getConfirmedAt(),
                doc.getCreatedAt(),
                itemCount,
                totalQty
        );
    }

    private InventoryDocumentDTO.DocumentDetail toDetail(InventoryDocument doc) {
        List<InventoryDocumentDTO.ItemView> items = doc.getItems().stream()
                .map(i -> new InventoryDocumentDTO.ItemView(
                        i.getId(),
                        i.getProduct() != null ? i.getProduct().getId() : null,
                        i.getProduct() != null ? i.getProduct().getProductCode() : null,
                        i.getProduct() != null ? i.getProduct().getName() : null,
                        i.getProduct() != null ? i.getProduct().getImageUrl() : null,
                        i.getQuantity(),
                        i.getUnitCost(),
                        i.getBeforeQuantity(),
                        i.getAfterQuantity(),
                        i.getNote()
                ))
                .toList();
        return new InventoryDocumentDTO.DocumentDetail(
                doc.getId(),
                doc.getCode(),
                doc.getDocType(),
                doc.getReasonType(),
                doc.getWarehouse() != null ? doc.getWarehouse().getId() : null,
                doc.getWarehouse() != null ? doc.getWarehouse().getName() : null,
                doc.getTargetWarehouse() != null ? doc.getTargetWarehouse().getId() : null,
                doc.getTargetWarehouse() != null ? doc.getTargetWarehouse().getName() : null,
                doc.getOrderId(),
                doc.getStatus(),
                doc.getDocDate(),
                doc.getNote(),
                doc.getCreatedByName(),
                doc.getConfirmedByName(),
                doc.getConfirmedAt(),
                doc.getCreatedAt(),
                items
        );
    }
}

