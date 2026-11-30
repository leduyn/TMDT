import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from '../../components/SafeScreen';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { loyaltyApi } from '../../api/loyalty';
import type {
  GamificationProfileDTO,
  BadgeDTO,
  LeaderboardEntryDTO,
  PointTransactionDTO,
  EvaluatedRuleDTO,
} from '../../types/loyalty';
import { MemberTierCard } from './components/MemberTierCard';
import { TierProgress } from './components/TierProgress';
import { BadgeGrid } from './components/BadgeGrid';
import { PointsHistory } from './components/PointsHistory';
import { Leaderboard } from './components/Leaderboard';

type TabType = 'overview' | 'badges' | 'history' | 'leaderboard';

export function LoyaltyScreen({ navigation }: any) {
  const { user, agencyId: ctxAgencyId, storedAgencyId } = useAuth();
  const agencyId =
    ctxAgencyId ||
    storedAgencyId ||
    user?.agencyId ||
    (user?.agencyIds?.[0] ? Number(user.agencyIds[0]) : null) ||
    1;

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Data states
  const [profile, setProfile] = useState<GamificationProfileDTO | null>(null);
  const [badges, setBadges] = useState<BadgeDTO[]>([]);
  const [rules, setRules] = useState<EvaluatedRuleDTO[]>([]);
  const [history, setHistory] = useState<PointTransactionDTO[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryDTO[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    if (!agencyId) {
      setLoading(false);
      return;
    }

    try {
      // Load profile & badges & rules in parallel
      const [profileData, badgesData, rulesData] = await Promise.all([
        loyaltyApi.getProfile(agencyId).catch(() => null),
        loyaltyApi.getAllBadges(agencyId).catch(() => []),
        loyaltyApi.getEvaluatedRules(agencyId).catch(() => []),
      ]);

      if (profileData) {
        setProfile(profileData);
      }
      setBadges(badgesData);
      setRules(rulesData);
    } catch (e) {
      console.error('Error loading loyalty data:', e);
    } finally {
      setLoading(false);
    }
  }, [agencyId]);

  const loadHistory = useCallback(async () => {
    if (!agencyId) return;
    setHistoryLoading(true);
    try {
      const res = await loyaltyApi.getHistory(agencyId, 0, 50);
      setHistory(res?.content || []);
    } catch (e) {
      console.error('Error loading history:', e);
    } finally {
      setHistoryLoading(false);
    }
  }, [agencyId]);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const data = await loyaltyApi.getLeaderboard(50);
      setLeaderboard(data || []);
    } catch (e) {
      console.error('Error loading leaderboard:', e);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === 'history' && history.length === 0) {
      loadHistory();
    } else if (activeTab === 'leaderboard' && leaderboard.length === 0) {
      loadLeaderboard();
    }
  }, [activeTab, history.length, leaderboard.length, loadHistory, loadLeaderboard]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      loadData(),
      activeTab === 'history' ? loadHistory() : Promise.resolve(),
      activeTab === 'leaderboard' ? loadLeaderboard() : Promise.resolve(),
    ]);
    setRefreshing(false);
  };

  return (
    <SafeScreen
      style={styles.screen}
      statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}
    >
      {/* HEADER BAR */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Hội viên & Điểm thưởng</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleRefresh}
          disabled={refreshing}
        >
          <Ionicons name="refresh-outline" size={22} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* SEGMENTED TAB BAR */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'overview' && styles.tabItemActive]}
          onPress={() => setActiveTab('overview')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="card-outline"
            size={16}
            color={activeTab === 'overview' ? Colors.primary : Colors.textSecondary}
          />
          <Text
            style={[styles.tabText, activeTab === 'overview' && styles.tabTextActive]}
          >
            Tổng quan
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'badges' && styles.tabItemActive]}
          onPress={() => setActiveTab('badges')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="ribbon-outline"
            size={16}
            color={activeTab === 'badges' ? Colors.primary : Colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'badges' && styles.tabTextActive]}>
            Huy hiệu
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'history' && styles.tabItemActive]}
          onPress={() => setActiveTab('history')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="time-outline"
            size={16}
            color={activeTab === 'history' ? Colors.primary : Colors.textSecondary}
          />
          <Text
            style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}
          >
            Lịch sử điểm
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'leaderboard' && styles.tabItemActive]}
          onPress={() => setActiveTab('leaderboard')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="trophy-outline"
            size={16}
            color={activeTab === 'leaderboard' ? Colors.primary : Colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'leaderboard' && styles.tabTextActive,
            ]}
          >
            Xếp hạng
          </Text>
        </TouchableOpacity>
      </View>

      {/* BODY CONTENT */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingMainText}>Đang tải thông tin hội viên...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
            />
          }
        >
          {activeTab === 'overview' && (
            <>
              {profile ? (
                <>
                  <MemberTierCard profile={profile} />
                  <TierProgress profile={profile} />

                  {/* HOW POINTS WORK CARD */}
                  <View style={styles.policyCard}>
                    <View style={styles.policyHeader}>
                      <Ionicons name="information-circle-outline" size={18} color={Colors.info} />
                      <Text style={styles.policyTitle}>QUY ĐỊNH TÍCH ĐIỂM & ĐỔI QUÀ</Text>
                    </View>
                    <View style={styles.policyItem}>
                      <Text style={styles.policyBullet}>•</Text>
                      <Text style={styles.policyText}>
                        <Text style={styles.policyBold}>Tích điểm tự động:</Text> Mỗi đơn hàng thành công sẽ được tích điểm theo giá trị đơn hàng thực tế.
                      </Text>
                    </View>
                    <View style={styles.policyItem}>
                      <Text style={styles.policyBullet}>•</Text>
                      <Text style={styles.policyText}>
                        <Text style={styles.policyBold}>Quy đổi khấu trừ:</Text> Điểm thưởng có thể dùng để khấu trừ trực tiếp khi thanh toán đơn hàng (1 PTS = 1.000 đ).
                      </Text>
                    </View>
                    <View style={styles.policyItem}>
                      <Text style={styles.policyBullet}>•</Text>
                      <Text style={styles.policyText}>
                        <Text style={styles.policyBold}>Quyền lợi hạng cấp:</Text> Cấp bậc càng cao, chiết khấu và ưu đãi chính sách đại lý càng lớn.
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.noDataBox}>
                  <Ionicons name="alert-circle-outline" size={40} color={Colors.textTertiary} />
                  <Text style={styles.noDataText}>Chưa có thông tin hồ sơ đại lý</Text>
                </View>
              )}
            </>
          )}

          {activeTab === 'badges' && (
            <BadgeGrid
              badges={badges}
              titles={profile?.titles || []}
              certificates={profile?.certificates || []}
              rules={rules}
            />
          )}

          {activeTab === 'history' && (
            <PointsHistory
              history={history}
              loading={historyLoading}
              onRefresh={loadHistory}
              refreshing={refreshing}
            />
          )}

          {activeTab === 'leaderboard' && (
            <Leaderboard
              entries={leaderboard}
              loading={leaderboardLoading}
              myAgencyId={agencyId}
            />
          )}
        </ScrollView>
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerBar: {
    height: 52,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.xs,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    marginLeft: 4,
  },
  tabTextActive: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  loadingMainText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xxxxl,
  },
  policyCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  policyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  policyTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    marginLeft: 6,
    letterSpacing: 0.5,
  },
  policyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  policyBullet: {
    fontSize: FontSize.sm,
    color: Colors.info,
    marginRight: 6,
    lineHeight: 18,
  },
  policyText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  policyBold: {
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  noDataBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
  },
  noDataText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: Spacing.sm,
  },
});
