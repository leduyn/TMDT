import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiConfigProvider } from './src/context/ApiConfigContext';
import { AuthProvider } from './src/context/AuthContext';
import { BuyerProvider } from './src/context/BuyerContext';
import { CartProvider } from './src/context/CartContext';
import { FavoritesProvider } from './src/context/FavoritesContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { GuideProvider } from './src/guide/GuideProvider';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <ApiConfigProvider>
        <AuthProvider>
          <BuyerProvider>
            <FavoritesProvider>
              <CartProvider>
                <NotificationProvider>
                  <GuideProvider>
                    <AppNavigator />
                    <StatusBar style="light" />
                  </GuideProvider>
                </NotificationProvider>
              </CartProvider>
            </FavoritesProvider>
          </BuyerProvider>
        </AuthProvider>
      </ApiConfigProvider>
    </SafeAreaProvider>
  );
}
