import { fetchJSON } from './client';
import type { PageDTO, ProductReviewSummaryDTO, ReviewDTO } from '../types';

export interface ReviewSubmitPayload {
  rating: number;
  comment: string;
  mediaUrls?: string[];
  orderId?: number;
}

export const reviewApi = {
  getProductReviews: (
    productId: number,
    params?: {
      rating?: number;
      verifiedOnly?: boolean;
      hasMedia?: boolean;
      sortBy?: 'newest' | 'highest' | 'lowest';
      page?: number;
      size?: number;
    }
  ) => {
    const query: string[] = [];
    if (params?.rating) query.push(`rating=${params.rating}`);
    if (params?.verifiedOnly) query.push('verifiedOnly=true');
    if (params?.hasMedia) query.push('hasMedia=true');
    if (params?.sortBy) query.push(`sortBy=${params.sortBy}`);
    query.push(`page=${params?.page ?? 0}`);
    query.push(`size=${params?.size ?? 10}`);
    return fetchJSON<PageDTO<ReviewDTO>>(`/api/reviews/products/${productId}?${query.join('&')}`);
  },

  getProductSummary: (productId: number) =>
    fetchJSON<ProductReviewSummaryDTO>(`/api/reviews/products/${productId}/summary`),

  createProductReview: (productId: number, payload: ReviewSubmitPayload) =>
    fetchJSON<ReviewDTO>(`/api/reviews/products/${productId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProductReview: (reviewId: number, payload: ReviewSubmitPayload) =>
    fetchJSON<ReviewDTO>(`/api/reviews/${reviewId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteProductReview: (reviewId: number) =>
    fetchJSON<void>(`/api/reviews/${reviewId}`, {
      method: 'DELETE',
    }),
};
