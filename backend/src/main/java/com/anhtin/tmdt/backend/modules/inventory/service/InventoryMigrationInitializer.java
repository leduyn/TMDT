package com.anhtin.tmdt.backend.modules.inventory.service;

import com.anhtin.tmdt.backend.modules.inventory.entity.*;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryDocumentRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryTransactionRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Seeds default warehouse (KHO-TONG) and backfills existing products' stockQuantity
 * into warehouse_stocks + opening ledger transactions once on first boot.
 */
@Component
@SuppressWarnings("null")
public class InventoryMigrationInitializer implements ApplicationRunner {

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private WarehouseService warehouseService;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Autowired
    private InventoryDocumentRepository documentRepository;

    @Autowired
    private InventoryTransactionRepository transactionRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (warehouseRepository.count() > 0) {
            return;
        }

        Warehouse defaultWh = warehouseService.ensureDefaultWarehouse();
        List<Product> products = productRepository.findAll();
        if (products.isEmpty()) {
            return;
        }

        List<Long> productIds = products.stream().map(Product::getId).toList();
        Map<Long, Integer> legacyReserved = new HashMap<>();
        for (Object[] row : orderRepository.sumReservedByProductIdsAndStatus(productIds, null, true)) {
            Long pid = ((Number) row[0]).longValue();
            int qty = ((Number) row[2]).intValue();
            legacyReserved.merge(pid, qty, Integer::sum);
        }

        // Stamp backfill right before the current month starts so legacy stock shows in "Tồn đầu kỳ"
        LocalDateTime openingTimestamp = LocalDate.now().withDayOfMonth(1).atStartOfDay().minusSeconds(1);

        InventoryDocument initDoc = new InventoryDocument();
        initDoc.setCode("PNK-INIT-0001");
        initDoc.setDocType(InventoryDocType.IMPORT);
        initDoc.setReasonType(InventoryReasonType.OPENING_BALANCE);
        initDoc.setWarehouse(defaultWh);
        initDoc.setStatus(InventoryDocStatus.COMPLETED);
        initDoc.setDocDate(openingTimestamp);
        initDoc.setConfirmedAt(openingTimestamp);
        initDoc.setCreatedByName("Hệ thống (Khởi tạo)");
        initDoc.setConfirmedByName("Hệ thống (Khởi tạo)");
        initDoc.setNote("Chuyển đổi tồn kho ban đầu từ danh mục sản phẩm sang Kho Tổng");

        for (Product product : products) {
            int legacyAvailable = product.getStockQuantity() != null ? Math.max(0, product.getStockQuantity()) : 0;
            int reserved = legacyReserved.getOrDefault(product.getId(), 0);
            int actualOnHand = legacyAvailable + reserved;

            if (actualOnHand <= 0) {
                continue;
            }

            WarehouseStock ws = new WarehouseStock();
            ws.setWarehouse(defaultWh);
            ws.setProduct(product);
            ws.setOnHandQuantity(actualOnHand);
            ws.setMinStockThreshold(0);
            warehouseStockRepository.save(ws);

            InventoryDocumentItem item = new InventoryDocumentItem();
            item.setDocument(initDoc);
            item.setProduct(product);
            item.setQuantity(actualOnHand);
            item.setBeforeQuantity(0);
            item.setAfterQuantity(actualOnHand);
            initDoc.getItems().add(item);
        }

        if (!initDoc.getItems().isEmpty()) {
            InventoryDocument savedDoc = documentRepository.save(initDoc);
            for (InventoryDocumentItem item : savedDoc.getItems()) {
                InventoryTransaction tx = new InventoryTransaction();
                tx.setWarehouse(defaultWh);
                tx.setProduct(item.getProduct());
                tx.setDocument(savedDoc);
                tx.setDocumentCode(savedDoc.getCode());
                tx.setTxType("OPENING_BALANCE");
                tx.setQuantityChange(item.getQuantity());
                tx.setBalanceAfter(item.getAfterQuantity());
                tx.setActorName("Hệ thống");
                tx.setNote("Tồn đầu kỳ chuyển đổi hệ thống kho");
                tx.setCreatedAt(openingTimestamp);
                transactionRepository.save(tx);
            }
        }
    }
}

