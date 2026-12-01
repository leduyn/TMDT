import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ApiConnectionTestResult,
  normalizeApiBase,
  validateApiBase,
} from '../api/client';
import { SavedApiServer, useApiConfig } from '../context/ApiConfigContext';
import { BorderRadius, Colors, FontSize, FontWeight, Shadow, Spacing } from '../theme';

interface ServerConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onApplied?: (newUrl: string) => void;
}

const sameUrl = (a: string, b: string) =>
  normalizeApiBase(a).toLowerCase() === normalizeApiBase(b).toLowerCase();

export function ServerConfigModal({ visible, onClose, onApplied }: ServerConfigModalProps) {
  const {
    apiBase,
    presets,
    savedServers,
    applyApiBase,
    removeSavedServer,
    resetToDefault,
    testConnection,
  } = useApiConfig();

  const [urlInput, setUrlInput] = useState(apiBase);
  const [labelInput, setLabelInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<ApiConnectionTestResult | null>(null);

  useEffect(() => {
    if (visible) {
      setUrlInput(apiBase);
      const matchedSaved = savedServers.find((s) => sameUrl(s.url, apiBase));
      setLabelInput(matchedSaved ? matchedSaved.label : '');
      setValidationError(null);
      setTestResult(null);
      setTesting(false);
      setSaving(false);
    }
  }, [visible, apiBase, savedServers]);

  const handleSelectServer = (server: SavedApiServer) => {
    setUrlInput(server.url);
    setLabelInput(server.isPreset ? '' : server.label);
    setValidationError(null);
    setTestResult(null);
  };

  const handleTest = async () => {
    const check = validateApiBase(urlInput);
    if (!check.valid || !check.normalized) {
      setValidationError(check.error || 'Địa chỉ URL không hợp lệ');
      setTestResult(null);
      return;
    }

    setValidationError(null);
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection(check.normalized);
      setTestResult(result);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    const check = validateApiBase(urlInput);
    if (!check.valid || !check.normalized) {
      setValidationError(check.error || 'Địa chỉ URL không hợp lệ');
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      const applied = await applyApiBase(check.normalized, labelInput);
      onApplied?.(applied);
      onClose();
    } catch (err: any) {
      setValidationError(err?.message || 'Không thể lưu cấu hình máy chủ');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setSaving(true);
    try {
      const def = await resetToDefault();
      setUrlInput(def);
      setLabelInput('');
      setValidationError(null);
      setTestResult(null);
      onApplied?.(def);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSaved = (server: SavedApiServer) => {
    Alert.alert(
      'Xóa máy chủ đã lưu?',
      `Bạn có muốn xóa "${server.label}" (${server.url}) khỏi danh sách đã lưu?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            removeSavedServer(server.id);
          },
        },
      ],
    );
  };

  const renderServerItem = (server: SavedApiServer) => {
    const isSelected = sameUrl(urlInput, server.url);
    const isCurrentActive = sameUrl(apiBase, server.url);

    return (
      <TouchableOpacity
        key={server.id}
        style={[styles.serverItem, isSelected && styles.serverItemSelected]}
        onPress={() => handleSelectServer(server)}
        activeOpacity={0.75}
      >
        <View style={styles.serverItemLeft}>
          <Ionicons
            name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
            size={20}
            color={isSelected ? Colors.primary : Colors.textTertiary}
            style={styles.serverRadioIcon}
          />
          <View style={styles.serverTextWrap}>
            <View style={styles.serverLabelRow}>
              <Text style={[styles.serverLabel, isSelected && styles.serverLabelSelected]} numberOfLines={1}>
                {server.label}
              </Text>
              {isCurrentActive && (
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>Đang dùng</Text>
                </View>
              )}
            </View>
            <Text style={styles.serverUrl} numberOfLines={1}>
              {server.url}
            </Text>
          </View>
        </View>

        {!server.isPreset && (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleRemoveSaved(server)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Drag indicator */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBox}>
                <Ionicons name="server-outline" size={20} color={Colors.primary} />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.headerTitle}>Cấu hình Backend API</Text>
                <Text style={styles.headerSubtitle}>
                  Chọn máy chủ có sẵn hoặc nhập địa chỉ mới
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* URL Input */}
            <Text style={styles.sectionLabel}>ĐỊA CHỈ BACKEND API *</Text>
            <View style={[styles.inputWrapper, validationError ? styles.inputError : null]}>
              <Ionicons
                name="globe-outline"
                size={18}
                color={validationError ? Colors.error : Colors.textTertiary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={urlInput}
                onChangeText={(text) => {
                  setUrlInput(text);
                  if (validationError) setValidationError(null);
                  if (testResult) setTestResult(null);
                }}
                placeholder="https://... hoặc http://192.168.1.105:8080"
                placeholderTextColor={Colors.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                editable={!testing && !saving}
              />
              {urlInput.length > 0 && !testing && !saving && (
                <TouchableOpacity
                  onPress={() => {
                    setUrlInput('');
                    setValidationError(null);
                    setTestResult(null);
                  }}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>

            {validationError && (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle" size={15} color={Colors.error} />
                <Text style={styles.errorText}>{validationError}</Text>
              </View>
            )}

            {/* Optional label input */}
            <Text style={[styles.sectionLabel, { marginTop: Spacing.md }]}>
              TÊN GỢI NHỚ (TÙY CHỌN)
            </Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="pricetag-outline" size={18} color={Colors.textTertiary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={labelInput}
                onChangeText={setLabelInput}
                placeholder="VD: Tunnel máy văn phòng, Staging..."
                placeholderTextColor={Colors.textTertiary}
                editable={!testing && !saving}
              />
            </View>

            {/* Test connection button */}
            <TouchableOpacity
              style={[styles.testBtn, (testing || saving) && styles.disabledBtn]}
              onPress={handleTest}
              disabled={testing || saving}
              activeOpacity={0.8}
            >
              {testing ? (
                <>
                  <ActivityIndicator size="small" color={Colors.info} />
                  <Text style={styles.testBtnText}>Đang kiểm tra kết nối...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="pulse-outline" size={18} color={Colors.info} />
                  <Text style={styles.testBtnText}>Kiểm tra kết nối</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Ping Result Banner */}
            {testResult && (
              <View
                style={[
                  styles.testResultBox,
                  testResult.ok ? styles.testResultSuccess : styles.testResultError,
                ]}
              >
                <Ionicons
                  name={testResult.ok ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={testResult.ok ? Colors.success : Colors.error}
                />
                <Text
                  style={[
                    styles.testResultText,
                    { color: testResult.ok ? Colors.success : Colors.error },
                  ]}
                >
                  {testResult.message}
                </Text>
              </View>
            )}

            {/* Saved Servers List */}
            {savedServers.length > 0 && (
              <View style={styles.listSection}>
                <Text style={styles.sectionLabel}>
                  ĐÃ LƯU GẦN ĐÂY ({savedServers.length})
                </Text>
                <View style={styles.listGap}>
                  {savedServers.map(renderServerItem)}
                </View>
              </View>
            )}

            {/* Preset Servers List */}
            <View style={styles.listSection}>
              <Text style={styles.sectionLabel}>MÁY CHỦ GỢI Ý (PRESETS)</Text>
              <View style={styles.listGap}>
                {presets.map(renderServerItem)}
              </View>
            </View>
          </ScrollView>

          {/* Footer actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.resetBtn, (testing || saving) && styles.disabledBtn]}
              onPress={handleResetDefault}
              disabled={testing || saving}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh-outline" size={18} color={Colors.textSecondary} />
              <Text style={styles.resetBtnText}>Mặc định</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, (testing || saving) && styles.disabledBtn]}
              onPress={handleSave}
              disabled={testing || saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color={Colors.white} />
                  <Text style={styles.saveBtnText}>Lưu & Áp dụng</Text>
                </>
              )}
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
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.overlay,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    maxHeight: '88%',
    ...Shadow.lg,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  headerIconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.sm,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  sectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    letterSpacing: 0.6,
    marginBottom: Spacing.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorLight,
  },
  inputIcon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 13 : 10,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  clearBtn: {
    padding: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  errorText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.error,
    fontWeight: FontWeight.medium,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingVertical: 11,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: Colors.info,
  },
  testBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.info,
  },
  testResultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  testResultSuccess: {
    backgroundColor: Colors.successLight,
    borderColor: Colors.success,
  },
  testResultError: {
    backgroundColor: Colors.errorLight,
    borderColor: Colors.error,
  },
  testResultText: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    lineHeight: 18,
  },
  listSection: {
    marginTop: Spacing.xl,
  },
  listGap: {
    gap: Spacing.sm,
  },
  serverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  serverItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  serverItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm,
  },
  serverRadioIcon: {
    marginRight: 2,
  },
  serverTextWrap: {
    flex: 1,
  },
  serverLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serverLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  serverLabelSelected: {
    color: Colors.primary,
  },
  activeBadge: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.success,
  },
  serverUrl: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 6,
    marginLeft: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 28 : Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    backgroundColor: Colors.white,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  resetBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
    ...Shadow.sm,
  },
  saveBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  disabledBtn: {
    opacity: 0.6,
  },
});
