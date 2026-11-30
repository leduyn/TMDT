import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Image,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { reviewApi } from '../api/review';
import { ReviewFormModal } from './ReviewFormModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing } from '../theme';
import { resolveImageUrl } from '../utils';
import type { ProductReviewSummaryDTO, ReviewDTO } from '../types';

type FilterChip = 'ALL' | 'HAS_MEDIA' | 'VERIFIED' | '5' | '4' | '3' | '2' | '1';

interface ProductReviewSectionProps {
  productId: number;
  productName?: string;
  productImageUrl?: string;
  autoOpenWriteModal?: boolean;
  initialOrderId?: number;
  onSummaryLoaded?: (summary: ProductReviewSummaryDTO) => void;
}

export function ProductReviewSection({
  productId,
  productName,
  productImageUrl,
  autoOpenWriteModal = false,
  initialOrderId,
  onSummaryLoaded,
}: ProductReviewSectionProps) {
  const [summary, setSummary] = useState<ProductReviewSummaryDTO | null>(null);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterChip>('ALL');

  const [formVisible, setFormVisible] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewDTO | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const s = await reviewApi.getProductSummary(productId);
      setSummary(s);
      onSummaryLoaded?.(s);
      if (autoOpenWriteModal && s.canReview) {
        setEditingReview(s.myReview || null);
        setFormVisible(true);
      }
    } catch {
      // Ignore transient failure
    }
  }, [productId, autoOpenWriteModal, onSummaryLoaded]);

  const buildFilterParams = (filter: FilterChip, targetPage: number) => {
    const params: {
      rating?: number;
      verifiedOnly?: boolean;
      hasMedia?: boolean;
      sortBy: 'newest';
      page: number;
      size: number;
    } = {
      sortBy: 'newest',
      page: targetPage,
      size: 6,
    };
    if (filter === 'HAS_MEDIA') params.hasMedia = true;
    else if (filter === 'VERIFIED') params.verifiedOnly = true;
    else if (['1', '2', '3', '4', '5'].includes(filter)) params.rating = Number(filter);
    return params;
  };

  const loadReviews = useCallback(async (filter: FilterChip, targetPage: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await reviewApi.getProductReviews(productId, buildFilterParams(filter, targetPage));
      const content = res?.content || [];
      setReviews(prev => (append ? [...prev, ...content] : content));
      setPage(targetPage);
      setHasMore(res ? (res.number + 1) < res.totalPages : false);
    } catch {
      if (!append) setReviews([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [productId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadReviews(activeFilter, 0, false);
  }, [activeFilter, loadReviews]);

  const handleSubmitted = () => {
    loadSummary();
    loadReviews(activeFilter, 0, false);
  };

  const handleDeleteReview = (review: ReviewDTO) => {
    Alert.alert('Xóa đánh giá', 'Bạn có chắc muốn xóa đánh giá này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await reviewApi.deleteProductReview(review.id);
            handleSubmitted();
          } catch (err: any) {
            Alert.alert('Lỗi', err?.message || 'Không thể xóa đánh giá');
          }
        },
      },
    ]);
  };

  const renderStarsRow = (rating: number, size = 13) => (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Ionicons
          key={s}
          name={s <= rating ? 'star' : s - 0.5 <= rating ? 'star-half' : 'star-outline'}
          size={size}
          color="#F59E0B"
        />
      ))}
    </View>
  );

  const avg = summary?.averageRating ?? 0;
  const total = summary?.totalReviews ?? 0;

  const chips: { key: FilterChip; label: string }[] = [
    { key: 'ALL', label: `Tất cả (${total})` },
    { key: 'HAS_MEDIA', label: `Có ảnh (${summary?.withMediaCount ?? 0})` },
    { key: 'VERIFIED', label: `Đã mua (${summary?.verifiedCount ?? 0})` },
    { key: '5', label: '5 ★' },
    { key: '4', label: '4 ★' },
    { key: '3', label: '3 ★' },
    { key: '2', label: '2 ★' },
    { key: '1', label: '1 ★' },
  ];

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Đánh giá khách hàng</Text>
        {summary?.canReview && (
          <TouchableOpacity
            style={styles.writeBtn}
            onPress={() => {
              setEditingReview(summary.myReview || null);
              setFormVisible(true);
            }}
          >
            <Ionicons
              name={summary.myReview ? 'create-outline' : 'star-outline'}
              size={15}
              color={Colors.primary}
            />
            <Text style={styles.writeBtnText}>
              {summary.myReview ? 'Sửa đánh giá' : 'Viết đánh giá'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryLeft}>
          <Text style={styles.avgScore}>{avg.toFixed(1)}</Text>
          {renderStarsRow(avg, 14)}
          <Text style={styles.avgLabel}>
            {total > 0 ? `${total} đánh giá` : 'Chưa có đánh giá'}
          </Text>
        </View>
        <View style={styles.summaryRight}>
          {(summary?.breakdown || [5, 4, 3, 2, 1].map(star => ({ star, count: 0, percent: 0 }))).map((row) => (
            <View key={row.star} style={styles.breakdownRow}>
              <Text style={styles.breakdownNum}>{row.star}</Text>
              <Ionicons name="star" size={10} color="#F59E0B" />
              <View style={styles.breakdownTrack}>
                <View style={[styles.breakdownBar, { width: `${row.percent}%` }]} />
              </View>
              <Text style={styles.breakdownPercent}>{row.percent}%</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {chips.map((chip) => {
          const active = activeFilter === chip.key;
          return (
            <TouchableOpacity
              key={chip.key}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setActiveFilter(chip.key)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Reviews List */}
      {loading ? (
        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 20 }} />
      ) : reviews.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="chatbox-ellipses-outline" size={28} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>Chưa có đánh giá nào phù hợp bộ lọc này.</Text>
        </View>
      ) : (
        <View style={styles.reviewsList}>
          {reviews.map((item) => {
            const author = item.customerName || item.agencyName || 'Người mua';
            const initials = author.trim().slice(0, 1).toUpperCase();
            return (
              <View key={item.id} style={styles.reviewCard}>
                <View style={styles.reviewTop}>
                  <View style={styles.authorBlock}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{initials}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.authorNameRow}>
                        <Text style={styles.authorName}>{author}</Text>
                        {item.verifiedPurchase && (
                          <View style={styles.verifiedBadge}>
                            <Ionicons name="checkmark-circle" size={12} color="#059669" />
                            <Text style={styles.verifiedText}>Đã mua hàng</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.ratingDateRow}>
                        {renderStarsRow(item.rating, 12)}
                        {item.createdAt && (
                          <Text style={styles.dateText}>
                            {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {item.mine && (
                    <View style={styles.mineActions}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingReview(item);
                          setFormVisible(true);
                        }}
                        style={styles.iconActionBtn}
                      >
                        <Ionicons name="create-outline" size={17} color={Colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteReview(item)}
                        style={styles.iconActionBtn}
                      >
                        <Ionicons name="trash-outline" size={17} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <Text style={styles.commentText}>{item.comment}</Text>

                {item.mediaUrls && item.mediaUrls.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaRow}>
                    {item.mediaUrls.map((url, idx) => {
                      const fullUrl = resolveImageUrl(url);
                      return (
                        <TouchableOpacity key={`${url}-${idx}`} onPress={() => fullUrl && setPreviewImageUrl(fullUrl)}>
                          <Image source={{ uri: fullUrl }} style={styles.reviewImg} />
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {item.adminReply ? (
                  <View style={styles.replyBox}>
                    <View style={styles.replyHeader}>
                      <Ionicons name="storefront-outline" size={13} color={Colors.primary} />
                      <Text style={styles.replyTitle}>Phản hồi từ Shop</Text>
                    </View>
                    <Text style={styles.replyText}>{item.adminReply}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}

          {hasMore && (
            <TouchableOpacity
              style={styles.loadMoreBtn}
              onPress={() => loadReviews(activeFilter, page + 1, true)}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text style={styles.loadMoreText}>Xem thêm đánh giá</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      <ReviewFormModal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        productId={productId}
        productName={productName}
        productImageUrl={productImageUrl}
        existingReview={editingReview}
        orderId={initialOrderId}
        onSubmitted={handleSubmitted}
      />

      <Modal visible={!!previewImageUrl} transparent animationType="fade" onRequestClose={() => setPreviewImageUrl(null)}>
        <TouchableOpacity style={styles.lightboxOverlay} activeOpacity={1} onPress={() => setPreviewImageUrl(null)}>
          {previewImageUrl && (
            <Image source={{ uri: previewImageUrl }} style={styles.lightboxImage} resizeMode="contain" />
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: Colors.white,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  writeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: '#EFF6FF',
  },
  writeBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryLeft: {
    alignItems: 'center',
    paddingRight: Spacing.md,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    minWidth: 94,
  },
  avgScore: {
    fontSize: 30,
    fontWeight: FontWeight.extrabold,
    color: Colors.textPrimary,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
    marginVertical: 4,
  },
  avgLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  summaryRight: {
    flex: 1,
    gap: 4,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakdownNum: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    width: 10,
  },
  breakdownTrack: {
    flex: 1,
    height: 7,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  breakdownBar: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  breakdownPercent: {
    fontSize: 11,
    color: Colors.textTertiary,
    width: 30,
    textAlign: 'right',
  },
  chipsRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.white,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  reviewsList: {
    gap: Spacing.md,
  },
  reviewCard: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingBottom: Spacing.md,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  authorBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  authorName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: FontWeight.semibold,
    color: '#059669',
  },
  ratingDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  mineActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconActionBtn: {
    padding: 4,
  },
  commentText: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
    marginTop: 4,
  },
  mediaRow: {
    marginTop: Spacing.sm,
  },
  reviewImg: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.sm,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  replyBox: {
    marginTop: Spacing.sm,
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  replyTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  replyText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  loadMoreBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadMoreText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  lightboxImage: {
    width: '100%',
    height: '80%',
  },
});
