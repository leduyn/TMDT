import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchJSON } from './client';

export type BannerPlacementType =
  | 'APP_LAUNCH_PRE_AUTH'
  | 'APP_LAUNCH_POST_AUTH'
  | 'HOME'
  | 'PAGE_OPEN';

export type BannerDisplayMode =
  | 'POPUP_MODAL'
  | 'CAROUSEL'
  | 'INLINE_BANNER'
  | 'STICKY_STRIP';

export type BannerSizeMode =
  | 'DEFAULT'
  | 'FULL_SCREEN'
  | 'FIXED_WH'
  | 'ASPECT_RATIO';

export type BannerActionType =
  | 'NONE'
  | 'SCREEN'
  | 'URL'
  | 'PRODUCT'
  | 'CATEGORY'
  | 'PROMOTION';

export type BannerFrequencyType =
  | 'ALWAYS'
  | 'ONCE_EVER'
  | 'ONCE_PER_DAY'
  | 'ONCE_PER_SESSION'
  | 'COOLDOWN_HOURS';

export type BannerMediaType = 'IMAGE' | 'VIDEO';

export interface BannerSlideDTO {
  id?: number;
  slideOrder: number;
  mediaType: BannerMediaType;
  imageUrl?: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  ctaLabel?: string;
  actionType: BannerActionType;
  actionTarget?: string;
  active: boolean;
}

export interface BannerRuntimeDTO {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  mobileImageUrl?: string;
  ctaLabel?: string;
  actionType: BannerActionType;
  actionTarget?: string;
  placementType: BannerPlacementType;
  slotCode?: string;
  pageKey?: string;
  contextTargetId?: string;
  displayMode: BannerDisplayMode;
  sizeMode?: BannerSizeMode;
  bannerWidth?: number | null;
  bannerHeight?: number | null;
  aspectRatio?: string | null;
  widthPercent?: number | null;
  priority: number;
  frequencyType: BannerFrequencyType;
  cooldownHours?: number;
  delaySeconds?: number;
  dismissible: boolean;
  autoPlay?: boolean;
  slideIntervalSeconds?: number;
  slides?: BannerSlideDTO[];
}

export function getRuntimeSlides(banner: BannerRuntimeDTO): BannerSlideDTO[] {
  if (banner.slides && banner.slides.length > 0) {
    return banner.slides.filter(s => s.active !== false);
  }
  if (banner.imageUrl || banner.mobileImageUrl) {
    return [
      {
        slideOrder: 0,
        mediaType: 'IMAGE',
        imageUrl: banner.imageUrl,
        mobileImageUrl: banner.mobileImageUrl,
        title: banner.title,
        subtitle: banner.subtitle,
        description: banner.description,
        ctaLabel: banner.ctaLabel,
        actionType: banner.actionType || 'NONE',
        actionTarget: banner.actionTarget,
        active: true,
      },
    ];
  }
  return [];
}

const DEVICE_ID_KEY = 'banner_device_id';
const SESSION_ID = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

let cachedDeviceId: string | null = null;

export async function getBannerDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      await AsyncStorage.setItem(DEVICE_ID_KEY, id);
    }
    cachedDeviceId = id;
    return id;
  } catch {
    return `dev_ephemeral_${SESSION_ID}`;
  }
}

export function getBannerSessionId(): string {
  return SESSION_ID;
}

export const bannerApi = {
  getRuntime: async (
    placement: BannerPlacementType,
    pageKey?: string,
    targetId?: string,
  ): Promise<BannerRuntimeDTO[]> => {
    const deviceId = await getBannerDeviceId();
    const params = new URLSearchParams({
      placement,
      platform: 'MOBILE',
      deviceId,
      sessionId: SESSION_ID,
    });
    if (pageKey) params.set('pageKey', pageKey);
    if (targetId) params.set('targetId', targetId);

    const data = await fetchJSON<BannerRuntimeDTO[]>(
      `/api/public/banners/runtime?${params.toString()}`,
    );
    return data || [];
  },

  track: async (
    bannerId: number,
    eventType: 'IMPRESSION' | 'CLICK' | 'DISMISS',
    slideId?: number,
  ): Promise<void> => {
    try {
      const deviceId = await getBannerDeviceId();
      await fetchJSON(`/api/public/banners/${bannerId}/track`, {
        method: 'POST',
        body: JSON.stringify({
          eventType,
          deviceId,
          sessionId: SESSION_ID,
          ...(slideId !== undefined ? { slideId } : {}),
        }),
      });
    } catch {
      // ignore tracking failures silently
    }
  },
};

