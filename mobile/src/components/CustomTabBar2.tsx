import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, LayoutChangeEvent, Dimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { Route } from '@react-navigation/native';
import { Colors } from '../theme';
import { useCart } from '../context/CartContext';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  interpolate,
  withSpring,
  withSequence,
  withTiming,
  cancelAnimation,
  useReducedMotion,
  runOnJS,
} from 'react-native-reanimated';

const TAB_ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  Home: { active: 'home', inactive: 'home-outline' },
  Categories: { active: 'grid', inactive: 'grid-outline' },
  Cart: { active: 'cart', inactive: 'cart-outline' },
  Debt: { active: 'wallet', inactive: 'wallet-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

const FLOATING_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Home: 'home', Categories: 'grid', Cart: 'cart', Debt: 'wallet', Profile: 'person',
};

const BAR_HEIGHT = 62;
const BTN_SIZE = 50;
const BTN_RADIUS = BTN_SIZE / 2;
const CUT_RADIUS = 28;
const CUT_DEPTH = 32;
const CURVE_WIDTH = CUT_RADIUS * 1.7;
const CURVE_DEPTH = CUT_DEPTH;

const AnimatedPath = Animated.createAnimatedComponent(Path);

const buildPath = (cx: number, W: number, depth: number) => {
  'worklet';
  const parts = [
    `M 0,0 L ${cx - CURVE_WIDTH},0`,
    `C ${cx - CURVE_WIDTH + 20},0 ${cx - 22},${depth} ${cx},${depth}`,
    `C ${cx + 22},${depth} ${cx + CURVE_WIDTH - 20},0 ${cx + CURVE_WIDTH},0`,
    `L ${W},0 L ${W},${BAR_HEIGHT} L 0,${BAR_HEIGHT} Z`,
  ];
  return parts.join(' ');
};

interface TabItemProps {
  route: Route<string>;
  index: number;
  isFocused: boolean;
  label: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  badgeCount?: number;
  onTabLayout: (index: number, e: LayoutChangeEvent) => void;
  onTabPress: () => void;
}

const TabItem = React.memo(function TabItem({
  index, isFocused, label, iconName, badgeCount, onTabLayout, onTabPress,
}: TabItemProps) {
  const splashScale = useSharedValue(0);
  const splashOpacity = useSharedValue(0);

  const splashStyle = useAnimatedStyle(() => ({
    transform: [{ scale: splashScale.value }],
    opacity: splashOpacity.value,
  }));

  const animateSplash = useCallback(() => {
    cancelAnimation(splashScale);
    cancelAnimation(splashOpacity);
    splashScale.value = 0.2;
    splashOpacity.value = 0.25;
    splashScale.value = withTiming(1.8, { duration: 220 });
    splashOpacity.value = withTiming(0, { duration: 220 });
  }, []);

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={() => { animateSplash(); onTabPress(); }}
      onLayout={(e) => onTabLayout(index, e)}
      style={styles.tab}
    >
      <Animated.View style={[styles.splash, splashStyle]} />
      <View style={styles.iconContainer}>
        <Ionicons
          name={iconName || 'help-circle-outline'}
          size={22}
          color={isFocused ? '#ffffff' : 'rgba(255,255,255,0.55)'}
          style={isFocused && { opacity: 0 }}
        />
        {!isFocused && typeof badgeCount === 'number' && badgeCount > 0 ? (
          <View style={styles.tabBadge}>
            <Text style={styles.tabBadgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[
          styles.tabLabel,
          { color: isFocused ? '#ffffff' : 'rgba(255,255,255,0.55)' },
          isFocused && { opacity: 0 },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
});

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function CustomTabBar2({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();
  const { totalItems, totalAllItemsCount } = useCart();
  const effectiveCartCount = totalAllItemsCount > 0 ? totalAllItemsCount : totalItems;

  const numTabs = Math.max(1, state.routes.length);
  const initialTabWidth = SCREEN_WIDTH / numTabs;
  const initialCenter = (state.index + 0.5) * initialTabWidth;

  const progress = useSharedValue(0);
  const startX = useSharedValue(initialCenter - BTN_RADIUS);
  const endX = useSharedValue(initialCenter - BTN_RADIUS);
  const bounceScale = useSharedValue(1);
  const squashScaleX = useSharedValue(1);
  const squashScaleY = useSharedValue(1);
  const squashTranslateY = useSharedValue(0);
  const iconOpacity = useSharedValue(1);
  const notchCenterX = useSharedValue(initialCenter);
  const containerWidthSV = useSharedValue(SCREEN_WIDTH);

  // Pre-fill tab centers using estimated layout so targetX is NEVER undefined
  const tabCenters = useRef<number[]>(
    Array.from({ length: numTabs }, (_, i) => (i + 0.5) * initialTabWidth)
  );

  const currentRoute = state.routes[state.index];
  const [floatIcon, setFloatIcon] = useState<keyof typeof Ionicons.glyphMap>(
    () => (currentRoute?.name && FLOATING_ICONS[currentRoute.name]) || 'home'
  );

  const prevIndexRef = useRef<number>(state.index);

  const ARC_HEIGHT = 45;

  const floatingBtnStyle = useAnimatedStyle(() => {
    const x = interpolate(progress.value, [0, 1], [startX.value, endX.value]);
    const y = -Math.sin(progress.value * Math.PI) * ARC_HEIGHT;
    return {
      transform: [
        { translateX: x },
        { translateY: y + squashTranslateY.value },
        { scale: bounceScale.value },
        { scaleX: squashScaleX.value },
        { scaleY: squashScaleY.value },
      ],
    };
  });

  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
  }));

  const animatedProps = useAnimatedProps(() => {
    const depth = interpolate(
      progress.value,
      [0, 0.001, 0.9, 1],
      [CURVE_DEPTH, 0, 0, CURVE_DEPTH],
    );
    return {
      d: buildPath(notchCenterX.value, containerWidthSV.value, depth),
    };
  });

  const animateTo = useCallback((index: number) => {
    const fallbackX = (index + 0.5) * (containerWidthSV.value / Math.max(1, state.routes.length));
    const targetX = tabCenters.current[index] ?? fallbackX;

    if (isReducedMotion) {
      notchCenterX.value = targetX;
      startX.value = targetX - BTN_RADIUS;
      endX.value = targetX - BTN_RADIUS;
      progress.value = 0;
      bounceScale.value = 1;
      squashScaleX.value = 1;
      squashScaleY.value = 1;
      squashTranslateY.value = 0;
      iconOpacity.value = 1;
      const targetRoute = state.routes[index];
      if (targetRoute) {
        setFloatIcon(FLOATING_ICONS[targetRoute.name] || 'home');
      }
      return;
    }

    const route = state.routes[index];
    const nextIcon = FLOATING_ICONS[route?.name] || 'help';

    cancelAnimation(notchCenterX);
    cancelAnimation(progress);
    cancelAnimation(bounceScale);
    cancelAnimation(squashScaleX);
    cancelAnimation(squashScaleY);
    cancelAnimation(squashTranslateY);
    cancelAnimation(iconOpacity);

    startX.value = endX.value;
    endX.value = targetX - BTN_RADIUS;
    progress.value = 0;
    bounceScale.value = 1;
    squashScaleX.value = 1;
    squashScaleY.value = 1;
    squashTranslateY.value = 0;

    notchCenterX.value = withSpring(targetX, { damping: 14, stiffness: 200, mass: 0.8 });
    progress.value = withTiming(1, { duration: 300 }, () => {
      'worklet';
      bounceScale.value = withSpring(1.25, { damping: 10, stiffness: 300 }, () => {
        bounceScale.value = withSpring(1, { damping: 10, stiffness: 300 }, () => {
          squashScaleX.value = withTiming(1.25, { duration: 70 }, () => {
            squashScaleX.value = withSpring(1, { damping: 12, stiffness: 400 });
          });
          squashScaleY.value = withTiming(0.70, { duration: 70 }, () => {
            squashScaleY.value = withSpring(1, { damping: 12, stiffness: 400 });
          });
          squashTranslateY.value = withTiming(12, { duration: 70 }, () => {
            squashTranslateY.value = withSpring(0, { damping: 12, stiffness: 400 });
          });
        });
      });
    });

    iconOpacity.value = withSequence(
      withTiming(0, { duration: 50 }, () => {
        runOnJS(setFloatIcon)(nextIcon);
      }),
      withTiming(1, { duration: 80 }),
    );
  }, [isReducedMotion, state.routes]);

  useEffect(() => {
    if (prevIndexRef.current !== state.index) {
      prevIndexRef.current = state.index;
      animateTo(state.index);
    } else {
      const fallbackX = (state.index + 0.5) * (containerWidthSV.value / Math.max(1, state.routes.length));
      const targetX = tabCenters.current[state.index] ?? fallbackX;
      notchCenterX.value = targetX;
      startX.value = targetX - BTN_RADIUS;
      endX.value = targetX - BTN_RADIUS;
      const activeRoute = state.routes[state.index];
      if (activeRoute) {
        setFloatIcon(FLOATING_ICONS[activeRoute.name] || 'home');
      }
    }
  }, [state.index, state.routes, animateTo]);

  const handleTabPress = useCallback(
    (route: (typeof state.routes)[0], isFocused: boolean) => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    },
    [navigation],
  );

  const onContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    containerWidthSV.value = w;
    const tabW = w / Math.max(1, state.routes.length);
    for (let i = 0; i < state.routes.length; i++) {
      if (tabCenters.current[i] === undefined) {
        tabCenters.current[i] = (i + 0.5) * tabW;
      }
    }

    const currentCenter = tabCenters.current[state.index] ?? ((state.index + 0.5) * tabW);
    const activeRoute = state.routes[state.index];
    if (activeRoute) {
      setFloatIcon(FLOATING_ICONS[activeRoute.name] || 'home');
    }

    notchCenterX.value = currentCenter;
    startX.value = currentCenter - BTN_RADIUS;
    endX.value = currentCenter - BTN_RADIUS;
    progress.value = 0;
  }, [state.index, state.routes]);

  const onTabLayout = useCallback((index: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    const cx = x + width / 2;
    tabCenters.current[index] = cx;

    if (index === state.index) {
      notchCenterX.value = cx;
      startX.value = cx - BTN_RADIUS;
      endX.value = cx - BTN_RADIUS;
      progress.value = 0;
      const activeRoute = state.routes[index];
      if (activeRoute) {
        setFloatIcon(FLOATING_ICONS[activeRoute.name] || 'home');
      }
    }
  }, [state.index, state.routes]);

  const tabItemsData = useMemo(
    () => state.routes.map((route, index) => {
      const { options } = descriptors[route.key];
      const label = (options.tabBarLabel ?? options.title ?? route.name) as string;
      const icons = TAB_ICONS[route.name];
      const isFocused = state.index === index;
      return {
        key: route.key,
        route,
        index,
        isFocused,
        label,
        iconName: isFocused ? icons?.active : icons?.inactive,
      };
    }),
    [state.routes, state.index, descriptors],
  );

  return (
    <View style={[styles.container, { paddingBottom: 0 }]} onLayout={onContainerLayout}>
      <View style={styles.bar}>
        <Animated.View style={[styles.floatingBtn, floatingBtnStyle]} pointerEvents="none">
          <Animated.View style={iconStyle}>
            <View style={styles.floatingIconWrapper}>
              <Ionicons name={floatIcon} size={24} color="#ffffff" />
              {Boolean(floatIcon === 'cart' && effectiveCartCount > 0) ? (
                <View style={styles.floatingBadge}>
                  <Text style={styles.floatingBadgeText}>{effectiveCartCount > 99 ? '99+' : effectiveCartCount}</Text>
                </View>
              ) : null}
            </View>
          </Animated.View>
        </Animated.View>

        <Svg width="100%" height={BAR_HEIGHT} style={styles.svgOverlay}>
          <AnimatedPath animatedProps={animatedProps} fill={Colors.primary} />
        </Svg>

        <View style={styles.tabsRow}>
          {tabItemsData.map(({ key, route, index, isFocused, label, iconName }) => (
            <TabItem
              key={key}
              route={route}
              index={index}
              isFocused={isFocused}
              label={label}
              iconName={iconName}
              badgeCount={route.name === 'Cart' ? effectiveCartCount : undefined}
              onTabLayout={onTabLayout}
              onTabPress={() => handleTabPress(route, isFocused)}
            />
          ))}
        </View>
      </View>

      <View
        style={{
          width: '100%',
          height: insets.bottom,
          backgroundColor: Colors.primary,
        }}
      />
    </View>
  );
}

export { CustomTabBar2 };

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
  },
  floatingBtn: {
    position: 'absolute',
    top: -BTN_RADIUS + 4,
    width: BTN_SIZE,
    height: BTN_SIZE,
    borderRadius: BTN_RADIUS,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 12,
  },
  bar: {
    width: '100%',
    height: BAR_HEIGHT,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  tabsRow: {
    flexDirection: 'row',
    flex: 1,
    paddingTop: CUT_DEPTH - 15,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    overflow: 'hidden',
  },
  splash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: '#EF4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  tabBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  floatingIconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: '#EF4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  floatingBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
});
