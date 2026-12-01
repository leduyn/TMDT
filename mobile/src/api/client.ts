import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_API_BASE = 'https://bar-quarterly-extra-covers.trycloudflare.com';
export const API_BASE_STORAGE_KEY = 'app_api_base_url';
export const SAVED_API_URLS_STORAGE_KEY = 'app_saved_api_urls';

export let API_BASE = DEFAULT_API_BASE;
let currentApiBase = DEFAULT_API_BASE;

export interface ApiValidationResult {
  valid: boolean;
  normalized?: string;
  error?: string;
}

export interface ApiConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  status?: number;
  message: string;
}

export function normalizeApiBase(rawUrl: string): string {
  return (rawUrl || '').trim().replace(/\/+$/, '');
}

export function validateApiBase(rawUrl: string): ApiValidationResult {
  const normalized = normalizeApiBase(rawUrl);
  if (!normalized) {
    return { valid: false, error: 'Vui lòng nhập địa chỉ Backend API' };
  }
  if (/\s/.test(normalized)) {
    return { valid: false, error: 'Địa chỉ không được chứa khoảng trắng' };
  }
  if (!/^https?:\/\//i.test(normalized)) {
    return { valid: false, error: 'Địa chỉ phải bắt đầu bằng http:// hoặc https://' };
  }

  const match = normalized.match(
    /^https?:\/\/([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*|localhost)(?::(\d+))?(\/[^\s]*)?$/i,
  );
  if (!match) {
    return {
      valid: false,
      error: 'Định dạng URL không hợp lệ (VD: http://192.168.1.105:8080 hoặc https://domain.com)',
    };
  }

  if (match[2]) {
    const port = Number(match[2]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { valid: false, error: 'Cổng (port) không hợp lệ (1 - 65535)' };
    }
  }

  return { valid: true, normalized };
}

export function formatDisplayHost(url: string): string {
  const cleaned = normalizeApiBase(url).replace(/^https?:\/\//i, '');
  if (cleaned.length <= 30) return cleaned;
  return `${cleaned.slice(0, 14)}...${cleaned.slice(-13)}`;
}

export function getApiBase(): string {
  return currentApiBase;
}

export function setApiBase(url: string): string {
  const normalized = normalizeApiBase(url);
  currentApiBase = normalized || DEFAULT_API_BASE;
  API_BASE = currentApiBase;
  return currentApiBase;
}

export async function initApiBase(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(API_BASE_STORAGE_KEY);
    if (stored) {
      const check = validateApiBase(stored);
      if (check.valid && check.normalized) {
        return setApiBase(check.normalized);
      }
    }
  } catch {
    // Fallback to DEFAULT_API_BASE
  }
  return setApiBase(DEFAULT_API_BASE);
}

export async function testApiConnection(
  rawUrl: string,
  timeoutMs = 6000,
): Promise<ApiConnectionTestResult> {
  const check = validateApiBase(rawUrl);
  if (!check.valid || !check.normalized) {
    return {
      ok: false,
      latencyMs: 0,
      message: check.error || 'Địa chỉ URL không hợp lệ',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const res = await fetch(`${check.normalized}/api/config/registration-category-level`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (res.ok) {
      return {
        ok: true,
        latencyMs,
        status: res.status,
        message: `Kết nối thành công (${latencyMs} ms)`,
      };
    }

    if (res.status === 502 || res.status === 503 || res.status === 530) {
      return {
        ok: false,
        latencyMs,
        status: res.status,
        message: `Tunnel hoặc Server đã ngừng chạy / không phản hồi (HTTP ${res.status})`,
      };
    }

    return {
      ok: false,
      latencyMs,
      status: res.status,
      message: `Server phản hồi lỗi HTTP ${res.status} — kiểm tra lại đúng địa chỉ Backend TMDT`,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        latencyMs,
        message: `Quá thời gian kết nối (Timeout ${Math.round(timeoutMs / 1000)} giây)`,
      };
    }
    return {
      ok: false,
      latencyMs,
      message: 'Không thể kết nối tới máy chủ. Kiểm tra lại URL, Wifi/4G hoặc tường lửa.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJSON<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await AsyncStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${getApiBase()}${path}`, { ...options, headers });

  if (!res.ok) {
    if (res.status === 401) {
      await AsyncStorage.multiRemove(['token', 'user', 'agencyId']);
    }
    let err: any = {};
    try {
      const text = await res.text();
      err = text ? JSON.parse(text) : { message: res.statusText };
    } catch {
      err = { message: res.statusText };
    }
    const errorMessage = err.message || err.error || `Lỗi kết nối API (Status: ${res.status})`;
    const error = new Error(errorMessage) as any;
    error.status = res.status;
    throw error;
  }

  const text = await res.text();
  if (!text) return null as unknown as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null as unknown as T;
  }
}
