package com.anhtin.tmdt.backend.modules.inventory.service;

import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryReportDTO;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryTransaction;
import com.anhtin.tmdt.backend.modules.inventory.entity.Warehouse;
import com.anhtin.tmdt.backend.modules.inventory.entity.WarehouseStock;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryTransactionRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Service
@SuppressWarnings("null")
public class InventoryReportService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Autowired
    private InventoryTransactionRepository transactionRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Transactional(readOnly = true)
    public InventoryReportDTO.StockReportPage getStockReport(
            Long warehouseId,
            LocalDate fromDate,
            LocalDate toDate,
            Long categoryId,
            String search,
            String stockAlert,
            int page,
            int size
    ) {
        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.now().withDayOfMonth(1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();
        if (effectiveTo.isBefore(effectiveFrom)) {
            effectiveTo = effectiveFrom;
        }
        LocalDateTime fromDt = effectiveFrom.atStartOfDay();
        LocalDateTime toDt = effectiveTo.atTime(LocalTime.MAX);
        LocalDateTime nowDt = LocalDateTime.now().plusYears(1);

        List<Product> allProducts = productRepository.findAllWithEagerRelations();
        String q = search != null ? search.trim().toLowerCase() : "";

        List<Product> filteredProducts = allProducts.stream()
                .filter(p -> categoryId == null || (p.getCategory() != null && Objects.equals(p.getCategory().getId(), categoryId)))
                .filter(p -> q.isEmpty()
                        || (p.getName() != null && p.getName().toLowerCase().contains(q))
                        || (p.getProductCode() != null && p.getProductCode().toLowerCase().contains(q)))
                .sorted(Comparator.comparing(Product::getId).reversed())
                .toList();

        if (filteredProducts.isEmpty()) {
            return new InventoryReportDTO.StockReportPage(
                    new InventoryReportDTO.StockSummary(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
                    List.of(),
                    Math.max(0, page),
                    Math.max(1, size),
                    0,
                    0
            );
        }

        List<Long> productIds = filteredProducts.stream().map(Product::getId).toList();
        boolean includeNullWarehouse = isDefaultOrAllWarehouse(warehouseId);

        // 1. On-hand & min threshold
        Map<Long, long[]> onHandAndThreshold = new HashMap<>();
        for (Object[] row : warehouseStockRepository.sumOnHandAndThresholdByProductIds(warehouseId, productIds)) {
            Long pid = ((Number) row[0]).longValue();
            long onHand = ((Number) row[1]).longValue();
            long threshold = ((Number) row[2]).longValue();
            onHandAndThreshold.put(pid, new long[]{onHand, threshold});
        }

        // 2. Period IN & OUT inside [fromDt, toDt]
        Map<Long, long[]> periodInOut = new HashMap<>();
        for (Object[] row : transactionRepository.sumPeriodInAndOut(fromDt, toDt, warehouseId, productIds)) {
            Long pid = ((Number) row[0]).longValue();
            long inQty = ((Number) row[1]).longValue();
            long outQty = ((Number) row[2]).longValue();
            periodInOut.put(pid, new long[]{inQty, outQty});
        }

        // 3. Net change from fromDt to NOW so openingQty = actualQty - deltaSinceFromDt
        Map<Long, long[]> deltaSinceFrom = new HashMap<>();
        for (Object[] row : transactionRepository.sumPeriodInAndOut(fromDt, nowDt, warehouseId, productIds)) {
            Long pid = ((Number) row[0]).longValue();
            long inQty = ((Number) row[1]).longValue();
            long outQty = ((Number) row[2]).longValue();
            deltaSinceFrom.put(pid, new long[]{inQty, outQty});
        }

        // 4. Reserved quantities from open non-exported orders
        Map<Long, long[]> reservedMap = new HashMap<>();
        for (Object[] row : orderRepository.sumReservedByProductIdsAndStatus(productIds, warehouseId, includeNullWarehouse)) {
            Long pid = ((Number) row[0]).longValue();
            String status = String.valueOf(row[1]);
            long qty = ((Number) row[2]).longValue();
            long[] pair = reservedMap.computeIfAbsent(pid, k -> new long[2]); // [0] = awaitingDelivery, [1] = pendingConfirm
            if ("SHIPPING".equalsIgnoreCase(status)) {
                pair[0] += qty;
            } else {
                pair[1] += qty;
            }
        }

        // Assemble rows & filter by stockAlert if specified
        List<InventoryReportDTO.StockRow> allRows = new ArrayList<>();
        String alertFilter = stockAlert != null ? stockAlert.trim().toUpperCase() : "ALL";

        for (Product p : filteredProducts) {
            long[] oh = onHandAndThreshold.getOrDefault(p.getId(), new long[]{0L, 0L});
            long actualQty = oh[0];
            int minThreshold = (int) oh[1];

            long[] pInOut = periodInOut.getOrDefault(p.getId(), new long[]{0L, 0L});
            long inPeriodQty = pInOut[0];
            long outPeriodQty = pInOut[1];

            long[] sinceFrom = deltaSinceFrom.getOrDefault(p.getId(), new long[]{0L, 0L});
            long netSinceFrom = sinceFrom[0] - sinceFrom[1];

            long openingQty = actualQty - netSinceFrom;
            long periodNetQty = inPeriodQty - outPeriodQty;
            long periodClosingQty = openingQty + periodNetQty;

            long[] res = reservedMap.getOrDefault(p.getId(), new long[]{0L, 0L});
            long awaitingDeliveryQty = res[0];
            long pendingConfirmQty = res[1];
            long availableQty = actualQty - awaitingDeliveryQty - pendingConfirmQty;

            boolean lowStock = (minThreshold > 0 && availableQty <= minThreshold) || availableQty <= 0;

            if ("OUT_OF_STOCK".equals(alertFilter) && availableQty > 0) continue;
            if ("LOW_STOCK".equals(alertFilter) && !lowStock) continue;
            if ("PENDING_ORDERS".equals(alertFilter) && (awaitingDeliveryQty + pendingConfirmQty) <= 0) continue;

            allRows.add(new InventoryReportDTO.StockRow(
                    p.getId(),
                    p.getProductCode(),
                    p.getName(),
                    p.getImageUrl(),
                    p.getCategory() != null ? p.getCategory().getName() : null,
                    p.getUnit(),
                    openingQty,
                    inPeriodQty,
                    outPeriodQty,
                    periodNetQty,
                    periodClosingQty,
                    actualQty,
                    awaitingDeliveryQty,
                    pendingConfirmQty,
                    availableQty,
                    minThreshold,
                    lowStock
            ));
        }

        long totalOpening = 0, totalIn = 0, totalOut = 0, totalPeriodClosing = 0;
        long totalActual = 0, totalAwaiting = 0, totalPendingConfirm = 0, totalAvailable = 0;
        long lowCount = 0, outCount = 0;

        for (var r : allRows) {
            totalOpening += r.openingQty();
            totalIn += r.inPeriodQty();
            totalOut += r.outPeriodQty();
            totalPeriodClosing += r.periodClosingQty();
            totalActual += r.actualQty();
            totalAwaiting += r.awaitingDeliveryQty();
            totalPendingConfirm += r.pendingConfirmQty();
            totalAvailable += r.availableQty();
            if (r.lowStock()) lowCount++;
            if (r.availableQty() <= 0) outCount++;
        }

        InventoryReportDTO.StockSummary summary = new InventoryReportDTO.StockSummary(
                allRows.size(),
                totalOpening,
                totalIn,
                totalOut,
                totalPeriodClosing,
                totalActual,
                totalAwaiting,
                totalPendingConfirm,
                totalAvailable,
                lowCount,
                outCount
        );

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 500));
        int fromIdx = safePage * safeSize;
        int toIdx = Math.min(fromIdx + safeSize, allRows.size());
        List<InventoryReportDTO.StockRow> pagedContent = fromIdx < allRows.size()
                ? allRows.subList(fromIdx, toIdx)
                : List.of();
        int totalPages = (int) Math.ceil((double) allRows.size() / safeSize);

        return new InventoryReportDTO.StockReportPage(
                summary,
                pagedContent,
                safePage,
                safeSize,
                allRows.size(),
                totalPages
        );
    }

    @Transactional(readOnly = true)
    public List<InventoryReportDTO.ProductWarehouseBalance> getProductWarehouseBalances(Long productId) {
        List<Warehouse> warehouses = warehouseRepository.findByActiveTrueOrderByIsDefaultDescIdAsc();
        Map<Long, WarehouseStock> stockByWh = new HashMap<>();
        for (WarehouseStock ws : warehouseStockRepository.findByProductIdWithWarehouse(productId)) {
            stockByWh.put(ws.getWarehouse().getId(), ws);
        }

        List<InventoryReportDTO.ProductWarehouseBalance> result = new ArrayList<>();
        for (Warehouse w : warehouses) {
            WarehouseStock ws = stockByWh.get(w.getId());
            int onHand = ws != null && ws.getOnHandQuantity() != null ? ws.getOnHandQuantity() : 0;
            int minThreshold = ws != null && ws.getMinStockThreshold() != null ? ws.getMinStockThreshold() : 0;

            int awaiting = 0;
            int pendingConfirm = 0;
            List<Object[]> reservedRows = orderRepository.sumReservedByProductIdsAndStatus(
                    List.of(productId), w.getId(), w.isDefault());
            for (Object[] row : reservedRows) {
                String status = String.valueOf(row[1]);
                int qty = ((Number) row[2]).intValue();
                if ("SHIPPING".equalsIgnoreCase(status)) {
                    awaiting += qty;
                } else {
                    pendingConfirm += qty;
                }
            }

            int available = onHand - awaiting - pendingConfirm;
            result.add(new InventoryReportDTO.ProductWarehouseBalance(
                    w.getId(),
                    w.getCode(),
                    w.getName(),
                    w.isDefault(),
                    onHand,
                    awaiting,
                    pendingConfirm,
                    available,
                    minThreshold
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public InventoryReportDTO.ProductPendingOrders getProductPendingOrders(Long productId, Long warehouseId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm #" + productId));
        boolean includeNullWarehouse = isDefaultOrAllWarehouse(warehouseId);

        List<Object[]> rows = orderRepository.findReservedOrdersForProduct(productId, warehouseId, includeNullWarehouse);
        List<InventoryReportDTO.PendingOrderRow> orders = new ArrayList<>();
        long pendingConfirmQty = 0;
        long awaitingDeliveryQty = 0;

        for (Object[] row : rows) {
            Long orderId = ((Number) row[0]).longValue();
            String status = String.valueOf(row[1]);
            LocalDateTime orderDate = (LocalDateTime) row[2];
            Long orderWhId = row[3] != null ? ((Number) row[3]).longValue() : null;
            int qty = ((Number) row[4]).intValue();
            String customerName = row[5] != null ? String.valueOf(row[5]) : null;
            String agencyName = row[6] != null ? String.valueOf(row[6]) : null;

            String bucket = "SHIPPING".equalsIgnoreCase(status) ? "AWAITING_DELIVERY" : "PENDING_CONFIRM";
            if ("AWAITING_DELIVERY".equals(bucket)) {
                awaitingDeliveryQty += qty;
            } else {
                pendingConfirmQty += qty;
            }

            orders.add(new InventoryReportDTO.PendingOrderRow(
                    orderId, status, bucket, orderDate, orderWhId, qty, customerName, agencyName
            ));
        }

        return new InventoryReportDTO.ProductPendingOrders(
                product.getId(),
                product.getProductCode(),
                product.getName(),
                pendingConfirmQty,
                awaitingDeliveryQty,
                orders
        );
    }

    @Transactional(readOnly = true)
    public Page<InventoryReportDTO.LedgerItem> getProductLedger(Long productId, Long warehouseId, Pageable pageable) {
        Page<InventoryTransaction> txPage = transactionRepository.findProductLedger(productId, warehouseId, pageable);
        return txPage.map(t -> new InventoryReportDTO.LedgerItem(
                t.getId(),
                t.getWarehouse() != null ? t.getWarehouse().getId() : null,
                t.getWarehouse() != null ? t.getWarehouse().getName() : null,
                t.getDocument() != null ? t.getDocument().getId() : null,
                t.getDocumentCode(),
                t.getOrderId(),
                t.getTxType(),
                t.getQuantityChange(),
                t.getBalanceAfter(),
                t.getActorName(),
                t.getNote(),
                t.getCreatedAt()
        ));
    }

    @Transactional(readOnly = true)
    public byte[] exportStockReportExcel(
            Long warehouseId,
            LocalDate fromDate,
            LocalDate toDate,
            Long categoryId,
            String search,
            String stockAlert
    ) throws IOException {
        InventoryReportDTO.StockReportPage report = getStockReport(
                warehouseId, fromDate, toDate, categoryId, search, stockAlert, 0, 5000);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("TonKho");

            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            String[] headers = {
                    "Mã SP", "Tên sản phẩm", "Danh mục", "ĐVT",
                    "Tồn đầu kỳ", "Nhập trong kỳ", "Xuất trong kỳ", "Tồn trong kỳ (Cuối kỳ)",
                    "Tồn kho thực tế", "Chờ giao (Đang giao)", "Chờ xác nhận", "Tồn kho khả dụng"
            };

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (InventoryReportDTO.StockRow r : report.content()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(r.productCode() != null ? r.productCode() : "");
                row.createCell(1).setCellValue(r.productName() != null ? r.productName() : "");
                row.createCell(2).setCellValue(r.categoryName() != null ? r.categoryName() : "");
                row.createCell(3).setCellValue(r.unit() != null ? r.unit() : "");
                row.createCell(4).setCellValue(r.openingQty());
                row.createCell(5).setCellValue(r.inPeriodQty());
                row.createCell(6).setCellValue(r.outPeriodQty());
                row.createCell(7).setCellValue(r.periodClosingQty());
                row.createCell(8).setCellValue(r.actualQty());
                row.createCell(9).setCellValue(r.awaitingDeliveryQty());
                row.createCell(10).setCellValue(r.pendingConfirmQty());
                row.createCell(11).setCellValue(r.availableQty());
            }

            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    private boolean isDefaultOrAllWarehouse(Long warehouseId) {
        if (warehouseId == null) return true;
        return warehouseRepository.findById(warehouseId)
                .map(Warehouse::isDefault)
                .orElse(false);
    }
}

