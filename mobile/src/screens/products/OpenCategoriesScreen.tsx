import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { registerApi } from '../../api/auth';
import { agencyApi } from '../../api/agency';
import { useAuth } from '../../context/AuthContext';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing } from '../../theme';
import type { CategoryDTO, SurveyQuestion } from '../../types';
import { CategoryItem } from '../../components/CategoryItem';
import { SurveyModal } from '../../components/SurveyModal';

export function OpenCategoriesScreen({ navigation }: any) {
  const { agencyId } = useAuth();
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [openedIds, setOpenedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestion[]>([]);
  const [showSurveyModal, setShowSurveyModal] = useState(false);

  const [catSurveyQuestions, setCatSurveyQuestions] = useState<SurveyQuestion[]>([]);
  const [catShowSurveyModal, setCatShowSurveyModal] = useState(false);
  const [catSurveyCategory, setCatSurveyCategory] = useState<CategoryDTO | null>(null);
  const [catModalLoading, setCatModalLoading] = useState(false);
  const [catAnswersCache, setCatAnswersCache] = useState<
    Record<number, { answers: Record<number, string>; checkbox: Record<number, string[]> }>
  >({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [level, opened] = await Promise.all([
        registerApi.getCategoryLevel().catch(() => 0),
        agencyId ? agencyApi.getOpenedCategories(agencyId).catch(() => []) : [],
      ]);
      const cats = await registerApi.getCategoriesByLevel(level ?? 0);
      setCategories(cats || []);
      setOpenedIds(opened);
    } catch (err) {
      console.log('Error loading open categories data:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = async (catId: number) => {
    if (openedIds.includes(catId)) {
      setOpenedIds(prev => prev.filter(id => id !== catId));
      setCatAnswersCache(prev => {
        const next = { ...prev };
        delete next[catId];
        return next;
      });
      return;
    }
    const category = categories.find(c => c.id === catId);
    if (!category) return;
    setCatModalLoading(true);
    try {
      const questions = await registerApi.getSurveyRuntimeQuestions('CATEGORY', String(catId), 'OPEN_CATEGORY');
      if (questions && questions.length > 0) {
        setCatSurveyCategory(category);
        setCatSurveyQuestions(questions);
        setCatShowSurveyModal(true);
      } else {
        setOpenedIds(prev => [...prev, catId]);
      }
    } catch {
      setOpenedIds(prev => [...prev, catId]);
    } finally {
      setCatModalLoading(false);
    }
  };

  const handleCatSurveySave = (
    answers: Record<number, string>,
    checkbox: Record<number, string[]>,
  ) => {
    if (catSurveyCategory) {
      setCatAnswersCache(prev => ({
        ...prev,
        [catSurveyCategory.id]: { answers, checkbox },
      }));
      setOpenedIds(prev =>
        prev.includes(catSurveyCategory.id) ? prev : [...prev, catSurveyCategory.id]
      );
    }
    setCatShowSurveyModal(false);
    setCatSurveyCategory(null);
    setCatSurveyQuestions([]);
  };

  const handleCatSurveyClose = () => {
    setCatShowSurveyModal(false);
    setCatSurveyCategory(null);
    setCatSurveyQuestions([]);
  };

  const doSave = async (
    surveyAnswers: Record<number, string>,
    surveyCheckbox: Record<number, string[]>,
  ) => {
    if (!agencyId) return;
    setSaving(true);
    try {
      const displayedLevelIds = new Set(categories.map(c => c.id));
      // Chỉ lưu các category ở level đang hiển thị, bỏ qua ID các level khác
      const finalIds = openedIds.filter(id => displayedLevelIds.has(id));
      await agencyApi.saveOpenedCategories(agencyId, finalIds);
      const funcAnswers: { questionId: number; answer: string }[] = [];
      for (const [qId, answer] of Object.entries(surveyAnswers)) {
        funcAnswers.push({ questionId: Number(qId), answer });
      }
      for (const [qId, checkedItems] of Object.entries(surveyCheckbox)) {
        for (const item of checkedItems) {
          funcAnswers.push({ questionId: Number(qId), answer: item });
        }
      }
      const promises: Promise<any>[] = [];
      if (funcAnswers.length > 0) {
        promises.push(registerApi.submitSurveyAnswers(agencyId, 'FUNCTION', 'OPEN_CATEGORY', funcAnswers, 'OPEN_CATEGORY'));
      }
      for (const [catId, cached] of Object.entries(catAnswersCache)) {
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
          promises.push(registerApi.submitSurveyAnswers(agencyId, 'CATEGORY', String(catId), catAnswers, 'OPEN_CATEGORY'));
        }
      }
      await Promise.all(promises);
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Không thể lưu danh mục');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!agencyId) return;
    try {
      const questions = await registerApi.getSurveyRuntimeQuestions('FUNCTION', 'OPEN_CATEGORY');
      if (questions && questions.length > 0) {
        setSurveyQuestions(questions);
        setShowSurveyModal(true);
        return;
      }
    } catch {
      // proceed without survey
    }
    await doSave({}, {});
  };

  const handleSurveySave = (
    answers: Record<number, string>,
    checkbox: Record<number, string[]>,
  ) => {
    setShowSurveyModal(false);
    setSurveyQuestions([]);
    doSave(answers, checkbox);
  };

  const handleSurveyClose = () => {
    setShowSurveyModal(false);
    setSurveyQuestions([]);
    doSave({}, {});
  };

  const renderCategoryItem = ({ item }: { item: CategoryDTO }) => {
    const isOpened = openedIds.includes(item.id);
    return (
      <View style={styles.gridItem}>
        <View style={[styles.itemWrapper, isOpened && styles.itemWrapperOpened]}>
          <CategoryItem
            name={item.name}
            imageUrl={item.imageUrl}
            isActive={isOpened}
            onPress={() => toggleCategory(item.id)}
          />
          {isOpened && (
            <View style={styles.checkmarkBadge}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            </View>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (categories.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="layers-outline" size={48} color={Colors.textTertiary} />
        <Text style={styles.emptyText}>Không có danh mục</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mở thêm danh mục</Text>
        <Text style={styles.subtitle}>
          Chọn danh mục bạn muốn xem sản phẩm ({openedIds.length}/{categories.length})
        </Text>
      </View>

      <FlatList
        data={categories}
        renderItem={renderCategoryItem}
        keyExtractor={item => String(item.id)}
        numColumns={4}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
              <Text style={styles.saveBtnText}>Lưu thay đổi</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <SurveyModal
        visible={showSurveyModal}
        categoryName="Khảo sát mở danh mục"
        questions={surveyQuestions}
        initialAnswers={{}}
        initialCheckboxAnswers={{}}
        onSave={handleSurveySave}
        onClose={handleSurveyClose}
      />

      <SurveyModal
        visible={catShowSurveyModal && !catModalLoading}
        categoryName={catSurveyCategory?.name || ''}
        questions={catSurveyQuestions}
        initialAnswers={catAnswersCache[catSurveyCategory?.id || -1]?.answers || {}}
        initialCheckboxAnswers={catAnswersCache[catSurveyCategory?.id || -1]?.checkbox || {}}
        onSave={handleCatSurveySave}
        onClose={handleCatSurveyClose}
      />

      {catModalLoading && (
        <View style={styles.modalLoading}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={{ marginTop: 12, color: '#6b7280', fontSize: 15 }}>
            Đang tải câu hỏi khảo sát...
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textTertiary,
    fontWeight: FontWeight.semibold,
    marginTop: Spacing.md,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 12 : 16,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    marginTop: 4,
  },
  grid: {
    padding: Spacing.sm,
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
    flex: 1,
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
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.success,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  modalLoading: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
});
