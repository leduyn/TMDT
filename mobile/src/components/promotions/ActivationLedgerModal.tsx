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
import { activationIncentiveApi } from '../../api/activationIncentive';
import type {
  ActivationLedgerItemDTO,
  ActivationParticipantDetailDTO,
} from '../../types/activationIncentive';

interface Props {
  visible: boolean;
  agencyId?: number;
  onClose: () => void;
}

export function ActivationLedgerModal({ visible, agencyId, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<ActivationParticipantDetailDTO | null>(null);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      activationIncentiveApi
        .getMyIncentiveLedger(agencyId)
        .then((data) => setDetail(data))
        .catch(() => setDetail(null))
        .finally(() => setLoading(false));
    }
  }, [visible, agencyId]);

  const renderItem = ({ item, index }: { item: ActivationLedgerItemDTO; index: number }) => (
    <View style={styles.entryCard}>
      <View style={styles.entryHeader}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{item.typeLabel || 'Giao dịch'}</Text>
        </View>
        <Text style={styles.entryDate}>{new Date(item.entryDate).toLocaleDateString('vi-VN')}</Text>
      </View>

      <View style={styles.codeRow}>
        <Text style={styles.codeText}>Mã: {item.orderCode || item.debtCode || `#${item.id}`}</Text>
        <Text
          style={[
            styles.amountText,
            item.amount >= 0 ? styles.positiveAmount : styles.negativeAmount,
          ]}
        >
          {item.amount >= 0 ? '+' : ''}
          {item.amount.toLocaleString('vi-VN')} đ
        </Text>
      </View>

      {Boolean(item.buyerName) && (
        <Text style={styles.buyerText}>
          Người mua: {item.buyerName} {item.buyerCode ? `[${item.buyerCode}]` : ''}
        </Text>
      )}

      <View style={styles.snapshotRow}>
        <Text style={styles.snapshotLabel}>DT tích lũy lũy kế:</Text>
        <Text style={styles.snapshotValue}>
          {item.accumulatedRevenueSnapshot.toLocaleString('vi-VN')} đ
        </Text>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.modalContent}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Sổ phụ Doanh thu Ưu đãi</Text>
              <Text style={styles.headerSubtitle}>
                Chi tiết các đơn hàng & biến động công nợ
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#4f46e5" />
            </View>
          ) : !detail || detail.ledgerEntries.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>Chưa có giao dịch phát sinh nào.</Text>
            </View>
          ) : (
            <FlatList
              data={detail.ledgerEntries}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderItem}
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
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: '50%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#f8fafc',
  },
  headerSubtitle: {
    fontSize: 12,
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
  closeBtnText: {
    color: '#cbd5e1',
    fontSize: 16,
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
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
    backgroundColor: 'rgba(99,102,241,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: {
    color: '#818cf8',
    fontSize: 11,
    fontWeight: '700',
  },
  entryDate: {
    color: '#64748b',
    fontSize: 11,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  codeText: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  amountText: {
    fontSize: 14,
    fontWeight: '700',
  },
  positiveAmount: {
    color: '#34d399',
  },
  negativeAmount: {
    color: '#f87171',
  },
  buyerText: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 6,
  },
  snapshotRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 6,
    marginTop: 2,
  },
  snapshotLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  snapshotValue: {
    fontSize: 11,
    fontWeight: '600',
    color: '#cbd5e1',
  },
  footerBtn: {
    margin: 16,
    padding: 14,
    backgroundColor: '#334155',
    borderRadius: 12,
    alignItems: 'center',
  },
  footerBtnText: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
  },
});
