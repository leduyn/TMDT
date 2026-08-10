'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { JwtResponse } from '@/modules/user/userApi';
import { agencyStaffApi } from '@/modules/agency/agencyStaffApi';

interface AuthContextType {
  user: JwtResponse | null;
  token: string | null;
  login: (data: JwtResponse) => void;
  logout: () => void;
  isLoading: boolean;
  isAgency: boolean;
  isCompany: boolean;
  isPendingAgency: boolean;
  isPendingDepositAgency: boolean;
  isStaff: boolean;
  canCreateOrder: boolean;
  canViewPrices: boolean;
  canViewPromotions: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
  isLoading: true,
  isAgency: false,
  isCompany: false,
  isPendingAgency: false,
  isPendingDepositAgency: false,
  isStaff: false,
  canCreateOrder: true,
  canViewPrices: true,
  canViewPromotions: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<JwtResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (stored && storedToken) {
      const parsed = JSON.parse(stored);
      setUser(parsed);
      setToken(storedToken);
      if (parsed.staff) {
        agencyStaffApi
          .getMe()
          .then((me) => {
            const updated = {
              ...parsed,
              canCreateOrder: me.canCreateOrder,
              canViewPrices: me.canViewPrices,
              canViewPromotions: me.canViewPromotions,
            };
            localStorage.setItem('user', JSON.stringify(updated));
            setUser(updated);
          })
          .catch(() => {});
      }
    }
    setIsLoading(false);
  }, []);

  const login = (data: JwtResponse) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data));
    if (data.agencyId) {
      localStorage.setItem('agencyId', data.agencyId.toString());
    } else {
      localStorage.removeItem('agencyId');
    }
    setToken(data.token);
    setUser(data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('agencyId');
    setToken(null);
    setUser(null);
  };

  const roles = user?.roles || [];
  const isAgency = roles.includes('ROLE_AGENCY');
  const isCompany = roles.includes('ROLE_COMPANY');
  const isPendingAgency = isAgency && user?.agencyStatus === 'PENDING';
  const isPendingDepositAgency = isAgency && user?.agencyStatus === 'PENDING_DEPOSIT';
  const isStaff = !!user?.staff;
  const canCreateOrder = user?.canCreateOrder ?? true;
  const canViewPrices = user?.canViewPrices ?? true;
  const canViewPromotions = user?.canViewPromotions ?? true;

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, isAgency, isCompany, isPendingAgency, isPendingDepositAgency, isStaff, canCreateOrder, canViewPrices, canViewPromotions }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
