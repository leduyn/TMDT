CREATE TABLE IF NOT EXISTS product_tier_prices (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL CHECK (quantity IN (1, 3, 5, 10, 20, 100)),
    price DECIMAL(15,2) NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE(product_id, quantity)
);

CREATE INDEX IF NOT EXISTS idx_tier_product_id ON product_tier_prices(product_id);
CREATE INDEX IF NOT EXISTS idx_tier_quantity ON product_tier_prices(quantity);
