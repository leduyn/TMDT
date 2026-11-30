import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { promotionApi } from '../../api/promotion';
import { activationIncentiveApi } from '../../api/activationIncentive';
import { agencyRebateApi } from '../../api/rebate';
import { useAuth } from '../../context/AuthContext';
import type { PromotionDTO } from '../../types';
import type { ActivationIncentiveDTO } from '../../types/activationIncentive';
import type { RebateParticipantSummaryDTO } from '../../types/rebate';
import { ActivationIncentiveCard } from '../../components/promotions/ActivationIncentiveCard';

export function PromotionsScreen({ navigation }: any) {
  const { agencyId, isStaff, canViewPromotions } = useAuth();
  const [promotions, setPromotions] = useState<PromotionDTO[]>([]);
  const [activationIncentive, setActivationIncentive] = useState<ActivationIncentiveDTO | null>(null);
  const [rebates, setRebates] = useState<RebateParticipantSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isStaff && !canViewPromotions) {
      setLoading(false);
      return;
    }
    loadPromotions();
  }, [agencyId, isStaff, canViewPromotions]);

  const loadPromotions = async () => {
    try {
      const [promoData, incData, rebateData] = await Promise.all([
        promotionApi.getForAgencyAndPlatform(agencyId ?? undefined).catch(() => []),
        activationIncentiveApi.getMyIncentive(agencyId ?? undefined).catch(() => null),
        agencyRebateApi.getMyRebates(agencyId ?? undefined).catch(() => []),
      ]);
      setPromotions(promoData || []);
      setActivationIncentive(incData);
      setRebates(Array.isArray(rebateData) ? rebateData : []);
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const discountLabel = (p: PromotionDTO) => {
    if (p.discountType === 'PERCENTAGE') return `Giảm ${p.discountValue}%`;
    return `Giảm ${(p.discountValue ?? 0).toLocaleString('vi-VN')}đ`;
  };

  const isActive = (p: PromotionDTO) => {
    const now = new Date();
    return new Date(p.startDate) <= now && new Date(p.endDate) >= now;
  };

  const renderItem = ({ item }: { item: PromotionDTO }) => (
    <View style={[styles.card, !isActive(item) && styles.inactiveCard]}>
      <View style={styles.cardHeader}>
        <View style={[styles.discountBadge, { backgroundColor: isActive(item) ? '#dc2626' : '#9ca3af' }]}>
          <Text style={styles.discountText}>{discountLabel(item)}</Text>
        </View>
        {!isActive(item) && <Text style={styles.expiredLabel}>Hết hạn</Text>}
      </View>
      <Text style={styles.name}>{item.name}</Text>
      {Boolean(item.description) ? <Text style={styles.description}>{item.description}</Text> : null}
      {Boolean(item.code) ? (
        <View style={styles.codeRow}>
          <Text style={styles.codeLabel}>Mã: </Text>
          <Text style={styles.codeValue}>{item.code}</Text>
        </View>
      ) : null}
      {item.minOrderValue != null && item.minOrderValue > 0 && (
        <Text style={styles.minOrder}>Đơn tối thiểu: {(item.minOrderValue ?? 0).toLocaleString('vi-VN')}đ</Text>
      )}
      <View style={styles.dateRow}>
        <Text style={styles.date}>
          {new Date(item.startDate).toLocaleDateString('vi-VN')} - {new Date(item.endDate).toLocaleDateString('vi-VN')}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2563eb" /></View>;
  }

  if (isStaff && !canViewPromotions) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Tài khoản không có quyền xem chương trình khuyến mãi</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={promotions}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            {activationIncentive && activationIncentive.hasIncentive ? (
              <ActivationIncentiveCard
                incentive={activationIncentive}
                agencyId={agencyId ?? undefined}
              />
            ) : null}
            <TouchableOpacity
              style={styles.rebateBanner}
              activeOpacity={0.8}
              onPress={() => navigation?.navigate('AgencyRebate')}
            >
              <View style={styles.rebateBannerLeft}>
                <View style={styles.rebateBannerIcon}>
                  <Ionicons name="trending-up" size={20} color="#fbbf24" />
                </View>
                <View style={styles.rebateBannerText}>
                  <Text style={styles.rebateBannerTitle}>Chiết khấu Doanh số Đại lý</Text>
                  <Text style={styles.rebateBannerSub}>
                    {rebates.length > 0
                      ? `${rebates.length} chương trình • Ước tính ${Math.round(
                          rebates.reduce((s, r) => s + (r.estimatedRebateAmount || 0), 0)
                        ).toLocaleString('vi-VN')} đ`
                      : 'Xem tiến độ mốc thưởng bậc thang & sổ đơn hàng'}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#fbbf24" />
            </TouchableOpacity>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPromotions(); }} />}
        ListEmptyComponent={<Text style={styles.empty}>Không có chương trình khuyến mãi</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10,
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3,
  },
  inactiveCard: { opacity: 0.7 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  discountBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  discountText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  expiredLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '600' },
  name: { fontSize: 16, fontWeight: '600', color: '#1f2937' },
  description: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  codeRow: { flexDirection: 'row', marginTop: 8 },
  codeLabel: { fontSize: 13, color: '#6b7280' },
  codeValue: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
  minOrder: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  dateRow: { marginTop: 8 },
  date: { fontSize: 12, color: '#9ca3af' },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 15, color: '#9ca3af' },
  rebateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
  },
  rebateBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rebateBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(245,158,11,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rebateBannerText: {
    flex: 1,
  },
  rebateBannerTitle: {
    color: '#fef3c7',
    fontSize: 14,
    fontWeight: '700',
  },
  rebateBannerSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
});
