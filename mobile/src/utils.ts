import { getApiBase } from './api/client';

export const resolveImageUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${getApiBase()}${path}`;
};

export const formatPrice = (price: number | null | undefined): string => {
  if (price === null || price === undefined || price === -1) return 'Liên hệ';
  return price.toLocaleString('vi-VN') + 'đ';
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

import type { ProductDTO, ProductTierPriceDTO } from './types';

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
  const isContact = baseUnitPrice === null || baseUnitPrice === undefined || baseUnitPrice === -1;

  if (isContact) {
    return { totalPrice: -1, unitPrice: -1, savings: 0 };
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
