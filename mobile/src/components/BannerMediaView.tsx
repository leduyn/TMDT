import React, { useEffect } from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import type { BannerSlideDTO } from '../api/banner';
import { resolveImageUrl } from '../utils';
import { Colors } from '../theme';

interface BannerMediaViewProps {
  slide?: BannerSlideDTO | null;
  fallbackImage?: string;
  isPlaying?: boolean;
  style?: StyleProp<ViewStyle>;
  childrenFallback?: React.ReactNode;
}

function VideoSlidePlayer({
  uri,
  posterUri,
  isPlaying,
}: {
  uri: string;
  posterUri?: string;
  isPlaying: boolean;
}) {
  const player = useVideoPlayer(uri, p => {
    p.loop = true;
    p.muted = true;
    if (isPlaying) {
      p.play();
    }
  });

  useEffect(() => {
    try {
      if (isPlaying) {
        player.play();
      } else {
        player.pause();
      }
    } catch {
      // ignore player lifecycle transitions
    }
  }, [isPlaying, player]);

  return (
    <View style={StyleSheet.absoluteFill}>
      {!!posterUri && (
        <Image
          source={{ uri: posterUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      )}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        fullscreenOptions={{ enable: false }}
      />
    </View>
  );
}

export function BannerMediaView({
  slide,
  fallbackImage,
  isPlaying = true,
  style,
  childrenFallback,
}: BannerMediaViewProps) {
  const videoUri =
    slide?.mediaType === 'VIDEO' && slide.videoUrl
      ? resolveImageUrl(slide.videoUrl)
      : undefined;
  const imageUri = resolveImageUrl(
    slide?.mobileImageUrl || slide?.imageUrl || fallbackImage,
  );

  if (videoUri) {
    return (
      <View style={[styles.wrapper, style]}>
        <VideoSlidePlayer
          key={videoUri}
          uri={videoUri}
          posterUri={imageUri}
          isPlaying={isPlaying}
        />
      </View>
    );
  }

  if (imageUri) {
    return (
      <View style={[styles.wrapper, style]}>
        <Image
          source={{ uri: imageUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, style]}>
      {childrenFallback || (
        <LinearGradient
          colors={[Colors.gradientStart, Colors.gradientEnd]}
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
});

