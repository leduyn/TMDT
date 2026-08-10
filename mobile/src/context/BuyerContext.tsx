import React, { createContext, useContext, useState, useCallback } from 'react';
import type { CustomerDTO } from '../types';

interface BuyerContextType {
  selectedCustomer: CustomerDTO | null;
  setSelectedCustomer: (customer: CustomerDTO | null) => void;
  clearSelectedCustomer: () => void;
}

const BuyerContext = createContext<BuyerContextType>({} as BuyerContextType);

export function BuyerProvider({ children }: { children: React.ReactNode }) {
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDTO | null>(null);

  const clearSelectedCustomer = useCallback(() => {
    setSelectedCustomer(null);
  }, []);

  return (
    <BuyerContext.Provider
      value={{ selectedCustomer, setSelectedCustomer, clearSelectedCustomer }}
    >
      {children}
    </BuyerContext.Provider>
  );
}

export const useBuyer = () => useContext(BuyerContext);
