import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { GamificationProfileDTO } from '../../../types/loyalty';

interface MemberTierCardProps {
  profile: GamificationProfileDTO;
}

const TIER_CONFIG: Record<
  number,
  {
    gradient: [string, string, ...string[]];
    iconName: keyof typeof Ionicons.glyphMap;
    iconColor: string;
    tierTagBg: string;
    badgeEmoji: string;
  }
> = {
  1: {
    gradient: ['#5C3D28', '#2C1D11'],
    iconName: 'medal-outline',
    iconColor: '#CD7F32',
    tierTagBg: 'rgba(205, 127, 50, 0.25)',
    badgeEmoji: '🥉',
  },
  2: {
    gradient: ['#475569', '#1E293B'],
    iconName: 'shield-checkmark-outline',
    iconColor: '#E2E8F0',
    tierTagBg: 'rgba(226, 232, 240, 0.25)',
    badgeEmoji: '🥈',
  },
  3: {
    gradient: ['#D97706', '#78350F'],
    iconName: 'ribbon-outline',
    iconColor: '#FDE047',
    tierTagBg: 'rgba(253, 224, 71, 0.25)',
    badgeEmoji: '🥇',
  },
  4: {
    gradient: ['#2563EB', '#1E1B4B'],
    iconName: 'diamond-outline',
    iconColor: '#93C5FD',
    tierTagBg: 'rgba(147, 197, 253, 0.25)',
    badgeEmoji: '💎',
  },
};

export const MemberTierCard: React.FC<MemberTierCardProps> = ({ profile }) => {
  const config = TIER_CONFIG[profile.levelNumber] || TIER_CONFIG[1];

  const formatCurrency = (val: number) => {
    return (val || 0).toLocaleString('vi-VN') + ' đ';
  };

  const formatPoints = (val: number) => {
    return (val || 0).toLocaleString('vi-VN');
  };

  return (
    <View style={styles.cardContainer}>
      <LinearGradient
        colors={config.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientCard}
      >
        {/* Decorative background circle */}
        <View style={styles.decorativeCircle} />

        {/* Top row: Agency Name & Tier Badge */}
        <View style={styles.topRow}>
          <View style={styles.agencyInfo}>
            <Text style={styles.subTitle}>HỆ THỐNG TÍCH ĐIỂM & THI ĐUA</Text>
            <Text style={styles.agencyName} numberOfLines={1}>
              {profile.customerName || 'Đại lý'}
            </Text>
          </View>
          <View style={styles.tierTagsCol}>
            <View style={[styles.tierTag, { backgroundColor: config.tierTagBg }]}>
              <Text style={styles.tierEmoji}>{config.badgeEmoji}</Text>
              <Text style={styles.tierName}>{profile.levelName || 'Hội viên'}</Text>
            </View>
            <View style={styles.rankPill}>
              <Ionicons name="trophy" size={11} color="#FDE047" />
              <Text style={styles.rankPillText}>Hạng #{profile.ranking || 1}</Text>
            </View>
          </View>
        </View>

        {/* Middle row: Points Hero */}
        <View style={styles.pointsHero}>
          <Text style={styles.pointsLabel}>ĐIỂM KHẢ DỤNG</Text>
          <View style={styles.pointsRow}>
            <Text style={styles.pointsValue}>{formatPoints(profile.pointsBalance)}</Text>
            <Text style={styles.pointsUnit}>PTS</Text>
          </View>
        </View>

        {/* Bottom stats row: Ranking, Orders & Revenue */}
        <View style={styles.bottomStatsRow}>
          <View style={styles.statBox}>
            <View style={styles.statIconWrapper}>
              <Ionicons name="podium-outline" size={16} color="#FDE047" />
            </View>
            <View>
              <Text style={styles.statLabel}>Xếp hạng</Text>
              <Text style={[styles.statValue, { color: '#FDE047' }]}>
                #{profile.ranking || 1}
              </Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <View style={styles.statIconWrapper}>
              <Ionicons name="cube-outline" size={16} color="#93C5FD" />
            </View>
            <View>
              <Text style={styles.statLabel}>Đơn hàng</Text>
              <Text style={styles.statValue}>{profile.totalOrders || 0}</Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <View style={styles.statIconWrapper}>
              <Ionicons name="cash-outline" size={16} color="#86EFAC" />
            </View>
            <View>
              <Text style={styles.statLabel}>Doanh số</Text>
              <Text style={styles.statValue}>{formatCurrency(profile.totalRevenue)}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    borderRadius: BorderRadius.xl,
    ...Shadow.lg,
  },
  gradientCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  decorativeCircle: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  agencyInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  subTitle: {
    fontSize: FontSize.xs,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: FontWeight.semibold,
    letterSpacing: 0.8,
  },
  agencyName: {
    fontSize: FontSize.xl,
    color: '#FFFFFF',
    fontWeight: FontWeight.bold,
    marginTop: 2,
  },
  tierTagsCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  tierTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  tierEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  tierName: {
    color: '#FFFFFF',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.4)',
  },
  rankPillText: {
    color: '#FDE047',
    fontSize: 10,
    fontWeight: FontWeight.bold,
    marginLeft: 3,
  },
  pointsHero: {
    marginVertical: Spacing.lg,
  },
  pointsLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: FontWeight.semibold,
    letterSpacing: 0.5,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  pointsValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  pointsUnit: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: 'rgba(255, 255, 255, 0.8)',
    marginLeft: 6,
  },
  bottomStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  statBox: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statIconWrapper: {
    marginRight: 6,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.65)',
  },
  statValue: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: '#FFFFFF',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginHorizontal: Spacing.xs,
  },
});
