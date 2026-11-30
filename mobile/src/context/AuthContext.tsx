import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, userApi } from '../api/auth';
import { agencyStaffApi } from '../api/agencyStaff';
import type { LoginRequest, AgencyLoginRequest, RegisterRequest, AgencyRegisterRequest, JwtResponse, UserDTO } from '../types';

interface AuthContextType {
  user: UserDTO | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  agencyLogin: (data: AgencyLoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  registerAgency: (data: AgencyRegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  userRole: string | null;
  agencyId: number | null;
  storedAgencyId: number | null;
  agencyType: string | null;
  syncAgencyType: (nextType: string) => Promise<void>;
  isStaff: boolean;
  canCreateOrder: boolean;
  canViewPrices: boolean;
  canViewPromotions: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [storedAgencyId, setStoredAgencyId] = useState<number | null>(null);
  const [agencyType, setAgencyType] = useState<string | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [canCreateOrder, setCanCreateOrder] = useState(true);
  const [canViewPrices, setCanViewPrices] = useState(true);
  const [canViewPromotions, setCanViewPromotions] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedAgency = await AsyncStorage.getItem('agencyId');
      const storedAgencyType = await AsyncStorage.getItem('agencyType');
      const storedStaff = await AsyncStorage.getItem('staff');
      if (storedToken) {
        setToken(storedToken);
        if (storedAgency) setStoredAgencyId(Number(storedAgency));
        if (storedAgencyType) setAgencyType(storedAgencyType);
        if (storedStaff) {
          setIsStaff(storedStaff === 'true');
          setCanCreateOrder((await AsyncStorage.getItem('canCreateOrder')) !== 'false');
          setCanViewPrices((await AsyncStorage.getItem('canViewPrices')) !== 'false');
          setCanViewPromotions((await AsyncStorage.getItem('canViewPromotions')) !== 'false');
        }
        await refreshStaffPermissions();
        try {
          const fullUser = await userApi.getMe();
          await AsyncStorage.setItem('user', JSON.stringify(fullUser));
          setUser(fullUser);
        } catch {
          const storedUser = await AsyncStorage.getItem('user');
          if (storedUser) setUser(JSON.parse(storedUser));
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  const login = useCallback(async (data: LoginRequest) => {
    const res: JwtResponse = await authApi.login(data);
    await AsyncStorage.setItem('token', res.token);
    if (res.agencyId) {
      await AsyncStorage.setItem('agencyId', String(res.agencyId));
    }
    let fullUser: UserDTO;
    try {
      fullUser = await userApi.getMe();
    } catch {
      fullUser = {
        id: res.id,
        username: res.username,
        email: res.email,
        role: res.roles?.[0] || '',
        agencyId: res.agencyId,
        shippingAddress: res.shippingAddress,
        avatarUrl: res.avatarUrl,
      } as UserDTO;
    }
    fullUser.staff = !!res.staff;
    fullUser.canCreateOrder = res.canCreateOrder ?? true;
    fullUser.canViewPrices = res.canViewPrices ?? true;
    fullUser.canViewPromotions = res.canViewPromotions ?? true;
    await AsyncStorage.setItem('user', JSON.stringify(fullUser));
    await applyStaffFlags(res);
    await refreshStaffPermissions();
    setToken(res.token);
    setUser(fullUser);
  }, []);

  const agencyLogin = useCallback(async (data: AgencyLoginRequest) => {
    const res: JwtResponse = await authApi.agencyLogin(data);
    await AsyncStorage.setItem('token', res.token);
    if (res.agencyId) {
      await AsyncStorage.setItem('agencyId', String(res.agencyId));
    }
    if (res.agencyType) {
      await AsyncStorage.setItem('agencyType', res.agencyType);
      setAgencyType(res.agencyType);
    }
    let fullUser: UserDTO;
    try {
      fullUser = await userApi.getMe();
    } catch {
      fullUser = {
        id: res.id,
        username: res.username,
        email: res.email || '',
        role: res.roles?.[0] || 'ROLE_AGENCY',
        agencyId: res.agencyId,
        displayName: res.name || res.username,
        phone: res.phone || data.phone,
        shippingAddress: res.shippingAddress || '',
        avatarUrl: res.avatarUrl,
      };
    }
    fullUser.staff = !!res.staff;
    fullUser.canCreateOrder = res.canCreateOrder ?? true;
    fullUser.canViewPrices = res.canViewPrices ?? true;
    fullUser.canViewPromotions = res.canViewPromotions ?? true;
    await AsyncStorage.setItem('user', JSON.stringify(fullUser));
    await applyStaffFlags(res);
    await refreshStaffPermissions();
    setToken(res.token);
    setUser(fullUser);
  }, []);

  const refreshStaffPermissions = async () => {
    try {
      const staffFlag = await AsyncStorage.getItem('staff');
      if (staffFlag !== 'true') return;
      const me = await agencyStaffApi.getMe();
      await AsyncStorage.setItem('canCreateOrder', String(me.canCreateOrder));
      await AsyncStorage.setItem('canViewPrices', String(me.canViewPrices));
      await AsyncStorage.setItem('canViewPromotions', String(me.canViewPromotions));
      setCanCreateOrder(me.canCreateOrder);
      setCanViewPrices(me.canViewPrices);
      setCanViewPromotions(me.canViewPromotions);
    } catch {
      // fall back to cached flags
    }
  };

  const applyStaffFlags = async (res: JwtResponse) => {
    const isStaffAccount = !!res.staff;
    await AsyncStorage.setItem('staff', String(isStaffAccount));
    await AsyncStorage.setItem('canCreateOrder', String(res.canCreateOrder ?? true));
    await AsyncStorage.setItem('canViewPrices', String(res.canViewPrices ?? true));
    await AsyncStorage.setItem('canViewPromotions', String(res.canViewPromotions ?? true));
    setIsStaff(isStaffAccount);
    setCanCreateOrder(res.canCreateOrder ?? true);
    setCanViewPrices(res.canViewPrices ?? true);
    setCanViewPromotions(res.canViewPromotions ?? true);
  };

  const syncAgencyType = useCallback(async (nextType: string) => {
    if (!nextType) return;
    setAgencyType((prev) => (prev === nextType ? prev : nextType));
    try {
      await AsyncStorage.setItem('agencyType', nextType);
    } catch {}
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    await authApi.register(data);
  }, []);

  const registerAgency = useCallback(async (data: AgencyRegisterRequest) => {
    await authApi.registerAgency(data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'user', 'agencyId', 'agencyType', 'staff', 'canCreateOrder', 'canViewPrices', 'canViewPromotions']);
    } catch (e) {
      console.error('Logout failed', e);
    }
    setToken(null);
    setUser(null);
    setAgencyType(null);
    setIsStaff(false);
    setCanCreateOrder(true);
    setCanViewPrices(true);
    setCanViewPromotions(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        agencyLogin,
        register,
        registerAgency,
        logout,
        isAuthenticated: !!token,
        userRole: user?.role ?? null,
        agencyId: user?.agencyId ?? storedAgencyId ?? (user?.agencyIds?.[0] ? Number(user.agencyIds[0]) : null),
        storedAgencyId,
        agencyType,
        syncAgencyType,
        isStaff,
        canCreateOrder,
        canViewPrices,
        canViewPromotions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
