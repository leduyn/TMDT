import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme';
import type { OrderStatus, OrderTransporterDTO } from '../../types';

interface OrderTrackingStepperProps {
  status: OrderStatus;
  orderDate?: string;
  updatedDate?: string;
  autoCancelAt?: string;
  transporter?: OrderTransporterDTO;
  cancelReason?: string;
}

interface StepItem {
  id: number;
  key: string;
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  isCompleted: boolean;
  isCurrent: boolean;
  isWarning?: boolean;
}

export function OrderTrackingStepper({
  status,
  orderDate,
  updatedDate,
  autoCancelAt,
  transporter,
  cancelReason,
}: OrderTrackingStepperProps) {
  const isCancelled = status === 'CANCELLED';

  const getStepProgress = (): number => {
    switch (status) {
      case 'DRAFT':
        return 1;
      case 'PENDING_APPROVAL':
      case 'PENDING_CONFIRMATION':
      case 'PENDING':
      case 'PENDING_PAYMENT':
        return 2;
      case 'CONFIRMED':
        return 2;
      case 'PACKING':
      case 'PROCESSING':
        return 3;
      case 'DELIVERING':
      case 'SHIPPING':
        return 4;
      case 'DELIVERED':
      case 'COMPLETED':
        return 5;
      default:
        return 1;
    }
  };

  const currentLevel = getStepProgress();
  const isHoldingCredit = status === 'PENDING_CONFIRMATION' || status === 'PENDING_APPROVAL';

  const steps: StepItem[] = [
    {
      id: 1,
      key: 'created',
      title: 'Đặt hàng',
      subtitle: orderDate ? new Date(orderDate).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : undefined,
      icon: 'receipt-outline',
      isCompleted: currentLevel >= 1 && !isCancelled,
      isCurrent: currentLevel === 1 && !isCancelled,
    },
    {
      id: 2,
      key: 'confirmed',
      title: isHoldingCredit ? 'Chờ xác nhận (Nợ)' : 'Đã xác nhận',
      subtitle: isHoldingCredit
        ? 'Vướng hạn mức / Nợ quá hạn'
        : currentLevel >= 2
        ? 'Duyệt thành công'
        : 'Chờ duyệt',
      icon: isHoldingCredit ? 'warning-outline' : 'checkmark-circle-outline',
      isCompleted: currentLevel >= 2 && !isHoldingCredit && !isCancelled,
      isCurrent: currentLevel === 2 && !isCancelled,
      isWarning: isHoldingCredit,
    },
    {
      id: 3,
      key: 'packing',
      title: 'Soạn hàng',
      subtitle: currentLevel >= 3 ? 'Kho đã đóng gói' : 'Chờ kho đóng gói',
      icon: 'cube-outline',
      isCompleted: currentLevel >= 3 && !isCancelled,
      isCurrent: currentLevel === 3 && !isCancelled,
    },
    {
      id: 4,
      key: 'delivering',
      title: 'Đang giao',
      subtitle: transporter?.transporterName ? transporter.transporterName : (currentLevel >= 4 ? 'Đang trên đường giao' : 'Chờ giao hàng'),
      icon: 'car-outline',
      isCompleted: currentLevel >= 4 && !isCancelled,
      isCurrent: currentLevel === 4 && !isCancelled,
    },
    {
      id: 5,
      key: 'delivered',
      title: 'Đã giao',
      subtitle: currentLevel === 5 ? (updatedDate ? new Date(updatedDate).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : 'Hoàn thành') : 'Chờ hoàn tất',
      icon: 'shield-checkmark-outline',
      isCompleted: currentLevel === 5 && !isCancelled,
      isCurrent: currentLevel === 5 && !isCancelled,
    },
  ];

  if (isCancelled) {
    return (
      <View style={styles.cancelledBox}>
        <View style={styles.cancelledHeader}>
          <Ionicons name="close-circle" size={24} color="#EF4444" />
          <Text style={styles.cancelledTitle}>Đơn hàng đã bị hủy</Text>
        </View>
        <Text style={styles.cancelledReason}>
          Lý do: {cancelReason || 'Người mua hoặc hệ thống hủy đơn hàng sau thời hạn giữ đơn.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Tiến trình đơn hàng</Text>
      <View style={styles.timeline}>
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const dotColor = step.isWarning
            ? '#F59E0B'
            : step.isCompleted
            ? '#10B981'
            : step.isCurrent
            ? Colors.primary
            : '#D1D5DB';

          const lineColor = step.isCompleted ? '#10B981' : '#E5E7EB';

          return (
            <View key={step.key} style={styles.stepRow}>
              <View style={styles.leftCol}>
                <View style={[styles.dotWrapper, { borderColor: dotColor, backgroundColor: step.isCompleted || step.isCurrent ? dotColor : '#F9FAFB' }]}>
                  <Ionicons
                    name={step.icon}
                    size={15}
                    color={step.isCompleted || step.isCurrent ? '#ffffff' : '#9CA3AF'}
                  />
                </View>
                {!isLast ? <View style={[styles.verticalLine, { backgroundColor: lineColor }]} /> : null}
              </View>

              <View style={styles.rightCol}>
                <View style={styles.titleRow}>
                  <Text style={[styles.stepTitle, (step.isCurrent || step.isCompleted) && styles.stepTitleActive, step.isWarning && styles.stepTitleWarning]}>
                    {step.title}
                  </Text>
                  {Boolean(step.isCurrent && !step.isWarning) ? (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Hiện tại</Text>
                    </View>
                  ) : null}
                  {Boolean(step.isWarning) ? (
                    <View style={styles.warningBadge}>
                      <Text style={styles.warningBadgeText}>Cần thanh toán nợ</Text>
                    </View>
                  ) : null}
                </View>
                {Boolean(step.subtitle) ? <Text style={styles.stepSubtitle}>{step.subtitle}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 14,
  },
  timeline: {
    paddingLeft: 4,
  },
  stepRow: {
    flexDirection: 'row',
    minHeight: 52,
  },
  leftCol: {
    alignItems: 'center',
    width: 32,
  },
  dotWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  verticalLine: {
    width: 2,
    flex: 1,
    marginVertical: 3,
  },
  rightCol: {
    flex: 1,
    marginLeft: 10,
    paddingBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  stepTitleActive: {
    color: '#111827',
    fontWeight: '700',
  },
  stepTitleWarning: {
    color: '#D97706',
    fontWeight: '700',
  },
  stepSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  currentBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  currentBadgeText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  warningBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  warningBadgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  cancelledBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cancelledHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cancelledTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#DC2626',
  },
  cancelledReason: {
    fontSize: 13,
    color: '#7F1D1D',
    lineHeight: 18,
  },
});

