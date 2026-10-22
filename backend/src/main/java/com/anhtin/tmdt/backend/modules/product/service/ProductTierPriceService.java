package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.product.dto.ProductTierPriceDTO;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.entity.ProductTierPrice;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductTierPriceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ProductTierPriceService {

    @Autowired
    private ProductTierPriceRepository tierPriceRepository;

    @Autowired
    private ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<ProductTierPriceDTO> getTierPrices(Long productId) {
        return tierPriceRepository.findByProductIdOrderByQuantityAsc(productId).stream()
                .map(t -> new ProductTierPriceDTO(t.getId(), t.getQuantity(), t.getPrice()))
                .collect(Collectors.toList());
    }

    @Transactional
    public List<ProductTierPriceDTO> saveTierPrices(Long productId, List<ProductTierPriceDTO> tierPrices) {
        productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        // Xóa cũ
        tierPriceRepository.deleteByProductId(productId);

        // Lưu mới
        List<ProductTierPrice> entities = tierPrices.stream()
                .map(dto -> {
                    ProductTierPrice tier = new ProductTierPrice();
                    tier.setProductId(productId);
                    tier.setQuantity(dto.getQuantity());
                    tier.setPrice(dto.getPrice());
                    return tier;
                })
                .collect(Collectors.toList());

        List<ProductTierPrice> saved = tierPriceRepository.saveAll(entities);
        return saved.stream()
                .map(t -> new ProductTierPriceDTO(t.getId(), t.getQuantity(), t.getPrice()))
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteTierPrice(Long id) {
        tierPriceRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Double getDefaultPrice(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        List<ProductTierPrice> tiers = tierPriceRepository.findByProductIdOrderByQuantityAsc(productId);
        if (tiers.isEmpty()) return product.getBasePrice();
        return tiers.get(0).getPrice();
    }
}
