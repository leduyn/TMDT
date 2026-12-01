import React, { useEffect, useState } from 'react';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Colors } from '../theme';
import { GuideOverlay } from '../guide/GuideOverlay';
import { CustomTabBar2 } from '../components/CustomTabBar2';
import { BannerHost } from '../components/BannerHost';
import { NotificationToast } from '../components/NotificationToast';
import { navigateFromNotification } from './notificationNavigation';

import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { CategoryListScreen } from '../screens/products/CategoryListScreen';
import { OpenCategoriesScreen } from '../screens/products/OpenCategoriesScreen';
import { CategoryProductsScreen } from '../screens/products/CategoryProductsScreen';
import { ProductListScreen } from '../screens/products/ProductListScreen';
import { ProductDetailScreen } from '../screens/products/ProductDetailScreen';
import { FavoriteProductsScreen } from '../screens/products/FavoriteProductsScreen';
import { CartScreen } from '../screens/cart/CartScreen';
import { CheckoutScreen } from '../screens/cart/CheckoutScreen';
import { DebtScreen } from '../screens/debt/DebtScreen';
import { PromotionsScreen } from '../screens/promotions/PromotionsScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import { NotificationDetailScreen } from '../screens/notifications/NotificationDetailScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { OrderDetailScreen } from '../screens/orders/OrderDetailScreen';
import { OrderTrackingScreen } from '../screens/orders/OrderTrackingScreen';
import { StaffManagementScreen } from '../screens/agency/StaffManagementScreen';
import { AccountTypeSwitchScreen } from '../screens/agency/AccountTypeSwitchScreen';
import { LoyaltyScreen } from '../screens/loyalty/LoyaltyScreen';
import { AgencyRebateScreen } from '../screens/rebate/AgencyRebateScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const renderCustomTabBar = (props: any) => <CustomTabBar2 {...props} />;

function HomeTabs() {
  return (
    <Tab.Navigator
      tabBar={renderCustomTabBar}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Trang chủ' }} />
      <Tab.Screen name="Categories" component={CategoryListScreen} options={{ tabBarLabel: 'Danh mục' }} />
      <Tab.Screen name="Cart" component={CartScreen} options={{ tabBarLabel: 'Giỏ hàng' }} />
      <Tab.Screen name="Debt" component={DebtScreen} options={{ tabBarLabel: 'Công nợ' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Cá nhân' }} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { isAuthenticated, isLoading, agencyType } = useAuth();
  const { registerPushTapHandler } = useNotifications();
  const isRetail = agencyType === 'RETAIL';
  const navigationRef = useNavigationContainerRef<Record<string, object | undefined>>();

  useEffect(() => {
    return registerPushTapHandler((data) => {
      if (navigationRef.isReady()) {
        navigateFromNotification(
          (screen, params) => (navigationRef as any).navigate(screen, params),
          {
            id: data.notificationId ? Number(data.notificationId) : undefined,
            hasRichContent: Boolean(data.hasRichContent),
            referenceType: data.referenceType,
            referenceId: data.referenceId ? Number(data.referenceId) : undefined,
            deepLinkScreen: data.deepLinkScreen,
          },
        );
      }
    });
  }, [registerPushTapHandler, navigationRef]);
  const [currentRoute, setCurrentRoute] = useState<{
    name: string | null;
    params?: Record<string, any>;
  }>({ name: null });

  const syncCurrentRoute = () => {
    const route = navigationRef.getCurrentRoute();
    if (route?.name) {
      setCurrentRoute({
        name: route.name,
        params: route.params as Record<string, any> | undefined,
      });
    }
  };

  if (isLoading) return null;

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={syncCurrentRoute}
      onStateChange={syncCurrentRoute}
    >
      <GuideOverlay />
      <NotificationToast navigationRef={navigationRef} />
      <BannerHost
        navigationRef={navigationRef}
        currentRouteName={currentRoute.name}
        currentRouteParams={currentRoute.params}
      />
      <Stack.Navigator
        key={isAuthenticated ? 'auth' : 'guest'}
        screenOptions={{
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Đăng ký' }} />
          </>
        ) : (
          <>
            {!isRetail && (
              <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
            )}
            <Stack.Screen name="MainTabs" component={HomeTabs} options={{ headerShown: false, title: '' }} />
            <Stack.Screen
              name="CategoryList"
              component={CategoryListScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="OpenCategories"
              component={OpenCategoriesScreen}
              options={{ title: 'Mở thêm danh mục' }}
            />
            <Stack.Screen
              name="CategoryProducts"
              component={CategoryProductsScreen}
              options={{ title: 'Sản phẩm' }}
            />
            <Stack.Screen
              name="ProductList"
              component={ProductListScreen}
              options={{ title: 'Sản phẩm' }}
            />
            <Stack.Screen
              name="ProductDetail"
              component={ProductDetailScreen}
              options={{ title: 'Chi tiết sản phẩm' }}
            />
            <Stack.Screen
              name="FavoriteProducts"
              component={FavoriteProductsScreen}
              options={{ title: 'Sản phẩm yêu thích' }}
            />
            <Stack.Screen
              name="Promotions"
              component={PromotionsScreen}
              options={{ title: 'Khuyến mãi' }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ title: 'Thông báo' }}
            />
            <Stack.Screen
              name="NotificationDetail"
              component={NotificationDetailScreen}
              options={{ title: 'Chi tiết thông báo' }}
            />
            <Stack.Screen
              name="Checkout"
              component={CheckoutScreen}
              options={{ title: 'Xác nhận giỏ hàng' }}
            />
            <Stack.Screen
              name="OrderDetail"
              component={OrderDetailScreen}
              options={{ title: 'Chi tiết đơn hàng' }}
            />
            <Stack.Screen
              name="OrderTracking"
              component={OrderTrackingScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="StaffManagement"
              component={StaffManagementScreen}
              options={{ title: 'Quản lý nhân viên' }}
            />
            <Stack.Screen
              name="AccountTypeSwitch"
              component={AccountTypeSwitchScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Loyalty"
              component={LoyaltyScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AgencyRebate"
              component={AgencyRebateScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
