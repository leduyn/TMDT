import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Image, Alert, Modal
} from 'react-native';
import { SafeScreen } from '../../components/SafeScreen';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { useFavorites } from '../../context/FavoritesContext';
import { userApi } from '../../api/auth';
import { agencyApi, type AgencyDTO } from '../../api/agency';
import { uploadApi } from '../../api/upload';
import { upgradeApi } from '../../api/upgrade';
import { loyaltyApi } from '../../api/loyalty';
import { agencyRebateApi } from '../../api/rebate';
import type { GamificationProfileDTO } from '../../types/loyalty';
import { LinearGradient } from 'expo-linear-gradient';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import { resolveImageUrl } from '../../utils';
import type { UserDTO } from '../../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function ProfileScreen({ navigation }: any) {
  const { user, logout, userRole, isStaff, agencyId, agencyType: authAgencyType, syncAgencyType } = useAuth();
  const { selectedCustomer } = useBuyer();
  const { favoriteCount } = useFavorites();
  const [profile, setProfile] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [upgradeStatus, setUpgradeStatus] = useState<string>('NONE');
  const [agencyType, setAgencyType] = useState<string>('');
  const [terms, setTerms] = useState<{ content: string; version: string } | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [loyaltyProfile, setLoyaltyProfile] = useState<GamificationProfileDTO | null>(null);
  const [rebateEstimatedTotal, setRebateEstimatedTotal] = useState<number>(0);

  const isAgencyUser =
    userRole === 'ROLE_AGENCY' ||
    userRole === 'AGENCY' ||
    Boolean(agencyId || user?.agencyId || profile?.agencyId);
  const effectiveAgencyType = (agencyType || authAgencyType || 'RETAIL').toUpperCase();

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadUpgradeStatus();
      loadLoyalty();
      loadRebates();
    }, [user?.agencyId])
  );

  const loadRebates = async () => {
    const aid =
      user?.agencyId ||
      (profile?.agencyId ?? null) ||
      (profile?.agencyIds?.[0] ? Number(profile.agencyIds[0]) : null);
    try {
      const list = await agencyRebateApi.getMyRebates(aid ?? undefined);
      const total = (list || []).reduce((acc, item) => acc + (item.estimatedRebateAmount || 0), 0);
      setRebateEstimatedTotal(total);
    } catch { }
  };

  const loadLoyalty = async () => {
    const aid =
      user?.agencyId ||
      (profile?.agencyId ?? null) ||
      (profile?.agencyIds?.[0] ? Number(profile.agencyIds[0]) : null) ||
      1;
    try {
      const data = await loyaltyApi.getProfile(aid);
      setLoyaltyProfile(data);
    } catch { }
  };

  const loadProfile = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const data = await userApi.getMe();
      setProfile(data);
    } catch { } finally {
      setLoading(false);
    }
  };

  const loadUpgradeStatus = async () => {
    try {
      const data = await upgradeApi.getUpgradeStatus();
      setAgencyType(data.type);
      setUpgradeStatus(data.upgradeStatus);
      if (data.type && data.type !== authAgencyType) {
        await syncAgencyType(data.type);
      }
    } catch { }
  };

  const handleRequestUpgrade = async () => {
    if (!terms || !agreedToTerms) return;
    setUpgradeLoading(true);
    try {
      await upgradeApi.requestUpgrade(true, terms.version);
      Alert.alert('Thành công', 'Yêu cầu nâng cấp đã được gửi. Vui lòng chờ xét duyệt.');
      setShowUpgradeModal(false);
      setUpgradeStatus('PENDING');
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể gửi yêu cầu');
    } finally {
      setUpgradeLoading(false);
    }
  };

  const openUpgradeModal = async () => {
    try {
      const data = await upgradeApi.getTerms();
      setTerms(data);
      setAgreedToTerms(false);
      setShowUpgradeModal(true);
    } catch (e: any) {
      Alert.alert('Lỗi', 'Không thể tải điều khoản');
    }
  };

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Cần quyền truy cập', 'Vui lòng cấp quyền truy cập thư viện ảnh để đổi avatar');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    setSaving(true);
    try {
      const { url } = await uploadApi.uploadAvatar(result.assets[0].uri, result.assets[0].mimeType);
      const aid = profile?.agencyId || user?.agencyId || agencyId;
      if (isAgencyUser && aid) {
        await agencyApi.update(aid, { avatarUrl: url });
      } else {
        await userApi.updateProfile({ avatarUrl: url });
      }
      const updated = { ...(profile || (user as UserDTO)), avatarUrl: url };
      setProfile(updated);
      await AsyncStorage.setItem('user', JSON.stringify(updated));
      Alert.alert('Thành công', 'Đã cập nhật ảnh đại diện');
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể tải ảnh lên');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    logout().catch(console.error);
  };

  const infoItems = [
    { label: 'Tên đăng nhập', value: profile?.username || user?.username },
    { label: 'Email', value: profile?.email || user?.email },
    { label: 'Số điện thoại', value: profile?.phone },
    { label: 'Vai trò', value: userRole === 'COMPANY' || userRole === 'ROLE_COMPANY' ? 'Quản trị viên' : isAgencyUser ? (effectiveAgencyType === 'WHOLESALE' ? 'Đại lý (Khách sỉ)' : 'Đại lý (Khách lẻ)') : 'Khách hàng' },
    { label: 'Tên hiển thị', value: profile?.displayName },
    { label: 'Tên tổ chức', value: profile?.organizationName },
    { label: 'Mã số thuế', value: profile?.taxCode },
    { label: 'Địa chỉ', value: profile?.shippingAddress },
    { label: 'Địa chỉ thanh toán', value: profile?.billingAddress },
    { label: 'Tổng công nợ', value: profile?.totalDebt != null ? `${profile.totalDebt.toLocaleString('vi-VN')}đ` : undefined },
  ];

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  return (
    <SafeScreen style={styles.screen} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerBarTitle}>Hồ sơ</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView style={styles.container}>
        <View style={styles.profileCard}>
          <TouchableOpacity style={styles.avatarWrapper} onPress={pickAvatar} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="large" color={Colors.primary} style={styles.avatarLoading} />
            ) : profile?.avatarUrl || user?.avatarUrl ? (
              <Image source={{ uri: resolveImageUrl(profile?.avatarUrl || user?.avatarUrl) }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(profile?.username || user?.username || '?')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.avatarOverlay}>
              <Ionicons name="camera" size={20} color={Colors.white} />
            </View>
          </TouchableOpacity>
          <Text style={styles.name}>{profile?.username || user?.username}</Text>
          <Text style={styles.role}>
            {userRole === 'ADMIN' || userRole === 'COMPANY' || userRole === 'ROLE_COMPANY'
              ? 'Quản trị viên'
              : isAgencyUser
              ? effectiveAgencyType === 'WHOLESALE'
                ? 'Đại lý • Khách sỉ'
                : 'Đại lý • Khách lẻ'
              : 'Khách hàng'}
          </Text>
        </View>

        {loyaltyProfile && (
          <TouchableOpacity
            style={styles.loyaltyCardShortcut}
            onPress={() => navigation.navigate('Loyalty')}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={
                loyaltyProfile.levelNumber === 4
                  ? ['#2563EB', '#1E1B4B']
                  : loyaltyProfile.levelNumber === 3
                  ? ['#D97706', '#78350F']
                  : loyaltyProfile.levelNumber === 2
                  ? ['#475569', '#1E293B']
                  : ['#5C3D28', '#2C1D11']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loyaltyCardGradient}
            >
              <View style={styles.loyaltyCardLeft}>
                <View style={styles.loyaltyTierTag}>
                  <Text style={styles.loyaltyEmoji}>
                    {loyaltyProfile.levelNumber === 4 ? '💎' : loyaltyProfile.levelNumber === 3 ? '🥇' : loyaltyProfile.levelNumber === 2 ? '🥈' : '🥉'}
                  </Text>
                  <Text style={styles.loyaltyTierName}>{loyaltyProfile.levelName}</Text>
                  <View style={styles.loyaltyRankBadge}>
                    <Text style={styles.loyaltyRankBadgeText}>
                      Hạng #{loyaltyProfile.ranking || 1}
                    </Text>
                  </View>
                </View>
                <Text style={styles.loyaltyPointsVal}>
                  {loyaltyProfile.pointsBalance.toLocaleString('vi-VN')}{' '}
                  <Text style={styles.loyaltyPtsUnit}>PTS</Text>
                </Text>
              </View>
              <View style={styles.loyaltyCardRight}>
                <View style={styles.loyaltyDetailBtn}>
                  <Text style={styles.loyaltyDetailBtnText}>Chi tiết</Text>
                  <Ionicons name="chevron-forward" size={14} color={Colors.white} />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Đơn hàng & Tiện ích</Text>
          <TouchableOpacity
            style={styles.favoriteShortcutRow}
            onPress={() => navigation.navigate('OrderTracking')}
            activeOpacity={0.75}
          >
            <View style={styles.favoriteShortcutLeft}>
              <View style={[styles.favoriteIconBox, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="cube-outline" size={20} color="#059669" />
              </View>
              <View>
                <Text style={styles.favoriteShortcutTitle}>Đơn hàng của tôi</Text>
                <Text style={styles.favoriteShortcutSub}>Theo dõi tiến trình & lịch sử đơn hàng</Text>
              </View>
            </View>
            <View style={styles.favoriteShortcutRight}>
              <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.favoriteShortcutRow, { marginTop: 10 }]}
            onPress={() => navigation.navigate('FavoriteProducts')}
            activeOpacity={0.75}
          >
            <View style={styles.favoriteShortcutLeft}>
              <View style={styles.favoriteIconBox}>
                <Ionicons name="heart" size={20} color="#e11d48" />
              </View>
              <View>
                <Text style={styles.favoriteShortcutTitle}>Sản phẩm yêu thích</Text>
                <Text style={styles.favoriteShortcutSub}>Xem nhanh danh sách sản phẩm đã lưu</Text>
              </View>
            </View>
            <View style={styles.favoriteShortcutRight}>
              {favoriteCount > 0 && (
                <View style={styles.favoriteCountPill}>
                  <Text style={styles.favoriteCountPillText}>{favoriteCount}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.favoriteShortcutRow, { marginTop: 10 }]}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Debt' } as any)}
            activeOpacity={0.75}
          >
            <View style={styles.favoriteShortcutLeft}>
              <View style={[styles.favoriteIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="wallet-outline" size={20} color="#2563EB" />
              </View>
              <View>
                <Text style={styles.favoriteShortcutTitle}>Công nợ & Tín dụng</Text>
                <Text style={styles.favoriteShortcutSub}>Hạn mức, hóa đơn & thanh toán VietQR</Text>
              </View>
            </View>
            <View style={styles.favoriteShortcutRight}>
              <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.favoriteShortcutRow, { marginTop: 10 }]}
            onPress={() => navigation.navigate('AgencyRebate')}
            activeOpacity={0.75}
          >
            <View style={styles.favoriteShortcutLeft}>
              <View style={[styles.favoriteIconBox, { backgroundColor: '#FFF7ED' }]}>
                <Ionicons name="trending-up-outline" size={20} color="#EA580C" />
              </View>
              <View>
                <Text style={styles.favoriteShortcutTitle}>Chiết khấu Doanh số</Text>
                <Text style={styles.favoriteShortcutSub}>
                  {rebateEstimatedTotal > 0
                    ? `Ước tính: ${Math.round(rebateEstimatedTotal).toLocaleString('vi-VN')} đ`
                    : 'Theo dõi mốc thưởng bậc thang & cấn trừ nợ'}
                </Text>
              </View>
            </View>
            <View style={styles.favoriteShortcutRight}>
              {rebateEstimatedTotal > 0 ? (
                <View style={styles.loyaltyPill}>
                  <Text style={styles.loyaltyPillText}>
                    {`${Math.round(rebateEstimatedTotal).toLocaleString('vi-VN')}đ`}
                  </Text>
                </View>
              ) : null}
              <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.favoriteShortcutRow, { marginTop: 10 }]}
            onPress={() => navigation.navigate('Loyalty')}
            activeOpacity={0.75}
          >
            <View style={styles.favoriteShortcutLeft}>
              <View style={[styles.favoriteIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="ribbon-outline" size={20} color="#D97706" />
              </View>
              <View>
                <Text style={styles.favoriteShortcutTitle}>Hội viên & Điểm thưởng</Text>
                <Text style={styles.favoriteShortcutSub}>
                  {loyaltyProfile
                    ? `${loyaltyProfile.levelName} • ${loyaltyProfile.pointsBalance.toLocaleString('vi-VN')} PTS`
                    : 'Tích điểm, thăng hạng & bảng xếp hạng thi đua'}
                </Text>
              </View>
            </View>
            <View style={styles.favoriteShortcutRight}>
              {loyaltyProfile && (
                <View style={styles.loyaltyPill}>
                  <Text style={styles.loyaltyPillText}>
                    {loyaltyProfile.pointsBalance.toLocaleString('vi-VN')} PTS
                  </Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
            </View>
          </TouchableOpacity>

          {isAgencyUser && !isStaff ? (
            <TouchableOpacity
              style={[styles.favoriteShortcutRow, { marginTop: 10 }]}
              onPress={() => navigation.navigate('AccountTypeSwitch')}
              activeOpacity={0.75}
            >
              <View style={styles.favoriteShortcutLeft}>
                <View style={[styles.favoriteIconBox, { backgroundColor: effectiveAgencyType === 'WHOLESALE' ? '#FEF3C7' : '#E0F2FE' }]}>
                  <Ionicons
                    name="swap-vertical-outline"
                    size={20}
                    color={effectiveAgencyType === 'WHOLESALE' ? '#D97706' : '#0284C7'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.favoriteShortcutTitle}>
                    {effectiveAgencyType === 'WHOLESALE'
                      ? 'Chuyển đổi Khách sỉ → Khách lẻ'
                      : 'Nâng cấp Khách lẻ → Khách sỉ'}
                  </Text>
                  <Text style={styles.favoriteShortcutSub}>
                    {upgradeStatus === 'PENDING'
                      ? 'Đang có yêu cầu chuyển đổi chờ Công ty duyệt'
                      : upgradeStatus === 'REJECTED'
                      ? 'Yêu cầu gần nhất bị từ chối • Xem lý do & gửi lại'
                      : effectiveAgencyType === 'WHOLESALE'
                      ? 'Cấn trừ Tiền bảo lãnh & gửi yêu cầu về Khách lẻ'
                      : 'Gửi yêu cầu lên Khách sỉ để hưởng giá sỉ & công nợ'}
                  </Text>
                </View>
              </View>
              <View style={styles.favoriteShortcutRight}>
                {upgradeStatus === 'PENDING' ? (
                  <View style={styles.loyaltyPill}>
                    <Text style={styles.loyaltyPillText}>Chờ duyệt</Text>
                  </View>
                ) : null}
                <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
              </View>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin tài khoản</Text>
          {infoItems.map((item, idx) =>
            item.value ? (
              <View key={idx} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{item.label}</Text>
                <Text style={styles.infoValue}>{item.value}</Text>
              </View>
            ) : null
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tài khoản đại lý</Text>
          {profile?.agencyNames?.length ? (
            profile.agencyNames.map((name, idx) => (
              <Text key={idx} style={styles.agencyName}>{name}</Text>
            ))
          ) : (
            <Text style={styles.noData}>Chưa liên kết đại lý</Text>
          )}
        </View>

        {isAgencyUser && !isStaff && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quản lý tài khoản nhân viên</Text>
            <Text style={styles.noData}>Tạo và phân quyền tài khoản cho nhân viên của đại lý.</Text>
            <TouchableOpacity
              style={styles.changeBuyerBtn}
              onPress={() => navigation.navigate('StaffManagement')}
              activeOpacity={0.85}
            >
              <Ionicons name="people-outline" size={20} color={Colors.white} />
              <Text style={styles.changeBuyerBtnText}>Quản lý nhân viên</Text>
            </TouchableOpacity>
          </View>
        )}

        {isAgencyUser && effectiveAgencyType === 'WHOLESALE' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Người mua</Text>
            <Text style={styles.noData} numberOfLines={2}>
              {selectedCustomer
                ? `Đang chọn: ${selectedCustomer.organizationName || `KH-${selectedCustomer.id}`}`
                : 'Chưa chọn người mua (đang dùng bảng giá mặc định)'}
            </Text>
            <TouchableOpacity
              style={[styles.changeBuyerBtn]}
              onPress={() => navigation.navigate('Welcome')}
              activeOpacity={0.85}
            >
              <Ionicons name="swap-horizontal-outline" size={20} color={Colors.white} />
              <Text style={styles.changeBuyerBtnText}>
                {selectedCustomer ? 'Đổi người mua' : 'Chọn người mua'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutBtnText}>Đăng xuất</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      <ConfirmModal
        visible={showLogoutModal}
        title="Đăng xuất"
        message="Bạn có chắc muốn đăng xuất?"
        confirmText="Đăng xuất"
        cancelText="Hủy"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />

      <Modal visible={showUpgradeModal} transparent animationType="fade" onRequestClose={() => setShowUpgradeModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Điều khoản nâng cấp</Text>
            <Text style={styles.modalSubtitle}>Vui lòng đọc và đồng ý với điều khoản trước khi gửi yêu cầu</Text>
            <ScrollView style={styles.termsScroll}>
              <Text style={styles.termsText}>{terms?.content || 'Đang tải...'}</Text>
            </ScrollView>
            <TouchableOpacity style={styles.checkboxRow} onPress={() => setAgreedToTerms(!agreedToTerms)}>
              <Ionicons
                name={agreedToTerms ? 'checkbox' : 'square-outline'}
                size={22}
                color={agreedToTerms ? Colors.primary : Colors.textSecondary}
              />
              <Text style={styles.checkboxLabel}>Tôi đồng ý với điều khoản nâng cấp</Text>
            </TouchableOpacity>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowUpgradeModal(false)}>
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, !agreedToTerms && styles.submitBtnDisabled]}
                disabled={!agreedToTerms || upgradeLoading}
                onPress={handleRequestUpgrade}
              >
                {upgradeLoading ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.submitBtnText}>Gửi yêu cầu</Text>
                )}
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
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
  profileCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    ...Shadow.md,
  },
  avatarWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: Spacing.md,
    position: 'relative',
  },
  avatarLoading: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
  },
  avatarOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatarText: { fontSize: 32, fontWeight: FontWeight.bold, color: Colors.white },
  avatarImage: { width: 80, height: 80, borderRadius: 40, marginBottom: Spacing.md },
  name: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  role: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing.xs },
  section: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    ...Shadow.sm,
  },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textPrimary, marginBottom: Spacing.md },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  infoLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  infoValue: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.textPrimary, maxWidth: '55%', textAlign: 'right' },
  agencyName: { fontSize: FontSize.md, color: Colors.textPrimary, marginBottom: Spacing.xs },
  noData: { fontSize: FontSize.sm, color: Colors.textTertiary },
  favoriteShortcutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  favoriteShortcutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  favoriteIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF1F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteShortcutTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  favoriteShortcutSub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  favoriteShortcutRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  favoriteCountPill: {
    backgroundColor: '#e11d48',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  favoriteCountPillText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  loyaltyCardShortcut: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  loyaltyCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  loyaltyCardLeft: {
    flex: 1,
  },
  loyaltyTierTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  loyaltyEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  loyaltyTierName: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: 'rgba(255, 255, 255, 0.9)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  loyaltyPointsVal: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.extrabold,
    color: Colors.white,
  },
  loyaltyPtsUnit: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: 'rgba(255, 255, 255, 0.75)',
  },
  loyaltyCardRight: {
    alignItems: 'flex-end',
  },
  loyaltyDetailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  loyaltyDetailBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    marginRight: 2,
  },
  loyaltyRankBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.4)',
  },
  loyaltyRankBadgeText: {
    color: '#FDE047',
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  loyaltyPill: {
    backgroundColor: '#FEF3C7',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  loyaltyPillText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xxl,
    backgroundColor: Colors.errorLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  logoutBtnText: { color: Colors.error, fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  upgradeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.primary, borderRadius: BorderRadius.md, padding: Spacing.lg, gap: Spacing.sm,
  },
  upgradeBtnText: { color: Colors.white, fontSize: FontSize.md, fontWeight: FontWeight.bold },
  pendingBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.warningLight, borderRadius: BorderRadius.md, padding: Spacing.lg,
  },
  pendingText: { color: Colors.warning, fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  rejectedBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.errorLight, borderRadius: BorderRadius.md, padding: Spacing.lg,
  },
  rejectedText: { color: Colors.error, fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  changeBuyerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.primary, borderRadius: BorderRadius.md, padding: Spacing.md, gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  changeBuyerBtnText: { color: Colors.white, fontSize: FontSize.md, fontWeight: FontWeight.bold },
  modalOverlay: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.overlay, padding: Spacing.xxl,
  },
  modalContent: {
    width: '100%', backgroundColor: Colors.white, borderRadius: BorderRadius.lg,
    padding: Spacing.xxl, maxHeight: '80%',
  },
  modalTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary, marginBottom: Spacing.xs },
  modalSubtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.lg },
  termsScroll: { maxHeight: 250, marginBottom: Spacing.lg },
  termsText: { fontSize: FontSize.sm, color: Colors.textPrimary, lineHeight: 20 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.lg },
  checkboxLabel: { fontSize: FontSize.md, color: Colors.textPrimary, flex: 1 },
  modalActions: { flexDirection: 'row', gap: Spacing.md },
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
