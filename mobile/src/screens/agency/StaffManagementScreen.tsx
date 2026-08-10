import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Modal, TextInput, Switch,
} from 'react-native';
import { SafeScreen } from '../../components/SafeScreen';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { agencyStaffApi, type AgencyStaffDTO } from '../../api/agencyStaff';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';

export function StaffManagementScreen({ navigation }: any) {
  const { agencyId, agencyType, user } = useAuth();
  const [staffList, setStaffList] = useState<AgencyStaffDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AgencyStaffDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [canCreateOrder, setCanCreateOrder] = useState(true);
  const [canViewPrices, setCanViewPrices] = useState(true);
  const [canViewPromotions, setCanViewPromotions] = useState(true);
  const [active, setActive] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadStaff();
    }, [agencyId])
  );

  const loadStaff = async () => {
    if (!agencyId) { setLoading(false); return; }
    try {
      const data = await agencyStaffApi.getByAgency(agencyId);
      setStaffList(data);
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể tải danh sách tài khoản');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditing(null);
    setFullName('');
    setPhone('');
    setPassword('');
    setCanCreateOrder(true);
    setCanViewPrices(true);
    setCanViewPromotions(true);
    setActive(true);
    setShowModal(true);
  };

  const openEditModal = (staff: AgencyStaffDTO) => {
    setEditing(staff);
    setFullName(staff.fullName);
    setPhone(staff.phone);
    setPassword('');
    setCanCreateOrder(staff.canCreateOrder);
    setCanViewPrices(staff.canViewPrices);
    setCanViewPromotions(staff.canViewPromotions);
    setActive(staff.active);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ Họ tên và Số điện thoại');
      return;
    }
    if (!editing && password.length < 6) {
      Alert.alert('Mật khẩu', 'Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await agencyStaffApi.update(editing.id, {
          fullName: fullName.trim(),
          phone: phone.trim(),
          password: password || undefined,
          active,
          canCreateOrder,
          canViewPrices,
          canViewPromotions,
        });
        Alert.alert('Thành công', 'Đã cập nhật tài khoản');
      } else {
        await agencyStaffApi.create({
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
          canCreateOrder,
          canViewPrices,
          canViewPromotions,
        });
        Alert.alert('Thành công', 'Đã tạo tài khoản');
      }
      setShowModal(false);
      loadStaff();
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể lưu tài khoản');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (staff: AgencyStaffDTO) => {
    Alert.alert('Xóa tài khoản', `Xóa tài khoản của ${staff.fullName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await agencyStaffApi.remove(staff.id);
            Alert.alert('Thành công', 'Đã xóa tài khoản');
            loadStaff();
          } catch (e: any) {
            Alert.alert('Lỗi', e?.message || 'Không thể xóa tài khoản');
          }
        },
      },
    ]);
  };

  const permLabel = (staff: AgencyStaffDTO) => {
    const perms: string[] = [];
    if (staff.canCreateOrder) perms.push('Tạo đơn');
    if (staff.canViewPrices) perms.push('Xem giá');
    if (staff.canViewPromotions) perms.push('CTKM');
    return perms.length > 0 ? perms.join(', ') : 'Không có quyền';
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  return (
    <SafeScreen style={styles.screen} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerBarTitle}>Quản lý nhân viên</Text>
        <TouchableOpacity style={styles.backBtn} onPress={openAddModal}>
          <Ionicons name="add" size={26} color={Colors.white} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 40 }}>
        {staffList.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="people-outline" size={40} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>Chưa có tài khoản nhân viên nào</Text>
            <Text style={styles.emptyHint}>Nhấn nút + để tạo tài khoản cho nhân viên</Text>
          </View>
        ) : (
          staffList.map((staff) => (
            <View key={staff.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{(staff.fullName || '?')[0].toUpperCase()}</Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{staff.fullName}</Text>
                  <Text style={styles.cardPhone}>{staff.phone}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: staff.active ? '#dcfce7' : '#fee2e2' }]}>
                  <Text style={[styles.statusText, { color: staff.active ? '#16a34a' : '#dc2626' }]}>
                    {staff.active ? 'Hoạt động' : 'Vô hiệu'}
                  </Text>
                </View>
              </View>
              <Text style={styles.permText}>{permLabel(staff)}</Text>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => openEditModal(staff)}>
                  <Ionicons name="create-outline" size={16} color={Colors.primary} />
                  <Text style={styles.actionText}>Sửa</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { marginLeft: 8 }]} onPress={() => handleDelete(staff)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                  <Text style={[styles.actionText, { color: Colors.error }]}>Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editing ? 'Cập nhật tài khoản' : 'Tạo tài khoản nhân viên'}</Text>
            <Text style={styles.modalSubtitle}>Đại lý: {user?.displayName || agencyId}</Text>
            <ScrollView style={{ maxHeight: 520 }}>
              <Text style={styles.label}>Họ tên</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nhập họ tên"
                placeholderTextColor={Colors.textTertiary}
              />
              <Text style={styles.label}>Số điện thoại</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="Nhập số điện thoại đăng nhập"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
              />
              <Text style={styles.label}>{editing ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'}</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder={editing ? 'Để trống nếu giữ nguyên' : 'Ít nhất 6 ký tự'}
                placeholderTextColor={Colors.textTertiary}
                secureTextEntry
              />
              <Text style={styles.label}>Phân quyền</Text>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Tạo đơn hàng</Text>
                <Switch value={canCreateOrder} onValueChange={setCanCreateOrder} trackColor={{ true: Colors.primary }} />
              </View>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Xem giá sản phẩm</Text>
                <Switch value={canViewPrices} onValueChange={setCanViewPrices} trackColor={{ true: Colors.primary }} />
              </View>
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Xem thông tin CTKM</Text>
                <Switch value={canViewPromotions} onValueChange={setCanViewPromotions} trackColor={{ true: Colors.primary }} />
              </View>
              {editing && (
                <View style={styles.toggleRow}>
                  <Text style={styles.toggleLabel}>Trạng thái hoạt động</Text>
                  <Switch value={active} onValueChange={setActive} trackColor={{ true: Colors.primary }} />
                </View>
              )}
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.submitBtn, saving && styles.submitBtnDisabled]} disabled={saving} onPress={handleSave}>
                {saving ? <ActivityIndicator size="small" color={Colors.white} /> : <Text style={styles.submitBtnText}>Lưu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBarTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  emptyBox: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: Spacing.md },
  emptyHint: { fontSize: FontSize.sm, color: Colors.textTertiary, marginTop: Spacing.xs },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadow.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md,
  },
  avatarText: { fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white },
  cardInfo: { flex: 1 },
  cardName: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.textPrimary },
  cardPhone: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  permText: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing.md },
  cardActions: { flexDirection: 'row', marginTop: Spacing.md },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.semibold },
  modalOverlay: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.overlay, padding: Spacing.xxl,
  },
  modalContent: {
    width: '100%', backgroundColor: Colors.white, borderRadius: BorderRadius.lg,
    padding: Spacing.xxl,
  },
  modalTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary, marginBottom: Spacing.xs },
  modalSubtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: {
    borderWidth: 1, borderColor: Colors.borderLight, borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, marginBottom: Spacing.md,
    fontSize: FontSize.md, color: Colors.textPrimary, backgroundColor: Colors.background,
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  toggleLabel: { fontSize: FontSize.md, color: Colors.textPrimary },
  modalActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  cancelBtn: {
    flex: 1, alignItems: 'center', padding: Spacing.lg,
    backgroundColor: Colors.borderLight, borderRadius: BorderRadius.md,
  },
  cancelBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  submitBtn: {
    flex: 1, alignItems: 'center', padding: Spacing.lg,
    backgroundColor: Colors.primary, borderRadius: BorderRadius.md,
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
});
