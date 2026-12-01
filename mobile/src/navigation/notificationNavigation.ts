import { Linking } from 'react-native';
import type { NotificationDTO } from '../types';

const TAB_SCREENS = new Set(['Home', 'Categories', 'Cart', 'Debt', 'Profile']);

export function navigateFromNotification(
  navigate: (screen: string, params?: any) => void,
  item: Partial<NotificationDTO> & { notificationId?: number },
) {
  const notifId = item.id ?? item.notificationId;

  // 1. Rich campaign notifications open NotificationDetailScreen
  if (item.hasRichContent && notifId) {
    navigate('NotificationDetail', { notificationId: Number(notifId) });
    return;
  }

  // 2. Explicit URL action
  const actionType = item.metadata?.actionType;
  const actionTarget = item.metadata?.actionTarget;
  if (actionType === 'URL' && typeof actionTarget === 'string' && actionTarget.startsWith('http')) {
    Linking.openURL(actionTarget).catch(() => {});
    return;
  }

  // 3. Route by referenceType / deepLinkScreen
  const refType = (item.referenceType || '').toUpperCase();
  const refId = item.referenceId ? Number(item.referenceId) : undefined;
  const screen = item.deepLinkScreen;

  if (refType === 'ORDER' && refId) {
    navigate('OrderDetail', { orderId: refId });
    return;
  }

  if (refType === 'PRODUCT' && refId) {
    navigate('ProductDetail', { productId: refId });
    return;
  }

  if (refType === 'CATEGORY' && refId) {
    navigate('CategoryProducts', { categoryId: refId });
    return;
  }

  if (refType === 'TYPE_SWITCH' || screen === 'AccountTypeSwitch') {
    navigate('AccountTypeSwitch');
    return;
  }

  if (
    refType === 'DEBT_TRANSACTION' ||
    refType === 'OVERDUE_DEBT' ||
    refType === 'GUARANTEE' ||
    refType === 'CREDIT_LIMIT' ||
    screen === 'Debt'
  ) {
    navigate('MainTabs', { screen: 'Debt' });
    return;
  }

  if (screen) {
    if (TAB_SCREENS.has(screen)) {
      navigate('MainTabs', { screen });
    } else if (screen === 'NotificationDetail' && notifId) {
      navigate('NotificationDetail', { notificationId: Number(notifId) });
    } else {
      navigate(screen);
    }
    return;
  }

  if (notifId) {
    navigate('NotificationDetail', { notificationId: Number(notifId) });
  }
}
