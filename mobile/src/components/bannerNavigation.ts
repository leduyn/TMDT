import { Linking } from 'react-native';
import { bannerApi, type BannerRuntimeDTO, type BannerSlideDTO } from '../api/banner';

const TAB_SCREENS = new Set(['Home', 'Categories', 'Cart', 'Debt', 'Profile']);

export async function handleBannerAction(
  banner: BannerRuntimeDTO,
  navigate: (screen: string, params?: any) => void,
  slide?: BannerSlideDTO | null,
) {
  bannerApi.track(banner.id, 'CLICK', slide?.id);

  const actionType = slide?.actionType || banner.actionType;
  const target = (slide?.actionTarget ?? banner.actionTarget)?.trim();
  switch (actionType) {
    case 'URL':
      if (target) {
        try {
          await Linking.openURL(target);
        } catch {
          // ignore invalid URL
        }
      }
      break;
    case 'PRODUCT':
      if (target && !isNaN(Number(target))) {
        navigate('ProductDetail', { productId: Number(target) });
      }
      break;
    case 'CATEGORY':
      if (target && !isNaN(Number(target))) {
        navigate('CategoryProducts', { categoryId: Number(target) });
      }
      break;
    case 'PROMOTION':
      navigate('Promotions');
      break;
    case 'SCREEN':
      if (target) {
        if (TAB_SCREENS.has(target)) {
          navigate('MainTabs', { screen: target });
        } else {
          navigate(target);
        }
      }
      break;
    default:
      break;
  }
}

