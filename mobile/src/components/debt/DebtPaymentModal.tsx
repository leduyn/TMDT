import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../../theme';
import type { AgencyDebtDTO } from '../../types';
import { formatPrice } from '../../utils';
import { orderApi } from '../../api/order';
import { debtApi } from '../../api/debt';

interface DebtPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  debt?: AgencyDebtDTO | null;
  targetOrderId?: number;
  targetOrderCode?: string;
  amount?: number;
  agencyCode?: string;
  onPaymentReported?: () => void;
}

export function DebtPaymentModal({
  visible,
  onClose,
  debt,
  targetOrderId,
  targetOrderCode,
  amount,
  agencyCode,
  onPaymentReported,
}: DebtPaymentModalProps) {
  const [imageLoading, setImageLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!debt && !targetOrderId) return null;

  const payAmount = amount && amount > 0
    ? amount
    : (debt ? (debt.remainingToCollect > 0 ? debt.remainingToCollect : debt.value - (debt.paidValue || 0)) : 0);

  const transferSyntax = targetOrderCode
    ? `TTDH ${targetOrderCode} ${agencyCode || ''}`.trim()
    : (targetOrderId
        ? `TTDH ${targetOrderId} ${agencyCode || ''}`.trim()
        : (debt ? `TTNO ${debt.debtCode || debt.id} ${agencyCode || ''}`.trim() : `TT ${agencyCode || ''}`.trim()));

  // Bank Info
  const bankConfig = {
    bankName: 'MBBank (Ngân hàng Quân Đội)',
    bankId: '970422', // BIN MBBank
    accountNo: '0888999888',
    accountName: 'CONG TY TNHH AN TIN',
  };

  const qrUrl = `https://img.vietqr.io/image/${bankConfig.bankId}-${bankConfig.accountNo}-compact2.png?amount=${payAmount}&addInfo=${encodeURIComponent(transferSyntax)}&accountName=${encodeURIComponent(bankConfig.accountName)}`;

  const handleCopy = (label: string, value: string) => {
    setCopiedField(label);
    Alert.alert('Đã sao chép', `${label}: ${value}`);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleConfirmPaid = async () => {
    setSubmitting(true);
    try {
      // 1. Tạo giao dịch thanh toán dạng Nháp (DRAFT) trên hệ thống để Admin duyệt tại /credit/transactions
      await debtApi.reportMobilePayment({
        orderId: targetOrderId,
        debtId: debt?.id,
        amount: payAmount,
        transferSyntax: transferSyntax,
        bankName: bankConfig.bankName,
        bankAccountNumber: bankConfig.accountNo,
        note: `Khách hàng chuyển khoản VietQR: ${transferSyntax}`,
      });

      // 2. Thông báo xác nhận cho người dùng
      Alert.alert(
        'Đã gửi thông báo thanh toán',
        targetOrderId
          ? 'Cảm ơn bạn! Đã gửi thông báo thanh toán đến Kế toán. Đơn hàng sẽ được kiểm tra và giải tỏa ngay khi Kế toán xác nhận giao dịch.'
          : 'Cảm ơn bạn! Đã gửi thông báo thanh toán đến Kế toán. Công nợ sẽ được cập nhật giảm trừ ngay khi Kế toán xác nhận.',
        [
          {
            text: 'Đồng ý',
            onPress: () => {
              onClose();
              onPaymentReported?.();
            },
          },
        ]
      );
    } catch (e: any) {
      console.warn('Could not report mobile payment', e);
      Alert.alert('Thông báo', e.message || 'Không thể gửi thông báo thanh toán. Vui lòng thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="qr-code-outline" size={22} color={Colors.primary} />
              <Text style={styles.headerTitle}>
                {targetOrderId ? 'Thanh toán giải tỏa đơn hàng' : 'Thanh toán công nợ'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Invoice Summary Box */}
            <View style={styles.summaryBox}>
              {debt ? (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Mã chứng từ / Hóa đơn:</Text>
                    <Text style={styles.summaryValueCode}>{debt.debtCode || `#${debt.id}`}</Text>
                  </View>
                  {debt.orderId ? (
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Mã đơn hàng liên quan:</Text>
                      <Text style={styles.summaryValue}>#{debt.orderId}</Text>
                    </View>
                  ) : null}
                  {debt.dueDate ? (
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Hạn thanh toán:</Text>
                      <Text style={styles.summaryValue}>
                        {new Date(debt.dueDate).toLocaleDateString('vi-VN')}
                      </Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Mã đơn hàng:</Text>
                    <Text style={styles.summaryValueCode}>{targetOrderCode || `#${targetOrderId}`}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Mục đích:</Text>
                    <Text style={[styles.summaryValue, { color: '#059669', fontWeight: '600' }]}>
                      Thanh toán bù hạn mức đơn hàng
                    </Text>
                  </View>
                </>
              )}
              <View style={[styles.summaryRow, { marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#E2E8F0' }]}>
                <Text style={styles.totalPayLabel}>Số tiền cần thanh toán:</Text>
                <Text style={styles.totalPayAmount}>{formatPrice(payAmount)}</Text>
              </View>
            </View>

            {/* QR Code Container */}
            <View style={styles.qrContainer}>
              <Text style={styles.qrTitle}>Quét mã VietQR để thanh toán 24/7</Text>
              <Text style={styles.qrSub}>Mở app ngân hàng bất kỳ để quét mã tự động điền số tiền và nội dung</Text>

              <View style={styles.qrWrapper}>
                {imageLoading ? (
                  <View style={styles.qrLoadingBox}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.qrLoadingText}>Đang tạo mã QR thanh toán...</Text>
                  </View>
                ) : null}
                <Image
                  source={{ uri: qrUrl }}
                  style={[styles.qrImage, imageLoading && { display: 'none' }]}
                  onLoadStart={() => setImageLoading(true)}
                  onLoadEnd={() => setImageLoading(false)}
                />
              </View>
            </View>

            {/* Bank details with Copy buttons */}
            <View style={styles.bankDetailsCard}>
              <Text style={styles.bankDetailsTitle}>Thông tin chuyển khoản thủ công:</Text>

              <View style={styles.bankDetailRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankFieldLabel}>Ngân hàng thụ hưởng</Text>
                  <Text style={styles.bankFieldValue}>{bankConfig.bankName}</Text>
                </View>
              </View>

              <View style={styles.bankDetailRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankFieldLabel}>Số tài khoản</Text>
                  <Text style={[styles.bankFieldValue, styles.bankHighlight]}>{bankConfig.accountNo}</Text>
                </View>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => handleCopy('Số tài khoản', bankConfig.accountNo)}
                >
                  <Ionicons name="copy-outline" size={14} color={Colors.primary} />
                  <Text style={styles.copyBtnText}>Sao chép</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.bankDetailRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankFieldLabel}>Tên người thụ hưởng</Text>
                  <Text style={styles.bankFieldValue}>{bankConfig.accountName}</Text>
                </View>
              </View>

              <View style={styles.bankDetailRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankFieldLabel}>Số tiền</Text>
                  <Text style={[styles.bankFieldValue, { color: '#DC2626', fontWeight: '700' }]}>
                    {formatPrice(payAmount)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => handleCopy('Số tiền', String(payAmount))}
                >
                  <Ionicons name="copy-outline" size={14} color={Colors.primary} />
                  <Text style={styles.copyBtnText}>Sao chép</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.bankDetailRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankFieldLabel}>Nội dung chuyển khoản (bắt buộc đúng)</Text>
                  <Text style={[styles.bankFieldValue, styles.bankSyntax]}>{transferSyntax}</Text>
                </View>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => handleCopy('Nội dung chuyển khoản', transferSyntax)}
                >
                  <Ionicons name="copy-outline" size={14} color={Colors.primary} />
                  <Text style={styles.copyBtnText}>Sao chép</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Note alert */}
            <View style={styles.autoNoteBox}>
              <Ionicons name="information-circle-outline" size={18} color="#059669" />
              <Text style={styles.autoNoteText}>
                Hệ thống tự động cập nhật giảm trừ công nợ sau 1-3 phút khi tài khoản công ty nhận được tiền. Vui lòng ghi chính xác nội dung chuyển khoản.
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.doneBtn, submitting && { opacity: 0.7 }]}
                onPress={handleConfirmPaid}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-done-circle-outline" size={18} color="#ffffff" />
                    <Text style={styles.doneBtnText}>Tôi đã chuyển khoản xong</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose} disabled={submitting} activeOpacity={0.85}>
                <Text style={styles.closeBtnText}>Đóng</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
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
  sheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.lg,
    padding: 14,
    gap: 6,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  summaryValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
  },
  summaryValueCode: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '700',
  },
  totalPayLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  totalPayAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#DC2626',
  },
  qrContainer: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.xl,
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  qrTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  qrSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  qrWrapper: {
    width: 240,
    height: 240,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrLoadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  qrLoadingText: {
    fontSize: 12,
    color: '#64748B',
  },
  qrImage: {
    width: 240,
    height: 240,
    resizeMode: 'contain',
  },
  bankDetailsCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    marginBottom: 14,
  },
  bankDetailsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 2,
  },
  bankDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bankFieldLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  bankFieldValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
    marginTop: 2,
  },
  bankHighlight: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  bankSyntax: {
    color: '#059669',
    fontWeight: '700',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  autoNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: BorderRadius.md,
    padding: 12,
    marginBottom: 16,
  },
  autoNoteText: {
    fontSize: 12,
    color: '#065F46',
    flex: 1,
    lineHeight: 18,
  },
  actionRow: {
    gap: 10,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
  },
  closeBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
});
