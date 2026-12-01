import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerApi, taxApi } from '../../api/auth';
import { addressApi } from '../../api/address';
import { formatDisplayHost } from '../../api/client';
import { useApiConfig } from '../../context/ApiConfigContext';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing } from '../../theme';
import { CategoryItem } from '../../components/CategoryItem';
import { SurveyModal } from '../../components/SurveyModal';
import { ServerConfigModal } from '../../components/ServerConfigModal';
import type { CategoryDTO, SurveyQuestion, CurrentRegionDTO } from '../../types';

type Step = 'form' | 'categories' | 'submitting';

export function RegisterScreen({ navigation }: any) {
  const { apiBase } = useApiConfig();
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const prevApiBaseRef = useRef(apiBase);

  const [form, setForm] = useState({
    customerCode: '', companyName: '', email: '', phone: '',
    representativeName: '', taxCode: '', billingAddress: '',
    shippingAddress: '', referralCode: '', password: '', confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);

  const [step, setStep] = useState<Step>('form');
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);

  const [initLoading, setInitLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalCategory, setModalCategory] = useState<CategoryDTO | null>(null);
  const [modalQuestions, setModalQuestions] = useState<SurveyQuestion[]>([]);
  const [modalLoading, setModalLoading] = useState(false);

  const [categoryAnswersCache, setCategoryAnswersCache] =
    useState<Record<number, { answers: Record<number, string>; checkbox: Record<number, string[]> }>>({});

  const [registerQuestions, setRegisterQuestions] = useState<SurveyQuestion[]>([]);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // 3-level address state (Chuẩn theo thông tư mới sau sáp nhập: Tỉnh/TP -> Phường/Xã -> Số nhà/đường)
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [wards, setWards] = useState<CurrentRegionDTO[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<CurrentRegionDTO | null>(null);
  const [selectedWard, setSelectedWard] = useState<CurrentRegionDTO | null>(null);
  const [addressDetail, setAddressDetail] = useState('');

  const [provinceSearch, setProvinceSearch] = useState('');
  const [wardSearch, setWardSearch] = useState('');
  const [showProvincePicker, setShowProvincePicker] = useState(false);
  const [showWardPicker, setShowWardPicker] = useState(false);
  const [wardsLoading, setWardsLoading] = useState(false);
  const [taxLoading, setTaxLoading] = useState(false);

  // In-memory cache for loaded wards by province code
  const wardCacheRef = useRef<Map<number, CurrentRegionDTO[]>>(new Map());

  const normalizeLocationName = (str?: string) => {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/^(tinh|thanh pho|tp\.?|quan|huyen|thi xa|phuong|xa|thi tran|p\.|x\.|q\.|h\.)\s+/i, '')
      .trim();
  };

  const loadWardsForProvince = useCallback(async (provCode: number) => {
    if (wardCacheRef.current.has(provCode)) {
      const cached = wardCacheRef.current.get(provCode)!;
      setWards(cached);
      return cached;
    }
    setWardsLoading(true);
    try {
      const data = await addressApi.getCurrentWards(provCode);
      const list = data || [];
      wardCacheRef.current.set(provCode, list);
      setWards(list);
      return list;
    } catch {
      setWards([]);
      return [];
    } finally {
      setWardsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProvince?.code) {
      loadWardsForProvince(selectedProvince.code);
    } else {
      setWards([]);
      setSelectedWard(null);
    }
  }, [selectedProvince?.code, loadWardsForProvince]);

  const handleTaxLookup = async () => {
    const rawTax = form.taxCode.trim().replaceAll(' ', '');
    if (!rawTax) {
      Alert.alert('Thông báo', 'Vui lòng nhập Mã số thuế trước khi tra cứu.');
      return;
    }
    setTaxLoading(true);
    try {
      const data = await taxApi.lookup(rawTax);
      if (data && data.valid) {
        if (data.companyName) {
          update('companyName', data.companyName);
        }
        if (data.address) {
          update('billingAddress', data.address);
          if (!form.shippingAddress) {
            update('shippingAddress', data.address);
          }
        }
        if (data.addressDetail) {
          setAddressDetail(data.addressDetail);
        }

        // Auto-match 3-level address:
        // 1. Match Province
        if (data.provinceName && provinces.length > 0) {
          const normTarget = normalizeLocationName(data.provinceName);
          const matchedProv = provinces.find(p => {
            const normP = normalizeLocationName(p.name);
            return normP.includes(normTarget) || normTarget.includes(normP);
          });
          if (matchedProv && matchedProv.code != null) {
            setSelectedProvince(matchedProv);
            setSelectedWard(null);

            // 2. Load wards for province & Match Ward
            const loadedWards = await loadWardsForProvince(matchedProv.code);
            if (data.wardName && loadedWards.length > 0) {
              const normWTarget = normalizeLocationName(data.wardName);
              const matchedW = loadedWards.find(w => {
                const normW = normalizeLocationName(w.name);
                return normW.includes(normWTarget) || normWTarget.includes(normW);
              });
              if (matchedW) {
                setSelectedWard(matchedW);
              }
            }
          }
        }

        Alert.alert('Tra cứu thành công', `Đã tự động điền thông tin doanh nghiệp:\n${data.companyName}`);
      } else {
        Alert.alert('Không tìm thấy', data?.message || 'Không tìm thấy thông tin doanh nghiệp từ mã số thuế này. Vui lòng nhập thủ công.');
      }
    } catch (e: any) {
      Alert.alert('Lỗi tra cứu', e?.message || 'Không thể kết nối đến cổng tra cứu thông tin doanh nghiệp.');
    } finally {
      setTaxLoading(false);
    }
  };

  useEffect(() => {
    if (step === 'form' && categories.length === 0) {
      fetchCategories();
    }
    if (step === 'form' && provinces.length === 0) {
      addressApi.getCurrentProvinces().then(data => {
        if (data) setProvinces(data);
      }).catch(() => {});
    }
  }, [step]);

  useEffect(() => {
    if (prevApiBaseRef.current !== apiBase) {
      prevApiBaseRef.current = apiBase;
      wardCacheRef.current.clear();
      setCategories([]);
      setSelectedCategoryIds([]);
      setProvinces([]);
      setWards([]);
      setSelectedProvince(null);
      setSelectedWard(null);
      fetchCategories();
      addressApi.getCurrentProvinces().then(data => {
        if (data) setProvinces(data);
      }).catch(() => {});
    }
  }, [apiBase]);

  const fetchCategories = async () => {
    setInitLoading(true);
    try {
      const level = await registerApi.getCategoryLevel();
      if (level != null) {
        const cats = await registerApi.getCategoriesByLevel(level);
        setCategories(cats || []);
      }
    } catch {
      // Silently fail
    } finally {
      setInitLoading(false);
    }
  };

  const update = (key: string, val: string) => setForm(prev => ({ ...prev, [key]: val }));

  const validateForm = () => {
    if (!form.customerCode || !form.companyName || !form.email || !form.phone || !form.password) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin bắt buộc');
      return false;
    }
    if (form.password !== form.confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return false;
    }
    if (form.password.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
      return false;
    }
    return true;
  };

  const handleNextToCategories = () => {
    if (!validateForm()) return;
    setStep('categories');
  };

  const handleCategoryPress = async (category: CategoryDTO) => {
    const alreadySelected = selectedCategoryIds.includes(category.id);

    if (alreadySelected) {
      setSelectedCategoryIds(prev => prev.filter(c => c !== category.id));
      setCategoryAnswersCache(prev => {
        const next = { ...prev };
        delete next[category.id];
        return next;
      });
      return;
    }

    setModalLoading(true);
    try {
      const questions = await registerApi.getSurveyRuntimeQuestions('CATEGORY', String(category.id), 'REGISTER');
      if (questions && questions.length > 0) {
        setModalCategory(category);
        setModalQuestions(questions);
        setModalVisible(true);
      } else {
        setSelectedCategoryIds(prev => [...prev, category.id]);
      }
    } catch {
      setSelectedCategoryIds(prev => [...prev, category.id]);
    } finally {
      setModalLoading(false);
    }
  };

  const handleModalSave = (answers: Record<number, string>, checkbox: Record<number, string[]>) => {
    if (modalCategory) {
      setCategoryAnswersCache(prev => ({
        ...prev,
        [modalCategory.id]: { answers, checkbox },
      }));
      setSelectedCategoryIds(prev =>
        prev.includes(modalCategory.id) ? prev : [...prev, modalCategory.id]
      );
    }
    setModalVisible(false);
    setModalCategory(null);
    setModalQuestions([]);
  };

  const executeRegistration = async (
    regAnswers: Record<number, string>,
    regCheckbox: Record<number, string[]>,
  ) => {
    setStep('submitting');
    setLoading(true);
    try {
      const computedBilling = [addressDetail.trim(), selectedWard?.name, selectedProvince?.name].filter(Boolean).join(', ');

      const res = await registerApi.registerAgency({
        code: form.customerCode.trim(),
        name: form.companyName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        representativeName: form.representativeName.trim() || undefined,
        taxCode: form.taxCode.trim() || undefined,
        billingAddress: computedBilling || form.billingAddress.trim() || undefined,
        shippingAddress: form.shippingAddress.trim() || computedBilling || undefined,
        referralCode: form.referralCode.trim() || undefined,
        oldProvinceName: selectedProvince?.name || undefined,
        oldWardName: selectedWard?.name || undefined,
        oldAddressDetail: addressDetail.trim() || undefined,
      });
      if (res.token) {
        await AsyncStorage.setItem('token', res.token);
      }
      if (res.agencyId) {
        await AsyncStorage.setItem('agencyId', String(res.agencyId));
        const promises: Promise<any>[] = [];
        if (selectedCategoryIds.length > 0) {
          promises.push(registerApi.saveAgencyCategories(res.agencyId, selectedCategoryIds));
        }
        for (const catId of selectedCategoryIds) {
          const cached = categoryAnswersCache[catId];
          if (!cached) continue;
          const catAnswers: { questionId: number; answer: string }[] = [];
          for (const [qId, answer] of Object.entries(cached.answers)) {
            catAnswers.push({ questionId: Number(qId), answer });
          }
          for (const [qId, checkedItems] of Object.entries(cached.checkbox)) {
            for (const item of checkedItems) {
              catAnswers.push({ questionId: Number(qId), answer: item });
            }
          }
          if (catAnswers.length > 0) {
            promises.push(registerApi.submitSurveyAnswers(res.agencyId, 'CATEGORY', String(catId), catAnswers, 'REGISTER'));
          }
        }
        const allRegAnswers: { questionId: number; answer: string }[] = [];
        for (const [qId, answer] of Object.entries(regAnswers)) {
          allRegAnswers.push({ questionId: Number(qId), answer });
        }
        for (const [qId, checkedItems] of Object.entries(regCheckbox)) {
          for (const item of checkedItems) {
            allRegAnswers.push({ questionId: Number(qId), answer: item });
          }
        }
        if (allRegAnswers.length > 0) {
          promises.push(registerApi.submitSurveyAnswers(res.agencyId, 'FUNCTION', 'REGISTER', allRegAnswers, 'REGISTER'));
        }
        await Promise.all(promises);
        await AsyncStorage.multiRemove(['token', 'agencyId']);
      }
      Alert.alert('Thành công', 'Đăng ký đại lý thành công. Vui lòng chờ duyệt.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Đăng ký thất bại', err.message);
      setStep('categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (selectedCategoryIds.length === 0) {
      Alert.alert('Lỗi', 'Vui lòng chọn ít nhất một danh mục');
      return;
    }
    try {
      const questions = await registerApi.getSurveyRuntimeQuestions('FUNCTION', 'REGISTER');
      if (questions && questions.length > 0) {
        setRegisterQuestions(questions);
        setShowRegisterModal(true);
        return;
      }
    } catch {
      // proceed without register survey
    }
    await executeRegistration({}, {});
  };

  const handleRegisterSurveySave = (
    answers: Record<number, string>,
    checkbox: Record<number, string[]>,
  ) => {
    setShowRegisterModal(false);
    setRegisterQuestions([]);
    executeRegistration(answers, checkbox);
  };

  const handleRegisterSurveyClose = () => {
    setShowRegisterModal(false);
    setRegisterQuestions([]);
    executeRegistration({}, {});
  };

  const filteredProvinces = useMemo(() => {
    if (!provinceSearch.trim()) return provinces;
    const q = provinceSearch.toLowerCase().trim();
    return provinces.filter(p => p.name?.toLowerCase().includes(q));
  }, [provinces, provinceSearch]);

  const filteredWards = useMemo(() => {
    if (!wardSearch.trim()) return wards;
    const q = wardSearch.toLowerCase().trim();
    return wards.filter(w => w.name?.toLowerCase().includes(q));
  }, [wards, wardSearch]);

  const renderForm = () => (
    <>
      <TouchableOpacity
        style={styles.serverBanner}
        onPress={() => setServerModalVisible(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="server-outline" size={16} color={Colors.primary} />
        <Text style={styles.serverBannerText} numberOfLines={1}>
          Máy chủ: {formatDisplayHost(apiBase)}
        </Text>
        <View style={styles.serverBannerAction}>
          <Text style={styles.serverBannerActionText}>Đổi</Text>
        </View>
      </TouchableOpacity>

      <Text style={styles.title}>Đăng ký đại lý</Text>

      <Text style={styles.label}>Mã khách hàng *</Text>
      <TextInput style={styles.input} value={form.customerCode} onChangeText={v => update('customerCode', v)} placeholder="Nhập mã khách hàng" autoCapitalize="characters" />

      <Text style={styles.label}>Mã số thuế (Tự động tra cứu)</Text>
      <View style={styles.taxCodeRow}>
        <TextInput
          style={[styles.input, styles.taxCodeInput]}
          value={form.taxCode}
          onChangeText={v => update('taxCode', v)}
          placeholder="Nhập MST (10 hoặc 13 số)"
          keyboardType="numeric"
        />
        <TouchableOpacity
          style={[styles.taxLookupBtn, taxLoading && styles.disabled]}
          onPress={handleTaxLookup}
          disabled={taxLoading}
        >
          {taxLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="search-outline" size={16} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.taxLookupBtnText}>Tra cứu</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      <Text style={styles.taxHint}>Bấm "Tra cứu" để tự động điền Tên đơn vị, Địa chỉ và Tỉnh/Thành phố</Text>

      <Text style={styles.label}>Tên đơn vị *</Text>
      <TextInput style={styles.input} value={form.companyName} onChangeText={v => update('companyName', v)} placeholder="Nhập tên đơn vị" />

      <Text style={styles.label}>Email *</Text>
      <TextInput style={styles.input} value={form.email} onChangeText={v => update('email', v)} placeholder="Nhập email" keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Số điện thoại *</Text>
      <TextInput style={styles.input} value={form.phone} onChangeText={v => update('phone', v)} placeholder="Nhập số điện thoại" keyboardType="phone-pad" />

      <Text style={styles.label}>Người đại diện</Text>
      <TextInput style={styles.input} value={form.representativeName} onChangeText={v => update('representativeName', v)} placeholder="Nhập người đại diện" />

      {/* ═══ ĐỊA CHỈ 3 CẤP (CHUẨN THEO THÔNG TƯ MỚI SAU SÁP NHẬP) ═══ */}
      <Text style={styles.label}>Tỉnh / Thành phố *</Text>
      <TouchableOpacity
        style={styles.input}
        onPress={() => {
          setProvinceSearch('');
          setShowProvincePicker(true);
        }}
      >
        <Text style={{ color: selectedProvince ? '#1f2937' : '#9ca3af', fontSize: 16, paddingVertical: 2 }}>
          {selectedProvince?.name || '-- Chọn Tỉnh / Thành phố --'}
        </Text>
      </TouchableOpacity>
      {showProvincePicker && (
        <View style={styles.pickerModal}>
          <View style={styles.pickerSearchRow}>
            <Ionicons name="search" size={16} color="#6b7280" />
            <TextInput
              style={styles.pickerSearchInput}
              placeholder="Tìm nhanh Tỉnh / Thành phố..."
              placeholderTextColor="#9ca3af"
              value={provinceSearch}
              onChangeText={setProvinceSearch}
            />
            {provinceSearch.trim() ? (
              <TouchableOpacity onPress={() => setProvinceSearch('')}>
                <Ionicons name="close-circle" size={16} color="#9ca3af" />
              </TouchableOpacity>
            ) : null}
          </View>
          <ScrollView style={{ maxHeight: 250 }} nestedScrollEnabled>
            <TouchableOpacity
              style={styles.pickerItem}
              onPress={() => {
                setSelectedProvince(null);
                setSelectedWard(null);
                setWards([]);
                setShowProvincePicker(false);
              }}
            >
              <Text style={styles.pickerItemText}>-- Bỏ chọn --</Text>
            </TouchableOpacity>
            {filteredProvinces.map(p => (
              <TouchableOpacity
                key={p.code}
                style={styles.pickerItem}
                onPress={() => {
                  setSelectedProvince(p);
                  setSelectedWard(null);
                  setShowProvincePicker(false);
                }}
              >
                <Text style={[styles.pickerItemText, selectedProvince?.code === p.code && { fontWeight: '700', color: '#2563eb' }]}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {selectedProvince ? (
        <>
          <Text style={styles.label}>Phường / Xã *</Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => {
              setWardSearch('');
              setShowWardPicker(true);
            }}
          >
            {wardsLoading ? (
              <ActivityIndicator size="small" color="#2563eb" style={{ alignSelf: 'flex-start' }} />
            ) : (
              <Text style={{ color: selectedWard ? '#1f2937' : '#9ca3af', fontSize: 16, paddingVertical: 2 }}>
                {selectedWard?.name || '-- Chọn Phường / Xã --'}
              </Text>
            )}
          </TouchableOpacity>
          {showWardPicker && (
            <View style={styles.pickerModal}>
              <View style={styles.pickerSearchRow}>
                <Ionicons name="search" size={16} color="#6b7280" />
                <TextInput
                  style={styles.pickerSearchInput}
                  placeholder="Tìm nhanh Phường / Xã..."
                  placeholderTextColor="#9ca3af"
                  value={wardSearch}
                  onChangeText={setWardSearch}
                />
                {wardSearch.trim() ? (
                  <TouchableOpacity onPress={() => setWardSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#9ca3af" />
                  </TouchableOpacity>
                ) : null}
              </View>
              <ScrollView style={{ maxHeight: 250 }} nestedScrollEnabled>
                <TouchableOpacity
                  style={styles.pickerItem}
                  onPress={() => {
                    setSelectedWard(null);
                    setShowWardPicker(false);
                  }}
                >
                  <Text style={styles.pickerItemText}>-- Bỏ chọn --</Text>
                </TouchableOpacity>
                {filteredWards.map(w => (
                  <TouchableOpacity
                    key={w.code}
                    style={styles.pickerItem}
                    onPress={() => {
                      setSelectedWard(w);
                      setShowWardPicker(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, selectedWard?.code === w.code && { fontWeight: '700', color: '#2563eb' }]}>
                      {w.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </>
      ) : null}

      <Text style={styles.label}>Số nhà, đường, thôn/xóm</Text>
      <TextInput style={styles.input} value={addressDetail} onChangeText={setAddressDetail} placeholder="VD: 123 đường ABC" />

      <Text style={styles.label}>Địa chỉ giao hàng</Text>
      <TextInput style={styles.input} value={form.shippingAddress} onChangeText={v => update('shippingAddress', v)} placeholder="Nhập địa chỉ giao hàng (mặc định giống địa chỉ trên)" />

      <Text style={styles.label}>Mã giới thiệu</Text>
      <TextInput style={styles.input} value={form.referralCode} onChangeText={v => update('referralCode', v)} placeholder="Nhập mã giới thiệu" />

      <Text style={styles.label}>Mật khẩu *</Text>
      <TextInput style={styles.input} value={form.password} onChangeText={v => update('password', v)} placeholder="Nhập mật khẩu" secureTextEntry />

      <Text style={styles.label}>Xác nhận mật khẩu *</Text>
      <TextInput style={styles.input} value={form.confirmPassword} onChangeText={v => update('confirmPassword', v)} placeholder="Xác nhận mật khẩu" secureTextEntry />

      <TouchableOpacity style={styles.btn} onPress={handleNextToCategories} disabled={initLoading}>
        {initLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Tiếp theo</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Đã có tài khoản? Đăng nhập</Text>
      </TouchableOpacity>
    </>
  );

  const renderCategories = () => {
    const cached = modalCategory ? categoryAnswersCache[modalCategory.id] : undefined;

    return (
      <>
        <Text style={styles.title}>Chọn danh mục quan tâm</Text>
        <Text style={styles.subtitle}>
          Chạm vào danh mục để trả lời khảo sát ({selectedCategoryIds.length}/{categories.length})
        </Text>

        {categories.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="layers-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>Không có danh mục nào</Text>
          </View>
        ) : (
          <FlatList
            data={categories}
            renderItem={({ item }) => {
              const isSelected = selectedCategoryIds.includes(item.id);
              return (
                <View style={styles.gridItem}>
                  <View style={[styles.itemWrapper, isSelected && styles.itemWrapperOpened]}>
                    <CategoryItem
                      name={item.name}
                      imageUrl={item.imageUrl}
                      isActive={isSelected}
                      onPress={() => handleCategoryPress(item)}
                    />
                    {isSelected && (
                      <View style={styles.checkmarkBadge}>
                        <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                      </View>
                    )}
                  </View>
                </View>
              );
            }}
            keyExtractor={item => String(item.id)}
            numColumns={4}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.gridRow}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        )}

        <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
          <Text style={styles.btnText}>Hoàn tất đăng ký ({selectedCategoryIds.length} danh mục)</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setStep('form')}>
          <Text style={styles.link}>Quay lại</Text>
        </TouchableOpacity>

        <SurveyModal
          visible={modalVisible}
          categoryName={modalCategory?.name || ''}
          questions={modalQuestions}
          initialAnswers={cached?.answers || {}}
          initialCheckboxAnswers={cached?.checkbox || {}}
          onSave={handleModalSave}
          onClose={() => {
            setModalVisible(false);
            setModalCategory(null);
            setModalQuestions([]);
          }}
        />

        <SurveyModal
          visible={showRegisterModal}
          categoryName="Khảo sát đăng ký"
          questions={registerQuestions}
          initialAnswers={{}}
          initialCheckboxAnswers={{}}
          onSave={handleRegisterSurveySave}
          onClose={handleRegisterSurveyClose}
        />

        {modalLoading && (
          <View style={styles.modalLoading}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={{ marginTop: 12, color: '#6b7280', fontSize: 15 }}>
              Đang tải câu hỏi khảo sát...
            </Text>
          </View>
        )}
      </>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {step === 'form' && renderForm()}
        {step === 'categories' && renderCategories()}
        {step === 'submitting' && (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 15 }}>
              Đang xử lý đăng ký...
            </Text>
          </View>
        )}
      </ScrollView>

      <ServerConfigModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { padding: 32, paddingTop: 60 },
  serverBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  serverBannerText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  serverBannerAction: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  serverBannerActionText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  title: { fontSize: 24, fontWeight: '700', color: '#1f2937', marginBottom: 24, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginTop: -16, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10,
    padding: 14, fontSize: 16, backgroundColor: '#f9fafb',
  },
  taxCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taxCodeInput: {
    flex: 1,
  },
  taxLookupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  taxLookupBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  taxHint: {
    fontSize: 12,
    color: '#059669',
    marginTop: 4,
    marginBottom: 4,
    fontStyle: 'italic',
  },
  btn: { backgroundColor: '#2563eb', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  disabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { textAlign: 'center', marginTop: 16, color: '#2563eb', fontSize: 14 },

  // Categories grid
  center: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textTertiary,
    fontWeight: FontWeight.semibold,
    marginTop: Spacing.md,
  },
  grid: {
    paddingVertical: Spacing.sm,
  },
  gridRow: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  gridItem: {
    flex: 1,
    maxWidth: '25%',
  },
  itemWrapper: {
    position: 'relative',
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.white,
  },
  itemWrapperOpened: {
    borderColor: Colors.success,
    backgroundColor: Colors.successLight,
  },
  checkmarkBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  modalLoading: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    marginBottom: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    overflow: 'hidden',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    gap: 8,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1f2937',
    paddingVertical: 4,
  },
  pickerItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#1f2937',
  },
});
