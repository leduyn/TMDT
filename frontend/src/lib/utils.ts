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

