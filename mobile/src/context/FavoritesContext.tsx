import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { favoriteApi } from '../api/favorite';
import { useAuth } from './AuthContext';

interface FavoritesContextValue {
  favoriteIds: Set<number>;
  favoriteCount: number;
  loading: boolean;
  isFavorited: (productId?: number | null) => boolean;
  refreshFavorites: () => Promise<void>;
  toggleFavorite: (productId: number) => Promise<{ favorited: boolean; favoriteCount: number } | null>;
}

const FavoritesContext = createContext<FavoritesContextValue>({
  favoriteIds: new Set<number>(),
  favoriteCount: 0,
  loading: false,
  isFavorited: () => false,
  refreshFavorites: async () => {},
  toggleFavorite: async () => null,
});

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const refreshFavorites = useCallback(async () => {
    if (!token && !user) {
      setFavoriteIds(new Set());
      return;
    }
    setLoading(true);
    try {
      const ids = await favoriteApi.getFavoriteIds();
      setFavoriteIds(new Set(ids || []));
    } catch {
      // Giữ trạng thái hiện tại nếu tạm mất mạng
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

  const isFavorited = useCallback(
    (productId?: number | null) => (productId != null ? favoriteIds.has(productId) : false),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(async (productId: number) => {
    const wasFav = favoriteIds.has(productId);
    // Optimistic update
    setFavoriteIds(prev => {
      const next = new Set(prev);
      if (wasFav) next.delete(productId);
      else next.add(productId);
      return next;
    });

    try {
      const res = await favoriteApi.toggle(productId);
      setFavoriteIds(prev => {
        const next = new Set(prev);
        if (res.favorited) next.add(productId);
        else next.delete(productId);
        return next;
      });
      return { favorited: res.favorited, favoriteCount: res.favoriteCount };
    } catch {
      // Revert optimistic update on failure
      setFavoriteIds(prev => {
        const next = new Set(prev);
        if (wasFav) next.add(productId);
        else next.delete(productId);
        return next;
      });
      return null;
    }
  }, [favoriteIds]);

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        favoriteCount: favoriteIds.size,
        loading,
        isFavorited,
        refreshFavorites,
        toggleFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}
