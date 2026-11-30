import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { PointTransactionDTO } from '../../../types/loyalty';

interface PointsHistoryProps {
  history: PointTransactionDTO[];
  loading: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export const PointsHistory: React.FC<PointsHistoryProps> = ({
  history,
  loading,
  onRefresh,
  refreshing = false,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'EARN' | 'REDEEM'>('ALL');

  const filteredHistory = history.filter((item) => {
    if (filter === 'ALL') return true;
    return item.transactionType === filter;
  });

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, '0');
      const mins = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${month}/${year} ${hours}:${mins}`;
    } catch {
      return dateStr;
    }
  };

  const renderItem = ({ item }: { item: PointTransactionDTO }) => {
    const isEarn = item.transactionType === 'EARN';
    const isRedeem = item.transactionType === 'REDEEM';

    return (
      <View style={styles.historyCard}>
        <View
          style={[
            styles.iconWrapper,
            {
              backgroundColor: isEarn
                ? '#ECFDF5'
                : isRedeem
                ? '#FFF1F2'
                : '#EFF6FF',
            },
          ]}
        >
          <Ionicons
            name={
              isEarn
                ? 'arrow-up-circle'
                : isRedeem
                ? 'arrow-down-circle'
                : 'refresh-circle'
            }
            size={24}
            color={isEarn ? Colors.success : isRedeem ? Colors.error : Colors.info}
          />
        </View>

        <View style={styles.infoWrapper}>
          <Text style={styles.descText} numberOfLines={2}>
            {item.description || (isEarn ? 'Tích điểm đơn hàng' : 'Đổi điểm thưởng')}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={12} color={Colors.textTertiary} />
            <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
            {item.referenceId && (
              <Text style={styles.refText}>#{item.referenceId}</Text>
            )}
          </View>
        </View>

        <View style={styles.pointsWrapper}>
          <Text
            style={[
              styles.pointsText,
              { color: isEarn ? Colors.success : Colors.error },
            ]}
          >
            {isEarn ? '+' : '-'}{Math.abs(item.points).toLocaleString('vi-VN')}
          </Text>
          <Text style={styles.pointsUnit}>PTS</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* FILTER CHIPS */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'ALL' && styles.filterChipActive]}
          onPress={() => setFilter('ALL')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.filterChipText,
              filter === 'ALL' && styles.filterChipTextActive,
            ]}
          >
            Tất cả ({history.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'EARN' && styles.filterChipActive]}
          onPress={() => setFilter('EARN')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.filterChipText,
              filter === 'EARN' && styles.filterChipTextActive,
            ]}
          >
            Cộng điểm (+)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, filter === 'REDEEM' && styles.filterChipActive]}
          onPress={() => setFilter('REDEEM')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.filterChipText,
              filter === 'REDEEM' && styles.filterChipTextActive,
            ]}
          >
            Đã đổi (-)
          </Text>
        </TouchableOpacity>
      </View>

      {/* LIST OR EMPTY STATE */}
      {loading && !refreshing ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải lịch sử điểm...</Text>
        </View>
      ) : filteredHistory.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="receipt-outline" size={44} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Chưa có lịch sử giao dịch điểm</Text>
          <Text style={styles.emptySub}>
            Các giao dịch cộng điểm khi hoàn tất đơn hàng hoặc trừ điểm đổi quà sẽ xuất hiện tại đây.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredHistory}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          scrollEnabled={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: '#F1F5F9',
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  filterChipTextActive: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  listContent: {
    paddingBottom: Spacing.lg,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  infoWrapper: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  descText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  dateText: {
    fontSize: 10,
    color: Colors.textTertiary,
    marginLeft: 3,
  },
  refText: {
    fontSize: 10,
    color: Colors.info,
    fontWeight: FontWeight.semibold,
    marginLeft: 6,
  },
  pointsWrapper: {
    alignItems: 'flex-end',
  },
  pointsText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  pointsUnit: {
    fontSize: 10,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  centerBox: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  emptyBox: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
