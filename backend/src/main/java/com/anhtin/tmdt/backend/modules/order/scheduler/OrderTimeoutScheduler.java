package com.anhtin.tmdt.backend.modules.order.scheduler;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.order.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class OrderTimeoutScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderTimeoutScheduler.class);

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderService orderService;

    /**
     * Quét định kỳ mỗi 1 phút: Hủy các đơn hàng PENDING_CONFIRMATION hoặc PENDING_APPROVAL quá 2 tiếng
     */
    @Scheduled(fixedDelay = 60000)
    public void scanAndCancelExpiredOrders() {
        LocalDateTime now = LocalDateTime.now();
        List<Order> expiredOrders = orderRepository.findExpired2HourOrders(now);

        if (!expiredOrders.isEmpty()) {
            log.info("Phát hiện {} đơn hàng quá 2 tiếng cần tự động hủy", expiredOrders.size());
            for (Order order : expiredOrders) {
                try {
                    orderService.updateOrderStatus(
                            order.getId(),
                            "CANCELLED",
                            null,
                            "Quá 2 tiếng"
                    );
                    log.info("Đã tự động hủy đơn hàng #{} do quá 2 tiếng", order.getId());
                } catch (Exception e) {
                    log.error("Lỗi khi tự động hủy đơn hàng #{}: {}", order.getId(), e.getMessage());
                }
            }
        }
    }
}

