// theme/tokens.ts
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
  tabIconInactive: string;
}

export const LIGHT_COLORS: ThemeColors = {
  mode: 'light',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  headerBg: '#18181B',
  headerText: '#FFFFFF',
  headerSubtext: '#CBD5E1',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  brand: '#FDCB02',
  brandText: '#18181B',
  brandSoft: '#FEF9C3',
  brandBorder: '#FDCB02',
  accentPrice: '#0F172A',
  success: '#15803D',
  successSoft: '#DCFCE7',
  danger: '#E11D48',
  dangerSoft: '#FFF1F2',
  whatsapp: '#25D366',
  tabBarBg: '#1C1C1E',
  tabBarBorder: '#2E2E32',
  tabPillActive: '#323236',
  tabIconInactive: '#E5E7EB',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  bg: '#09090B',
  surface: '#141417',
  surfaceElevated: '#1E1E22',
  surfaceMuted: '#27272A',
  headerBg: '#121215',
  headerText: '#FAFAFA',
  headerSubtext: '#A1A1AA',
  border: '#27272A',
  borderStrong: '#3F3F46',
  text: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  brand: '#FDCB02',
  brandText: '#18181B',
  brandSoft: 'rgba(253, 203, 2, 0.14)',
  brandBorder: 'rgba(253, 203, 2, 0.45)',
  accentPrice: '#FDCB02',
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.15)',
  danger: '#FB7185',
  dangerSoft: 'rgba(244, 63, 94, 0.15)',
  whatsapp: '#25D366',
  tabBarBg: '#222226',
  tabBarBorder: '#3F3F46',
  tabPillActive: '#38383E',
  tabIconInactive: '#D4D4D8',
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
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