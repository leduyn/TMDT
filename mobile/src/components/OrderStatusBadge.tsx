import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { OrderStatus } from '../types';

const statusColors: Record<OrderStatus, string> = {
  DRAFT: '#6b7280',
  PENDING_APPROVAL: '#f59e0b',
  PENDING_CONFIRMATION: '#f97316',
  CONFIRMED: '#10b981',
  PACKING: '#8b5cf6',
  DELIVERING: '#0ea5e9',
  DELIVERED: '#059669',
  COMPLETED: '#10b981',
  CANCELLED: '#ef4444',
  NEW: '#3b82f6',
  PENDING: '#f59e0b',
  PROCESSING: '#8b5cf6',
  SHIPPING: '#0ea5e9',
  PENDING_PAYMENT: '#ec4899',
  RETURNED: '#f97316',
};

const statusLabels: Record<OrderStatus, string> = {
  DRAFT: 'Đơn nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  PENDING_CONFIRMATION: 'Chờ xác nhận (Nợ)',
  CONFIRMED: 'Đã xác nhận',
  PACKING: 'Đang soạn hàng',
  DELIVERING: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  NEW: 'Mới',
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  SHIPPING: 'Đang giao',
  PENDING_PAYMENT: 'Chờ thanh toán',
  RETURNED: 'Đã trả hàng',
};

interface Props {
  status: OrderStatus;
}

export function OrderStatusBadge({ status }: Props) {
  const color = statusColors[status] || '#6b7280';
  const label = statusLabels[status] || status || 'Đơn hàng';
  return (
    <View style={[styles.badge, { backgroundColor: color + '20' }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
