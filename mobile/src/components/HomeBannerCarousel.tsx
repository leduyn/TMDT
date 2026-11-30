import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { bannerApi, getRuntimeSlides, type BannerRuntimeDTO } from '../api/banner';
import { BannerMediaView } from './BannerMediaView';
import { handleBannerAction } from './bannerNavigation';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../theme';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - Spacing.lg * 2;

interface HomeBannerCarouselProps {
  banners: BannerRuntimeDTO[];
  navigation: any;
}

export function HomeBannerCarousel({ banners, navigation }: HomeBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const trackedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (banners.length === 0) return;
    const current = banners[activeIndex];
    if (current && !trackedRef.current.has(current.id)) {
      trackedRef.current.add(current.id);
      bannerApi.track(current.id, 'IMPRESSION');
    }
  }, [activeIndex, banners]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex(prev => {
        const next = (prev + 1) % banners.length;
        scrollRef.current?.scrollTo({ x: next * CARD_WIDTH, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / CARD_WIDTH);
          if (idx >= 0 && idx < banners.length) setActiveIndex(idx);
        }}
      >
        {banners.map((banner, i) => {
          const slide = getRuntimeSlides(banner)[0];
          const title = slide?.title || banner.title;
          const subtitle = slide?.subtitle || banner.subtitle;
          const description = slide?.description || banner.description;
          const ctaLabel = slide?.ctaLabel || banner.ctaLabel;

          return (
            <TouchableOpacity
              key={banner.id}
              style={styles.slide}
              activeOpacity={0.92}
              onPress={() =>
                handleBannerAction(
                  banner,
                  (screen, params) => navigation.navigate(screen, params),
                  slide,
                )
              }
            >
              <BannerMediaView
                slide={slide}
                fallbackImage={banner.mobileImageUrl || banner.imageUrl}
                isPlaying={i === activeIndex}
                style={styles.bgImage}
              />
              <LinearGradient
                colors={['rgba(15,23,42,0.1)', 'rgba(15,23,42,0.78)']}
                style={styles.overlay}
              >
                {!!subtitle && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{subtitle}</Text>
                  </View>
                )}
                <Text style={styles.title} numberOfLines={2}>
                  {title}
                </Text>
                {!!description && (
                  <Text style={styles.desc} numberOfLines={2}>
                    {description}
                  </Text>
                )}
                {!!ctaLabel && (
                  <View style={styles.ctaPill}>
                    <Text style={styles.ctaText}>{ctaLabel}</Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {banners.length > 1 && (
        <View style={styles.dotsRow}>
          {banners.map((b, i) => (
            <View
              key={b.id}
              style={[styles.dot, i === activeIndex && styles.dotActive]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.xl,
  },
  slide: {
    width: CARD_WIDTH,
    height: 184,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    position: 'relative',
    ...Shadow.md,
  },
  bgImage: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    padding: Spacing.lg,
    justifyContent: 'flex-end',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.xs,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    lineHeight: 24,
  },
  desc: {
    fontSize: FontSize.sm,
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 4,
  },
  ctaPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  ctaText: {
    color: Colors.primary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
});

