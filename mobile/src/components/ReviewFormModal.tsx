import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { reviewApi } from '../api/review';
import { uploadApi } from '../api/upload';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing } from '../theme';
import { resolveImageUrl } from '../utils';
import type { ReviewDTO } from '../types';

const RATING_LABELS: Record<number, string> = {
  1: 'Rất tệ',
  2: 'Không hài lòng',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Rất hài lòng',
};

interface ReviewFormModalProps {
  visible: boolean;
  onClose: () => void;
  productId: number;
  productName?: string;
  productImageUrl?: string;
  existingReview?: ReviewDTO | null;
  orderId?: number;
  onSubmitted: () => void;
}

export function ReviewFormModal({
  visible,
  onClose,
  productId,
  productName,
  productImageUrl,
  existingReview,
  orderId,
  onSubmitted,
}: ReviewFormModalProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setRating(existingReview?.rating || 5);
      setComment(existingReview?.comment || '');
      setMediaUrls(existingReview?.mediaUrls ? [...existingReview.mediaUrls] : []);
    }
  }, [visible, existingReview]);

  const handlePickImage = async () => {
    if (mediaUrls.length >= 5) {
      Alert.alert('Giới hạn ảnh', 'Bạn chỉ có thể đính kèm tối đa 5 ảnh cho mỗi đánh giá.');
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Quyền truy cập', 'Cần cấp quyền truy cập thư viện ảnh để tải ảnh đánh giá.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      allowsEditing: false,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setUploading(true);
    try {
      const uploaded = await uploadApi.uploadImage(asset.uri, asset.mimeType || 'image/jpeg');
      if (uploaded?.url) {
        setMediaUrls(prev => [...prev, uploaded.url]);
      }
    } catch (err: any) {
      Alert.alert('Lỗi tải ảnh', err?.message || 'Không thể tải ảnh lên. Vui lòng thử lại.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setMediaUrls(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async () => {
    if (!comment.trim()) {
      Alert.alert('Thiếu nhận xét', 'Vui lòng chia sẻ cảm nhận của bạn về sản phẩm.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        rating,
        comment: comment.trim(),
        mediaUrls,
        orderId,
      };
      if (existingReview?.id) {
        await reviewApi.updateProductReview(existingReview.id, payload);
      } else {
        await reviewApi.createProductReview(productId, payload);
      }
      onSubmitted();
      onClose();
      Alert.alert('Cảm ơn bạn', existingReview ? 'Đã cập nhật đánh giá sản phẩm.' : 'Đã gửi đánh giá sản phẩm.');
    } catch (err: any) {
      Alert.alert('Lỗi', err?.message || 'Không thể lưu đánh giá.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {existingReview ? 'Chỉnh sửa đánh giá' : 'Đánh giá sản phẩm'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {Boolean(productName || productImageUrl) && (
              <View style={styles.productStrip}>
                {productImageUrl ? (
                  <Image source={{ uri: resolveImageUrl(productImageUrl) }} style={styles.productThumb} />
                ) : (
                  <View style={[styles.productThumb, styles.thumbPlaceholder]}>
                    <Ionicons name="cube-outline" size={20} color={Colors.textTertiary} />
                  </View>
                )}
                <Text style={styles.productName} numberOfLines={2}>
                  {productName || 'Sản phẩm'}
                </Text>
              </View>
            )}

            <Text style={styles.label}>Mức độ hài lòng</Text>
            <View style={styles.starsPickerRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)} style={styles.starBtn}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={34}
                    color={star <= rating ? '#F59E0B' : '#CBD5E1'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.ratingLabel}>{RATING_LABELS[rating]}</Text>

            <Text style={styles.label}>Nhận xét của bạn *</Text>
            <TextInput
              style={styles.commentInput}
              placeholder="Chia sẻ trải nghiệm sử dụng, chất lượng sản phẩm, đóng gói..."
              placeholderTextColor={Colors.textTertiary}
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={4}
              maxLength={1000}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{comment.length}/1000</Text>

            <View style={styles.mediaHeader}>
              <Text style={styles.label}>Hình ảnh thực tế ({mediaUrls.length}/5)</Text>
              <TouchableOpacity
                style={styles.addPhotoBtn}
                onPress={handlePickImage}
                disabled={uploading || mediaUrls.length >= 5}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <>
                    <Ionicons name="camera-outline" size={16} color={Colors.primary} />
                    <Text style={styles.addPhotoText}>Thêm ảnh</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {mediaUrls.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaScroll}>
                {mediaUrls.map((url, idx) => (
                  <View key={`${url}-${idx}`} style={styles.mediaThumbWrap}>
                    <Image source={{ uri: resolveImageUrl(url) }} style={styles.mediaThumb} />
                    <TouchableOpacity
                      style={styles.removeMediaBtn}
                      onPress={() => handleRemoveImage(idx)}
                    >
                      <Ionicons name="close" size={12} color={Colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
              <Text style={styles.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={submitting || uploading}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.submitBtnText}>
                  {existingReview ? 'Lưu thay đổi' : 'Gửi đánh giá'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 30 : Spacing.lg,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  productStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  productThumb: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.white,
  },
  thumbPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  productName: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  starsPickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.sm,
  },
  starBtn: {
    padding: 4,
  },
  ratingLabel: {
    textAlign: 'center',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: '#D97706',
    marginBottom: Spacing.md,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    minHeight: 100,
    backgroundColor: Colors.background,
  },
  charCount: {
    textAlign: 'right',
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: '#EFF6FF',
  },
  addPhotoText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  mediaScroll: {
    marginBottom: Spacing.md,
  },
  mediaThumbWrap: {
    position: 'relative',
    marginRight: Spacing.sm,
  },
  mediaThumb: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  submitBtn: {
    flex: 2,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
});
