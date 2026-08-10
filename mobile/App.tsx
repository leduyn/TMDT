import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { BuyerProvider } from './src/context/BuyerContext';
import { CartProvider } from './src/context/CartContext';
import { GuideProvider } from './src/guide/GuideProvider';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <BuyerProvider>
          <CartProvider>
            <GuideProvider>
              <AppNavigator />
              <StatusBar style="light" />
            </GuideProvider>
          </CartProvider>
        </BuyerProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
