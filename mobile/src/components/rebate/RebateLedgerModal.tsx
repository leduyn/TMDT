import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { agencyRebateApi } from '../../api/rebate';
import type {
  RebateLedgerEntryDTO,
  RebatePaymentItemDTO,
  RebateParticipantDetailDTO,
} from '../../types/rebate';

interface Props {
  visible: boolean;
  participantId: number | null;
  programName?: string;
  onClose: () => void;
}

const formatVnd = (val?: number | null) =>
  `${Math.round(val ?? 0).toLocaleString('vi-VN')} đ`;

const formatDateTime = (iso?: string) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const getPaymentMethodLabel = (method?: string) => {
  switch (method) {
    case 'DEBT_DEDUCTION':
      return 'Cấn trừ công nợ';
    case 'BANK_TRANSFER':
      return 'Chuyển khoản';
    case 'CASH':
      return 'Tiền mặt';
    default:
      return method || 'Chi trả';
  }
};

export function RebateLedgerModal({ visible, participantId, programName, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<RebateParticipantDetailDTO | null>(null);
  const [activeTab, setActiveTab] = useState<'ledger' | 'payments'>('ledger');

  useEffect(() => {
    if (visible && participantId != null) {
      setLoading(true);
      setDetail(null);
      setActiveTab('ledger');
      agencyRebateApi
        .getMyRebateLedger(participantId)
        .then((data) => setDetail(data))
        .catch(() => setDetail(null))
        .finally(() => setLoading(false));
    }
  }, [visible, participantId]);

  const ledgerList = detail?.ledger ?? [];
  const paymentList = detail?.payments ?? [];

  const renderLedgerItem = ({ item }: { item: RebateLedgerEntryDTO }) => {
    const isOrder = item.transactionType === 'ORDER';
    const isReturn = item.transactionType === 'RETURN';
    const eligible = item.eligibleAmount ?? 0;
    const excluded = item.excludedAmount ?? 0;

    return (
      <View style={styles.entryCard}>
        <View style={styles.entryHeader}>
          <View
            style={[
              styles.typeBadge,
              isOrder
                ? styles.orderBadge
                : isReturn
                ? styles.returnBadge
                : styles.adjustBadge,
            ]}
          >
            <Text
              style={[
                styles.typeText,
                isOrder
                  ? styles.orderBadgeText
                  : isReturn
                  ? styles.returnBadgeText
                  : styles.adjustBadgeText,
              ]}
            >
              {isOrder ? 'ĐƠN HÀNG (+)' : isReturn ? 'HỦY / TRẢ (-)' : item.transactionType}
            </Text>
          </View>
          <Text style={styles.entryDate}>{formatDateTime(item.entryDate)}</Text>
        </View>

        <View style={styles.codeRow}>
          <Text style={styles.codeText} numberOfLines={1}>
            {item.orderCode || `#${item.orderId ?? item.id}`}
          </Text>
          <Text
            style={[
              styles.amountText,
              eligible >= 0 ? styles.positiveAmount : styles.negativeAmount,
            ]}
          >
            {`${eligible >= 0 ? '+' : ''}${formatVnd(eligible)}`}
          </Text>
        </View>

        {Boolean(item.buyerName) ? (
          <Text style={styles.buyerText} numberOfLines={1}>
            {`Người mua: ${item.buyerName}${item.buyerCode ? ` [${item.buyerCode}]` : ''}`}
          </Text>
        ) : null}

        <View style={styles.metaGrid}>
          <Text style={styles.metaItem}>
            {`Tổng đơn: ${formatVnd(item.orderGrossAmount)}`}
          </Text>
          <Text style={styles.metaItem}>
            {`SL hợp lệ: ${item.eligibleQuantity ?? 0} SP`}
          </Text>
        </View>

        {excluded !== 0 ? (
          <View style={styles.excludedPill}>
            <Ionicons name="alert-circle-outline" size={13} color="#fbbf24" />
            <Text style={styles.excludedText}>
              {`SP không hưởng hoa hồng: ${formatVnd(Math.abs(excluded))}`}
            </Text>
          </View>
        ) : null}

        {Boolean(item.note) ? (
          <Text style={styles.noteText}>{item.note}</Text>
        ) : null}
      </View>
    );
  };

  const renderPaymentItem = ({ item }: { item: RebatePaymentItemDTO }) => (
    <View style={styles.entryCard}>
      <View style={styles.entryHeader}>
        <View style={[styles.typeBadge, styles.orderBadge]}>
          <Text style={[styles.typeText, styles.orderBadgeText]}>
            {getPaymentMethodLabel(item.paymentMethod)}
          </Text>
        </View>
        <Text style={styles.entryDate}>{formatDateTime(item.approvedAt)}</Text>
      </View>

      <View style={styles.codeRow}>
        <Text style={styles.codeText}>{item.paymentReference || `#${item.id}`}</Text>
        <Text style={[styles.amountText, styles.positiveAmount]}>
          {formatVnd(item.amount)}
        </Text>
      </View>

      {Boolean(item.note) ? (
        <Text style={styles.noteText}>{item.note}</Text>
      ) : null}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {programName ? `Sổ chi tiết • ${programName}` : 'Sổ chi tiết đơn hàng'}
              </Text>
              <Text style={styles.headerSubtitle}>
                Doanh số đơn hàng đã ghi nhận công nợ & lịch sử cấn trừ
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color="#cbd5e1" />
            </TouchableOpacity>
          </View>

          {/* Summary Strip */}
          {detail?.summary ? (
            <View style={styles.summaryStrip}>
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>DS hợp lệ</Text>
                <Text style={styles.summaryValue}>
                  {formatVnd(detail.summary.eligibleRevenue)}
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>Chiết khấu</Text>
                <Text style={[styles.summaryValue, { color: '#fbbf24' }]}>
                  {formatVnd(detail.summary.estimatedRebateAmount)}
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>Đã cấn trừ</Text>
                <Text style={[styles.summaryValue, { color: '#34d399' }]}>
                  {formatVnd(detail.summary.paidAmount)}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'ledger' && styles.tabBtnActive]}
              onPress={() => setActiveTab('ledger')}
            >
              <Text style={[styles.tabText, activeTab === 'ledger' && styles.tabTextActive]}>
                {`Đơn hàng (${ledgerList.length})`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'payments' && styles.tabBtnActive]}
              onPress={() => setActiveTab('payments')}
            >
              <Text style={[styles.tabText, activeTab === 'payments' && styles.tabTextActive]}>
                {`Chi trả / Cấn trừ (${paymentList.length})`}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#f59e0b" />
              <Text style={styles.loadingText}>Đang tải sổ chi tiết...</Text>
            </View>
          ) : activeTab === 'ledger' ? (
            ledgerList.length === 0 ? (
              <View style={styles.center}>
                <Ionicons name="document-text-outline" size={36} color="#475569" />
                <Text style={styles.emptyText}>Chưa có đơn hàng nào được ghi nhận.</Text>
              </View>
            ) : (
              <FlatList
                data={ledgerList}
                keyExtractor={(item) => `ledger-${item.id}`}
                renderItem={renderLedgerItem}
                contentContainerStyle={styles.list}
              />
            )
          ) : paymentList.length === 0 ? (
            <View style={styles.center}>
              <Ionicons name="wallet-outline" size={36} color="#475569" />
              <Text style={styles.emptyText}>Chưa có đợt chi trả / cấn trừ công nợ nào.</Text>
            </View>
          ) : (
            <FlatList
              data={paymentList}
              keyExtractor={(item) => `pay-${item.id}`}
              renderItem={renderPaymentItem}
              contentContainerStyle={styles.list}
            />
          )}

          <TouchableOpacity style={styles.footerBtn} onPress={onClose}>
            <Text style={styles.footerBtnText}>Đóng</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    minHeight: '55%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#334155',
  },
  summaryLabel: {
    fontSize: 10,
    color: '#94a3b8',
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
    marginTop: 2,
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#f59e0b',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  tabTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  center: {
    flex: 1,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 6,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
  },
  list: {
    padding: 16,
    gap: 10,
  },
  entryCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  orderBadge: {
    backgroundColor: 'rgba(16,185,129,0.18)',
  },
  returnBadge: {
    backgroundColor: 'rgba(244,63,94,0.18)',
  },
  adjustBadge: {
    backgroundColor: 'rgba(99,102,241,0.2)',
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  orderBadgeText: {
    color: '#34d399',
  },
  returnBadgeText: {
    color: '#fb7185',
  },
  adjustBadgeText: {
    color: '#a5b4fc',
  },
  entryDate: {
    color: '#94a3b8',
    fontSize: 11,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  codeText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  amountText: {
    fontSize: 14,
    fontWeight: '800',
  },
  positiveAmount: {
    color: '#34d399',
  },
  negativeAmount: {
    color: '#fb7185',
  },
  buyerText: {
    fontSize: 11,
    color: '#cbd5e1',
    marginBottom: 6,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 6,
    marginTop: 4,
  },
  metaItem: {
    fontSize: 11,
    color: '#94a3b8',
  },
  excludedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 6,
  },
  excludedText: {
    fontSize: 11,
    color: '#fbbf24',
    fontWeight: '600',
  },
  noteText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
    fontStyle: 'italic',
  },
  footerBtn: {
    margin: 16,
    padding: 13,
    backgroundColor: '#334155',
    borderRadius: 12,
    alignItems: 'center',
  },
  footerBtnText: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
});
