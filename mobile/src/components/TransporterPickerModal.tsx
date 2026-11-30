import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { transporterApi, addressApi } from '../api/transporter';
import { Colors, BorderRadius, FontSize, FontWeight, Spacing, Shadow } from '../theme';
import type {
  TransporterDTO,
  TransporterRouteDTO,
  TransporterRecommendationDTO,
  TransporterSearchResultDTO,
  CurrentRegionDTO,
} from '../types';

interface TransporterPickerModalProps {
  visible: boolean;
  onClose: () => void;
  customerId?: number;
  deliveryAddress?: string;
  selectedTransporter: TransporterDTO | null;
  selectedRoute: TransporterRouteDTO | null;
  onSelect: (transporter: TransporterDTO, route?: TransporterRouteDTO | null) => void;
}

type TabType = 'ALL' | 'SEARCH' | 'CREATE';

export function TransporterPickerModal({
  visible,
  onClose,
  customerId,
  deliveryAddress,
  selectedTransporter,
  selectedRoute,
  onSelect,
}: TransporterPickerModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('ALL');
  const [searchKeyword, setSearchKeyword] = useState('');

  // Tab 1: All transporters & Recommendations
  const [allTransporters, setAllTransporters] = useState<TransporterDTO[]>([]);
  const [recommendations, setRecommendations] = useState<TransporterRecommendationDTO[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);

  // Tab 2 & 3: Route Locations (Provinces & Wards)
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [originProvince, setOriginProvince] = useState<CurrentRegionDTO | null>(null);
  const [destProvince, setDestProvince] = useState<CurrentRegionDTO | null>(null);
  const [originSearch, setOriginSearch] = useState('');
  const [destSearch, setDestSearch] = useState('');
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [showDestPicker, setShowDestPicker] = useState(false);

  // Ward Selection
  const [originWards, setOriginWards] = useState<CurrentRegionDTO[]>([]);
  const [destWards, setDestWards] = useState<CurrentRegionDTO[]>([]);
  const [originWard, setOriginWard] = useState<CurrentRegionDTO | null>(null);
  const [destWard, setDestWard] = useState<CurrentRegionDTO | null>(null);
  const [originWardSearch, setOriginWardSearch] = useState('');
  const [destWardSearch, setDestWardSearch] = useState('');
  const [showOriginWardPicker, setShowOriginWardPicker] = useState(false);
  const [showDestWardPicker, setShowDestWardPicker] = useState(false);
  const [loadingOriginWards, setLoadingOriginWards] = useState(false);
  const [loadingDestWards, setLoadingDestWards] = useState(false);

  // In-memory cache for loaded wards by province code
  const wardCacheRef = useRef<Map<number, CurrentRegionDTO[]>>(new Map());

  const [searchResults, setSearchResults] = useState<TransporterSearchResultDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  // Tab 3: Quick create
  const [qcName, setQcName] = useState('');
  const [qcRouteName, setQcRouteName] = useState('');
  const [qcContactName, setQcContactName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcPlateNumber, setQcPlateNumber] = useState('');
  const [creating, setCreating] = useState(false);

  // Function to load wards for a province with caching
  const loadWardsForProvince = useCallback(
    async (provCode: number, target: 'origin' | 'dest', addrForAutoMatch?: string) => {
      if (wardCacheRef.current.has(provCode)) {
        const cached = wardCacheRef.current.get(provCode)!;
        if (target === 'origin') {
          setOriginWards(cached);
        } else {
          setDestWards(cached);
          if (addrForAutoMatch) {
            const lowerAddr = addrForAutoMatch.toLowerCase();
            const matched = cached.find((w) => {
              const wName = (w.name || '').toLowerCase().replace(/^(phường|xã|thị trấn|p\.|x\.)\s+/i, '').trim();
              return wName && lowerAddr.includes(wName);
            });
            if (matched) setDestWard(matched);
          }
        }
        return;
      }

      if (target === 'origin') setLoadingOriginWards(true);
      else setLoadingDestWards(true);

      try {
        const wards = await addressApi.getCurrentWards(provCode);
        const list = wards || [];
        wardCacheRef.current.set(provCode, list);
        if (target === 'origin') {
          setOriginWards(list);
        } else {
          setDestWards(list);
          if (addrForAutoMatch) {
            const lowerAddr = addrForAutoMatch.toLowerCase();
            const matched = list.find((w) => {
              const wName = (w.name || '').toLowerCase().replace(/^(phường|xã|thị trấn|p\.|x\.)\s+/i, '').trim();
              return wName && lowerAddr.includes(wName);
            });
            if (matched) setDestWard(matched);
          }
        }
      } catch {
        if (target === 'origin') setOriginWards([]);
        else setDestWards([]);
      } finally {
        if (target === 'origin') setLoadingOriginWards(false);
        else setLoadingDestWards(false);
      }
    },
    []
  );

  // 1. Load all transporters and recommendations
  const loadData = useCallback(async () => {
    setLoadingAll(true);
    try {
      const [transportersData, recsData] = await Promise.all([
        transporterApi.getAll().catch(() => []),
        customerId ? transporterApi.getRecommendations(customerId).catch(() => []) : Promise.resolve([]),
      ]);
      setAllTransporters(transportersData || []);
      setRecommendations(recsData || []);
    } catch {
      setAllTransporters([]);
      setRecommendations([]);
    } finally {
      setLoadingAll(false);
    }
  }, [customerId]);

  // 2. Load provinces & auto-match destination province and ward from deliveryAddress
  useEffect(() => {
    if (visible) {
      loadData();
      addressApi
        .getCurrentProvinces()
        .then((data) => {
          setProvinces(data || []);
          if (data && data.length > 0) {
            // Default Origin: TP Hồ Chí Minh (kho chính)
            const hcm = data.find(
              (p) =>
                p.name?.toLowerCase().includes('hồ chí minh') ||
                p.name?.toLowerCase().includes('hcm')
            );
            const chosenOrigin = hcm || data[0];
            setOriginProvince(chosenOrigin);

            // Auto-detect Destination province from deliveryAddress
            if (deliveryAddress) {
              const lowerAddr = deliveryAddress.toLowerCase();
              const matchedDest = data.find((p) => {
                const pName = p.name?.toLowerCase().replace(/^(tỉnh|thành phố|tp\.?)\s+/i, '').trim();
                return pName && lowerAddr.includes(pName);
              });
              if (matchedDest) {
                setDestProvince(matchedDest);
              }
            }
          }
        })
        .catch(() => {});
    } else {
      setSearchKeyword('');
      setSearched(false);
      setShowOriginPicker(false);
      setShowDestPicker(false);
      setShowOriginWardPicker(false);
      setShowDestWardPicker(false);
    }
  }, [visible, loadData, deliveryAddress]);

  // When origin province changes, load origin wards
  useEffect(() => {
    if (originProvince?.code) {
      loadWardsForProvince(originProvince.code, 'origin');
      setOriginWard(null);
      setOriginWardSearch('');
    } else {
      setOriginWards([]);
      setOriginWard(null);
    }
  }, [originProvince?.code, loadWardsForProvince]);

  // When destination province changes, load destination wards
  useEffect(() => {
    if (destProvince?.code) {
      loadWardsForProvince(destProvince.code, 'dest', deliveryAddress);
      setDestWard(null);
      setDestWardSearch('');
    } else {
      setDestWards([]);
      setDestWard(null);
    }
  }, [destProvince?.code, deliveryAddress, loadWardsForProvince]);

  // Handle Search by Route
  const handleSearch = async () => {
    if (!originProvince?.code || !destProvince?.code) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chọn cả Tỉnh gửi và Tỉnh nhận.');
      return;
    }
    setSearching(true);
    setSearched(true);
    try {
      const res = await transporterApi.search({
        originProvinceCode: originProvince.code,
        originWardCode: originWard?.code || undefined,
        destProvinceCode: destProvince.code,
        destWardCode: destWard?.code || undefined,
      });
      setSearchResults(res || []);
    } catch (e: any) {
      Alert.alert('Lỗi tìm kiếm', e?.message || 'Không tìm thấy chành xe.');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  // Handle Quick Create
  const handleQuickCreate = async () => {
    if (!qcName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên nhà xe / chành xe.');
      return;
    }
    if (!originProvince?.code || !destProvince?.code) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chọn Tỉnh gửi và Tỉnh nhận cho tuyến đường.');
      return;
    }

    const computedRouteName =
      qcRouteName.trim() ||
      `${originProvince.name}${originWard?.name ? ` (${originWard.name})` : ''} → ${destProvince.name}${destWard?.name ? ` (${destWard.name})` : ''}`;

    setCreating(true);
    try {
      const res = await transporterApi.quickCreate({
        name: qcName.trim(),
        routeName: computedRouteName,
        originProvinceCode: originProvince.code,
        originProvinceName: originProvince.name,
        originWardCode: originWard?.code || undefined,
        originWardName: originWard?.name || undefined,
        destProvinceCode: destProvince.code,
        destProvinceName: destProvince.name,
        destWardCode: destWard?.code || undefined,
        destWardName: destWard?.name || undefined,
        contactName: qcContactName.trim() || undefined,
        phone: qcPhone.trim() || undefined,
        plateNumber: qcPlateNumber.trim() || undefined,
      });

      Alert.alert('Thành công', `Đã tạo và chọn chành xe "${res.transporter.name}".`);
      onSelect(res.transporter, res.route);
      onClose();
    } catch (e: any) {
      Alert.alert('Lỗi tạo chành xe', e?.message || 'Không thể tạo chành xe mới.');
    } finally {
      setCreating(false);
    }
  };

  // Filtered Province Lists for Dropdowns
  const filteredOriginProvinces = useMemo(() => {
    if (!originSearch.trim()) return provinces;
    const q = originSearch.toLowerCase().trim();
    return provinces.filter((p) => p.name?.toLowerCase().includes(q));
  }, [provinces, originSearch]);

  const filteredDestProvinces = useMemo(() => {
    if (!destSearch.trim()) return provinces;
    const q = destSearch.toLowerCase().trim();
    return provinces.filter((p) => p.name?.toLowerCase().includes(q));
  }, [provinces, destSearch]);

  // Filtered Ward Lists for Dropdowns
  const filteredOriginWards = useMemo(() => {
    if (!originWardSearch.trim()) return originWards;
    const q = originWardSearch.toLowerCase().trim();
    return originWards.filter((w) => (w.name || '').toLowerCase().includes(q));
  }, [originWards, originWardSearch]);

  const filteredDestWards = useMemo(() => {
    if (!destWardSearch.trim()) return destWards;
    const q = destWardSearch.toLowerCase().trim();
    return destWards.filter((w) => (w.name || '').toLowerCase().includes(q));
  }, [destWards, destWardSearch]);

  // Combined & Filtered Transporters List
  const displayTransporters = useMemo(() => {
    const recMap = new Map<number, TransporterRecommendationDTO>();
    recommendations.forEach((r) => {
      if (r.transporter?.id) recMap.set(r.transporter.id, r);
    });

    // Merge recommendations into list
    const list = allTransporters.map((t) => {
      const rec = recMap.get(t.id);
      return {
        transporter: t,
        matchedRoute: rec?.matchedRoute || null,
        usageCount: rec?.usageCount || 0,
        isRecommended: !!rec,
      };
    });

    // Add any recommendation not in allTransporters
    recommendations.forEach((r) => {
      if (!list.some((item) => item.transporter.id === r.transporter.id)) {
        list.push({
          transporter: r.transporter,
          matchedRoute: r.matchedRoute || null,
          usageCount: r.usageCount || 0,
          isRecommended: true,
        });
      }
    });

    // Sort: Recommended first (highest usageCount first), then alphabetically by name
    list.sort((a, b) => {
      if (b.usageCount !== a.usageCount) {
        return b.usageCount - a.usageCount;
      }
      return (a.transporter.name || '').localeCompare(b.transporter.name || '');
    });

    // Filter by live search keyword
    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      return list.filter((item) => {
        const name = (item.transporter.name || '').toLowerCase();
        const code = (item.transporter.code || '').toLowerCase();
        const phone = (item.transporter.phone || '').toLowerCase();
        const route = (item.matchedRoute?.routeName || '').toLowerCase();
        return name.includes(q) || code.includes(q) || phone.includes(q) || route.includes(q);
      });
    }

    return list;
  }, [allTransporters, recommendations, searchKeyword]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheetContainer}>
          {/* ═══ Header ═══ */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconBox}>
                <Ionicons name="bus" size={20} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.headerTitle}>Chọn Chành xe vận chuyển</Text>
                <Text style={styles.headerSub}>
                  {deliveryAddress ? `Giao đến: ${deliveryAddress}` : 'Tra cứu nhà xe hoặc tạo mới'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* ═══ Global Search Bar ═══ */}
          <View style={styles.searchBarWrapper}>
            <View style={styles.searchBarBox}>
              <Ionicons name="search" size={18} color="#6B7280" />
              <TextInput
                style={styles.searchBarInput}
                placeholder="Tìm nhanh theo tên chành, SĐT, mã chành..."
                placeholderTextColor="#9CA3AF"
                value={searchKeyword}
                onChangeText={(text) => {
                  setSearchKeyword(text);
                  if (activeTab !== 'ALL' && text.trim().length > 0) {
                    setActiveTab('ALL');
                  }
                }}
                returnKeyType="search"
              />
              {searchKeyword.trim() ? (
                <TouchableOpacity onPress={() => setSearchKeyword('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* ═══ Navigation Tabs ═══ */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'ALL' && styles.tabBtnActive]}
              onPress={() => setActiveTab('ALL')}
            >
              <Ionicons
                name="list-outline"
                size={16}
                color={activeTab === 'ALL' ? Colors.primary : '#6B7280'}
              />
              <Text style={[styles.tabText, activeTab === 'ALL' && styles.tabTextActive]}>
                Danh sách ({displayTransporters.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'SEARCH' && styles.tabBtnActive]}
              onPress={() => setActiveTab('SEARCH')}
            >
              <Ionicons
                name="git-commit-outline"
                size={16}
                color={activeTab === 'SEARCH' ? Colors.primary : '#6B7280'}
              />
              <Text style={[styles.tabText, activeTab === 'SEARCH' && styles.tabTextActive]}>
                Tìm theo tuyến
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'CREATE' && styles.tabBtnActive]}
              onPress={() => {
                setActiveTab('CREATE');
                if (searchKeyword.trim() && !qcName) {
                  setQcName(searchKeyword.trim());
                }
              }}
            >
              <Ionicons
                name="add-circle-outline"
                size={16}
                color={activeTab === 'CREATE' ? Colors.primary : '#6B7280'}
              />
              <Text style={[styles.tabText, activeTab === 'CREATE' && styles.tabTextActive]}>
                Tạo nhanh
              </Text>
            </TouchableOpacity>
          </View>

          {/* ═══ Tab Content ═══ */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* ══════════════════════════════════════════════════ */}
            {/* ═══ TAB 1: TẤT CẢ CHÀNH XE & XE QUEN ═════════════ */}
            {/* ══════════════════════════════════════════════════ */}
            {activeTab === 'ALL' ? (
              loadingAll ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Đang tải danh sách chành xe...</Text>
                </View>
              ) : displayTransporters.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                  <Text style={styles.emptyTitle}>
                    {searchKeyword.trim()
                      ? `Không tìm thấy chành xe "${searchKeyword}"`
                      : 'Chưa có chành xe nào trong hệ thống'}
                  </Text>
                  <Text style={styles.emptySub}>
                    {searchKeyword.trim()
                      ? 'Bạn có thể bấm sang tab "Tạo nhanh" để lưu thông tin chành xe mới này.'
                      : 'Hãy bấm tạo nhanh hoặc tìm kiếm theo tuyến gửi hàng.'}
                  </Text>
                  <TouchableOpacity
                    style={styles.primaryActionBtn}
                    onPress={() => {
                      if (searchKeyword.trim()) setQcName(searchKeyword.trim());
                      setActiveTab('CREATE');
                    }}
                  >
                    <Ionicons name="add-circle" size={16} color="#ffffff" />
                    <Text style={styles.primaryActionBtnText}>
                      {searchKeyword.trim() ? `Tạo mới chành "${searchKeyword.trim()}"` : 'Tạo chành xe mới'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.cardList}>
                  {displayTransporters.map((item, idx) => {
                    const isSelected = selectedTransporter?.id === item.transporter.id;

                    return (
                      <TouchableOpacity
                        key={String(item.transporter.id || idx)}
                        style={[styles.transCard, isSelected && styles.transCardActive]}
                        onPress={() => {
                          onSelect(item.transporter, item.matchedRoute);
                          onClose();
                        }}
                        activeOpacity={0.85}
                      >
                        <View style={styles.transCardHeader}>
                          <View style={styles.transCardTitleRow}>
                            <View style={[styles.transIconBox, isSelected && { backgroundColor: '#EFF6FF' }]}>
                              <Ionicons
                                name="cube"
                                size={18}
                                color={isSelected ? Colors.primary : '#475569'}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <Text style={styles.transName}>{item.transporter.name}</Text>
                                {item.transporter.code ? (
                                  <View style={styles.codeTag}>
                                    <Text style={styles.codeTagText}>{item.transporter.code}</Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={styles.transPhone}>
                                SĐT: {item.transporter.phone || 'Chưa cập nhật'}
                              </Text>
                            </View>
                          </View>

                          {Boolean(item.usageCount && item.usageCount > 0) ? (
                            <View style={styles.usageBadge}>
                              <Ionicons name="star" size={11} color="#15803D" />
                              <Text style={styles.usageBadgeText}>Đã gửi {item.usageCount} lần</Text>
                            </View>
                          ) : null}
                        </View>

                        {item.matchedRoute ? (
                          <View style={styles.routeBox}>
                            <Ionicons name="navigate-outline" size={13} color="#059669" />
                            <Text style={styles.routeName}>
                              {item.matchedRoute.routeName || 'Tuyến mặc định'}
                            </Text>
                          </View>
                        ) : null}

                        {Boolean(item.transporter.provinceName) ? (
                          <View style={styles.transAddressRow}>
                            <Ionicons name="location-outline" size={12} color="#6B7280" />
                            <Text style={styles.transAddress} numberOfLines={1}>
                              {item.transporter.wardName ? `${item.transporter.wardName}, ` : ''}{item.transporter.provinceName}
                            </Text>
                          </View>
                        ) : null}

                        <View style={styles.cardSelectBtnRow}>
                          <View style={[styles.selectRadio, isSelected && styles.selectRadioActive]}>
                            {isSelected ? <View style={styles.selectRadioInner} /> : null}
                          </View>
                          <Text style={[styles.selectBtnText, isSelected && styles.selectBtnTextActive]}>
                            {isSelected ? 'Đang chọn chành xe này' : 'Chọn chành xe này'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )
            ) : null}

            {/* ══════════════════════════════════════════════════ */}
            {/* ═══ TAB 2: TÌM THEO TUYẾN ĐƯỜNG THÔNG MINH ═══════ */}
            {/* ══════════════════════════════════════════════════ */}
            {activeTab === 'SEARCH' ? (
              <View style={styles.searchSection}>
                <View style={styles.routeSelectorBox}>
                  {/* ── Khối Gửi hàng (Origin) ── */}
                  <View style={styles.routeSectionHeader}>
                    <Ionicons name="location" size={16} color={Colors.primary} />
                    <Text style={styles.routeSectionHeaderText}>ĐIỂM GỬI HÀNG (KHO XUẤT)</Text>
                  </View>

                  {/* Origin Province */}
                  <Text style={styles.inputSubLabel}>Tỉnh / Thành phố gửi *</Text>
                  <TouchableOpacity
                    style={styles.provincePickerTrigger}
                    onPress={() => {
                      setShowOriginPicker(!showOriginPicker);
                      setShowOriginWardPicker(false);
                      setShowDestPicker(false);
                      setShowDestWardPicker(false);
                    }}
                  >
                    <Ionicons name="location-outline" size={16} color={Colors.primary} />
                    <Text style={styles.provincePickerText}>
                      {originProvince?.name || 'Chọn Tỉnh gửi (Kho HCM)'}
                    </Text>
                    <Ionicons name={showOriginPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                  </TouchableOpacity>

                  {Boolean(showOriginPicker) ? (
                    <View style={styles.provinceDropdown}>
                      <View style={styles.dropdownSearchBox}>
                        <Ionicons name="search" size={14} color="#9CA3AF" />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Tìm tỉnh thành gửi..."
                          placeholderTextColor="#9CA3AF"
                          value={originSearch}
                          onChangeText={setOriginSearch}
                        />
                      </View>
                      <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                        {filteredOriginProvinces.map((p) => (
                          <TouchableOpacity
                            key={String(p.code || p.id)}
                            style={styles.provinceItem}
                            onPress={() => {
                              setOriginProvince(p);
                              setShowOriginPicker(false);
                              setOriginSearch('');
                            }}
                          >
                            <Text
                              style={[
                                styles.provinceItemText,
                                originProvince?.code === p.code && { color: Colors.primary, fontWeight: '700' },
                              ]}
                            >
                              {p.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}

                  {/* Origin Ward */}
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.inputSubLabel}>Phường / Xã gửi (Tùy chọn):</Text>
                    <TouchableOpacity
                      style={styles.provincePickerTrigger}
                      onPress={() => {
                        setShowOriginWardPicker(!showOriginWardPicker);
                        setShowOriginPicker(false);
                        setShowDestPicker(false);
                        setShowDestWardPicker(false);
                      }}
                      disabled={loadingOriginWards || !originProvince}
                    >
                      <Ionicons name="pin-outline" size={16} color="#6B7280" />
                      <Text style={[styles.provincePickerText, !originWard && { color: '#6B7280' }]}>
                        {loadingOriginWards
                          ? 'Đang tải danh sách phường...'
                          : originWard?.name || 'Tất cả phường (Kho toàn tỉnh)'}
                      </Text>
                      {loadingOriginWards ? (
                        <ActivityIndicator size="small" color={Colors.primary} />
                      ) : (
                        <Ionicons name={showOriginWardPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                      )}
                    </TouchableOpacity>

                    {Boolean(showOriginWardPicker) ? (
                      <View style={styles.provinceDropdown}>
                        <View style={styles.dropdownSearchBox}>
                          <Ionicons name="search" size={14} color="#9CA3AF" />
                          <TextInput
                            style={styles.dropdownSearchInput}
                            placeholder="Tìm phường xã gửi..."
                            placeholderTextColor="#9CA3AF"
                            value={originWardSearch}
                            onChangeText={setOriginWardSearch}
                          />
                        </View>
                        <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                          <TouchableOpacity
                            style={[styles.provinceItem, { backgroundColor: '#F8FAFC' }]}
                            onPress={() => {
                              setOriginWard(null);
                              setShowOriginWardPicker(false);
                              setOriginWardSearch('');
                            }}
                          >
                            <Text style={[styles.provinceItemText, !originWard && { color: Colors.primary, fontWeight: '700' }]}>
                              ✓ Tất cả phường (Kho toàn tỉnh)
                            </Text>
                          </TouchableOpacity>
                          {filteredOriginWards.map((w) => (
                            <TouchableOpacity
                              key={String(w.code || w.id)}
                              style={styles.provinceItem}
                              onPress={() => {
                                setOriginWard(w);
                                setShowOriginWardPicker(false);
                                setOriginWardSearch('');
                              }}
                            >
                              <Text
                                style={[
                                  styles.provinceItemText,
                                  originWard?.code === w.code && { color: Colors.primary, fontWeight: '700' },
                                ]}
                              >
                                {w.name}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.routeDivider} />

                  {/* ── Khối Nhận hàng (Destination) ── */}
                  <View style={styles.routeSectionHeader}>
                    <Ionicons name="flag" size={16} color="#059669" />
                    <Text style={[styles.routeSectionHeaderText, { color: '#059669' }]}>
                      ĐIỂM NHẬN HÀNG (NƠI GIAO)
                    </Text>
                  </View>

                  {/* Destination Province */}
                  <Text style={styles.inputSubLabel}>Tỉnh / Thành phố nhận *</Text>
                  <TouchableOpacity
                    style={styles.provincePickerTrigger}
                    onPress={() => {
                      setShowDestPicker(!showDestPicker);
                      setShowDestWardPicker(false);
                      setShowOriginPicker(false);
                      setShowOriginWardPicker(false);
                    }}
                  >
                    <Ionicons name="flag-outline" size={16} color="#059669" />
                    <Text style={styles.provincePickerText}>
                      {destProvince?.name || 'Chọn Tỉnh nhận'}
                    </Text>
                    <Ionicons name={showDestPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                  </TouchableOpacity>

                  {Boolean(showDestPicker) ? (
                    <View style={styles.provinceDropdown}>
                      <View style={styles.dropdownSearchBox}>
                        <Ionicons name="search" size={14} color="#9CA3AF" />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Tìm tỉnh thành nhận..."
                          placeholderTextColor="#9CA3AF"
                          value={destSearch}
                          onChangeText={setDestSearch}
                        />
                      </View>
                      <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                        {filteredDestProvinces.map((p) => (
                          <TouchableOpacity
                            key={String(p.code || p.id)}
                            style={styles.provinceItem}
                            onPress={() => {
                              setDestProvince(p);
                              setShowDestPicker(false);
                              setDestSearch('');
                            }}
                          >
                            <Text
                              style={[
                                styles.provinceItemText,
                                destProvince?.code === p.code && { color: Colors.primary, fontWeight: '700' },
                              ]}
                            >
                              {p.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}

                  {/* Destination Ward */}
                  <View style={{ marginTop: 8 }}>
                    <Text style={styles.inputSubLabel}>Phường / Xã nhận (Tùy chọn):</Text>
                    <TouchableOpacity
                      style={styles.provincePickerTrigger}
                      onPress={() => {
                        setShowDestWardPicker(!showDestWardPicker);
                        setShowDestPicker(false);
                        setShowOriginPicker(false);
                        setShowOriginWardPicker(false);
                      }}
                      disabled={loadingDestWards || !destProvince}
                    >
                      <Ionicons name="navigate-outline" size={16} color="#059669" />
                      <Text style={[styles.provincePickerText, !destWard && { color: '#6B7280' }]}>
                        {loadingDestWards
                          ? 'Đang tải danh sách phường...'
                          : destWard?.name || 'Tất cả phường (Giao toàn tỉnh)'}
                      </Text>
                      {loadingDestWards ? (
                        <ActivityIndicator size="small" color="#059669" />
                      ) : (
                        <Ionicons name={showDestWardPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                      )}
                    </TouchableOpacity>

                    {Boolean(showDestWardPicker) ? (
                      <View style={styles.provinceDropdown}>
                        <View style={styles.dropdownSearchBox}>
                          <Ionicons name="search" size={14} color="#9CA3AF" />
                          <TextInput
                            style={styles.dropdownSearchInput}
                            placeholder="Tìm phường xã nhận..."
                            placeholderTextColor="#9CA3AF"
                            value={destWardSearch}
                            onChangeText={setDestWardSearch}
                          />
                        </View>
                        <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                          <TouchableOpacity
                            style={[styles.provinceItem, { backgroundColor: '#F8FAFC' }]}
                            onPress={() => {
                              setDestWard(null);
                              setShowDestWardPicker(false);
                              setDestWardSearch('');
                            }}
                          >
                            <Text style={[styles.provinceItemText, !destWard && { color: '#059669', fontWeight: '700' }]}>
                              ✓ Tất cả phường (Giao toàn tỉnh)
                            </Text>
                          </TouchableOpacity>
                          {filteredDestWards.map((w) => (
                            <TouchableOpacity
                              key={String(w.code || w.id)}
                              style={styles.provinceItem}
                              onPress={() => {
                                setDestWard(w);
                                setShowDestWardPicker(false);
                                setDestWardSearch('');
                              }}
                            >
                              <Text
                                style={[
                                  styles.provinceItemText,
                                  destWard?.code === w.code && { color: '#059669', fontWeight: '700' },
                                ]}
                              >
                                {w.name}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    ) : null}
                  </View>

                  {/* Search Button */}
                  <TouchableOpacity
                    style={styles.searchSubmitBtn}
                    onPress={handleSearch}
                    disabled={searching}
                  >
                    {searching ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Ionicons name="search" size={16} color="#ffffff" />
                        <Text style={styles.searchSubmitBtnText}>Tìm chành xe chạy tuyến này</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Search Results */}
                {searched ? (
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.sectionHeaderTitle}>
                      Kết quả tìm tuyến ({searchResults.length} chành xe):
                    </Text>

                    {searchResults.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Ionicons name="alert-circle-outline" size={40} color="#F59E0B" />
                        <Text style={styles.emptyTitle}>Chưa có tuyến cố định trong hệ thống</Text>
                        <Text style={styles.emptySub}>
                          Chưa có nhà xe nào đăng ký tuyến từ "{originProvince?.name || ''}" đi "{destProvince?.name || ''}".
                          Bạn có thể chọn một trong các chành xe có sẵn dưới đây hoặc bấm Tạo nhanh.
                        </Text>

                        {/* Fallback to select from existing transporters */}
                        {allTransporters.length > 0 ? (
                          <View style={{ width: '100%', marginTop: 8 }}>
                            <Text style={styles.fallbackTitle}>Các chành xe đang hoạt động:</Text>
                            {allTransporters.map((t) => (
                              <TouchableOpacity
                                key={t.id}
                                style={styles.fallbackItemCard}
                                onPress={() => {
                                  onSelect(t, null);
                                  onClose();
                                }}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.transName}>{t.name}</Text>
                                  <Text style={styles.transPhone}>SĐT: {t.phone || 'Chưa có SĐT'}</Text>
                                </View>
                                <View style={styles.fallbackSelectBtn}>
                                  <Text style={styles.fallbackSelectBtnText}>Chọn chành này</Text>
                                </View>
                              </TouchableOpacity>
                            ))}
                          </View>
                        ) : null}

                        <TouchableOpacity
                          style={[styles.primaryActionBtn, { marginTop: 12 }]}
                          onPress={() => {
                            setQcRouteName(`${originProvince?.name || ''} - ${destProvince?.name || ''}`);
                            setActiveTab('CREATE');
                          }}
                        >
                          <Ionicons name="add-circle" size={16} color="#ffffff" />
                          <Text style={styles.primaryActionBtnText}>Tạo nhanh chành xe mới cho tuyến này</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      searchResults.map((item, idx) => {
                        const isSelected = selectedTransporter?.id === item.transporter.id;
                        const firstRoute = item.routes && item.routes.length > 0 ? item.routes[0] : null;

                        return (
                          <TouchableOpacity
                            key={String(item.transporter.id || idx)}
                            style={[styles.transCard, isSelected && styles.transCardActive]}
                            onPress={() => {
                              onSelect(item.transporter, firstRoute);
                              onClose();
                            }}
                            activeOpacity={0.85}
                          >
                            <View style={styles.transCardHeader}>
                              <Text style={styles.transName}>{item.transporter.name}</Text>
                              {Boolean(item.matchesDestinationWard) ? (
                                <View style={styles.wardMatchBadge}>
                                  <Ionicons name="checkmark-done" size={12} color="#15803D" />
                                  <Text style={styles.wardMatchBadgeText}>Khớp tận phường</Text>
                                </View>
                              ) : (
                                <View style={styles.activeTag}>
                                  <Text style={styles.activeTagText}>Toàn tỉnh</Text>
                                </View>
                              )}
                            </View>

                            {firstRoute ? (
                              <View style={styles.routeBox}>
                                <Ionicons name="navigate-outline" size={13} color="#059669" />
                                <Text style={styles.routeName}>{firstRoute.routeName}</Text>
                              </View>
                            ) : null}

                            <Text style={styles.transPhone}>
                              SĐT: {item.transporter.phone || 'Chưa cập nhật'}
                            </Text>

                            <View style={styles.cardSelectBtnRow}>
                              <View style={[styles.selectRadio, isSelected && styles.selectRadioActive]}>
                                {isSelected ? <View style={styles.selectRadioInner} /> : null}
                              </View>
                              <Text style={[styles.selectBtnText, isSelected && styles.selectBtnTextActive]}>
                                {isSelected ? 'Đang chọn' : 'Chọn chành xe này'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* ══════════════════════════════════════════════════ */}
            {/* ═══ TAB 3: TẠO NHANH CHÀNH XE MỚI ════════════════ */}
            {/* ══════════════════════════════════════════════════ */}
            {activeTab === 'CREATE' ? (
              <View style={styles.createSection}>
                <Text style={styles.inputLabel}>Tên Chành xe / Nhà xe *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ví dụ: Chành xe Tô Châu, Phương Trang..."
                  placeholderTextColor="#9CA3AF"
                  value={qcName}
                  onChangeText={setQcName}
                />

                <Text style={styles.inputLabel}>Số điện thoại nhà xe / tài xế</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ví dụ: 0912 345 678"
                  placeholderTextColor="#9CA3AF"
                  value={qcPhone}
                  onChangeText={setQcPhone}
                  keyboardType="phone-pad"
                />

                <Text style={styles.inputLabel}>Tên tuyến đường</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder={
                    originProvince && destProvince
                      ? `Ví dụ: ${originProvince.name} - ${destProvince.name}`
                      : 'Ví dụ: TP.HCM - Cần Thơ'
                  }
                  placeholderTextColor="#9CA3AF"
                  value={qcRouteName}
                  onChangeText={setQcRouteName}
                />

                {/* ── Tỉnh & Phường gửi ── */}
                <Text style={styles.inputLabel}>Tỉnh gửi *</Text>
                <TouchableOpacity
                  style={styles.provincePickerTrigger}
                  onPress={() => {
                    setShowOriginPicker(!showOriginPicker);
                    setShowOriginWardPicker(false);
                    setShowDestPicker(false);
                    setShowDestWardPicker(false);
                  }}
                >
                  <Text style={styles.provincePickerText}>
                    {originProvince?.name || 'Chọn Tỉnh gửi'}
                  </Text>
                  <Ionicons name={showOriginPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                </TouchableOpacity>

                {Boolean(showOriginPicker) ? (
                  <View style={styles.provinceDropdown}>
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      {filteredOriginProvinces.map((p) => (
                        <TouchableOpacity
                          key={String(p.code || p.id)}
                          style={styles.provinceItem}
                          onPress={() => {
                            setOriginProvince(p);
                            setShowOriginPicker(false);
                          }}
                        >
                          <Text style={styles.provinceItemText}>{p.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                <View style={{ marginTop: 8 }}>
                  <Text style={styles.inputSubLabel}>Phường / Xã gửi (Tùy chọn):</Text>
                  <TouchableOpacity
                    style={styles.provincePickerTrigger}
                    onPress={() => {
                      setShowOriginWardPicker(!showOriginWardPicker);
                      setShowOriginPicker(false);
                      setShowDestPicker(false);
                      setShowDestWardPicker(false);
                    }}
                    disabled={loadingOriginWards || !originProvince}
                  >
                    <Text style={[styles.provincePickerText, !originWard && { color: '#6B7280' }]}>
                      {loadingOriginWards
                        ? 'Đang tải danh sách phường...'
                        : originWard?.name || 'Toàn tỉnh / Không chọn'}
                    </Text>
                    <Ionicons name={showOriginWardPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                  </TouchableOpacity>

                  {Boolean(showOriginWardPicker) ? (
                    <View style={styles.provinceDropdown}>
                      <View style={styles.dropdownSearchBox}>
                        <Ionicons name="search" size={14} color="#9CA3AF" />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Tìm phường xã gửi..."
                          placeholderTextColor="#9CA3AF"
                          value={originWardSearch}
                          onChangeText={setOriginWardSearch}
                        />
                      </View>
                      <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                        <TouchableOpacity
                          style={[styles.provinceItem, { backgroundColor: '#F8FAFC' }]}
                          onPress={() => {
                            setOriginWard(null);
                            setShowOriginWardPicker(false);
                            setOriginWardSearch('');
                          }}
                        >
                          <Text style={[styles.provinceItemText, !originWard && { color: Colors.primary, fontWeight: '700' }]}>
                            ✓ Toàn tỉnh / Không chọn
                          </Text>
                        </TouchableOpacity>
                        {filteredOriginWards.map((w) => (
                          <TouchableOpacity
                            key={String(w.code || w.id)}
                            style={styles.provinceItem}
                            onPress={() => {
                              setOriginWard(w);
                              setShowOriginWardPicker(false);
                              setOriginWardSearch('');
                            }}
                          >
                            <Text style={styles.provinceItemText}>{w.name}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}
                </View>

                <View style={{ height: 10 }} />

                {/* ── Tỉnh & Phường nhận ── */}
                <Text style={styles.inputLabel}>Tỉnh nhận (Nơi giao hàng) *</Text>
                <TouchableOpacity
                  style={styles.provincePickerTrigger}
                  onPress={() => {
                    setShowDestPicker(!showDestPicker);
                    setShowDestWardPicker(false);
                    setShowOriginPicker(false);
                    setShowOriginWardPicker(false);
                  }}
                >
                  <Text style={styles.provincePickerText}>
                    {destProvince?.name || 'Chọn Tỉnh nhận'}
                  </Text>
                  <Ionicons name={showDestPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                </TouchableOpacity>

                {Boolean(showDestPicker) ? (
                  <View style={styles.provinceDropdown}>
                    <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                      {filteredDestProvinces.map((p) => (
                        <TouchableOpacity
                          key={String(p.code || p.id)}
                          style={styles.provinceItem}
                          onPress={() => {
                            setDestProvince(p);
                            setShowDestPicker(false);
                          }}
                        >
                          <Text style={styles.provinceItemText}>{p.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                <View style={{ marginTop: 8 }}>
                  <Text style={styles.inputSubLabel}>Phường / Xã nhận (Tùy chọn):</Text>
                  <TouchableOpacity
                    style={styles.provincePickerTrigger}
                    onPress={() => {
                      setShowDestWardPicker(!showDestWardPicker);
                      setShowDestPicker(false);
                      setShowOriginPicker(false);
                      setShowOriginWardPicker(false);
                    }}
                    disabled={loadingDestWards || !destProvince}
                  >
                    <Text style={[styles.provincePickerText, !destWard && { color: '#6B7280' }]}>
                      {loadingDestWards
                        ? 'Đang tải danh sách phường...'
                        : destWard?.name || 'Toàn tỉnh / Không chọn'}
                    </Text>
                    <Ionicons name={showDestWardPicker ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
                  </TouchableOpacity>

                  {Boolean(showDestWardPicker) ? (
                    <View style={styles.provinceDropdown}>
                      <View style={styles.dropdownSearchBox}>
                        <Ionicons name="search" size={14} color="#9CA3AF" />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Tìm phường xã nhận..."
                          placeholderTextColor="#9CA3AF"
                          value={destWardSearch}
                          onChangeText={setDestWardSearch}
                        />
                      </View>
                      <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
                        <TouchableOpacity
                          style={[styles.provinceItem, { backgroundColor: '#F8FAFC' }]}
                          onPress={() => {
                            setDestWard(null);
                            setShowDestWardPicker(false);
                            setDestWardSearch('');
                          }}
                        >
                          <Text style={[styles.provinceItemText, !destWard && { color: Colors.primary, fontWeight: '700' }]}>
                            ✓ Toàn tỉnh / Không chọn
                          </Text>
                        </TouchableOpacity>
                        {filteredDestWards.map((w) => (
                          <TouchableOpacity
                            key={String(w.code || w.id)}
                            style={styles.provinceItem}
                            onPress={() => {
                              setDestWard(w);
                              setShowDestWardPicker(false);
                              setDestWardSearch('');
                            }}
                          >
                            <Text style={styles.provinceItemText}>{w.name}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}
                </View>

                <View style={{ height: 10 }} />

                <Text style={styles.inputLabel}>Tên tài xế / Người liên hệ</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ví dụ: Anh Ba (Tài xế)"
                  placeholderTextColor="#9CA3AF"
                  value={qcContactName}
                  onChangeText={setQcContactName}
                />

                <Text style={styles.inputLabel}>Biển số xe (nếu có)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Ví dụ: 51B-123.45"
                  placeholderTextColor="#9CA3AF"
                  value={qcPlateNumber}
                  onChangeText={setQcPlateNumber}
                  autoCapitalize="characters"
                />

                <TouchableOpacity
                  style={styles.createSubmitBtn}
                  onPress={handleQuickCreate}
                  disabled={creating}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
                      <Text style={styles.createSubmitBtnText}>Tạo & Chọn chành xe này</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}
          </ScrollView>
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
    gap: 10,
    flex: 1,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: '#ffffff',
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchBarInput: {
    flex: 1,
    fontSize: 13,
    color: '#1F2937',
    padding: 0,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    marginTop: 6,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: Colors.primary,
    backgroundColor: '#ffffff',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 16,
  },
  bodyContent: {
    paddingVertical: 14,
    paddingBottom: 40,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
    marginTop: 4,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 6,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
  primaryActionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  cardList: {
    gap: 10,
  },
  transCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: BorderRadius.lg,
    padding: 12,
    ...Shadow.sm,
  },
  transCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
  },
  transCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  transCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
  },
  transIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  transName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  codeTag: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  codeTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  usageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  usageBadgeText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  activeTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  activeTagText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  routeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
    marginBottom: 4,
  },
  routeName: {
    fontSize: 11,
    color: '#065F46',
    fontWeight: '600',
  },
  transPhone: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  transAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  transAddress: {
    fontSize: 11,
    color: '#6B7280',
    flex: 1,
  },
  cardSelectBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginTop: 8,
  },
  selectRadio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectRadioActive: {
    borderColor: Colors.primary,
  },
  selectRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  selectBtnText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  selectBtnTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },

  // Search Section
  searchSection: {},
  routeSelectorBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: BorderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  routeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  routeSectionHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  inputSubLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    marginBottom: 4,
  },
  routeDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 14,
  },
  wardMatchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  wardMatchBadgeText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },
  provincePickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  provincePickerText: {
    fontSize: 13,
    color: '#1F2937',
    flex: 1,
    marginLeft: 6,
  },
  provinceDropdown: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: BorderRadius.md,
    marginTop: 4,
    ...Shadow.sm,
  },
  dropdownSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#1F2937',
    padding: 0,
  },
  provinceItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  provinceItemText: {
    fontSize: 13,
    color: '#374151',
  },
  searchSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    marginTop: 14,
  },
  searchSubmitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 10,
  },
  fallbackTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  fallbackItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  fallbackSelectBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  fallbackSelectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Create Section
  createSection: {
    gap: 4,
  },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#1F2937',
    marginBottom: 12,
  },
  createSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 13,
    borderRadius: BorderRadius.md,
    marginTop: 10,
  },
  createSubmitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
