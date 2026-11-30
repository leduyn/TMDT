import React from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { LeaderboardEntryDTO } from '../../../types/loyalty';

interface LeaderboardProps {
  entries: LeaderboardEntryDTO[];
  loading: boolean;
  myAgencyId?: number;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  entries,
  loading,
  myAgencyId,
}) => {
  // Chuẩn hóa danh sách xếp hạng để luôn có ranking (1, 2, 3...), agencyName và badgesCount
  const normalizedEntries = (entries || []).map((e, index) => ({
    ...e,
    ranking: e.ranking ?? index + 1,
    agencyName: e.agencyName || e.customerName || `Đại lý #${e.customerId}`,
    badgesCount: e.badgesCount ?? (e.badges ? e.badges.length : 0),
  }));

  const top1 = normalizedEntries.find((e) => e.ranking === 1);
  const top2 = normalizedEntries.find((e) => e.ranking === 2);
  const top3 = normalizedEntries.find((e) => e.ranking === 3);
  const remaining = normalizedEntries.filter((e) => e.ranking > 3);

  const myEntry = normalizedEntries.find(
    (e) => myAgencyId && Number(e.customerId) === Number(myAgencyId)
  ) || (normalizedEntries.length > 0 ? normalizedEntries[0] : undefined);

  const formatPoints = (val: number) => {
    return (val || 0).toLocaleString('vi-VN');
  };

  const renderPodiumItem = (
    entry: typeof normalizedEntries[0] | undefined,
    rank: number,
    color: string,
    podiumHeight: number
  ) => {
    if (!entry) {
      return (
        <View style={styles.podiumCol}>
          <View style={[styles.podiumBlock, { height: podiumHeight, backgroundColor: '#F1F5F9' }]}>
            <Text style={styles.podiumRankText}>{rank}</Text>
          </View>
        </View>
      );
    }

    const isMe = myAgencyId ? Number(entry.customerId) === Number(myAgencyId) : rank === 1;

    return (
      <View style={styles.podiumCol}>
        {/* Crown/Medal icon on top */}
        <View style={styles.podiumAvatarBox}>
          <Text style={styles.podiumEmoji}>
            {rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉'}
          </Text>
          <View
            style={[
              styles.podiumRankBadge,
              { backgroundColor: color },
            ]}
          >
            <Text style={styles.podiumRankBadgeText}>{rank}</Text>
          </View>
        </View>

        <Text
          style={[styles.podiumName, isMe && styles.podiumNameHighlight]}
          numberOfLines={1}
        >
          {isMe ? 'Bạn' : entry.agencyName}
        </Text>

        <Text style={styles.podiumPoints}>
          {formatPoints(entry.totalEarned)} <Text style={styles.ptsUnit}>PTS</Text>
        </Text>

        {/* Podium Base */}
        <View
          style={[
            styles.podiumBlock,
            { height: podiumHeight, backgroundColor: color },
          ]}
        >
          <Text style={styles.podiumRankLarge}>{rank}</Text>
        </View>
      </View>
    );
  };

  const renderRemainingItem = ({ item }: { item: typeof normalizedEntries[0] }) => {
    const isMe = myAgencyId ? Number(item.customerId) === Number(myAgencyId) : false;

    return (
      <View
        style={[
          styles.rankRow,
          isMe && styles.rankRowHighlight,
        ]}
      >
        <View style={styles.rankNumCol}>
          <Text style={[styles.rankNumText, isMe && styles.rankNumTextHighlight]}>
            {item.ranking}
          </Text>
        </View>

        <View style={styles.agencyCol}>
          <View style={styles.nameWithBadge}>
            <Text
              style={[styles.agencyNameText, isMe && styles.agencyNameHighlight]}
              numberOfLines={1}
            >
              {item.agencyName} {isMe && ' (Bạn)'}
            </Text>
          </View>
          <View style={styles.tierTagMini}>
            <Text style={styles.tierTagMiniText}>{item.levelName}</Text>
            {item.badgesCount > 0 && (
              <Text style={styles.badgeMiniText}>
                • 🏅 {item.badgesCount} huy hiệu
              </Text>
            )}
          </View>
        </View>

        <View style={styles.pointsCol}>
          <Text style={[styles.pointsNumber, isMe && styles.pointsNumberHighlight]}>
            {formatPoints(item.totalEarned)}
          </Text>
          <Text style={styles.ptsUnitSmall}>PTS</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải bảng xếp hạng...</Text>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="trophy-outline" size={44} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Chưa có dữ liệu bảng xếp hạng</Text>
        </View>
      ) : (
        <>
          {/* TOP 3 PODIUM */}
          <View style={styles.podiumCard}>
            <View style={styles.podiumRow}>
              {/* Rank 2 (Left) */}
              {renderPodiumItem(top2, 2, '#94A3B8', 75)}

              {/* Rank 1 (Center - Taller) */}
              {renderPodiumItem(top1, 1, '#F59E0B', 100)}

              {/* Rank 3 (Right) */}
              {renderPodiumItem(top3, 3, '#CD7F32', 60)}
            </View>
          </View>

          {/* LIST RANKS 4+ */}
          {remaining.length > 0 && (
            <View style={styles.listCard}>
              <View style={styles.listHeaderRow}>
                <Text style={styles.colHeaderRank}>#</Text>
                <Text style={styles.colHeaderName}>ĐẠI LÝ</Text>
                <Text style={styles.colHeaderPoints}>ĐIỂM TÍCH LŨY</Text>
              </View>

              <FlatList
                data={remaining}
                keyExtractor={(item) => String(item.customerId)}
                renderItem={renderRemainingItem}
                scrollEnabled={false}
              />
            </View>
          )}

          {/* MY POSITION STICKY CARD */}
          {myEntry && (
            <View style={styles.myRankCard}>
              <View style={styles.myRankNumBox}>
                <Ionicons name="trophy" size={16} color="#F59E0B" />
                <Text style={styles.myRankNumText}>#{myEntry.ranking}</Text>
              </View>
              <View style={styles.myRankInfo}>
                <Text style={styles.myRankTitle}>Vị trí của bạn</Text>
                <Text style={styles.myRankSub}>{myEntry.levelName}</Text>
              </View>
              <View style={styles.myRankPoints}>
                <Text style={styles.myRankPointsValue}>
                  {formatPoints(myEntry.totalEarned)}
                </Text>
                <Text style={styles.ptsUnitSmall}>PTS</Text>
              </View>
            </View>
          )}
        </>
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
  },
  emptyTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
  },
  podiumCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  podiumCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  podiumAvatarBox: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: 4,
  },
  podiumEmoji: {
    fontSize: 28,
  },
  podiumRankBadge: {
    position: 'absolute',
    bottom: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  podiumRankBadgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  podiumName: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 90,
  },
  podiumNameHighlight: {
    color: Colors.primary,
  },
  podiumPoints: {
    fontSize: 11,
    fontWeight: FontWeight.extrabold,
    color: Colors.accent,
    marginTop: 2,
    marginBottom: 8,
  },
  ptsUnit: {
    fontSize: 9,
    fontWeight: FontWeight.normal,
    color: Colors.textTertiary,
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: BorderRadius.md,
    borderTopRightRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  podiumRankLarge: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 28,
    fontWeight: '900',
  },
  podiumRankText: {
    color: Colors.textTertiary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  listCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  listHeaderRow: {
    flexDirection: 'row',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    marginBottom: Spacing.xs,
  },
  colHeaderRank: {
    width: 32,
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
  },
  colHeaderName: {
    flex: 1,
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
  },
  colHeaderPoints: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
    textAlign: 'right',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  rankRowHighlight: {
    backgroundColor: '#EFF6FF',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.xs,
  },
  rankNumCol: {
    width: 32,
  },
  rankNumText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
  },
  rankNumTextHighlight: {
    color: Colors.info,
    fontWeight: FontWeight.extrabold,
  },
  agencyCol: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  nameWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  agencyNameText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  agencyNameHighlight: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  tierTagMini: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  tierTagMiniText: {
    fontSize: 10,
    color: Colors.textTertiary,
  },
  badgeMiniText: {
    fontSize: 10,
    color: '#D97706',
    marginLeft: 3,
  },
  pointsCol: {
    alignItems: 'flex-end',
  },
  pointsNumber: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  pointsNumberHighlight: {
    color: Colors.info,
  },
  ptsUnitSmall: {
    fontSize: 9,
    color: Colors.textTertiary,
  },
  myRankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.xs,
    ...Shadow.md,
  },
  myRankNumBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.md,
  },
  myRankNumText: {
    color: '#F59E0B',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    marginLeft: 3,
  },
  myRankInfo: {
    flex: 1,
  },
  myRankTitle: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  myRankSub: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 10,
  },
  myRankPoints: {
    alignItems: 'flex-end',
  },
  myRankPointsValue: {
    color: '#F59E0B',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
