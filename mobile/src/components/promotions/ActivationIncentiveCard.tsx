import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { ActivationIncentiveDTO } from '../../types/activationIncentive';
import { ActivationLedgerModal } from './ActivationLedgerModal';

interface Props {
  incentive: ActivationIncentiveDTO;
  agencyId?: number;
}

export function ActivationIncentiveCard({ incentive, agencyId }: Props) {
  const [modalOpen, setModalOpen] = useState(false);

  if (!incentive || !incentive.hasIncentive) return null;

  const minOrders = incentive.minOrders || 1;
  const actualOrders = incentive.participatingOrders || 0;
  const progressPct = Math.min(100, Math.round((actualOrders / minOrders) * 100));

  const getStatusBadge = () => {
    switch (incentive.processingStatus) {
      case 'ACCUMULATING':
        return { label: 'Đang tích lũy', bg: 'rgba(99,102,241,0.2)', color: '#818cf8' };
      case 'PENDING_PAYOUT':
        return { label: 'Chờ chi ưu đãi', bg: 'rgba(245,158,11,0.2)', color: '#fbbf24' };
      case 'PAID':
        return { label: 'Đã chi tiền', bg: 'rgba(16,185,129,0.2)', color: '#34d399' };
      case 'FAILED':
        return { label: 'Không đạt', bg: 'rgba(148,163,184,0.2)', color: '#94a3b8' };
      default:
        return { label: 'Chương trình', bg: 'rgba(99,102,241,0.2)', color: '#818cf8' };
    }
  };

  const badge = getStatusBadge();

  return (
    <View style={styles.cardContainer}>
      {/* Top Header */}
      <View style={styles.cardHeader}>
        <View style={styles.titleGroup}>
          <Text style={styles.giftIcon}>🎁</Text>
          <View>
            <Text style={styles.programTitle}>
              {incentive.programName || 'Ưu Đãi Kích Hoạt'}
            </Text>
            <Text style={styles.programCode}>
              Kỳ xét {incentive.evaluationDays} ngày cố định
            </Text>
          </View>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
        </View>
      </View>

      {/* Countdown pill */}
      {incentive.processingStatus === 'ACCUMULATING' && (
        <View style={styles.countdownRow}>
          <Text style={styles.countdownText}>
            ⏱️ Còn lại:{' '}
            <Text style={styles.countdownHighlight}>
              {incentive.daysRemaining ?? 0} ngày
            </Text>{' '}
            để hoàn thành đơn
          </Text>
        </View>
      )}

      {/* Progress Bar of Orders */}
      <View style={styles.progressSection}>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>Tiến trình đơn hàng Tôi bán:</Text>
          <Text style={styles.progressValue}>
            <Text style={actualOrders >= minOrders ? styles.successText : styles.normalText}>
              {actualOrders}
            </Text>{' '}
            / {minOrders} đơn
          </Text>
        </View>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
        </View>
      </View>

      {/* Revenue & Reward Grid */}
      <View style={styles.metricGrid}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Doanh thu tích lũy</Text>
          <Text style={styles.metricValue}>
            {(incentive.accumulatedRevenue || 0).toLocaleString('vi-VN')} đ
          </Text>
          <Text style={styles.metricHint}>Tỷ lệ: {incentive.rewardRate}%</Text>
        </View>

        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>
            {incentive.processingStatus === 'PAID'
              ? 'Tiền ưu đãi đã nhận'
              : incentive.processingStatus === 'PENDING_PAYOUT'
              ? 'Ưu đãi được hưởng'
              : 'Ưu đãi tạm tính'}
          </Text>
          <Text style={styles.rewardValue}>
            {(
              incentive.eligibleReward ||
              incentive.estimatedReward ||
              0
            ).toLocaleString('vi-VN')}{' '}
            đ
          </Text>
          {incentive.maxRewardAmount ? (
            <Text style={styles.metricHint}>
              Trần: {incentive.maxRewardAmount.toLocaleString('vi-VN')} đ
            </Text>
          ) : (
            <Text style={styles.metricHint}>Không giới hạn trần</Text>
          )}
        </View>
      </View>

      {/* Bottom Ledger Link */}
      <TouchableOpacity
        style={styles.ledgerButton}
        onPress={() => setModalOpen(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.ledgerButtonText}>Xem chi tiết sổ phụ đơn hàng</Text>
        <Text style={styles.ledgerButtonArrow}>›</Text>
      </TouchableOpacity>

      {/* Detail Modal */}
      <ActivationLedgerModal
        visible={modalOpen}
        agencyId={agencyId}
        onClose={() => setModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#4338ca',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  giftIcon: {
    fontSize: 26,
  },
  programTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
  },
  programCode: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  countdownRow: {
    backgroundColor: 'rgba(99,102,241,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 14,
  },
  countdownText: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  countdownHighlight: {
    color: '#a5b4fc',
    fontWeight: '800',
  },
  progressSection: {
    marginBottom: 14,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    color: '#94a3b8',
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  normalText: {
    color: '#f8fafc',
  },
  successText: {
    color: '#34d399',
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#6366f1',
    borderRadius: 4,
  },
  metricGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  metricLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#34d399',
  },
  rewardValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fbbf24',
  },
  metricHint: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  ledgerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(99,102,241,0.15)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  ledgerButtonText: {
    color: '#a5b4fc',
    fontSize: 12,
    fontWeight: '700',
  },
  ledgerButtonArrow: {
    color: '#a5b4fc',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
