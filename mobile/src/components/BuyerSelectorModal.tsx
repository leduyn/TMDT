import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { customerApi } from '../api/customer';
import { useAuth } from '../context/AuthContext';
import { useBuyer } from '../context/BuyerContext';
import { Colors, FontSize, FontWeight, BorderRadius, Shadow } from '../theme';
import type { CustomerDTO } from '../types';

interface BuyerSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelected?: (buyer: CustomerDTO | null) => void;
  title?: string;
  subtitle?: string;
}

export function BuyerSelectorModal({
  visible,
  onClose,
  onSelected,
  title = 'Chọn người mua đặt hàng thay',
  subtitle = 'Chọn khách hàng để xem đúng giá sỉ & chính sách bán hàng',
}: BuyerSelectorModalProps) {
  const { agencyId, userRole } = useAuth();
  const { selectedCustomer, setSelectedCustomer } = useBuyer();

  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadCustomers = useCallback(async () => {
    if (!agencyId) return;
    setLoading(true);
    try {
      const data = await customerApi.getCustomers(agencyId);
      setCustomers(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách khách hàng:', err);
      setCustomers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [agencyId]);

  useEffect(() => {
    if (visible && agencyId) {
      loadCustomers();
    }
  }, [visible, agencyId, loadCustomers]);

  const handleSelect = (customer: CustomerDTO | null) => {
    setSelectedCustomer(customer);
    if (onSelected) {
      onSelected(customer);
    }
    onClose();
  };

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers;
    const q = searchQuery.toLowerCase().trim();
    return customers.filter(c => {
      const org = (c.organizationName || '').toLowerCase();
      const name = (c.receiverName || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      const tax = (c.taxCode || '').toLowerCase();
      const phone = (c.receiverPhone || '').toLowerCase();
      const email = (c.email || '').toLowerCase();
      return (
        org.includes(q) ||
        name.includes(q) ||
        code.includes(q) ||
        tax.includes(q) ||
        phone.includes(q) ||
        email.includes(q)
      );
    });
  }, [customers, searchQuery]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleBlock}>
              <View style={styles.headerIconBox}>
                <Ionicons name="people" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm theo tên, MST, SĐT, mã..."
              placeholderTextColor={Colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {Boolean(searchQuery.length > 0) ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Option: Đặt cho chính tôi / Khách lẻ */}
          <TouchableOpacity
            style={[
              styles.customerItem,
              selectedCustomer === null && styles.customerItemActive,
              { marginBottom: 8, borderColor: selectedCustomer === null ? Colors.primary : '#E5E7EB' },
            ]}
            activeOpacity={0.75}
            onPress={() => handleSelect(null)}
          >
            <View style={[styles.avatarBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="person" size={20} color={Colors.primary} />
            </View>
            <View style={styles.itemInfo}>
              <View style={styles.itemTitleRow}>
                <Text style={[styles.itemOrgName, { color: Colors.primary }]}>
                  Đặt cho chính tôi / Khách lẻ
                </Text>
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultBadgeText}>Mặc định</Text>
                </View>
              </View>
              <Text style={styles.itemMetaText}>Áp dụng bảng giá chuẩn của tài khoản đại lý</Text>
            </View>
            <View style={styles.radioBox}>
              {selectedCustomer === null ? (
                <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
              ) : (
                <View style={styles.radioUnchecked} />
              )}
            </View>
          </TouchableOpacity>

          {/* Customer list */}
          {loading ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Đang tải danh sách người mua...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredCustomers}
              keyExtractor={item => String(item.id)}
              keyboardShouldPersistTaps="handled"
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadCustomers();
              }}
              renderItem={({ item }) => {
                const isSelected = selectedCustomer?.id === item.id;
                const displayName = item.organizationName || item.receiverName || `Khách hàng #${item.id}`;
                const initial = displayName.charAt(0).toUpperCase();

                return (
                  <TouchableOpacity
                    style={[
                      styles.customerItem,
                      isSelected && styles.customerItemActive,
                    ]}
                    activeOpacity={0.75}
                    onPress={() => handleSelect(item)}
                  >
                    <View style={styles.avatarBox}>
                      <Text style={styles.avatarText}>{initial}</Text>
                    </View>
                    <View style={styles.itemInfo}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemOrgName} numberOfLines={1}>
                          {displayName}
                        </Text>
                        {Boolean(item.code) ? (
                          <View style={styles.codePill}>
                            <Text style={styles.codePillText}>{item.code}</Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.metaRow}>
                        {Boolean(item.taxCode) ? (
                          <Text style={styles.itemMetaText}>MST: {item.taxCode}</Text>
                        ) : null}
                        {Boolean(item.receiverPhone) ? (
                          <Text style={styles.itemMetaText}>• SĐT: {item.receiverPhone}</Text>
                        ) : null}
                        {Boolean(item.email) ? (
                          <Text style={styles.itemMetaText}>• ✉ {item.email}</Text>
                        ) : null}
                      </View>

                      {Boolean(item.shippingAddress || item.billingAddress) ? (
                        <Text style={styles.itemAddressText} numberOfLines={1}>
                          📍 {item.shippingAddress || item.billingAddress}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.radioBox}>
                      {isSelected ? (
                        <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                      ) : (
                        <View style={styles.radioUnchecked} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="search-outline" size={36} color={Colors.textTertiary} />
                  <Text style={styles.emptyTitle}>Không tìm thấy người mua phù hợp</Text>
                  <Text style={styles.emptySub}>Thử tìm kiếm với tên, MST hoặc số điện thoại khác</Text>
                </View>
              }
              contentContainerStyle={{ paddingBottom: 16 }}
            />
          )}

          {/* Footer actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelButtonText}>Để sau / Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '88%',
    minHeight: '50%',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    ...Shadow.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    padding: 0,
  },
  customerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: BorderRadius.md,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  customerItemActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F9FF',
  },
  avatarBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemOrgName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  defaultBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  codePill: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  codePillText: {
    fontSize: 10,
    color: '#4B5563',
    fontWeight: FontWeight.semibold,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemMetaText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  itemAddressText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  radioBox: {
    marginLeft: 8,
  },
  radioUnchecked: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
  },
  centerLoading: {
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  emptySub: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  footer: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: BorderRadius.md,
  },
  cancelButtonText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
});
