import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '../context/NotificationContext';
import { navigateFromNotification } from '../navigation/notificationNavigation';
import { BorderRadius, Colors, FontSize, FontWeight, Shadow, Spacing } from '../theme';

interface NotificationToastProps {
  navigationRef: any;
}

export function NotificationToast({ navigationRef }: NotificationToastProps) {
  const insets = useSafeAreaInsets();
  const { latestToast, dismissToast, markAsRead } = useNotifications();
  const translateY = useRef(new Animated.Value(-140)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (latestToast) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, tension: 65, friction: 9, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();

      const timer = setTimeout(() => {
        dismissToast();
      }, 4500);
      return () => clearTimeout(timer);
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: -140, duration: 180, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [latestToast, dismissToast, translateY, opacity]);

  if (!latestToast) return null;

  const accentColor =
    latestToast.category === 'DEBT'
      ? Colors.error
      : latestToast.category === 'PROMOTION'
        ? Colors.accent
        : latestToast.category === 'ORDER'
          ? Colors.info
          : Colors.primary;

  const iconName: any =
    latestToast.category === 'DEBT'
      ? 'alert-circle'
      : latestToast.category === 'PROMOTION'
        ? 'gift'
        : latestToast.category === 'ORDER'
          ? 'cube'
          : 'notifications';

  const handlePress = () => {
    const target = latestToast;
    dismissToast();
    if (!target.read) {
      markAsRead(target.id);
    }
    if (navigationRef?.isReady?.()) {
      navigateFromNotification(
        (screen, params) => navigationRef.navigate(screen, params),
        target,
      );
    }
  };

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          top: (insets.top || (Platform.OS === 'ios' ? 44 : 14)) + 8,
          opacity,
          transform: [{ translateY }],
        },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: accentColor }]}
        activeOpacity={0.9}
        onPress={handlePress}
      >
        <View style={[styles.iconBox, { backgroundColor: `${accentColor}18` }]}>
          <Ionicons name={iconName} size={20} color={accentColor} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {latestToast.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {latestToast.body}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={dismissToast}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={18} color={Colors.textTertiary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 9999,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderLeftWidth: 4,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadow.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  closeBtn: {
    padding: 4,
  },
});
