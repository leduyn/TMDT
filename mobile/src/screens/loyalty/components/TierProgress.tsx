import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { GamificationProfileDTO } from '../../../types/loyalty';

interface TierProgressProps {
  profile: GamificationProfileDTO;
}

export const TierProgress: React.FC<TierProgressProps> = ({ profile }) => {
  const isMaxTier = !profile.nextLevelName;

  const formatCurrency = (val: number) => {
    return (val || 0).toLocaleString('vi-VN') + ' đ';
  };

  const formatNumber = (val: number) => {
    return (val || 0).toLocaleString('vi-VN');
  };

  const renderProgressBar = (
    label: string,
    current: number,
    target: number,
    isCurrency: boolean = false
  ) => {
    const safeTarget = target > 0 ? target : 1;
    const progress = Math.min(Math.max(current / safeTarget, 0), 1);
    const percent = Math.round(progress * 100);

    return (
      <View style={styles.metricItem}>
        <View style={styles.metricHeader}>
          <Text style={styles.metricLabel}>{label}</Text>
          <Text style={styles.metricRatio}>
            {isCurrency ? formatCurrency(current) : formatNumber(current)}
            {' / '}
            <Text style={styles.metricTarget}>
              {isCurrency ? formatCurrency(target) : formatNumber(target)}
            </Text>
            {'  '}
            <Text style={[styles.metricPercent, percent >= 100 && styles.metricPercentDone]}>
              ({percent}%)
            </Text>
          </Text>
        </View>

        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${percent}%`,
                backgroundColor: percent >= 100 ? Colors.success : Colors.primaryLight,
              },
            ]}
          />
        </View>
      </View>
    );
  };

  if (isMaxTier) {
    return (
      <View style={styles.container}>
        <View style={styles.maxTierBox}>
          <Ionicons name="sparkles" size={24} color="#F59E0B" />
          <Text style={styles.maxTierTitle}>CẤP BẬC TỐI ĐA</Text>
          <Text style={styles.maxTierDesc}>
            Xin chúc mừng! Bạn đã đạt danh hiệu cao quý nhất ({profile.levelName}). Hãy tiếp tục duy trì hoạt động mua hàng để giữ vững vị thế dẫn đầu!
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="rocket-outline" size={18} color={Colors.accent} />
          <Text style={styles.headerTitle}>TIẾN TRÌNH LÊN CẤP</Text>
        </View>
        <View style={styles.nextLevelBadge}>
          <Text style={styles.nextLevelText}>{profile.nextLevelName}</Text>
        </View>
      </View>

      <Text style={styles.subHint}>
        Hoàn thành các chỉ tiêu dưới đây để thăng hạng và mở khóa thêm nhiều ưu đãi độc quyền:
      </Text>

      {/* 3 Metrics */}
      {renderProgressBar('Điểm tích lũy', profile.totalEarned, profile.nextLevelMinPoints)}
      {renderProgressBar('Đơn hàng hoàn tất', profile.totalOrders, profile.nextLevelMinOrders)}
      {renderProgressBar('Doanh thu tích lũy', profile.totalRevenue, profile.nextLevelMinRevenue, true)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  nextLevelBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  nextLevelText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: '#B45309',
  },
  subHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginBottom: Spacing.md,
    marginTop: 2,
  },
  metricItem: {
    marginBottom: Spacing.md,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  metricLabel: {
    fontSize: FontSize.xs,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
  },
  metricRatio: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  metricTarget: {
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  metricPercent: {
    fontWeight: FontWeight.bold,
    color: Colors.info,
  },
  metricPercentDone: {
    color: Colors.success,
  },
  track: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
  maxTierBox: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  maxTierTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: '#B45309',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  maxTierDesc: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
