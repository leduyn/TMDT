import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { Route } from '@react-navigation/native';
import { Colors } from '../theme';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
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

const buildPath = (cx: number, W: number) => {
  'worklet';
  const parts = [
    `M 0,0 L ${cx - CURVE_WIDTH},0`,
    `C ${cx - CURVE_WIDTH + 20},0 ${cx - 22},${CURVE_DEPTH} ${cx},${CURVE_DEPTH}`,
    `C ${cx + 22},${CURVE_DEPTH} ${cx + CURVE_WIDTH - 20},0 ${cx + CURVE_WIDTH},0`,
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
  onTabLayout: (index: number, e: LayoutChangeEvent) => void;
  onTabPress: () => void;
}

const TabItem = React.memo(function TabItem({
  index, isFocused, label, iconName, onTabLayout, onTabPress,
}: TabItemProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onTabPress}
      onLayout={(e) => onTabLayout(index, e)}
      style={styles.tab}
    >
      <Ionicons
        name={iconName || 'help-circle-outline'}
        size={22}
        color={isFocused ? '#ffffff' : 'rgba(255,255,255,0.55)'}
        style={isFocused && { opacity: 0 }}
      />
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

function CustomTabBar2({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();

  const translateX = useSharedValue(0);
  const floatScale = useSharedValue(1);
  const floatTranslateY = useSharedValue(0);
  const iconOpacity = useSharedValue(1);
  const notchCenterX = useSharedValue(0);
  const containerWidthSV = useSharedValue(375);

  const tabCenters = useRef<number[]>([]);

  const [floatIcon, setFloatIcon] = useState<keyof typeof Ionicons.glyphMap>('home');

  const floatingBtnStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: floatTranslateY.value },
      { scale: floatScale.value },
    ],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
  }));

  const animatedProps = useAnimatedProps(() => ({
    d: buildPath(notchCenterX.value, containerWidthSV.value),
  }));

  const animateTo = useCallback((index: number) => {
    const targetX = tabCenters.current[index];
    if (targetX === undefined) return;

    if (isReducedMotion) {
      notchCenterX.value = targetX;
      translateX.value = targetX - BTN_RADIUS;
      iconOpacity.value = 1;
      floatScale.value = 1;
      floatTranslateY.value = 0;
      return;
    }

    const route = state.routes[index];
    const nextIcon = FLOATING_ICONS[route?.name] || 'help';

    cancelAnimation(notchCenterX);
    cancelAnimation(translateX);
    cancelAnimation(floatScale);
    cancelAnimation(floatTranslateY);
    cancelAnimation(iconOpacity);

    notchCenterX.value = withSpring(targetX, { damping: 18, stiffness: 150, mass: 0.8 });
    translateX.value = withSpring(targetX - BTN_RADIUS, { damping: 18, stiffness: 150, mass: 0.8 });

    iconOpacity.value = withSequence(
      withTiming(0, { duration: 80 }, () => {
        runOnJS(setFloatIcon)(nextIcon);
      }),
      withTiming(1, { duration: 120 }),
    );

    floatScale.value = withSequence(
      withDelay(80, withSpring(1.2, { damping: 8, stiffness: 200 })),
      withSpring(1, { damping: 12, stiffness: 180 }),
    );

    floatTranslateY.value = withSequence(
      withDelay(80, withSpring(-14, { damping: 8, stiffness: 200 })),
      withSpring(0, { damping: 12, stiffness: 180 }),
    );
  }, [isReducedMotion, state.routes]);

  useEffect(() => {
    if (!tabCenters.current[state.index]) return;
    animateTo(state.index);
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
    const center = w / state.routes.length / 2;
    tabCenters.current[0] = center;

    const firstRoute = state.routes[0];
    if (firstRoute) setFloatIcon(FLOATING_ICONS[firstRoute.name] || 'help');

    notchCenterX.value = center;
    translateX.value = center - BTN_RADIUS;
  }, []);

  const onTabLayout = useCallback((index: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    tabCenters.current[index] = x + width / 2;
    if (index === 0 && tabCenters.current[0]) {
      const cx = tabCenters.current[0];
      notchCenterX.value = cx;
      translateX.value = cx - BTN_RADIUS;
    }
  }, []);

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
      <Animated.View style={[styles.floatingBtn, floatingBtnStyle]}>
        <Animated.View style={iconStyle}>
          <Ionicons name={floatIcon} size={24} color="#ffffff" />
        </Animated.View>
      </Animated.View>

      <View style={styles.bar}>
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
    left: 0,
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
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
