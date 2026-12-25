// theme/tokens.ts (Upwork Web Typography Stack + Unified Size Scale + Layout Tokens & Color Palette)
import { Platform, useWindowDimensions } from 'react-native';

export type ThemeMode = 'light' | 'dark';

// Upwork Web-inspired neo-grotesque stack
export const FONT_SANS = Platform.select({
  web: '"Neue Montreal", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

// Backward-compatible alias so any existing import of FONT_FIVERR stays valid
export const FONT_FIVERR = FONT_SANS;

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
  // Unified size scale with Upwork Web restrained weights & tight negative tracking (mobile base + desktop >= 1024px)
  h1: { fontFamily: FONT_SANS, fontSize: 32, fontWeight: '500' as const, lineHeight: 38, letterSpacing: -1.0 },
  h1Desktop: { fontFamily: FONT_SANS, fontSize: 48, fontWeight: '500' as const, lineHeight: 54, letterSpacing: -1.6 },
  h2: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500' as const, lineHeight: 30, letterSpacing: -0.6 },
  h2Desktop: { fontFamily: FONT_SANS, fontSize: 32, fontWeight: '500' as const, lineHeight: 38, letterSpacing: -0.9 },
  h3: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '500' as const, lineHeight: 24, letterSpacing: -0.3 },
  h3Desktop: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500' as const, lineHeight: 26, letterSpacing: -0.4 },
  body: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyDesktop: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  ui: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  uiDesktop: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '400' as const, lineHeight: 21 },
  button: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },

  // Legacy aliases preserved for existing screens (using Upwork Web font & weights)
  pageTitle: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500' as const, lineHeight: 30, letterSpacing: -0.6 },
  sectionTitle: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500' as const, lineHeight: 30, letterSpacing: -0.6 },
  listTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600' as const, lineHeight: 22, letterSpacing: -0.2 },
  listSub: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  gigTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500' as const, lineHeight: 22, letterSpacing: -0.1 },
  price: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600' as const, lineHeight: 22, letterSpacing: -0.2 },
  meta: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
};

export function useResponsiveUI() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  const containerMaxWidth = 1200;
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