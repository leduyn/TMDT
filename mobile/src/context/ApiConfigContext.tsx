import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  API_BASE_STORAGE_KEY,
  ApiConnectionTestResult,
  DEFAULT_API_BASE,
  SAVED_API_URLS_STORAGE_KEY,
  formatDisplayHost,
  initApiBase,
  normalizeApiBase,
  setApiBase,
  testApiConnection,
  validateApiBase,
} from '../api/client';
import { Colors } from '../theme';

export interface SavedApiServer {
  id: string;
  label: string;
  url: string;
  isPreset?: boolean;
  updatedAt?: number;
}

export const PRESET_API_SERVERS: SavedApiServer[] = [
  {
    id: 'preset-default',
    label: 'Mặc định (Tunnel hiện tại)',
    url: DEFAULT_API_BASE,
    isPreset: true,
  },
  {
    id: 'preset-lan',
    label: 'Mạng LAN (192.168.1.105)',
    url: 'http://192.168.1.105:8080',
    isPreset: true,
  },
  {
    id: 'preset-android-emu',
    label: 'Android Emulator (10.0.2.2)',
    url: 'http://10.0.2.2:8080',
    isPreset: true,
  },
  {
    id: 'preset-localhost',
    label: 'Localhost (iOS Simulator / Web)',
    url: 'http://localhost:8080',
    isPreset: true,
  },
];

const MAX_SAVED_SERVERS = 10;

interface ApiConfigContextType {
  apiBase: string;
  isReady: boolean;
  presets: SavedApiServer[];
  savedServers: SavedApiServer[];
  applyApiBase: (rawUrl: string, customLabel?: string) => Promise<string>;
  removeSavedServer: (id: string) => Promise<void>;
  resetToDefault: () => Promise<string>;
  testConnection: (rawUrl: string) => Promise<ApiConnectionTestResult>;
}

const ApiConfigContext = createContext<ApiConfigContextType>({} as ApiConfigContextType);

const sameUrl = (a: string, b: string) =>
  normalizeApiBase(a).toLowerCase() === normalizeApiBase(b).toLowerCase();

export function ApiConfigProvider({ children }: { children: React.ReactNode }) {
  const [apiBase, setApiBaseState] = useState<string>(DEFAULT_API_BASE);
  const [savedServers, setSavedServers] = useState<SavedApiServer[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      try {
        const [initialUrl, rawSaved] = await Promise.all([
          initApiBase(),
          AsyncStorage.getItem(SAVED_API_URLS_STORAGE_KEY),
        ]);
        if (!mounted) return;
        setApiBaseState(initialUrl);

        if (rawSaved) {
          try {
            const parsed = JSON.parse(rawSaved);
            if (Array.isArray(parsed)) {
              const cleaned = parsed
                .filter((item) => item && typeof item.url === 'string' && validateApiBase(item.url).valid)
                .slice(0, MAX_SAVED_SERVERS)
                .map((item) => ({
                  id: String(item.id || `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
                  label: String(item.label || formatDisplayHost(item.url)),
                  url: normalizeApiBase(item.url),
                  updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
                }));
              setSavedServers(cleaned);
            }
          } catch {
            // Ignore malformed saved list
          }
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    };
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const persistSavedServers = useCallback(async (next: SavedApiServer[]) => {
    setSavedServers(next);
    try {
      await AsyncStorage.setItem(SAVED_API_URLS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }, []);

  const applyApiBase = useCallback(
    async (rawUrl: string, customLabel?: string): Promise<string> => {
      const check = validateApiBase(rawUrl);
      if (!check.valid || !check.normalized) {
        throw new Error(check.error || 'Địa chỉ Backend API không hợp lệ');
      }

      const normalized = check.normalized;
      setApiBase(normalized);
      setApiBaseState(normalized);

      try {
        await AsyncStorage.setItem(API_BASE_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage error
      }

      const matchesPreset = PRESET_API_SERVERS.some((p) => sameUrl(p.url, normalized));
      if (!matchesPreset) {
        const trimmedLabel = (customLabel || '').trim();
        const existing = savedServers.find((s) => sameUrl(s.url, normalized));
        const nextItem: SavedApiServer = {
          id: existing?.id || `srv_${Date.now()}`,
          label: trimmedLabel || existing?.label || formatDisplayHost(normalized),
          url: normalized,
          updatedAt: Date.now(),
        };
        const nextList = [
          nextItem,
          ...savedServers.filter((s) => !sameUrl(s.url, normalized)),
        ].slice(0, MAX_SAVED_SERVERS);
        await persistSavedServers(nextList);
      }

      return normalized;
    },
    [savedServers, persistSavedServers],
  );

  const removeSavedServer = useCallback(
    async (id: string) => {
      const nextList = savedServers.filter((s) => s.id !== id);
      await persistSavedServers(nextList);
    },
    [savedServers, persistSavedServers],
  );

  const resetToDefault = useCallback(async (): Promise<string> => {
    const def = setApiBase(DEFAULT_API_BASE);
    setApiBaseState(def);
    try {
      await AsyncStorage.setItem(API_BASE_STORAGE_KEY, def);
    } catch {
      // Ignore storage error
    }
    return def;
  }, []);

  const testConnection = useCallback((rawUrl: string) => testApiConnection(rawUrl), []);

  if (!isReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={Colors.white} />
      </View>
    );
  }

  return (
    <ApiConfigContext.Provider
      value={{
        apiBase,
        isReady,
        presets: PRESET_API_SERVERS,
        savedServers,
        applyApiBase,
        removeSavedServer,
        resetToDefault,
        testConnection,
      }}
    >
      {children}
    </ApiConfigContext.Provider>
  );
}

export const useApiConfig = () => useContext(ApiConfigContext);

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
