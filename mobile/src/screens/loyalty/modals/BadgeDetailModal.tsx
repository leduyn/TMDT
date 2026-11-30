import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { BadgeDTO } from '../../../types/loyalty';

interface BadgeDetailModalProps {
  visible: boolean;
  badge: BadgeDTO | null;
  onClose: () => void;
}

export const BadgeDetailModal: React.FC<BadgeDetailModalProps> = ({
  visible,
  badge,
  onClose,
}) => {
  if (!badge) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>

          <View
            style={[
              styles.iconCircle,
              { backgroundColor: badge.earned ? '#FEF3C7' : '#F1F5F9' },
            ]}
          >
            <Text style={styles.iconEmoji}>{badge.icon || '🏅'}</Text>
          </View>

          <Text style={styles.badgeName}>{badge.name}</Text>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: badge.earned ? '#ECFDF5' : '#F1F5F9' },
            ]}
          >
            <Ionicons
              name={badge.earned ? 'checkmark-circle' : 'lock-closed'}
              size={14}
              color={badge.earned ? Colors.success : Colors.textTertiary}
            />
            <Text
              style={[
                styles.statusText,
                { color: badge.earned ? Colors.success : Colors.textTertiary },
              ]}
            >
              {badge.earned ? 'Đã đạt được' : 'Chưa mở khóa'}
            </Text>
          </View>

          <Text style={styles.description}>{badge.description}</Text>

          {badge.earnedAt && (
            <View style={styles.earnedAtBox}>
              <Ionicons name="calendar-outline" size={14} color={Colors.textTertiary} />
              <Text style={styles.earnedAtText}>
                Đạt được ngày: {new Date(badge.earnedAt).toLocaleDateString('vi-VN')}
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.okBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.okBtnText}>Đóng</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    position: 'relative',
    ...Shadow.lg,
  },
  closeBtn: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    padding: 6,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  iconEmoji: {
    fontSize: 36,
  },
  badgeName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.md,
  },
  statusText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    marginLeft: 4,
  },
  description: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  earnedAtBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  earnedAtText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginLeft: 4,
  },
  okBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  okBtnText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
});
