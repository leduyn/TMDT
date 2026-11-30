import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from '../../components/SafeScreen';
import { useAuth } from '../../context/AuthContext';
import {
  upgradeApi,
  type UpgradeStatusResponse,
  type UpgradeRequestDTO,
  type UpgradeTerms,
} from '../../api/upgrade';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';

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

const getTypeLabel = (type?: string) => {
  if (type === 'WHOLESALE') return 'Khách sỉ';
  if (type === 'RETAIL') return 'Khách lẻ';
  return type || '-';
};

export function AccountTypeSwitchScreen({ navigation }: any) {
  const { agencyType, syncAgencyType, isStaff } = useAuth();
  const [statusData, setStatusData] = useState<UpgradeStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Request modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [terms, setTerms] = useState<UpgradeTerms | null>(null);
  const [loadingTerms, setLoadingTerms] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [requestReason, setRequestReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadStatus = useCallback(async () => {
    setError(null);
    try {
      const data = await upgradeApi.getUpgradeStatus();
      setStatusData(data);
      if (data?.type && data.type !== agencyType) {
        await syncAgencyType(data.type);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải thông tin loại tài khoản');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [agencyType, syncAgencyType]);

  useFocusEffect(
    useCallback(() => {
      loadStatus();
    }, [loadStatus])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadStatus();
  };

  const currentType = (statusData?.type || agencyType || 'RETAIL').toUpperCase();
  const isWholesale = currentType === 'WHOLESALE';
  const targetType: 'WHOLESALE' | 'RETAIL' = isWholesale ? 'RETAIL' : 'WHOLESALE';

  const pendingRequest = statusData?.pendingRequest || null;
  const lastRejected = statusData?.lastRejectedRequest || null;
  const impact = statusData?.impactSummary;
  const history = statusData?.history || [];

  const openRequestModal = async () => {
    setAgreedToTerms(false);
    setRequestReason('');
    setTerms(null);
    setShowRequestModal(true);
    setLoadingTerms(true);
    try {
      const t = isWholesale
        ? await upgradeApi.getDowngradeTerms()
        : await upgradeApi.getTerms();
      setTerms(t);
    } catch {
      setTerms({
        content: isWholesale
          ? 'Khi chuyển về Khách lẻ, Công ty sẽ sử dụng Tiền bảo lãnh để cấn trừ hết công nợ. Yêu cầu chỉ được xác nhận khi toàn bộ công nợ đã được cấn trừ hết.'
          : 'Bằng việc xác nhận, bạn đồng ý tuân thủ các chính sách bán sỉ, công nợ và bảng giá dành cho Khách sỉ.',
        version: '1',
      });
    } finally {
      setLoadingTerms(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!agreedToTerms) {
      Alert.alert('Chưa đồng ý điều khoản', 'Vui lòng đọc và đánh dấu đồng ý với điều khoản trước khi gửi.');
      return;
    }
    if (isWholesale && !requestReason.trim()) {
      Alert.alert('Thiếu lý do', 'Vui lòng nhập lý do bạn muốn chuyển từ Khách sỉ về Khách lẻ.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await upgradeApi.requestTypeChange({
        targetType,
        agreedToTerms: true,
        termsVersion: terms?.version || '1',
        requestReason: requestReason.trim() || undefined,
      });
      setShowRequestModal(false);
      Alert.alert('Đã gửi yêu cầu', res?.message || 'Yêu cầu chuyển đổi đã được gửi và đang chờ Công ty xét duyệt.');
      await loadStatus();
    } catch (err: any) {
      Alert.alert('Không thể gửi yêu cầu', err?.message || 'Đã xảy ra lỗi, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPending = () => {
    if (!pendingRequest) return;
    Alert.alert(
      'Hủy yêu cầu chuyển đổi',
      'Bạn có chắc muốn hủy yêu cầu chuyển đổi đang chờ xét duyệt không?',
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Hủy yêu cầu',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await upgradeApi.cancelRequest(pendingRequest.id);
              Alert.alert('Thành công', 'Đã hủy yêu cầu chuyển đổi loại tài khoản.');
              await loadStatus();
            } catch (err: any) {
              Alert.alert('Lỗi', err?.message || 'Không thể hủy yêu cầu.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const getStatusBadge = (st?: string) => {
    switch (st) {
      case 'PENDING':
        return { label: 'Chờ duyệt', bg: '#FEF3C7', color: '#B45309' };
      case 'APPROVED':
        return { label: 'Đã duyệt', bg: '#DCFCE7', color: '#15803D' };
      case 'REJECTED':
        return { label: 'Từ chối', bg: '#FFE4E6', color: '#BE123C' };
      case 'CANCELLED':
        return { label: 'Đã hủy', bg: '#F1F5F9', color: '#475569' };
      default:
        return { label: st || 'Khác', bg: '#E2E8F0', color: '#334155' };
    }
  };

  const renderHistoryItem = (item: UpgradeRequestDTO) => {
    const st = item.status || item.reason || 'APPROVED';
    const badge = getStatusBadge(st);
    const isUp = item.newType === 'WHOLESALE';

    return (
      <View key={item.id} style={styles.historyCard}>
        <View style={styles.historyTopRow}>
          <View style={styles.historyDirectionRow}>
            <Ionicons
              name={isUp ? 'arrow-up-circle' : 'arrow-down-circle'}
              size={18}
              color={isUp ? '#D97706' : '#0284C7'}
            />
            <Text style={styles.historyDirectionText}>
              {`${getTypeLabel(item.oldType)} → ${getTypeLabel(item.newType)}`}
            </Text>
          </View>
          <View style={[styles.badgePill, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgePillText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>

        <Text style={styles.historyDate}>{formatDateTime(item.createdAt)}</Text>

        {Boolean(item.requestReason) ? (
          <Text style={styles.historyDetailText}>
            {`Lý do yêu cầu: ${item.requestReason}`}
          </Text>
        ) : null}

        {st === 'REJECTED' && Boolean(item.rejectReason) ? (
          <View style={styles.historyRejectBox}>
            <Text style={styles.historyRejectText}>
              {`Lý do từ chối: ${item.rejectReason}`}
            </Text>
          </View>
        ) : null}

        {Boolean(item.reviewedByName) ? (
          <Text style={styles.historyMeta}>
            {`Xử lý bởi: ${item.reviewedByName}${item.reviewedAt ? ` • ${formatDateTime(item.reviewedAt)}` : ''}`}
          </Text>
        ) : null}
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
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chuyển đổi Sỉ / Lẻ</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={onRefresh}>
          <Ionicons name="refresh-outline" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải thông tin tài khoản...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
          }
        >
          {/* Current Account Type Hero Card */}
          <LinearGradient
            colors={isWholesale ? ['#1E293B', '#0F172A'] : ['#002045', '#1A365D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTop}>
              <View style={styles.heroBadge}>
                <Ionicons
                  name={isWholesale ? 'briefcase' : 'storefront'}
                  size={14}
                  color={isWholesale ? '#fbbf24' : '#38bdf8'}
                />
                <Text style={[styles.heroBadgeText, { color: isWholesale ? '#fbbf24' : '#38bdf8' }]}>
                  {isWholesale ? 'TÀI KHOẢN KHÁCH SỈ (WHOLESALE)' : 'TÀI KHOẢN KHÁCH LẺ (RETAIL)'}
                </Text>
              </View>
            </View>

            <Text style={styles.heroHeading}>
              {isWholesale ? 'Đại lý Bán sỉ' : 'Khách hàng Bán lẻ'}
            </Text>
            <Text style={styles.heroSub}>
              {isWholesale
                ? 'Đang hưởng bảng giá sỉ, hạn mức công nợ, Tiền bảo lãnh (TBL) và tính năng đặt hàng thay Người mua.'
                : 'Đang mua hàng trực tiếp theo bảng giá lẻ. Bạn có thể gửi yêu cầu nâng cấp lên Khách sỉ bất cứ lúc nào.'}
            </Text>
          </LinearGradient>

          {Boolean(error) ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Pending Request Card */}
          {pendingRequest ? (
            <View style={styles.pendingCard}>
              <View style={styles.pendingHeader}>
                <View style={styles.pendingTitleRow}>
                  <Ionicons name="time" size={20} color="#D97706" />
                  <Text style={styles.pendingTitle}>Yêu cầu đang chờ Công ty xét duyệt</Text>
                </View>
                <View style={[styles.badgePill, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={[styles.badgePillText, { color: '#B45309' }]}>PENDING</Text>
                </View>
              </View>

              <Text style={styles.pendingDirection}>
                {`Chiều chuyển đổi: ${getTypeLabel(pendingRequest.oldType)} → ${getTypeLabel(pendingRequest.newType)}`}
              </Text>
              <Text style={styles.pendingMeta}>
                {`Thời gian gửi: ${formatDateTime(pendingRequest.createdAt)}`}
              </Text>

              {Boolean(pendingRequest.requestReason) ? (
                <Text style={styles.pendingReason}>
                  {`Ghi chú của bạn: ${pendingRequest.requestReason}`}
                </Text>
              ) : null}

              {!isStaff ? (
                <TouchableOpacity
                  style={styles.cancelReqBtn}
                  onPress={handleCancelPending}
                  disabled={cancelling}
                >
                  {cancelling ? (
                    <ActivityIndicator size="small" color="#BE123C" />
                  ) : (
                    <>
                      <Ionicons name="close-circle-outline" size={16} color="#BE123C" />
                      <Text style={styles.cancelReqBtnText}>Hủy yêu cầu này</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {/* Last Rejected Notice */}
          {!pendingRequest && lastRejected ? (
            <View style={styles.rejectedCard}>
              <View style={styles.rejectedHeader}>
                <Ionicons name="close-circle" size={20} color="#E11D48" />
                <Text style={styles.rejectedTitle}>Yêu cầu gần nhất đã bị từ chối</Text>
              </View>
              <Text style={styles.rejectedMeta}>
                {`${getTypeLabel(lastRejected.oldType)} → ${getTypeLabel(lastRejected.newType)} • ${formatDateTime(lastRejected.reviewedAt || lastRejected.createdAt)}`}
              </Text>
              <Text style={styles.rejectedReason}>
                {lastRejected.rejectReason
                  ? `Lý do từ Công ty: ${lastRejected.rejectReason}`
                  : 'Bạn có thể điều chỉnh thông tin và gửi lại yêu cầu mới bên dưới.'}
              </Text>
            </View>
          ) : null}

          {/* Benefits (if RETAIL) OR Financial Impact & Debt Warning (if WHOLESALE) */}
          {!isWholesale ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Quyền lợi khi nâng cấp lên Khách sỉ</Text>
              <View style={styles.bulletList}>
                <View style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.bulletText}>Áp dụng bảng giá sỉ & chiết khấu theo gói số lượng</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.bulletText}>Mở hạn mức công nợ & Tiền bảo lãnh (TBL)</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.bulletText}>Tính năng đặt hàng thay Người mua (Tôi bán)</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.bulletText}>Tham gia Chương trình Chiết khấu doanh số & Ưu đãi kích hoạt Sỉ</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.bulletText}>Giữ nguyên toàn bộ tài khoản nhân viên đại lý hiện có</Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Đối chiếu Công nợ & Tiền bảo lãnh khi về Khách lẻ</Text>

              <View style={styles.finBox}>
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>Tổng công nợ chưa thanh toán</Text>
                  <Text style={[styles.finValue, (impact?.totalDebt ?? 0) > 0 ? { color: '#E11D48' } : null]}>
                    {formatVnd(impact?.totalDebt)}
                  </Text>
                </View>
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>Số dư Tiền bảo lãnh (TBL)</Text>
                  <Text style={[styles.finValue, { color: '#0284C7' }]}>
                    {formatVnd(impact?.guaranteeBalance)}
                  </Text>
                </View>
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>Dự kiến dùng TBL cấn trừ nợ</Text>
                  <Text style={[styles.finValue, { color: '#16A34A' }]}>
                    {`-${formatVnd(impact?.estimatedOffsetAmount)}`}
                  </Text>
                </View>
                <View style={styles.finDivider} />
                <View style={styles.finRow}>
                  <Text style={styles.finTotalLabel}>Dư nợ còn lại sau cấn trừ TBL</Text>
                  <Text
                    style={[
                      styles.finTotalValue,
                      (impact?.remainingDebtAfterOffset ?? 0) > 0
                        ? { color: '#E11D48' }
                        : { color: '#16A34A' },
                    ]}
                  >
                    {formatVnd(impact?.remainingDebtAfterOffset)}
                  </Text>
                </View>
              </View>

              {(impact?.remainingDebtAfterOffset ?? 0) > 0 ? (
                <View style={styles.debtWarningBox}>
                  <Ionicons name="warning" size={18} color="#B45309" />
                  <Text style={styles.debtWarningText}>
                    {`Sau khi dùng Tiền bảo lãnh cấn trừ hết khả năng, tài khoản vẫn còn dư nợ ${formatVnd(impact?.remainingDebtAfterOffset)}. Bạn vẫn có thể gửi yêu cầu kèm cảnh báo này, tuy nhiên Công ty chỉ được phép xác nhận phê duyệt khi toàn bộ công nợ đã được cấn trừ / tất toán về 0 đ.`}
                  </Text>
                </View>
              ) : (impact?.totalDebt ?? 0) > 0 ? (
                <View style={styles.debtOkBox}>
                  <Ionicons name="shield-checkmark" size={18} color="#15803D" />
                  <Text style={styles.debtOkText}>
                    Số dư Tiền bảo lãnh đủ để cấn trừ hết 100% công nợ hiện tại khi Công ty phê duyệt.
                  </Text>
                </View>
              ) : (
                <View style={styles.debtOkBox}>
                  <Ionicons name="checkmark-circle" size={18} color="#15803D" />
                  <Text style={styles.debtOkText}>
                    Tài khoản hiện không có công nợ chưa thanh toán. Đủ điều kiện tài chính để chuyển về Khách lẻ.
                  </Text>
                </View>
              )}

              <View style={styles.impactNotes}>
                <Text style={styles.impactNoteItem}>
                  {`• Đơn hàng đang xử lý: ${impact?.activeOrderCount ?? 0} đơn (giữ nguyên giá & điều kiện cũ).`}
                </Text>
                <Text style={styles.impactNoteItem}>
                  {`• Chương trình chiết khấu đang tham gia: ${impact?.activeRebateProgramCount ?? 0} chương trình.`}
                </Text>
                <Text style={styles.impactNoteItem}>
                  • Tài khoản nhân viên của đại lý vẫn được giữ nguyên hoạt động bình thường.
                </Text>
                <Text style={styles.impactNoteItem}>
                  • Tính năng đặt hàng thay Người mua (Tôi bán) sẽ tự động tắt khi chuyển về Khách lẻ.
                </Text>
              </View>
            </View>
          )}

          {/* Action CTA Button */}
          {!pendingRequest ? (
            isStaff ? (
              <View style={styles.staffInfoBox}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.staffInfoText}>
                  Chỉ chủ tài khoản đại lý mới có quyền gửi yêu cầu chuyển đổi giữa Khách lẻ và Khách sỉ.
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.primaryActionBtn,
                  isWholesale ? styles.downgradeBtn : styles.upgradeBtn,
                ]}
                activeOpacity={0.85}
                onPress={openRequestModal}
              >
                <Ionicons
                  name={isWholesale ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'}
                  size={20}
                  color={Colors.white}
                />
                <Text style={styles.primaryActionBtnText}>
                  {isWholesale
                    ? 'Gửi yêu cầu chuyển về Khách lẻ'
                    : lastRejected
                    ? 'Gửi lại yêu cầu nâng cấp Khách sỉ'
                    : 'Gửi yêu cầu nâng cấp lên Khách sỉ'}
                </Text>
              </TouchableOpacity>
            )
          ) : null}

          {/* History Timeline */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{`Lịch sử chuyển đổi (${history.length})`}</Text>
            {history.length === 0 ? (
              <Text style={styles.emptyHistory}>Chưa có lịch sử yêu cầu chuyển đổi nào.</Text>
            ) : (
              <View style={styles.historyList}>
                {history.map(renderHistoryItem)}
              </View>
            )}
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>
      )}

      {/* Terms & Request Reason Modal */}
      <Modal
        visible={showRequestModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRequestModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isWholesale ? 'Yêu cầu chuyển về Khách lẻ' : 'Yêu cầu nâng cấp Khách sỉ'}
              </Text>
              <TouchableOpacity onPress={() => setShowRequestModal(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>
              {isWholesale ? 'Lý do chuyển về Khách lẻ *' : 'Ghi chú / Thông tin cửa hàng (tùy chọn)'}
            </Text>
            <TextInput
              style={styles.reasonInput}
              multiline
              numberOfLines={3}
              value={requestReason}
              onChangeText={setRequestReason}
              placeholder={
                isWholesale
                  ? 'VD: Tạm ngưng nhập sỉ, chỉ mua phục vụ nhu cầu cá nhân...'
                  : 'VD: Mở cửa hàng phân phối tại Hà Nội, nhu cầu nhập sỉ định kỳ...'
              }
              placeholderTextColor={Colors.textTertiary}
            />

            <Text style={styles.fieldLabel}>
              {isWholesale ? 'Điều khoản chuyển về Khách lẻ' : 'Điều khoản nâng cấp Khách sỉ'}
            </Text>
            <ScrollView style={styles.termsScroll}>
              {loadingTerms ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text style={styles.termsText}>{terms?.content || ''}</Text>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setAgreedToTerms((v) => !v)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={agreedToTerms ? 'checkbox' : 'square-outline'}
                size={22}
                color={agreedToTerms ? Colors.primary : Colors.textSecondary}
              />
              <Text style={styles.checkboxLabel}>
                Tôi đã đọc, hiểu tác động và đồng ý với điều khoản trên
              </Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowRequestModal(false)}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSubmitBtn,
                  (!agreedToTerms || submitting) ? styles.modalSubmitDisabled : null,
                ]}
                disabled={!agreedToTerms || submitting}
                onPress={handleSubmitRequest}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.modalSubmitText}>Xác nhận gửi</Text>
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
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  container: { flex: 1 },
  scrollContent: { padding: Spacing.lg, gap: Spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: FontSize.sm, color: Colors.textSecondary },
  heroCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadow.md,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  heroBadgeText: { fontSize: 10, fontWeight: FontWeight.bold, letterSpacing: 0.4 },
  heroHeading: { fontSize: 22, fontWeight: FontWeight.extrabold, color: Colors.white },
  heroSub: { fontSize: FontSize.sm, color: '#cbd5e1', marginTop: 6, lineHeight: 19 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorLight,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  errorText: { fontSize: FontSize.sm, color: Colors.error, flex: 1 },
  pendingCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    gap: 6,
  },
  pendingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pendingTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  pendingTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: '#92400E', flex: 1 },
  pendingDirection: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: '#78350F' },
  pendingMeta: { fontSize: FontSize.xs, color: '#92400E' },
  pendingReason: { fontSize: FontSize.xs, color: '#78350F', fontStyle: 'italic', marginTop: 2 },
  cancelReqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 9,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#FFE4E6',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  cancelReqBtnText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: '#BE123C' },
  rejectedCard: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    gap: 4,
  },
  rejectedHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rejectedTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: '#BE123C' },
  rejectedMeta: { fontSize: FontSize.xs, color: '#9F1239' },
  rejectedReason: { fontSize: FontSize.sm, color: '#881337', marginTop: 4, lineHeight: 18 },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadow.sm,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  bulletList: { gap: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bulletText: { fontSize: FontSize.sm, color: Colors.textPrimary, flex: 1, lineHeight: 18 },
  finBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  finRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  finLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  finValue: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  finDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 2 },
  finTotalLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  finTotalValue: { fontSize: FontSize.md, fontWeight: FontWeight.extrabold },
  debtWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  debtWarningText: { fontSize: FontSize.xs, color: '#92400E', flex: 1, lineHeight: 18 },
  debtOkBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  debtOkText: { fontSize: FontSize.xs, color: '#166534', flex: 1, lineHeight: 18 },
  impactNotes: { marginTop: Spacing.md, gap: 6 },
  impactNoteItem: { fontSize: FontSize.xs, color: Colors.textSecondary, lineHeight: 17 },
  staffInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  staffInfoText: { fontSize: FontSize.sm, color: Colors.textSecondary, flex: 1 },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: BorderRadius.lg,
    ...Shadow.md,
  },
  upgradeBtn: { backgroundColor: '#D97706' },
  downgradeBtn: { backgroundColor: Colors.primary },
  primaryActionBtnText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
  emptyHistory: { fontSize: FontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: 16 },
  historyList: { gap: 10 },
  historyCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  historyTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  historyDirectionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  historyDirectionText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  badgePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: BorderRadius.full },
  badgePillText: { fontSize: 10, fontWeight: FontWeight.bold },
  historyDate: { fontSize: 11, color: Colors.textTertiary },
  historyDetailText: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  historyRejectBox: {
    backgroundColor: '#FFE4E6',
    padding: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  historyRejectText: { fontSize: FontSize.xs, color: '#9F1239' },
  historyMeta: { fontSize: 11, color: Colors.textTertiary, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.xl,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  fieldLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 8,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    minHeight: 72,
    textAlignVertical: 'top',
    backgroundColor: '#F8FAFC',
  },
  termsScroll: {
    maxHeight: 200,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    backgroundColor: '#F8FAFC',
    marginBottom: Spacing.md,
  },
  termsText: { fontSize: FontSize.sm, color: Colors.textPrimary, lineHeight: 20 },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  checkboxLabel: { fontSize: FontSize.sm, color: Colors.textPrimary, flex: 1 },
  modalActions: { flexDirection: 'row', gap: Spacing.md },
  modalCancelBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    backgroundColor: Colors.borderLight,
    borderRadius: BorderRadius.md,
  },
  modalCancelText: { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  modalSubmitBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
  },
  modalSubmitDisabled: { opacity: 0.5 },
  modalSubmitText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.white },
});
