import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../theme';
import type { PromotionDTO } from '../types';

interface PromotionStripProps {
  promotions: PromotionDTO[];
  loading?: boolean;
  onViewAll?: () => void;
}

const isActive = (p: PromotionDTO) => {
  const now = new Date();
  return new Date(p.startDate) <= now && new Date(p.endDate) >= now;
};

const discountLabel = (p: PromotionDTO) => {
  if (p.discountType === 'PERCENTAGE') return `-${p.discountValue}%`;
  return `-${(p.discountValue ?? 0).toLocaleString('vi-VN')}đ`;
};

export function PromotionStrip({ promotions, loading, onViewAll }: PromotionStripProps) {
  const active = promotions.filter(isActive);

  if (loading) return null;
  if (active.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="pricetags-outline" size={18} color={Colors.error} />
          <Text style={styles.title}>CTKM cho người mua</Text>
        </View>
        {onViewAll && (
          <TouchableOpacity style={styles.viewAll} onPress={onViewAll}>
            <Text style={styles.viewAllText}>Xem tất cả</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {active.slice(0, 5).map((p) => (
          <View key={p.id} style={styles.card}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{discountLabel(p)}</Text>
            </View>
            <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
            {p.code ? <Text style={styles.code}>Mã: {p.code}</Text> : null}
            <Text style={styles.date}>
              HSD: {new Date(p.endDate).toLocaleDateString('vi-VN')}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  viewAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  list: {
    gap: Spacing.md,
  },
  card: {
    width: 220,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Shadow.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.error,
    borderRadius: BorderRadius.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    marginBottom: Spacing.sm,
  },
  badgeText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  name: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    height: 38,
  },
  code: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    marginTop: Spacing.sm,
  },
  date: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
});
