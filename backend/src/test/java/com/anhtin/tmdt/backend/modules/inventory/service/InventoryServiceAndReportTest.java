package com.anhtin.tmdt.backend.modules.inventory.service;

import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryDocumentDTO;
import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryReportDTO;
import com.anhtin.tmdt.backend.modules.inventory.entity.*;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryDocumentRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.InventoryTransactionRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.entity.OrderItem;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.product.service.PrincipalIdentityHelper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class InventoryServiceAndReportTest {

    @Mock
    private InventoryDocumentRepository documentRepository;
    @Mock
    private InventoryTransactionRepository transactionRepository;
    @Mock
    private WarehouseRepository warehouseRepository;
    @Mock
    private WarehouseStockRepository warehouseStockRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private PrincipalIdentityHelper principalIdentityHelper;

    @InjectMocks
    private InventoryDocumentService documentService;

    @InjectMocks
    private InventoryReportService reportService;

    @Test
    void confirmImportAndExportUpdatesOnHandAndPreventsNegativeStock() {
        Warehouse wh = new Warehouse();
        wh.setId(1L);
        wh.setCode("KHO-TONG");
        wh.setName("Kho Tổng");
        wh.setDefault(true);

        Product product = new Product();
        product.setId(10L);
        product.setProductCode("SP-10");
        product.setName("Máy khoan");
        product.setStockQuantity(0);

        WarehouseStock stock = new WarehouseStock();
        stock.setId(100L);
        stock.setWarehouse(wh);
        stock.setProduct(product);
        stock.setOnHandQuantity(20);

        // 1. Confirm IMPORT of +15 -> onHand becomes 35, available synced (minus 5 pending) = 30
        InventoryDocument importDoc = new InventoryDocument();
        importDoc.setId(1L);
        importDoc.setCode("PNK-1");
        importDoc.setDocType(InventoryDocType.IMPORT);
        importDoc.setReasonType(InventoryReasonType.PURCHASE);
        importDoc.setWarehouse(wh);
        importDoc.setStatus(InventoryDocStatus.DRAFT);

        InventoryDocumentItem impItem = new InventoryDocumentItem();
        impItem.setDocument(importDoc);
        impItem.setProduct(product);
        impItem.setQuantity(15);
        importDoc.getItems().add(impItem);

        when(documentRepository.findByIdWithDetails(1L)).thenReturn(Optional.of(importDoc));
        when(warehouseStockRepository.findForUpdate(1L, 10L)).thenReturn(Optional.of(stock));
        when(warehouseStockRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(documentRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.sumReservedByProductIdsAndStatus(any(), isNull(), eq(true)))
                .thenReturn(List.<Object[]>of(new Object[]{10L, "PENDING", 5L}));
        when(productRepository.findAllById(any())).thenReturn(List.of(product));
        when(warehouseStockRepository.sumOnHandByProductId(10L)).thenReturn(35);

        InventoryDocumentDTO.DocumentDetail result = documentService.confirmDocument(1L, null);
        assertEquals(InventoryDocStatus.COMPLETED, result.status());
        assertEquals(35, stock.getOnHandQuantity());
        assertEquals(30, product.getStockQuantity()); // 35 actual - 5 pending
        verify(transactionRepository, times(1)).save(any(InventoryTransaction.class));

        // 2. Confirm EXPORT of 40 (> 35 onHand) -> must fail with RuntimeException
        InventoryDocument exportTooMuch = new InventoryDocument();
        exportTooMuch.setId(2L);
        exportTooMuch.setCode("PXK-2");
        exportTooMuch.setDocType(InventoryDocType.EXPORT);
        exportTooMuch.setReasonType(InventoryReasonType.INTERNAL_USE);
        exportTooMuch.setWarehouse(wh);
        exportTooMuch.setStatus(InventoryDocStatus.DRAFT);

        InventoryDocumentItem expItem = new InventoryDocumentItem();
        expItem.setDocument(exportTooMuch);
        expItem.setProduct(product);
        expItem.setQuantity(40);
        exportTooMuch.getItems().add(expItem);

        when(documentRepository.findByIdWithDetails(2L)).thenReturn(Optional.of(exportTooMuch));
        RuntimeException ex = assertThrows(RuntimeException.class, () -> documentService.confirmDocument(2L, null));
        assertTrue(ex.getMessage().contains("không đủ tồn thực tế"));
    }

    @Test
    void stockReportCalculatesAllEightInventoryMetricsCorrectly() {
        Warehouse wh = new Warehouse();
        wh.setId(1L);
        wh.setDefault(true);
        when(warehouseRepository.findById(1L)).thenReturn(Optional.of(wh));

        Category cat = new Category();
        cat.setId(5L);
        cat.setName("Thiết bị điện");

        Product p = new Product();
        p.setId(20L);
        p.setProductCode("TB-20");
        p.setName("Ổ cắm công nghiệp");
        p.setCategory(cat);
        p.setUnit("Cái");

        when(productRepository.findAllWithEagerRelations()).thenReturn(List.of(p));
        // OnHand = 100, minThreshold = 10
        when(warehouseStockRepository.sumOnHandAndThresholdByProductIds(eq(1L), any()))
                .thenReturn(List.<Object[]>of(new Object[]{20L, 100L, 10L}));
        // In period: +60, Out period: -25 -> periodNet = +35; opening = 100 - 35 = 65; periodClosing = 65 + 35 = 100
        when(transactionRepository.sumPeriodInAndOut(any(), any(), eq(1L), any()))
                .thenReturn(List.<Object[]>of(new Object[]{20L, 60L, 25L}));
        // Reserved: SHIPPING = 12 (awaiting delivery), PENDING = 8 + PROCESSING = 5 (pending confirm = 13)
        when(orderRepository.sumReservedByProductIdsAndStatus(any(), eq(1L), eq(true)))
                .thenReturn(List.of(
                        new Object[]{20L, "SHIPPING", 12L},
                        new Object[]{20L, "PENDING", 8L},
                        new Object[]{20L, "PROCESSING", 5L}
                ));

        InventoryReportDTO.StockReportPage report = reportService.getStockReport(
                1L, LocalDate.now().withDayOfMonth(1), LocalDate.now(), null, null, "ALL", 0, 20);

        assertEquals(1, report.content().size());
        InventoryReportDTO.StockRow row = report.content().get(0);
        assertEquals(65L, row.openingQty());
        assertEquals(60L, row.inPeriodQty());
        assertEquals(25L, row.outPeriodQty());
        assertEquals(35L, row.periodNetQty());
        assertEquals(100L, row.periodClosingQty());
        assertEquals(100L, row.actualQty());
        assertEquals(12L, row.awaitingDeliveryQty());
        assertEquals(13L, row.pendingConfirmQty());
        assertEquals(75L, row.availableQty()); // 100 - 12 - 13
        assertFalse(row.lowStock());
    }

    @Test
    void autoImportReturnOnlyTriggersIfOrderWasPhysicallyExported() {
        Warehouse wh = new Warehouse();
        wh.setId(1L);

        Product p = new Product();
        p.setId(30L);

        Order unexportedOrder = new Order();
        unexportedOrder.setId(500L);
        OrderItem oi = new OrderItem();
        oi.setProduct(p);
        oi.setQuantity(3);
        unexportedOrder.getItems().add(oi);

        when(documentRepository.findFirstByOrderIdAndDocTypeAndStatus(500L, InventoryDocType.EXPORT, InventoryDocStatus.COMPLETED))
                .thenReturn(Optional.empty());

        documentService.autoImportReturnForOrder(unexportedOrder, "Admin", 1L);
        verify(documentRepository, never()).save(any());
    }
}

