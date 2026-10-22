export const getBackendUrl = () => {
  return '';
};

export const resolveImageUrl = (url?: string) => {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) return `${getBackendUrl()}${url}`;
  if (url.startsWith('uploads/')) return `${getBackendUrl()}/${url}`;
  return url;
};

export const formatNumber = (n: number | string | null | undefined, decimals = 0): string => {
  if (n === null || n === undefined) return '';
  const num = typeof n === 'string' ? parseFloat(n) : n;
  if (isNaN(num)) return String(n);
  return num.toLocaleString('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const formatPrice = (price: number | null | undefined): string => {
  if (price === null || price === undefined) return '';
  return `${Math.round(price).toLocaleString('vi-VN')} đ`;
};

import type { ProductDTO, ProductTierPriceDTO } from './api';

export function getTierForQuantity(
  tierPrices: ProductTierPriceDTO[] | undefined,
  quantity: number
): ProductTierPriceDTO | undefined {
  if (!tierPrices || tierPrices.length === 0) return undefined;
  return tierPrices.find(t => t.quantity === quantity);
}

export function calculateProductPrice(
  product: ProductDTO,
  quantity: number
): { totalPrice: number; unitPrice: number; tier?: ProductTierPriceDTO; savings: number } {
  const baseUnitPrice = product.appliedPrice ?? product.price ?? product.basePrice ?? 0;
  if (baseUnitPrice <= 0 && (!product.tierPrices || product.tierPrices.length === 0)) {
    return { totalPrice: 0, unitPrice: 0, savings: 0 };
  }

  const exactTier = product.tierPrices?.find(t => t.quantity === quantity);
  if (exactTier) {
    const regularTotal = baseUnitPrice * quantity;
    const savings = Math.max(0, regularTotal - exactTier.price);
    return {
      totalPrice: exactTier.price,
      unitPrice: Math.round(exactTier.price / exactTier.quantity),
      tier: exactTier,
      savings,
    };
  }

  const total = baseUnitPrice * quantity;
  return {
    totalPrice: total,
    unitPrice: baseUnitPrice,
    savings: 0,
  };
}

