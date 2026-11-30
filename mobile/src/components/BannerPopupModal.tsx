import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getRuntimeSlides,
  type BannerRuntimeDTO,
  type BannerSlideDTO,
} from '../api/banner';
import { resolveImageUrl } from '../utils';
import { BannerMediaView } from './BannerMediaView';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../theme';

interface BannerPopupModalProps {
  banner: BannerRuntimeDTO | null;
  visible: boolean;
  onClose: () => void;
  onPressCta: (banner: BannerRuntimeDTO, slide?: BannerSlideDTO | null) => void;
}

function parseAspectRatio(raw?: string | null): number {
  if (!raw) return 3 / 4;
  const match = /^\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*$/.exec(raw);
  if (!match) return 3 / 4;
  const w = Number(match[1]);
  const h = Number(match[2]);
  if (w <= 0 || h <= 0) return 3 / 4;
  return w / h;
}

export function BannerPopupModal({
  banner,
  visible,
  onClose,
  onPressCta,
}: BannerPopupModalProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const slides = banner ? getRuntimeSlides(banner) : [];
  const slideCount = slides.length;

  useEffect(() => {
    setActiveSlideIdx(0);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [banner?.id, visible]);

  const sizeMode = banner?.sizeMode || 'DEFAULT';
  let pageWidth = Math.min(screenWidth - 40, 360);
  if (banner) {
    if (sizeMode === 'FULL_SCREEN') {
      pageWidth = screenWidth;
    } else if (sizeMode === 'FIXED_WH') {
      pageWidth = Math.min(Math.max(banner.bannerWidth || 320, 120), screenWidth - 24);
    } else if (sizeMode === 'ASPECT_RATIO') {
      const maxW = screenWidth - 24;
      const maxH = screenHeight * 0.85;
      const pct = Math.min(100, Math.max(50, banner.widthPercent || 90)) / 100;
      const ratio = parseAspectRatio(banner.aspectRatio);
      let fw = Math.min(screenWidth * pct, maxW);
      if (fw / ratio > maxH) {
        fw = Math.min(maxH * ratio, maxW);
      }
      pageWidth = fw;
    }
  }

  useEffect(() => {
    if (!banner || !visible || !banner.autoPlay || slideCount <= 1) return;
    const intervalMs = Math.max(2, banner.slideIntervalSeconds || 4) * 1000;
    const timer = setInterval(() => {
      setActiveSlideIdx(prev => {
        const next = (prev + 1) % slideCount;
        scrollRef.current?.scrollTo({ x: next * pageWidth, animated: true });
        return next;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [banner?.id, banner?.autoPlay, banner?.slideIntervalSeconds, visible, slideCount, pageWidth]);

  if (!banner || !visible || slides.length === 0) return null;

  const renderDots = () =>
    slideCount > 1 ? (
      <View style={styles.dotsRow}>
        {slides.map((s, i) => (
          <View
            key={s.id ?? i}
            style={[styles.dot, i === activeSlideIdx && styles.dotActive]}
          />
        ))}
      </View>
    ) : null;

  if (sizeMode === 'FULL_SCREEN') {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (banner.dismissible) onClose();
        }}
      >
        <View style={styles.fullScreenContainer}>
          {banner.dismissible && (
            <TouchableOpacity
              style={[styles.closeBtn, { top: Math.max(insets.top + 12, 24), right: 16 }]}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={22} color={Colors.white} />
            </TouchableOpacity>
          )}

          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
              if (idx >= 0 && idx < slideCount) setActiveSlideIdx(idx);
            }}
          >
            {slides.map((slide, idx) => {
              const effectiveAction = slide.actionType || banner.actionType;
              const hasAction = effectiveAction !== 'NONE';
              const title = slide.title || banner.title;
              const subtitle = slide.subtitle || banner.subtitle;
              const description = slide.description || banner.description;
              const ctaLabel = slide.ctaLabel || banner.ctaLabel;

              return (
                <View key={slide.id ?? idx} style={{ width: screenWidth, height: screenHeight }}>
                  <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={hasAction ? 0.95 : 1}
                    onPress={() => {
                      if (hasAction) onPressCta(banner, slide);
                    }}
                  >
                    <BannerMediaView
                      slide={slide}
                      fallbackImage={banner.mobileImageUrl || banner.imageUrl}
                      isPlaying={visible && idx === activeSlideIdx}
                      style={StyleSheet.absoluteFill}
                    />
                  </TouchableOpacity>

                  <LinearGradient
                    colors={['transparent', 'rgba(15, 23, 42, 0.85)']}
                    style={[
                      styles.fullScreenOverlay,
                      { paddingBottom: Math.max(insets.bottom + 24, 32) },
                    ]}
                    pointerEvents="box-none"
                  >
                    {!!subtitle && (
                      <View style={styles.overlayBadge}>
                        <Text style={styles.badgeText}>{subtitle}</Text>
                      </View>
                    )}
                    <Text style={styles.overlayTitle}>{title}</Text>
                    {!!description && (
                      <Text style={styles.overlayDesc} numberOfLines={3}>
                        {description}
                      </Text>
                    )}
                    {renderDots()}
                    {(hasAction || !!ctaLabel) && (
                      <TouchableOpacity
                        style={[styles.ctaBtn, { width: '100%', marginTop: Spacing.md }]}
                        onPress={() => (hasAction ? onPressCta(banner, slide) : onClose())}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.ctaText}>{ctaLabel || 'Xem chi tiết'}</Text>
                      </TouchableOpacity>
                    )}
                  </LinearGradient>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    );
  }

  if (sizeMode === 'FIXED_WH' || sizeMode === 'ASPECT_RATIO') {
    const maxW = screenWidth - 24;
    const maxH = screenHeight * 0.85;
    let frameWidth: number;
    let frameHeight: number;

    if (sizeMode === 'FIXED_WH') {
      frameWidth = Math.min(Math.max(banner.bannerWidth || 320, 120), maxW);
      frameHeight = Math.min(Math.max(banner.bannerHeight || 460, 120), maxH);
    } else {
      const pct = Math.min(100, Math.max(50, banner.widthPercent || 90)) / 100;
      const ratio = parseAspectRatio(banner.aspectRatio);
      frameWidth = Math.min(screenWidth * pct, maxW);
      frameHeight = frameWidth / ratio;
      if (frameHeight > maxH) {
        frameHeight = maxH;
        frameWidth = Math.min(frameHeight * ratio, maxW);
      }
    }

    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (banner.dismissible) onClose();
        }}
      >
        <View style={styles.backdrop}>
          <View style={[styles.sizedCard, { width: frameWidth, height: frameHeight }]}>
            {banner.dismissible && (
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color={Colors.white} />
              </TouchableOpacity>
            )}

            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={e => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / frameWidth);
                if (idx >= 0 && idx < slideCount) setActiveSlideIdx(idx);
              }}
            >
              {slides.map((slide, idx) => {
                const effectiveAction = slide.actionType || banner.actionType;
                const hasAction = effectiveAction !== 'NONE';
                const title = slide.title || banner.title;
                const subtitle = slide.subtitle || banner.subtitle;
                const description = slide.description || banner.description;
                const ctaLabel = slide.ctaLabel || banner.ctaLabel;

                return (
                  <View
                    key={slide.id ?? idx}
                    style={{ width: frameWidth, height: frameHeight, justifyContent: 'flex-end' }}
                  >
                    <TouchableOpacity
                      style={StyleSheet.absoluteFill}
                      activeOpacity={hasAction ? 0.92 : 1}
                      onPress={() => {
                        if (hasAction) onPressCta(banner, slide);
                      }}
                    >
                      <BannerMediaView
                        slide={slide}
                        fallbackImage={banner.mobileImageUrl || banner.imageUrl}
                        isPlaying={visible && idx === activeSlideIdx}
                        style={StyleSheet.absoluteFill}
                        childrenFallback={
                          <View style={[styles.imageFallback, StyleSheet.absoluteFill]}>
                            <Ionicons name="megaphone-outline" size={40} color={Colors.primary} />
                          </View>
                        }
                      />
                    </TouchableOpacity>

                    <LinearGradient
                      colors={['transparent', 'rgba(15, 23, 42, 0.86)']}
                      style={styles.sizedOverlay}
                      pointerEvents="box-none"
                    >
                      {!!subtitle && (
                        <View style={styles.overlayBadge}>
                          <Text style={styles.badgeText}>{subtitle}</Text>
                        </View>
                      )}
                      <Text style={styles.overlayTitle} numberOfLines={2}>
                        {title}
                      </Text>
                      {!!description && (
                        <Text style={styles.overlayDesc} numberOfLines={2}>
                          {description}
                        </Text>
                      )}
                      {renderDots()}
                      {(hasAction || !!ctaLabel) && (
                        <TouchableOpacity
                          style={[styles.ctaBtn, { width: '100%', marginTop: Spacing.sm }]}
                          onPress={() => (hasAction ? onPressCta(banner, slide) : onClose())}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.ctaText}>{ctaLabel || 'Xem chi tiết'}</Text>
                        </TouchableOpacity>
                      )}
                    </LinearGradient>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (banner.dismissible) onClose();
      }}
    >
      <View style={styles.backdrop}>
        <View style={[styles.card, { width: pageWidth }]}>
          {banner.dismissible && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color={Colors.white} />
            </TouchableOpacity>
          )}

          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
              if (idx >= 0 && idx < slideCount) setActiveSlideIdx(idx);
            }}
          >
            {slides.map((slide, idx) => {
              const effectiveAction = slide.actionType || banner.actionType;
              const hasAction = effectiveAction !== 'NONE';
              const title = slide.title || banner.title;
              const subtitle = slide.subtitle || banner.subtitle;
              const description = slide.description || banner.description;
              const ctaLabel = slide.ctaLabel || banner.ctaLabel;

              return (
                <View key={slide.id ?? idx} style={{ width: pageWidth }}>
                  <TouchableOpacity
                    activeOpacity={hasAction ? 0.9 : 1}
                    onPress={() => {
                      if (hasAction) onPressCta(banner, slide);
                    }}
                  >
                    <View style={styles.imageContainer}>
                      <BannerMediaView
                        slide={slide}
                        fallbackImage={banner.mobileImageUrl || banner.imageUrl}
                        isPlaying={visible && idx === activeSlideIdx}
                        style={styles.image}
                        childrenFallback={
                          <View style={styles.imageFallback}>
                            <Ionicons name="megaphone-outline" size={40} color={Colors.primary} />
                          </View>
                        }
                      />
                      {!!subtitle && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{subtitle}</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  <View style={styles.body}>
                    <Text style={styles.title}>{title}</Text>
                    {!!description && (
                      <Text style={styles.description} numberOfLines={4}>
                        {description}
                      </Text>
                    )}

                    {slideCount > 1 && (
                      <View style={styles.dotsDefaultRow}>
                        {slides.map((s, dotIdx) => (
                          <View
                            key={s.id ?? dotIdx}
                            style={[
                              styles.dotDefault,
                              dotIdx === activeSlideIdx && styles.dotDefaultActive,
                            ]}
                          />
                        ))}
                      </View>
                    )}

                    <View style={styles.actions}>
                      {(hasAction || !!ctaLabel) && (
                        <TouchableOpacity
                          style={styles.ctaBtn}
                          onPress={() => (hasAction ? onPressCta(banner, slide) : onClose())}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.ctaText}>
                            {ctaLabel || 'Xem chi tiết'}
                          </Text>
                        </TouchableOpacity>
                      )}

                      {banner.dismissible && (
                        <TouchableOpacity
                          style={styles.laterBtn}
                          onPress={onClose}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.laterText}>Đóng</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

interface BannerTopStripProps {
  banner: BannerRuntimeDTO | null;
  onDismiss: () => void;
  onPress: (banner: BannerRuntimeDTO) => void;
}

export function BannerTopStrip({ banner, onDismiss, onPress }: BannerTopStripProps) {
  const insets = useSafeAreaInsets();
  if (!banner) return null;
  const imageUri = resolveImageUrl(banner.mobileImageUrl || banner.imageUrl);

  return (
    <View style={[styles.stripWrapper, { top: Math.max(insets.top + 8, 44) }]}>
      <TouchableOpacity
        style={styles.stripCard}
        activeOpacity={0.9}
        onPress={() => onPress(banner)}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.stripThumb} resizeMode="cover" />
        ) : null}
        <View style={styles.stripTextBlock}>
          <Text style={styles.stripTitle} numberOfLines={1}>
            {banner.title}
          </Text>
          {!!(banner.description || banner.subtitle) && (
            <Text style={styles.stripSub} numberOfLines={1}>
              {banner.description || banner.subtitle}
            </Text>
          )}
        </View>
        {banner.dismissible && (
          <TouchableOpacity onPress={onDismiss} style={styles.stripClose}>
            <Ionicons name="close" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'flex-end',
  },
  fullScreenOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: 64,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.white,
  },
  dotsDefaultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: Spacing.md,
  },
  dotDefault: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  dotDefaultActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
  sizedCard: {
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    justifyContent: 'flex-end',
    ...Shadow.lg,
  },
  sizedOverlay: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingTop: 48,
    alignItems: 'center',
  },
  overlayBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.xs,
  },
  overlayTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    textAlign: 'center',
  },
  overlayDesc: {
    fontSize: FontSize.sm,
    color: 'rgba(255, 255, 255, 0.88)',
    textAlign: 'center',
    marginTop: Spacing.xs,
    lineHeight: 18,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.background,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: FontWeight.bold,
    letterSpacing: 0.5,
  },
  body: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  actions: {
    width: '100%',
    gap: Spacing.sm,
  },
  ctaBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  ctaText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  laterBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  laterText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  stripWrapper: {
    position: 'absolute',
    top: 56,
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 90,
  },
  stripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    ...Shadow.md,
  },
  stripThumb: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
  },
  stripTextBlock: {
    flex: 1,
  },
  stripTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  stripSub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  stripClose: {
    padding: 4,
  },
});
