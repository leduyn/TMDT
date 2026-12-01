import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
  Animated, StatusBar, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useApiConfig } from '../../context/ApiConfigContext';
import { formatDisplayHost } from '../../api/client';
import { ServerConfigModal } from '../../components/ServerConfigModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';

const { width } = Dimensions.get('window');

export function LoginScreen({ navigation }: any) {
  const { login, agencyLogin } = useAuth();
  const { apiBase } = useApiConfig();
  const [loginMode, setLoginMode] = useState<'username' | 'phone'>('username');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (loginMode === 'username') {
      if (!username.trim() || !password.trim()) {
        Alert.alert('Lỗi', 'Vui lòng nhập tên đăng nhập và mật khẩu');
        return;
      }
      setLoading(true);
      try {
        await login({ username: username.trim(), password: password.trim() });
      } catch (err: any) {
        Alert.alert('Đăng nhập thất bại', err.message || 'Sai tên đăng nhập hoặc mật khẩu');
      } finally {
        setLoading(false);
      }
    } else {
      if (!phone.trim() || !password.trim()) {
        Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại và mật khẩu');
        return;
      }
      setLoading(true);
      try {
        await agencyLogin({ phone: phone.trim(), password: password.trim() });
      } catch (err: any) {
        Alert.alert('Đăng nhập thất bại', err.message || 'Sai số điện thoại hoặc mật khẩu');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientMid, Colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBg}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.logoContainer}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.1)']}
              style={styles.logoBg}
            >
              <Ionicons name="storefront" size={36} color={Colors.white} />
            </LinearGradient>
          </View>
          <Text style={styles.brand}>TMDT</Text>
          <Text style={styles.subtitle}>Hệ thống quản lý bán hàng thông minh</Text>
        </Animated.View>

        <Animated.View style={[styles.formCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.formTitle}>Đăng nhập</Text>
          <Text style={styles.formSubtitle}>Chào mừng bạn quay trở lại</Text>

          {/* Login mode toggle */}
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeTab, loginMode === 'username' && styles.modeTabActive]}
              onPress={() => setLoginMode('username')}
            >
              <Ionicons name="person-outline" size={16} color={loginMode === 'username' ? Colors.white : Colors.textSecondary} />
              <Text style={[styles.modeTabText, loginMode === 'username' && styles.modeTabTextActive]}>
                Tên đăng nhập
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeTab, loginMode === 'phone' && styles.modeTabActive]}
              onPress={() => setLoginMode('phone')}
            >
              <Ionicons name="phone-portrait-outline" size={16} color={loginMode === 'phone' ? Colors.white : Colors.textSecondary} />
              <Text style={[styles.modeTabText, loginMode === 'phone' && styles.modeTabTextActive]}>
                Số điện thoại
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            {loginMode === 'username' ? (
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color={Colors.textTertiary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Tên đăng nhập"
                  placeholderTextColor={Colors.textTertiary}
                  autoCapitalize="none"
                  editable={!loading}
                />
              </View>
            ) : (
              <View style={styles.inputWrapper}>
                <Ionicons name="phone-portrait-outline" size={20} color={Colors.textTertiary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Số điện thoại"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="phone-pad"
                  editable={!loading}
                />
              </View>
            )}

            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.textTertiary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Mật khẩu"
                placeholderTextColor={Colors.textTertiary}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Quên mật khẩu?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.disabledBtn]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[Colors.gradientStart, Colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginBtnGradient}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <Text style={styles.loginBtnText}>Đăng nhập</Text>
                  <Ionicons name="arrow-forward" size={20} color={Colors.white} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerLabel}>Chưa có tài khoản? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.registerLink}>Đăng ký ngay</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <TouchableOpacity
            style={styles.serverPill}
            onPress={() => setServerModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="server-outline" size={16} color={Colors.accent} />
            <Text style={styles.serverPillText} numberOfLines={1}>
              API: {formatDisplayHost(apiBase)}
            </Text>
            <View style={styles.serverPillAction}>
              <Text style={styles.serverPillActionText}>Đổi</Text>
              <Ionicons name="settings-outline" size={13} color={Colors.white} />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>

      <ServerConfigModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  gradientBg: { ...StyleSheet.absoluteFill },
  circle: { position: 'absolute', borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.06)' },
  circle1: { width: 300, height: 300, top: -80, right: -60 },
  circle2: { width: 200, height: 200, bottom: 100, left: -80 },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.xxl },
  header: { alignItems: 'center', marginBottom: Spacing.xxxl },
  logoContainer: { marginBottom: Spacing.lg },
  logoBg: {
    width: 72, height: 72, borderRadius: BorderRadius.xl,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  brand: {
    fontSize: FontSize.hero, fontWeight: FontWeight.extrabold,
    color: Colors.white, letterSpacing: 3,
  },
  subtitle: {
    fontSize: FontSize.md, color: 'rgba(255,255,255,0.75)',
    marginTop: Spacing.sm, fontWeight: FontWeight.medium,
  },
  formCard: {
    backgroundColor: Colors.glass, borderRadius: BorderRadius.xxl,
    padding: Spacing.xxl, ...Shadow.xl,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  formTitle: {
    fontSize: FontSize.xxl, fontWeight: FontWeight.bold,
    color: Colors.textPrimary, marginBottom: Spacing.xs,
  },
  formSubtitle: {
    fontSize: FontSize.md, color: Colors.textSecondary,
    marginBottom: Spacing.xxl,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: 3,
    marginBottom: Spacing.lg,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: BorderRadius.md - 2,
    gap: 6,
  },
  modeTabActive: {
    backgroundColor: Colors.primary,
  },
  modeTabText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  modeTabTextActive: {
    color: Colors.white,
  },
  inputGroup: { gap: Spacing.lg },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.background, borderRadius: BorderRadius.md,
    borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
  },
  inputIcon: { marginRight: Spacing.md },
  input: {
    flex: 1, paddingVertical: Platform.OS === 'ios' ? 16 : 14,
    fontSize: FontSize.lg, color: Colors.textPrimary,
  },
  eyeBtn: { padding: Spacing.sm },
  forgotBtn: { alignSelf: 'flex-end', marginTop: Spacing.md, marginBottom: Spacing.xl },
  forgotText: { fontSize: FontSize.md, color: Colors.primary, fontWeight: FontWeight.semibold },
  loginBtn: { borderRadius: BorderRadius.md, overflow: 'hidden', ...Shadow.md },
  disabledBtn: { opacity: 0.6 },
  loginBtnGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, gap: Spacing.sm,
  },
  loginBtnText: {
    color: Colors.white, fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  registerRow: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', marginTop: Spacing.xxl,
  },
  registerLabel: { fontSize: FontSize.md, color: Colors.textSecondary },
  registerLink: { fontSize: FontSize.md, color: Colors.primary, fontWeight: FontWeight.bold },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    paddingVertical: 10,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    gap: Spacing.sm,
  },
  serverPillText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.white,
    fontWeight: FontWeight.medium,
  },
  serverPillAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  serverPillActionText: {
    fontSize: FontSize.xs,
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
});
