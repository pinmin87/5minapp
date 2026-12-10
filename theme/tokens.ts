// theme/tokens.ts (Fiverr iOS-Inspired Color Palette, Typography Scale & Spacing Tokens)
import { useWindowDimensions } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  border: string;
  borderStrong: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandText: string;
  brandSoft: string;
  brandBorder: string;
  accentPrice: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  whatsapp: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabPillActive: string;
  tabIconActive: string;
  tabIconInactive: string;
}

export const LIGHT_COLORS: ThemeColors = {
  mode: 'light',
  bg: '#F7F7F7',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F5F5F5',
  headerBg: '#FFFFFF',
  headerText: '#222325',
  headerSubtext: '#62646A',
  border: '#E4E5E7',
  borderStrong: '#DADBDD',
  divider: '#EFEFEF',
  text: '#222325',
  textSecondary: '#62646A',
  textMuted: '#95979D',
  brand: '#FDCB02',
  brandText: '#18181B',
  brandSoft: '#FEF9C3',
  brandBorder: '#FDCB02',
  accentPrice: '#222325',
  success: '#15803D',
  successSoft: '#E6F7EE',
  danger: '#E11D48',
  dangerSoft: '#FFF1F2',
  whatsapp: '#25D366',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E4E5E7',
  tabPillActive: '#FEF9C3',
  tabIconActive: '#18181B',
  tabIconInactive: '#222325',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  bg: '#0D0D0F',
  surface: '#161619',
  surfaceElevated: '#1E1E22',
  surfaceMuted: '#242429',
  headerBg: '#121215',
  headerText: '#F5F5F7',
  headerSubtext: '#A1A1AA',
  border: '#27272C',
  borderStrong: '#3A3A42',
  divider: '#222227',
  text: '#F5F5F7',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  brand: '#FDCB02',
  brandText: '#18181B',
  brandSoft: 'rgba(253, 203, 2, 0.14)',
  brandBorder: 'rgba(253, 203, 2, 0.45)',
  accentPrice: '#FDCB02',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  danger: '#FB7185',
  dangerSoft: 'rgba(244, 63, 94, 0.16)',
  whatsapp: '#25D366',
  tabBarBg: '#222226',
  tabBarBorder: '#3F3F46',
  tabPillActive: '#38383E',
  tabIconActive: '#FDCB02',
  tabIconInactive: '#D4D4D8',
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const TYPO = {
  pageTitle: { fontSize: 22, fontWeight: '800' as const, letterSpacing: -0.4 },
  sectionTitle: { fontSize: 20, fontWeight: '800' as const, letterSpacing: -0.3 },
  listTitle: { fontSize: 16, fontWeight: '700' as const, lineHeight: 21 },
  listSub: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  gigTitle: { fontSize: 15, fontWeight: '500' as const, lineHeight: 21 },
  price: { fontSize: 16, fontWeight: '800' as const, letterSpacing: -0.2 },
  meta: { fontSize: 12, fontWeight: '500' as const },
};

export function useResponsiveUI() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1080;
  const isDesktop = width >= 1080;

  const containerMaxWidth = 1140;
  const formMaxWidth = 780;
  const gridColumns = isDesktop ? 4 : isTablet ? 3 : 2;
  const bottomSafeSpace = 130;

  return {
    width,
    isMobile,
    isTablet,
    isDesktop,
    containerMaxWidth,
    formMaxWidth,
    gridColumns,
    bottomSafeSpace,
  };
}