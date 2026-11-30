import { fetchJSON } from './client';
import type { FavoriteToggleResponse, ProductDTO } from '../types';

export const favoriteApi = {
  getFavorites: (agencyId?: number, customerId?: number) => {
    const query: string[] = [];
    if (agencyId) query.push(`agencyId=${agencyId}`);
    if (customerId) query.push(`customerId=${customerId}`);
    const suffix = query.length > 0 ? `?${query.join('&')}` : '';
    return fetchJSON<ProductDTO[]>(`/api/favorites${suffix}`);
  },

  getFavoriteIds: () => fetchJSON<number[]>('/api/favorites/ids'),

  toggle: (productId: number) =>
    fetchJSON<FavoriteToggleResponse>(`/api/favorites/${productId}/toggle`, {
      method: 'POST',
    }),

  remove: (productId: number) =>
    fetchJSON<void>(`/api/favorites/${productId}`, {
      method: 'DELETE',
    }),
};
