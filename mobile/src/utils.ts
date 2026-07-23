import { API_BASE } from './api/client';

export const resolveImageUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${API_BASE}${path}`;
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
