import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CustomerDTO } from '../types';
import { useAuth } from './AuthContext';

interface BuyerContextType {
  selectedCustomer: CustomerDTO | null;
  setSelectedCustomer: (customer: CustomerDTO | null) => void;
  clearSelectedCustomer: () => void;
  isBuyerInitialized: boolean;
}

const BuyerContext = createContext<BuyerContextType>({} as BuyerContextType);

const BUYER_STORAGE_KEY = '@tmdt_active_buyer';

export function BuyerProvider({ children }: { children: React.ReactNode }) {
  const { agencyType } = useAuth();
  const [selectedCustomer, setSelectedCustomerState] = useState<CustomerDTO | null>(null);
  const [isBuyerInitialized, setIsBuyerInitialized] = useState(false);

  useEffect(() => {
    if (agencyType === 'RETAIL') {
      setSelectedCustomerState(null);
      AsyncStorage.removeItem(BUYER_STORAGE_KEY).catch(() => {});
      setIsBuyerInitialized(true);
      return;
    }
    AsyncStorage.getItem(BUYER_STORAGE_KEY)
      .then(stored => {
        if (stored) {
          try {
            setSelectedCustomerState(JSON.parse(stored));
          } catch {}
        }
      })
      .finally(() => {
        setIsBuyerInitialized(true);
      });
  }, [agencyType]);

  const setSelectedCustomer = useCallback((customer: CustomerDTO | null) => {
    setSelectedCustomerState(customer);
    if (customer) {
      AsyncStorage.setItem(BUYER_STORAGE_KEY, JSON.stringify(customer)).catch(() => {});
    } else {
      AsyncStorage.removeItem(BUYER_STORAGE_KEY).catch(() => {});
    }
  }, []);

  const clearSelectedCustomer = useCallback(() => {
    setSelectedCustomer(null);
  }, [setSelectedCustomer]);

  return (
    <BuyerContext.Provider
      value={{
        selectedCustomer,
        setSelectedCustomer,
        clearSelectedCustomer,
        isBuyerInitialized,
      }}
    >
      {children}
    </BuyerContext.Provider>
  );
}

export const useBuyer = () => useContext(BuyerContext);
