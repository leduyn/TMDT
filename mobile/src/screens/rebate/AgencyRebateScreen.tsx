import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from '../../components/SafeScreen';
import { useAuth } from '../../context/AuthContext';
import { agencyRebateApi } from '../../api/rebate';
import { RebateLedgerModal } from '../../components/rebate/RebateLedgerModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import type { RebateParticipantSummaryDTO, RebateTierDTO } from '../../types/rebate';

const formatVnd = (val?: number | null) =>
  `${Math.round(val ?? 0).toLocaleString('vi-VN')} đ`;

const formatShortMoney = (val?: number | null) => {
  const n = val ?? 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}Tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}Tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.round(n));
};

const formatDateShort = (iso?: string) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

export function AgencyRebateScreen({ navigation }: any) {
  const { agencyId } = useAuth();
  const [rebates, setRebates] = useState<RebateParticipantSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedLedger, setSelectedLedger] = useState<{
    id: number;
    programName: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const data = await agencyRebateApi.getMyRebates(agencyId ?? undefined);
      setRebates(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải dữ liệu chiết khấu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [agencyId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const totalEstimated = rebates.reduce((sum, r) => sum + (r.estimatedRebateAmount ?? 0), 0);
  const totalPaid = rebates.reduce((sum, r) => sum + (r.paidAmount ?? 0), 0);
  const totalRemaining = rebates.reduce((sum, r) => sum + (r.remainingPayoutAmount ?? 0), 0);

  const getStatusInfo = (item: RebateParticipantSummaryDTO) => {
    if (item.status === 'PAID') {
      return { label: 'Đã thanh toán', bg: 'rgba(16,185,129,0.2)', color: '#34d399' };
    }
    if (item.status === 'PARTIALLY_PAID') {
      return { label: 'Chi trả 1 phần', bg: 'rgba(20,184,166,0.2)', color: '#2dd4bf' };
    }
    if (item.status === 'FINALIZED') {
      return { label: 'Đã chốt', bg: 'rgba(59,130,246,0.2)', color: '#60a5fa' };
    }
    if (item.currentTierId != null) {
      return { label: 'Đã đạt mốc', bg: 'rgba(245,158,11,0.22)', color: '#fbbf24' };
    }
    return { label: 'Đang tích lũy', bg: 'rgba(148,163,184,0.2)', color: '#cbd5e1' };
  };

  const renderProgramCard = (item: RebateParticipantSummaryDTO) => {
    const status = getStatusInfo(item);
    const isQuantity = item.targetMetric === 'QUANTITY';
    const currentMetric = isQuantity ? (item.eligibleQuantity ?? 0) : (item.eligibleRevenue ?? 0);
    const nextThreshold = item.nextTierThreshold;
    const hasNextTier = nextThreshold != null && nextThreshold > 0;
    const progressPct = hasNextTier
      ? Math.min(100, Math.max(0, Math.round((currentMetric / nextThreshold) * 100)))
      : item.currentTierId != null
      ? 100
      : 0;
    const remainingToNext = hasNextTier ? Math.max(0, nextThreshold - currentMetric) : 0;
    const tiers: RebateTierDTO[] = item.tiers ?? [];

    const periodText =
      item.programStartDate && item.programEndDate
        ? `${formatDateShort(item.programStartDate)} - ${formatDateShort(item.programEndDate)}`
        : '';

    return (
      <View key={item.id} style={styles.programCard}>
        {/* Program Top Header */}
        <View style={styles.programHeader}>
          <View style={styles.programTitleCol}>
            <View style={styles.codePillRow}>
              <View style={styles.codePill}>
                <Text style={styles.codePillText}>{item.programCode || 'CK'}</Text>
              </View>
              {Boolean(periodText) ? (
                <Text style={styles.periodText}>{periodText}</Text>
              ) : null}
            </View>
            <Text style={styles.programName}>{item.programName}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {/* Current Tier Highlight */}
        <View style={styles.tierHighlightBox}>
          <View style={styles.tierHighlightLeft}>
            <Ionicons
              name={item.currentTierId != null ? 'trophy' : 'flag-outline'}
              size={20}
              color={item.currentTierId != null ? '#fbbf24' : '#94a3b8'}
            />
            <View style={styles.tierHighlightTextWrap}>
              <Text style={styles.tierHighlightLabel}>Mốc chiết khấu hiện tại</Text>
              <Text style={styles.tierHighlightValue}>
                {item.currentTierLabel
                  ? `${item.currentTierLabel} • ${item.currentRebateRate ?? 0}%`
                  : 'Chưa đạt mốc thưởng đầu tiên'}
              </Text>
            </View>
          </View>
          <View style={styles.rateChip}>
            <Text style={styles.rateChipText}>
              {item.rebateType === 'FIXED_PER_UNIT'
                ? `${formatShortMoney(item.currentRebateRate)}/SP`
                : `${item.currentRebateRate ?? 0}%`}
            </Text>
          </View>
        </View>

        {/* Progress Bar Toward Next Tier */}
        <View style={styles.progressSection}>
          <View style={styles.progressLabelRow}>
            <Text style={styles.progressLabel}>
              {hasNextTier
                ? `Tiến độ tới ${item.nextTierLabel || 'mốc kế tiếp'}`
                : item.currentTierId != null
                ? 'Đã đạt mốc thưởng cao nhất'
                : 'Tiến độ tích lũy'}
            </Text>
            <Text style={styles.progressPctText}>{`${progressPct}%`}</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPct}%` },
                !hasNextTier && item.currentTierId != null ? styles.progressFillComplete : null,
              ]}
            />
          </View>

          <View style={styles.progressFooterRow}>
            <Text style={styles.progressHintText}>
              {hasNextTier
                ? isQuantity
                  ? `Cần thêm ${remainingToNext.toLocaleString('vi-VN')} SP để đạt ${item.nextTierRate ?? 0}%`
                  : `Cần thêm ${formatVnd(remainingToNext)} để đạt ${item.nextTierRate ?? 0}%`
                : item.currentTierId != null
                ? 'Tuyệt vời! Bạn đang hưởng tỷ lệ chiết khấu tối đa của chương trình.'
                : 'Tiếp tục đặt hàng để tích lũy doanh số hợp lệ.'}
            </Text>
          </View>
        </View>

        {/* Tier Roadmap */}
        {tiers.length > 0 ? (
          <View style={styles.tiersSection}>
            <Text style={styles.tiersTitle}>Các mốc bậc thang</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tiersList}
            >
              {tiers.map((tier, idx) => {
                const isReached = currentMetric >= (tier.minThreshold ?? 0);
                const isCurrent = item.currentTierId != null && tier.id === item.currentTierId;
                return (
                  <View
                    key={tier.id ?? idx}
                    style={[
                      styles.tierChip,
                      isCurrent
                        ? styles.tierChipCurrent
                        : isReached
                        ? styles.tierChipReached
                        : styles.tierChipLocked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tierChipName,
                        isCurrent
                          ? styles.tierChipNameCurrent
                          : isReached
                          ? styles.tierChipNameReached
                          : styles.tierChipNameLocked,
                      ]}
                    >
                      {tier.tierLabel || `Mốc ${idx + 1}`}
                    </Text>
                    <Text style={styles.tierChipMeta}>
                      {isQuantity
                        ? `≥ ${tier.minThreshold} SP`
                        : `≥ ${formatShortMoney(tier.minThreshold)}`}
                    </Text>
                    <Text
                      style={[
                        styles.tierChipRate,
                        isCurrent ? { color: '#fbbf24' } : isReached ? { color: '#34d399' } : { color: '#94a3b8' },
                      ]}
                    >
                      {item.rebateType === 'FIXED_PER_UNIT'
                        ? `${formatShortMoney(tier.rewardRate)}/SP`
                        : `${tier.rewardRate}%`}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* 2x2 Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Doanh số hợp lệ</Text>
            <Text style={styles.metricValue}>{formatVnd(item.eligibleRevenue)}</Text>
            <Text style={styles.metricSub}>
              {`${item.orderCount ?? 0} đơn • ${item.eligibleQuantity ?? 0} SP`}
            </Text>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Chiết khấu ước tính</Text>
            <Text style={[styles.metricValue, { color: '#fbbf24' }]}>
              {formatVnd(item.estimatedRebateAmount)}
            </Text>
            <Text style={styles.metricSub}>
              {item.calculationMethod === 'PROGRESSIVE_TIER' ? 'Lũy tiến từng phần' : 'Mốc cao nhất'}
            </Text>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Đã cấn trừ nợ</Text>
            <Text style={[styles.metricValue, { color: '#34d399' }]}>
              {formatVnd(item.paidAmount)}
            </Text>
            <Text style={styles.metricSub}>Đã giảm trừ sổ nợ</Text>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Còn chờ quyết toán</Text>
            <Text style={[styles.metricValue, { color: '#fb7185' }]}>
              {formatVnd(item.remainingPayoutAmount)}
            </Text>
            <Text style={styles.metricSub}>Sẽ cấn trừ kỳ sau</Text>
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={styles.ledgerButton}
          activeOpacity={0.75}
          onPress={() =>
            setSelectedLedger({
              id: item.id,
              programName: item.programName,
            })
          }
        >
          <View style={styles.ledgerBtnLeft}>
            <Ionicons name="receipt-outline" size={16} color="#fbbf24" />
            <Text style={styles.ledgerBtnText}>
              {`Xem sổ chi tiết đơn hàng (${item.orderCount ?? 0})`}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#fbbf24" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeScreen
      style={styles.screen}
      statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}
    >
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chiết khấu Doanh số</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onRefresh}>
          <Ionicons name="refresh-outline" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải chương trình chiết khấu...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
            />
          }
        >
          {/* Hero KPI Summary Card */}
          <LinearGradient
            colors={['#0F172A', '#1E293B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTopRow}>
              <View style={styles.heroIconWrap}>
                <Ionicons name="trending-up" size={20} color="#fbbf24" />
              </View>
              <Text style={styles.heroLabel}>Tổng thưởng chiết khấu ước tính</Text>
            </View>

            <Text style={styles.heroMainAmount}>{formatVnd(totalEstimated)}</Text>
            <Text style={styles.heroCaption}>
              Tự động tích lũy từ đơn hàng đã ghi nhận công nợ (Đang giao / Đã giao)
            </Text>

            <View style={styles.heroDivider} />

            <View style={styles.heroBottomGrid}>
              <View style={styles.heroSubCell}>
                <Text style={styles.heroSubLabel}>Đã cấn trừ công nợ</Text>
                <Text style={[styles.heroSubValue, { color: '#34d399' }]}>
                  {formatVnd(totalPaid)}
                </Text>
              </View>
              <View style={styles.heroVerticalDivider} />
              <View style={styles.heroSubCell}>
                <Text style={styles.heroSubLabel}>Chờ quyết toán</Text>
                <Text style={[styles.heroSubValue, { color: '#fbbf24' }]}>
                  {formatVnd(totalRemaining)}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {Boolean(error) ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={20} color="#e11d48" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {rebates.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconWrap}>
                <Ionicons name="ribbon-outline" size={38} color="#d97706" />
              </View>
              <Text style={styles.emptyTitle}>Chưa có dữ liệu chiết khấu</Text>
              <Text style={styles.emptyDesc}>
                Doanh số các sản phẩm được hưởng hoa hồng sẽ tự động tích lũy vào bảng này khi đơn hàng chuyển sang trạng thái Đang giao hàng.
              </Text>
            </View>
          ) : (
            <View style={styles.listSection}>
              <Text style={styles.sectionHeading}>
                {`Chương trình đang tham gia (${rebates.length})`}
              </Text>
              {rebates.map(renderProgramCard)}
            </View>
          )}

          <View style={{ height: 32 }} />
        </ScrollView>
      )}

      <RebateLedgerModal
        visible={selectedLedger !== null}
        participantId={selectedLedger?.id ?? null}
        programName={selectedLedger?.programName}
        onClose={() => setSelectedLedger(null)}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  heroCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(245,158,11,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: '#cbd5e1',
  },
  heroMainAmount: {
    fontSize: 28,
    fontWeight: FontWeight.extrabold,
    color: '#fbbf24',
    marginTop: 10,
  },
  heroCaption: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 16,
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(148,163,184,0.2)',
    marginVertical: 14,
  },
  heroBottomGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroSubCell: {
    flex: 1,
  },
  heroVerticalDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(148,163,184,0.2)',
    marginHorizontal: 12,
  },
  heroSubLabel: {
    fontSize: 11,
    color: '#94a3b8',
  },
  heroSubValue: {
    fontSize: 15,
    fontWeight: FontWeight.bold,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorLight,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.sm,
    flex: 1,
  },
  emptyBox: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadow.sm,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  listSection: {
    gap: Spacing.md,
  },
  sectionHeading: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  programCard: {
    backgroundColor: '#0f172a',
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#1e293b',
    ...Shadow.md,
  },
  programHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  programTitleCol: {
    flex: 1,
  },
  codePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  codePill: {
    backgroundColor: 'rgba(245,158,11,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  codePillText: {
    color: '#fbbf24',
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  periodText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  programName: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: '#f8fafc',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  tierHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.28)',
  },
  tierHighlightLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  tierHighlightTextWrap: {
    flex: 1,
  },
  tierHighlightLabel: {
    fontSize: 11,
    color: '#94a3b8',
  },
  tierHighlightValue: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: '#fef3c7',
    marginTop: 2,
  },
  rateChip: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginLeft: 8,
  },
  rateChipText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: FontWeight.extrabold,
  },
  progressSection: {
    marginBottom: 14,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    color: '#cbd5e1',
    fontWeight: FontWeight.semibold,
  },
  progressPctText: {
    fontSize: 12,
    fontWeight: FontWeight.bold,
    color: '#fbbf24',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 4,
  },
  progressFillComplete: {
    backgroundColor: '#10b981',
  },
  progressFooterRow: {
    marginTop: 6,
  },
  progressHintText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  tiersSection: {
    marginBottom: 14,
  },
  tiersTitle: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: FontWeight.semibold,
    marginBottom: 8,
  },
  tiersList: {
    gap: 8,
  },
  tierChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 96,
  },
  tierChipCurrent: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderColor: '#f59e0b',
  },
  tierChipReached: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderColor: 'rgba(16,185,129,0.45)',
  },
  tierChipLocked: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  tierChipName: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  tierChipNameCurrent: {
    color: '#fde68a',
  },
  tierChipNameReached: {
    color: '#a7f3d0',
  },
  tierChipNameLocked: {
    color: '#cbd5e1',
  },
  tierChipMeta: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  tierChipRate: {
    fontSize: 12,
    fontWeight: FontWeight.extrabold,
    marginTop: 3,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  metricBox: {
    width: '48.5%',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#334155',
  },
  metricLabel: {
    fontSize: 10,
    color: '#94a3b8',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: '#f8fafc',
    marginTop: 3,
  },
  metricSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  ledgerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  ledgerBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ledgerBtnText: {
    color: '#fbbf24',
    fontSize: 12,
    fontWeight: FontWeight.bold,
  },
});
