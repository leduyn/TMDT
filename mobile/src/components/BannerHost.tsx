import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { bannerApi, type BannerRuntimeDTO } from '../api/banner';
import { BannerPopupModal, BannerTopStrip } from './BannerPopupModal';
import { handleBannerAction } from './bannerNavigation';

interface BannerHostProps {
  navigationRef: NavigationContainerRefWithCurrent<any>;
  currentRouteName: string | null;
  currentRouteParams?: Record<string, any>;
}

export function BannerHost({
  navigationRef,
  currentRouteName,
  currentRouteParams,
}: BannerHostProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  const [popupQueue, setPopupQueue] = useState<BannerRuntimeDTO[]>([]);
  const [activePopup, setActivePopup] = useState<BannerRuntimeDTO | null>(null);
  const [stripBanner, setStripBanner] = useState<BannerRuntimeDTO | null>(null);

  const preAuthFetchedRef = useRef(false);
  const postAuthKeyRef = useRef<string | null>(null);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownImpressionRef = useRef<Set<number>>(new Set());

  const enqueuePopups = useCallback((items: BannerRuntimeDTO[]) => {
    const popups = items.filter(b => b.displayMode === 'POPUP_MODAL');
    const strips = items.filter(b => b.displayMode !== 'POPUP_MODAL');

    if (strips.length > 0) {
      setStripBanner(strips[0]);
      if (!shownImpressionRef.current.has(strips[0].id)) {
        shownImpressionRef.current.add(strips[0].id);
        bannerApi.track(strips[0].id, 'IMPRESSION');
      }
    }

    if (popups.length > 0) {
      setPopupQueue(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const fresh = popups.filter(p => !existingIds.has(p.id));
        return [...prev, ...fresh];
      });
    }
  }, []);

  // Show next popup in queue with optional delaySeconds
  useEffect(() => {
    if (activePopup || popupQueue.length === 0) return;

    const next = popupQueue[0];
    const delayMs = Math.max(0, (next.delaySeconds || 0) * 1000);

    if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
    delayTimerRef.current = setTimeout(() => {
      setActivePopup(next);
      setPopupQueue(prev => prev.slice(1));
      if (!shownImpressionRef.current.has(next.id)) {
        shownImpressionRef.current.add(next.id);
        bannerApi.track(next.id, 'IMPRESSION');
      }
    }, delayMs);

    return () => {
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
    };
  }, [activePopup, popupQueue]);

  // 1. APP_LAUNCH_PRE_AUTH (after app finishes loading, before login/register)
  // 2. APP_LAUNCH_POST_AUTH (after user is authenticated)
  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      postAuthKeyRef.current = null;
      if (!preAuthFetchedRef.current) {
        preAuthFetchedRef.current = true;
        bannerApi
          .getRuntime('APP_LAUNCH_PRE_AUTH')
          .then(enqueuePopups)
          .catch(() => {});
      }
    } else {
      preAuthFetchedRef.current = false;
      const authKey = `${user?.id ?? 'auth'}`;
      if (postAuthKeyRef.current !== authKey) {
        postAuthKeyRef.current = authKey;
        bannerApi
          .getRuntime('APP_LAUNCH_POST_AUTH')
          .then(enqueuePopups)
          .catch(() => {});
      }
    }
  }, [isLoading, isAuthenticated, user?.id, enqueuePopups]);

  // 3. PAGE_OPEN (whenever current route changes)
  useEffect(() => {
    if (isLoading || !currentRouteName) return;

    setStripBanner(null);
    const targetId =
      currentRouteParams?.productId ??
      currentRouteParams?.categoryId ??
      currentRouteParams?.id;

    bannerApi
      .getRuntime(
        'PAGE_OPEN',
        currentRouteName,
        targetId !== undefined ? String(targetId) : undefined,
      )
      .then(enqueuePopups)
      .catch(() => {});
  }, [isLoading, currentRouteName, currentRouteParams?.productId, currentRouteParams?.categoryId, enqueuePopups]);

  const navigateFromBanner = (screen: string, params?: any) => {
    if (navigationRef.isReady()) {
      (navigationRef.navigate as (name: string, params?: any) => void)(screen, params);
    }
  };

  return (
    <>
      <BannerTopStrip
        banner={stripBanner}
        onDismiss={() => {
          if (stripBanner) bannerApi.track(stripBanner.id, 'DISMISS');
          setStripBanner(null);
        }}
        onPress={banner => {
          setStripBanner(null);
          handleBannerAction(banner, navigateFromBanner);
        }}
      />

      <BannerPopupModal
        banner={activePopup}
        visible={!!activePopup}
        onClose={() => {
          if (activePopup) bannerApi.track(activePopup.id, 'DISMISS');
          setActivePopup(null);
        }}
        onPressCta={(banner, slide) => {
          setActivePopup(null);
          handleBannerAction(banner, navigateFromBanner, slide);
        }}
      />
    </>
  );
}
