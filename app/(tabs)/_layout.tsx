// app/(tabs)/_layout.tsx (Auth-Aware Web Navigation: Dynamic App Logo in Desktop Sidebar + Logged-Out Landing Hides Desktop Sidebar + Logged-In Web Home & Logo Route Directly to Search + 5/4 Deduplicated Tabs + Hover Flyout Menus with Profile Sign Out + Mobile/Tablet/Native Preserved)
import { router, Tabs, usePathname } from 'expo-router';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, ThemeProvider, useTheme } from '../../theme';

const g = global as any;
if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
  g.CatDoesStore = {};
}
if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
if (typeof g.CatDoesStore.setRole !== 'function') {
  g.CatDoesStore.setRole = function setRole(newRole: 'buyer' | 'seller') {
    this.role = newRole;
    (this.listeners || []).forEach((l: any) => {
      try {
        l(newRole);
      } catch {}
    });
  };
}
if (typeof g.CatDoesStore.subscribe !== 'function') {
  g.CatDoesStore.subscribe = function subscribe(listener: any) {
    if (!Array.isArray(this.listeners)) this.listeners = [];
    this.listeners.push(listener);
    return () => {
      this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
    };
  };
}

// Optional hook for future native iOS/Android builds (pass e.nativeEvent.contentOffset.y from onScroll)
if (!Array.isArray(g.CatDoesStore.scrollListeners)) {
  g.CatDoesStore.scrollListeners = [];
}

export function notifyTabBarScroll(offsetY: number) {
  const listeners = g.CatDoesStore?.scrollListeners;
  if (Array.isArray(listeners)) {
    listeners.forEach((fn: (y: number) => void) => fn(offsetY));
  }
}

const SIDEBAR_WIDTH = 80;
const FLYOUT_CLOSE_DELAY_MS = 140;
const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
const APP_ICON_CACHE_KEY = '5min_custom_app_icon_v1';
const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

type GlyphKind = 'home' | 'inbox' | 'search' | 'workspace' | 'orders' | 'profile';
type AppRole = 'buyer' | 'seller';

type TabDef = {
  name: string;
  kind: GlyphKind;
  label: string;
  showBadge?: boolean;
};

type FlyoutEntry =
  | {
      type: 'item';
      id: string;
      label: string;
      isRoleSwitch?: boolean;
      isDanger?: boolean;
      onPress: () => void;
    }
  | {
      type: 'divider';
      id: string;
    };

type DeviceTier =
  | 'small_phone'
  | 'standard_phone'
  | 'phone_landscape'
  | 'large_phone'
  | 'tablet'
  | 'desktop';

interface ViewportState {
  width: number;
  height: number;
  ready: boolean;
}

interface DeviceTabProfile {
  tier: DeviceTier;
  positionMode: 'top' | 'bottom';
  canMinimize: boolean;
  barHeight: number;
  minimizedSize: number;
  pillSize: number;
  glyphSize: number;
  expandedLeft: number;
  expandedWidth: number;
  minimizedLeft: number;
  horizontalPadding: number;
  bottomInset: number;
  topInset: number;
  webBottomCss: string;
  webTopCss: string;
  scrollTriggerPx: number;
  minContainerPx: number;
  minScrollableGapPx: number;
  expandCooldownMs: number;
  minimizeDurationMs: number;
  expandSpringSpeed: number;
}

// Logged-out Mobile Web & Native iOS/Android: original 5 tabs
const VISIBLE_TABS: TabDef[] = [
  { name: 'index', kind: 'home', label: 'Home' },
  { name: 'inbox', kind: 'inbox', label: 'Inbox', showBadge: true },
  { name: 'search', kind: 'search', label: 'Search' },
  { name: 'orders', kind: 'orders', label: 'Orders' },
  { name: 'two', kind: 'profile', label: 'Profile' },
];

// Logged-in Mobile / Tablet Web: Search acts as Home (no duplicate button)
const MOBILE_WEB_LOGGED_IN_TABS: TabDef[] = [
  { name: 'search', kind: 'home', label: 'Home' },
  { name: 'inbox', kind: 'inbox', label: 'Inbox', showBadge: true },
  { name: 'orders', kind: 'orders', label: 'Orders' },
  { name: 'two', kind: 'profile', label: 'Profile' },
];

// Logged-out Web Desktop (>= 1024px non-touch, when browsing inner pages like /search): 6 tabs
const DESKTOP_VISIBLE_TABS: TabDef[] = [
  { name: 'index', kind: 'home', label: 'Home' },
  { name: 'inbox', kind: 'inbox', label: 'Inbox', showBadge: true },
  { name: 'search', kind: 'search', label: 'Search' },
  { name: 'workspace', kind: 'workspace', label: 'Buyer' },
  { name: 'orders', kind: 'orders', label: 'Orders' },
  { name: 'two', kind: 'profile', label: 'Profile' },
];

// Logged-in Web Desktop: Search acts as Home (no duplicate button); `workspace` switches Buyer/Provider dynamically
const DESKTOP_LOGGED_IN_TABS: TabDef[] = [
  { name: 'search', kind: 'home', label: 'Home' },
  { name: 'inbox', kind: 'inbox', label: 'Inbox', showBadge: true },
  { name: 'workspace', kind: 'workspace', label: 'Buyer' },
  { name: 'orders', kind: 'orders', label: 'Orders' },
  { name: 'two', kind: 'profile', label: 'Profile' },
];

const getFlyoutEntries = (
  tabName: string,
  role: AppRole,
  onNavigate: (action: () => void) => void,
  onSwitchRole: (next: AppRole) => void,
  isLoggedIn = false,
  onSignOut?: () => void
): FlyoutEntry[] => {
  const pushHubView = (pathname: '/(tabs)/workspace' | '/(tabs)/two', openView: string) => {
    onNavigate(() => {
      router.push({
        pathname: pathname as any,
        params: { openView, t: String(Date.now()) },
      });
    });
  };

  if (tabName === 'workspace') {
    if (role === 'buyer') {
      return [
        { type: 'item', id: 'post_job', label: 'Post a Job', onPress: () => onNavigate(() => router.push('/post-brief')) },
        { type: 'item', id: 'all_jobs', label: 'All Jobs', onPress: () => pushHubView('/(tabs)/workspace', 'all_jobs') },
        { type: 'item', id: 'my_orders', label: 'My Orders', onPress: () => onNavigate(() => router.push('/(tabs)/orders')) },
        { type: 'item', id: 'saved', label: 'Saved', onPress: () => onNavigate(() => router.push('/saved')) },
        { type: 'divider', id: 'div_buyer_role' },
        { type: 'item', id: 'switch_provider', label: 'Switch to Provider', isRoleSwitch: true, onPress: () => onSwitchRole('seller') },
      ];
    }
    return [
      { type: 'item', id: 'pro_sub', label: 'Pro Subscription', onPress: () => onNavigate(() => router.push('/upgrade-pro')) },
      { type: 'item', id: 'my_ads', label: 'My Ads Manager', onPress: () => onNavigate(() => router.push('/my-ads')) },
      { type: 'item', id: 'job_board', label: 'Job Board (Leads)', onPress: () => pushHubView('/(tabs)/workspace', 'seller_job_board') },
      { type: 'item', id: 'manage_services', label: 'Manage Services', onPress: () => pushHubView('/(tabs)/workspace', 'seller_services') },
      { type: 'item', id: 'earnings', label: 'Earnings', onPress: () => pushHubView('/(tabs)/workspace', 'seller_earnings') },
      { type: 'divider', id: 'div_provider_role' },
      { type: 'item', id: 'switch_buyer', label: 'Switch to Buyer', isRoleSwitch: true, onPress: () => onSwitchRole('buyer') },
    ];
  }

  if (tabName === 'two') {
    const profileEntry: FlyoutEntry =
      role === 'buyer'
        ? { type: 'item', id: 'buyer_profile', label: 'Profile', onPress: () => pushHubView('/(tabs)/two', 'buyer_profile') }
        : { type: 'item', id: 'provider_profile', label: 'Provider Profile', onPress: () => onNavigate(() => router.push('/become-seller')) };

    const entries: FlyoutEntry[] = [
      profileEntry,
      { type: 'item', id: 'account_settings', label: 'Account settings', onPress: () => pushHubView('/(tabs)/two', 'account_settings') },
      { type: 'item', id: 'billing_payments', label: 'Billing and payments', onPress: () => pushHubView('/(tabs)/two', 'billing_payments') },
    ];

    if (isLoggedIn && onSignOut) {
      entries.push(
        { type: 'divider', id: 'div_profile_signout' },
        { type: 'item', id: 'sign_out', label: 'Sign out', isDanger: true, onPress: onSignOut }
      );
    }

    return entries;
  }

  return [];
};

const estimateFlyoutHeight = (entries: FlyoutEntry[]) =>
  entries.reduce((sum, entry) => sum + (entry.type === 'divider' ? 13 : 42), 20);

// Read real browser viewport after mount so SSR width=0 never locks inline styles to 48px
function useViewportSize(): ViewportState {
  const nativeDim = useWindowDimensions();
  const [webSize, setWebSize] = useState<ViewportState>({
    width: 0,
    height: 0,
    ready: false,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const readSize = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      const h = window.innerHeight || document.documentElement?.clientHeight || 0;
      if (w > 0 && h > 0) {
        setWebSize({ width: w, height: h, ready: true });
      }
    };
    readSize();
    window.addEventListener('resize', readSize);
    window.addEventListener('orientationchange', readSize);
    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === 'function') {
      vv.addEventListener('resize', readSize);
    }
    return () => {
      window.removeEventListener('resize', readSize);
      window.removeEventListener('orientationchange', readSize);
      if (vv && typeof vv.removeEventListener === 'function') {
        vv.removeEventListener('resize', readSize);
      }
    };
  }, []);

  if (Platform.OS === 'web') {
    return webSize;
  }
  return { width: nativeDim.width, height: nativeDim.height, ready: nativeDim.width > 0 };
}

// Hydration-safe web touch detection (distinguishes real iPad / mobile vs MacBook trackpad)
function useIsTouchWeb(): boolean {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => {
      try {
        const coarse = mq.matches;
        const noHover = window.matchMedia?.('(hover: none)')?.matches;
        setIsTouch(Boolean(coarse || (noHover && (navigator.maxTouchPoints || 0) > 0)));
      } catch {
        setIsTouch(false);
      }
    };
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(update);
      return () => mq.removeListener(update);
    }
  }, []);

  return isTouch;
}

// Hydration-safe PWA standalone mode detection (for iPhone Add-to-Home-Screen safe-area spacing)
function useIsStandalonePWA(): boolean {
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const mediaStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches;
      const iosStandalone = (window.navigator as any)?.standalone === true;
      setStandalone(Boolean(mediaStandalone || iosStandalone));
    } catch {
      setStandalone(false);
    }
  }, []);

  return standalone;
}

function getDeviceTabProfile(
  width: number,
  height: number,
  isTouchWeb: boolean,
  isStandalonePWA: boolean,
  isHomeRoute: boolean
): DeviceTabProfile {
  const safeW = width > 0 ? width : 390;
  const safeH = height > 0 ? height : 844;
  const isNativeTouch = Platform.OS === 'ios' || Platform.OS === 'android';
  const isTouchDevice = isNativeTouch || isTouchWeb;
  const isPhoneLandscape = safeH < 520 && safeW < 960;

  // 1. Small Phone (< 390px, e.g. iPhone SE / mini) — UNCHANGED
  if (safeW < 390) {
    const sideInset = 14;
    const barHeight = 48;
    return {
      tier: 'small_phone',
      positionMode: 'bottom',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 36,
      glyphSize: 19,
      expandedLeft: sideInset,
      expandedWidth: Math.max(220, safeW - sideInset * 2),
      minimizedLeft: sideInset,
      horizontalPadding: 4,
      bottomInset: Platform.OS === 'ios' ? 14 : 10,
      topInset: 0,
      webBottomCss: isStandalonePWA
        ? 'max(14px, env(safe-area-inset-bottom, 0px))'
        : 'max(10px, env(safe-area-inset-bottom, 0px))',
      webTopCss: '',
      scrollTriggerPx: 10,
      minContainerPx: 180,
      minScrollableGapPx: 32,
      expandCooldownMs: 520,
      minimizeDurationMs: 190,
      expandSpringSpeed: 19,
    };
  }

  // 2. Standard Phone (390px – 479px, e.g. iPhone 14/15/16) — UNCHANGED
  if (safeW < 480) {
    const sideInset = 22;
    const barHeight = 52;
    return {
      tier: 'standard_phone',
      positionMode: 'bottom',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 38,
      glyphSize: 21,
      expandedLeft: sideInset,
      expandedWidth: Math.max(260, safeW - sideInset * 2),
      minimizedLeft: 20,
      horizontalPadding: 6,
      bottomInset: Platform.OS === 'ios' ? 16 : 12,
      topInset: 0,
      webBottomCss: isStandalonePWA
        ? 'max(16px, env(safe-area-inset-bottom, 0px))'
        : 'max(12px, env(safe-area-inset-bottom, 0px))',
      webTopCss: '',
      scrollTriggerPx: 12,
      minContainerPx: 220,
      minScrollableGapPx: 36,
      expandCooldownMs: 550,
      minimizeDurationMs: 210,
      expandSpringSpeed: 18,
    };
  }

  // 3. Phone Landscape (rotated phone, e.g. 844×390 or 932×430) — UNCHANGED
  if (isPhoneLandscape) {
    const barHeight = 46;
    const expandedWidth = Math.min(400, Math.max(260, safeW - 88));
    return {
      tier: 'phone_landscape',
      positionMode: 'bottom',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 34,
      glyphSize: 19,
      expandedLeft: Math.max(24, (safeW - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 32,
      horizontalPadding: 8,
      bottomInset: Platform.OS === 'ios' ? 10 : 8,
      topInset: 0,
      webBottomCss: 'max(10px, env(safe-area-inset-bottom, 0px))',
      webTopCss: '',
      scrollTriggerPx: 8,
      minContainerPx: 140,
      minScrollableGapPx: 24,
      expandCooldownMs: 600,
      minimizeDurationMs: 180,
      expandSpringSpeed: 20,
    };
  }

  // 4. Large Phone / Foldable (480px – 767px) — UNCHANGED
  if (safeW < 768) {
    const barHeight = 54;
    const expandedWidth = Math.min(420, Math.max(280, safeW - 48));
    return {
      tier: 'large_phone',
      positionMode: 'bottom',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 40,
      glyphSize: 21,
      expandedLeft: Math.max(20, (safeW - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 20,
      horizontalPadding: 8,
      bottomInset: Platform.OS === 'ios' ? 18 : 14,
      topInset: 0,
      webBottomCss: isStandalonePWA
        ? 'max(18px, env(safe-area-inset-bottom, 0px))'
        : 'max(14px, env(safe-area-inset-bottom, 0px))',
      webTopCss: '',
      scrollTriggerPx: 14,
      minContainerPx: 240,
      minScrollableGapPx: 40,
      expandCooldownMs: 580,
      minimizeDurationMs: 220,
      expandSpringSpeed: 17,
    };
  }

  // 5. Tablet Portrait (768px – 1023px) & Touch Tablet Landscape (iPad / iPad Pro ≤ 1366px) — UNCHANGED
  if (safeW < 1024 || (isTouchDevice && safeW <= 1366)) {
    const barHeight = 56;
    const expandedWidth = Math.min(460, Math.max(300, safeW - 64));
    return {
      tier: 'tablet',
      positionMode: 'bottom',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 42,
      glyphSize: 22,
      expandedLeft: Math.max(24, (safeW - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 24,
      horizontalPadding: 10,
      bottomInset: Platform.OS === 'ios' ? 22 : 18,
      topInset: 0,
      webBottomCss: 'max(18px, env(safe-area-inset-bottom, 0px))',
      webTopCss: '',
      scrollTriggerPx: isTouchDevice ? 22 : 28,
      minContainerPx: 300,
      minScrollableGapPx: 48,
      expandCooldownMs: 650,
      minimizeDurationMs: 240,
      expandSpringSpeed: 16,
    };
  }

  // 6. Desktop / Laptop (≥ 1024px non-touch) — On Web, rendered as Upwork-style left sidebar rail
  const isWideDesktop = safeW >= 1440;
  const barHeight = isWideDesktop ? 48 : 46;
  const expandedWidth = isWideDesktop ? 268 : 250;
  const topInset = isHomeRoute ? (isWideDesktop ? 24 : 23) : isWideDesktop ? 12 : 11;

  return {
    tier: 'desktop',
    positionMode: 'top',
    canMinimize: false,
    barHeight,
    minimizedSize: barHeight,
    pillSize: isWideDesktop ? 36 : 34,
    glyphSize: isWideDesktop ? 19 : 18,
    expandedLeft: Math.max(24, Math.round((safeW - expandedWidth) / 2)),
    expandedWidth,
    minimizedLeft: Math.max(24, Math.round((safeW - barHeight) / 2)),
    horizontalPadding: 6,
    bottomInset: 0,
    topInset,
    webBottomCss: '',
    webTopCss: `${topInset}px`,
    scrollTriggerPx: 9999,
    minContainerPx: 9999,
    minScrollableGapPx: 9999,
    expandCooldownMs: 0,
    minimizeDurationMs: 0,
    expandSpringSpeed: 18,
  };
}

// 1.5px thin-line SVG icons used exclusively inside the Web Desktop sidebar rail
function SidebarSvgIcon({
  kind,
  color,
  size = 20,
  role = 'buyer',
}: {
  kind: GlyphKind;
  color: string;
  size?: number;
  role?: AppRole;
}) {
  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const roleShapes =
    role === 'seller'
      ? [
          // Briefcase icon for Provider
          rect(2.5, 7, 19, 13.5, 2.2, '1'),
          p('M8.5 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2', '2'),
          p('M2.5 12h19', '3'),
        ]
      : [
          // Shopping bag icon for Buyer
          p('M5.5 8h13l-1 11a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8L5.5 8z', '1'),
          p('M9 8V6a3 3 0 0 1 6 0v2', '2'),
        ];

  const shapes: Record<GlyphKind, any[]> = {
    home: [
      p('M3 10.5L12 3l9 7.5', '1'),
      p('M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5', '2'),
      p('M9 21v-6h6v6', '3'),
    ],
    inbox: [
      rect(3, 5, 18, 14, 2.2, '1'),
      p('M3.5 7l8.5 6 8.5-6', '2'),
    ],
    search: [
      c(11, 11, 7, '1'),
      p('M20 20l-3.5-3.5', '2'),
    ],
    workspace: roleShapes,
    orders: [
      rect(4, 3, 16, 18, 2.2, '1'),
      p('M8 8.5h8', '2'),
      p('M8 12.5h8', '3'),
      p('M8 16.5h5', '4'),
    ],
    profile: [
      c(12, 8, 3.8, '1'),
      p('M4.5 20a7.5 7.5 0 0 1 15 0', '2'),
    ],
  };

  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    shapes[kind]
  );
}

// Upwork-style fixed left sidebar rail with hover flyout menus for Web Desktop (>= 1024px non-touch)
function DesktopSidebarRail({
  state,
  navigation,
  role,
  isLoggedIn,
  appIconUrl,
}: {
  state: any;
  navigation: any;
  role: AppRole;
  isLoggedIn: boolean;
  appIconUrl: string;
}) {
  const { colors, isDark } = useTheme();
  const [hoveredTab, setHoveredTab] = useState<string | null>(null);
  const [openFlyout, setOpenFlyout] = useState<{ tabName: string; top: number } | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [logoHovered, setLogoHovered] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const itemRefs = useRef<Record<string, any>>({});
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanAppIconUrl = (appIconUrl || '').trim();
  const visibleTabs = isLoggedIn ? DESKTOP_LOGGED_IN_TABS : DESKTOP_VISIBLE_TABS;
  const homeRouteName = isLoggedIn ? 'search' : 'index';

  useEffect(() => {
    setLogoFailed(false);
  }, [cleanAppIconUrl]);

  const railBg = isDark ? '#121215' : '#F7F7F7';
  const railBorder = isDark ? colors.border : '#E5E7EB';
  const activeBoxBg = isDark ? colors.tabPillActive : '#FEF9C3';
  const hoverBoxBg = isDark ? '#24242A' : '#E5E7EB';
  const activeIconColor = isDark ? '#FDCB02' : '#18181B';
  const inactiveIconColor = isDark ? '#A1A1AA' : '#404145';
  const activeLabelColor = isDark ? '#FDCB02' : '#18181B';
  const inactiveLabelColor = isDark ? '#A1A1AA' : '#5E5E5E';

  const flyoutBg = isDark ? '#1B1B20' : '#FFFFFF';
  const flyoutBorder = isDark ? '#2E2E36' : '#E5E7EB';
  const flyoutText = isDark ? '#F4F4F5' : '#18181B';
  const flyoutItemHoverBg = isDark ? '#27272E' : '#F3F4F6';
  const flyoutDivider = isDark ? '#2E2E36' : '#EFEFEF';
  const flyoutSwitchColor = isDark ? '#FDCB02' : '#A16207';
  const flyoutDangerColor = isDark ? '#FB7185' : '#E11D48';
  const flyoutDangerHoverBg = isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2';

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeImmediately = useCallback(() => {
    cancelClose();
    setOpenFlyout(null);
    setHoveredTab(null);
    setHoveredItemId(null);
  }, [cancelClose]);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setOpenFlyout(null);
      setHoveredTab(null);
      setHoveredItemId(null);
      closeTimerRef.current = null;
    }, FLYOUT_CLOSE_DELAY_MS);
  }, [cancelClose]);

  const handleSignOutFromFlyout = useCallback(async () => {
    closeImmediately();
    try {
      await supabase.auth.signOut();
    } catch {}
    g.CatDoesStore.activeView = 'menu';
    g.CatDoesStore.workspaceActiveView = 'menu';
    g.CatDoesStore.setRole('buyer');
    delete g.CatDoesStore[PROFILE_CACHE_KEY];
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PROFILE_CACHE_KEY);
      } catch {}
    }
    router.replace('/' as any);
  }, [closeImmediately]);

  const computeFlyoutTop = useCallback(
    (tabName: string, entryList: FlyoutEntry[]) => {
      const winH = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const estH = estimateFlyoutHeight(entryList);
      const node = itemRefs.current[tabName];
      const rect = typeof node?.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : null;

      if (!rect) {
        const idx = Math.max(0, visibleTabs.findIndex((t) => t.name === tabName));
        const fallbackTop = 82 + idx * 68;
        return Math.max(12, Math.min(fallbackTop, winH - estH - 16));
      }

      // Align near the hovered item; clamp cleanly so lower items stay inside the viewport
      const preferBottomAlign = rect.top + estH > winH - 20;
      const rawTop = preferBottomAlign ? rect.bottom - estH + 4 : rect.top - 8;
      const maxTop = Math.max(12, winH - estH - 16);
      return Math.max(12, Math.min(Math.round(rawTop), maxTop));
    },
    [visibleTabs]
  );

  const handleTabMouseEnter = useCallback(
    (tabName: string) => {
      cancelClose();
      setHoveredTab(tabName);
      setHoveredItemId(null);
      const entries = getFlyoutEntries(
        tabName,
        role,
        () => {},
        () => {},
        isLoggedIn,
        handleSignOutFromFlyout
      );
      if (entries.length > 0) {
        const top = computeFlyoutTop(tabName, entries);
        setOpenFlyout({ tabName, top });
      } else {
        setOpenFlyout(null);
      }
    },
    [cancelClose, role, isLoggedIn, handleSignOutFromFlyout, computeFlyoutTop]
  );

  const handleFlyoutNavigate = useCallback(
    (action: () => void) => {
      closeImmediately();
      action();
    },
    [closeImmediately]
  );

  const handleSwitchRoleFromFlyout = useCallback(
    (nextRole: AppRole) => {
      g.CatDoesStore.setRole(nextRole);
      setHoveredItemId(null);
      setOpenFlyout((prev) => {
        if (!prev) return null;
        const nextEntries = getFlyoutEntries(
          prev.tabName,
          nextRole,
          () => {},
          () => {},
          isLoggedIn,
          handleSignOutFromFlyout
        );
        return nextEntries.length > 0
          ? { tabName: prev.tabName, top: computeFlyoutTop(prev.tabName, nextEntries) }
          : null;
      });
    },
    [isLoggedIn, handleSignOutFromFlyout, computeFlyoutTop]
  );

  // Close flyout on tab change, Escape key, or viewport resize
  useEffect(() => {
    closeImmediately();
  }, [state.index, closeImmediately]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeImmediately();
    };
    const onResize = () => closeImmediately();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [closeImmediately]);

  useEffect(() => () => cancelClose(), [cancelClose]);

  const navigateToRoute = (routeName: string) => {
    closeImmediately();
    const route = state.routes.find((r: any) => r.name === routeName);
    if (!route) return;
    const routeIndex = state.routes.indexOf(route);
    const isFocused = state.index === routeIndex;
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  const activeFlyoutEntries = useMemo(() => {
    if (!openFlyout) return [];
    return getFlyoutEntries(
      openFlyout.tabName,
      role,
      handleFlyoutNavigate,
      handleSwitchRoleFromFlyout,
      isLoggedIn,
      handleSignOutFromFlyout
    );
  }, [
    openFlyout,
    role,
    handleFlyoutNavigate,
    handleSwitchRoleFromFlyout,
    isLoggedIn,
    handleSignOutFromFlyout,
  ]);

  return (
    <>
      <View
        style={[
          styles.sidebarRail,
          {
            width: SIDEBAR_WIDTH,
            backgroundColor: railBg,
            borderRightColor: railBorder,
          },
          webStyle({
            position: 'fixed',
            top: 0,
            left: 0,
            bottom: 0,
            boxSizing: 'border-box',
            userSelect: 'none',
            overflowY: 'auto',
            overflowX: 'hidden',
          }),
        ]}
        {...(webStyle({
          onMouseLeave: scheduleClose,
        }) || {})}
      >
        {/* Top Brand Mark (synced with Control Panel -> Settings -> App Logo) */}
        <TouchableOpacity
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="5minute Home"
          onPress={() => navigateToRoute(homeRouteName)}
          style={[
            styles.sidebarLogoBtn,
            webStyle({
              cursor: 'pointer',
              transition: 'transform 140ms ease, opacity 140ms ease',
              transform: logoHovered ? [{ scale: 1.04 }] : [{ scale: 1 }],
            }),
          ]}
          {...(webStyle({
            onMouseEnter: () => {
              cancelClose();
              setLogoHovered(true);
              setOpenFlyout(null);
              setHoveredTab(null);
            },
            onMouseLeave: () => setLogoHovered(false),
          }) || {})}
        >
          {cleanAppIconUrl && !logoFailed ? (
            <Image
              source={{ uri: cleanAppIconUrl }}
              style={styles.sidebarLogoImg}
              resizeMode="cover"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <Text style={styles.sidebarLogoTxt}>5</Text>
          )}
        </TouchableOpacity>

        {/* Stacked Navigation Items */}
        <View style={styles.sidebarNavList}>
          {visibleTabs.map((tab) => {
            const route = state.routes.find((r: any) => r.name === tab.name);
            if (!route) return null;
            const routeIndex = state.routes.indexOf(route);
            const isFocused = state.index === routeIndex;
            const isFlyoutOwner = openFlyout?.tabName === tab.name;
            const isHovered = hoveredTab === tab.name || isFlyoutOwner;
            const displayLabel =
              tab.name === 'workspace' ? (role === 'seller' ? 'Provider' : 'Buyer') : tab.label;

            return (
              <View
                key={tab.name}
                ref={(node) => {
                  itemRefs.current[tab.name] = node;
                }}
                style={{ width: '100%' }}
                {...(webStyle({
                  onMouseEnter: () => handleTabMouseEnter(tab.name),
                  onMouseLeave: () => {
                    setHoveredTab((prev) => (prev === tab.name ? null : prev));
                    scheduleClose();
                  },
                }) || {})}
              >
                <TouchableOpacity
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={displayLabel}
                  accessibilityState={isFocused ? { selected: true } : {}}
                  onPress={() => navigateToRoute(tab.name)}
                  onLongPress={() =>
                    navigation.emit({
                      type: 'tabLongPress',
                      target: route.key,
                    })
                  }
                  style={[styles.sidebarItem, webStyle({ cursor: 'pointer' })]}
                >
                  <View
                    style={[
                      styles.sidebarIconBox,
                      isFocused && { backgroundColor: activeBoxBg },
                      !isFocused && isHovered && { backgroundColor: hoverBoxBg },
                      webStyle({ transition: 'background-color 140ms ease' }),
                    ]}
                  >
                    <SidebarSvgIcon
                      kind={tab.kind}
                      color={
                        isFocused
                          ? activeIconColor
                          : isHovered
                          ? isDark
                            ? '#F4F4F5'
                            : '#18181B'
                          : inactiveIconColor
                      }
                      size={20}
                      role={role}
                    />
                    {tab.showBadge && isLoggedIn && !isFocused && (
                      <View
                        style={[
                          styles.sidebarBadge,
                          { borderColor: isHovered ? hoverBoxBg : railBg },
                        ]}
                      >
                        <Text style={styles.badgeText}>1</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.sidebarLabel,
                      {
                        color: isFocused
                          ? activeLabelColor
                          : isHovered
                          ? isDark
                            ? '#F4F4F5'
                            : '#18181B'
                          : inactiveLabelColor,
                        fontWeight: isFocused ? '600' : '500',
                      },
                    ]}
                  >
                    {displayLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>

      {/* Hover Flyout Popover (rendered outside scrollable rail so overflowY never clips it) */}
      {openFlyout && activeFlyoutEntries.length > 0 && (
        <View
          style={[
            styles.flyoutBridgeWrap,
            {
              top: openFlyout.top,
              left: SIDEBAR_WIDTH - 2,
            },
            webStyle({
              position: 'fixed',
              zIndex: 10000,
            }),
          ]}
          {...(webStyle({
            onMouseEnter: cancelClose,
            onMouseLeave: scheduleClose,
          }) || {})}
        >
          <View
            style={[
              styles.flyoutCard,
              {
                backgroundColor: flyoutBg,
                borderColor: flyoutBorder,
              },
              webStyle({
                maxHeight: 'calc(100vh - 24px)',
                overflowY: 'auto',
                boxShadow: isDark
                  ? '0 14px 36px rgba(0, 0, 0, 0.58), 0 2px 8px rgba(0, 0, 0, 0.36)'
                  : '0 10px 30px rgba(24, 24, 27, 0.12), 0 2px 8px rgba(24, 24, 27, 0.05)',
              }),
            ]}
          >
            {activeFlyoutEntries.map((entry) => {
              if (entry.type === 'divider') {
                return (
                  <View
                    key={entry.id}
                    style={[styles.flyoutDivider, { backgroundColor: flyoutDivider }]}
                  />
                );
              }
              const isItemHovered = hoveredItemId === entry.id;
              return (
                <TouchableOpacity
                  key={entry.id}
                  activeOpacity={0.75}
                  accessibilityRole="menuitem"
                  onPress={entry.onPress}
                  style={[
                    styles.flyoutItem,
                    isItemHovered && {
                      backgroundColor: entry.isDanger ? flyoutDangerHoverBg : flyoutItemHoverBg,
                    },
                    webStyle({
                      cursor: 'pointer',
                      transition: 'background-color 120ms ease',
                    }),
                  ]}
                  {...(webStyle({
                    onMouseEnter: () => setHoveredItemId(entry.id),
                    onMouseLeave: () =>
                      setHoveredItemId((prev) => (prev === entry.id ? null : prev)),
                  }) || {})}
                >
                  <Text
                    style={[
                      styles.flyoutItemTxt,
                      {
                        color: entry.isDanger
                          ? flyoutDangerColor
                          : entry.isRoleSwitch
                          ? flyoutSwitchColor
                          : flyoutText,
                        fontWeight: entry.isDanger || entry.isRoleSwitch ? '500' : '400',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {entry.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </>
  );
}

function NavGlyph({
  kind,
  focused,
  size,
  activeColor,
  inactiveColor,
}: {
  kind: GlyphKind;
  focused: boolean;
  size: number;
  activeColor: string;
  inactiveColor: string;
}) {
  const color = focused ? activeColor : inactiveColor;
  const dim = Math.round(size * 0.78);
  const stroke = Math.max(1.7, size * 0.085);

  if (kind === 'home') {
    const roof = Math.round(dim * 0.56);
    return (
      <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View
          style={{
            position: 'absolute',
            top: 2,
            width: roof,
            height: roof,
            borderTopWidth: stroke,
            borderLeftWidth: stroke,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
          }}
        />
        <View
          style={{
            width: Math.round(dim * 0.72),
            height: Math.round(dim * 0.48),
            borderWidth: stroke,
            borderTopWidth: 0,
            borderColor: color,
            borderBottomLeftRadius: 2.5,
            borderBottomRightRadius: 2.5,
          }}
        />
      </View>
    );
  }

  if (kind === 'inbox') {
    return (
      <View
        style={{
          width: dim,
          height: Math.round(dim * 0.74),
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 3.5,
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: Math.round(dim * 0.62),
            height: Math.round(dim * 0.62),
            borderBottomWidth: stroke,
            borderRightWidth: stroke,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
            marginTop: -Math.round(dim * 0.36),
          }}
        />
      </View>
    );
  }

  if (kind === 'search') {
    const lens = Math.round(dim * 0.64);
    return (
      <View style={{ width: dim, height: dim, justifyContent: 'center', alignItems: 'center' }}>
        <View
          style={{
            width: lens,
            height: lens,
            borderRadius: lens / 2,
            borderWidth: stroke,
            borderColor: color,
            marginTop: -2,
            marginLeft: -2,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 2,
            right: 2,
            width: Math.round(dim * 0.34),
            height: stroke,
            backgroundColor: color,
            borderRadius: 2,
            transform: [{ rotate: '45deg' }],
          }}
        />
      </View>
    );
  }

  if (kind === 'orders') {
    return (
      <View
        style={{
          width: Math.round(dim * 0.76),
          height: dim,
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 3,
          paddingHorizontal: 3.5,
          paddingVertical: 4,
          justifyContent: 'space-around',
        }}
      >
        <View style={{ height: stroke, backgroundColor: color, borderRadius: 1, width: '100%' }} />
        <View style={{ height: stroke, backgroundColor: color, borderRadius: 1, width: '75%' }} />
      </View>
    );
  }

  const head = Math.round(dim * 0.36);
  return (
    <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <View
        style={{
          width: head,
          height: head,
          borderRadius: head / 2,
          borderWidth: stroke,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: Math.round(dim * 0.78),
          height: Math.round(dim * 0.36),
          borderTopWidth: stroke,
          borderLeftWidth: stroke,
          borderRightWidth: stroke,
          borderColor: color,
          borderTopLeftRadius: 7,
          borderTopRightRadius: 7,
        }}
      />
    </View>
  );
}

function FloatingTabBar({
  state,
  navigation,
  viewport,
  isTouchWeb,
  showDesktopSidebar,
  hideNavBar,
  role,
  isLoggedIn,
  appIconUrl,
}: any) {
  const isWeb = Platform.OS === 'web';
  const { colors, isDark } = useTheme();
  const isStandalonePWA = useIsStandalonePWA();

  const currentRouteName = state?.routes?.[state.index]?.name || 'index';
  const isHomeRoute = currentRouteName === 'index';

  const profile = useMemo(
    () =>
      getDeviceTabProfile(
        viewport.width,
        viewport.height,
        isTouchWeb,
        isStandalonePWA,
        isHomeRoute
      ),
    [viewport.width, viewport.height, isTouchWeb, isStandalonePWA, isHomeRoute]
  );

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [isMinimized, setIsMinimized] = useState(false);
  const [webTransitionsReady, setWebTransitionsReady] = useState(false);
  const isMinimizedRef = useRef(false);
  const ignoreScrollUntilRef = useRef(0);
  const lastScrollMapRef = useRef<WeakMap<object, number>>(new WeakMap());
  const lastNativeScrollYRef = useRef<number | null>(null);
  const collapseAnim = useRef(new Animated.Value(0)).current; // Used on Native iOS/Android only

  // Enable CSS transitions one frame after real viewport width is measured so initial paint never slides
  useEffect(() => {
    if (!isWeb || !viewport.ready) return;
    const raf = requestAnimationFrame(() => setWebTransitionsReady(true));
    return () => cancelAnimationFrame(raf);
  }, [isWeb, viewport.ready]);

  const minimizeBar = useCallback(() => {
    const p = profileRef.current;
    if (!p.canMinimize || isMinimizedRef.current) return;
    isMinimizedRef.current = true;
    setIsMinimized(true);
    if (!isWeb) {
      Animated.timing(collapseAnim, {
        toValue: 1,
        duration: p.minimizeDurationMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [isWeb, collapseAnim]);

  const expandBar = useCallback(() => {
    const p = profileRef.current;
    ignoreScrollUntilRef.current = Date.now() + p.expandCooldownMs;
    if (!isMinimizedRef.current) return;
    isMinimizedRef.current = false;
    setIsMinimized(false);
    if (!isWeb) {
      Animated.spring(collapseAnim, {
        toValue: 0,
        bounciness: 4,
        speed: p.expandSpringSpeed,
        useNativeDriver: false,
      }).start();
    }
  }, [isWeb, collapseAnim]);

  // Immediately restore expanded bar when moving to a non-minimizing profile
  useEffect(() => {
    if ((!profile.canMinimize || showDesktopSidebar) && isMinimizedRef.current) {
      isMinimizedRef.current = false;
      setIsMinimized(false);
      if (!isWeb) collapseAnim.setValue(0);
    }
  }, [isWeb, profile.canMinimize, showDesktopSidebar, collapseAnim]);

  // Reset scroll baselines on tab switch so reusing a scroll view never triggers a false minimize
  useEffect(() => {
    lastNativeScrollYRef.current = null;
    lastScrollMapRef.current = new WeakMap();
  }, [state.index]);

  // Optional listener for future native iOS/Android builds
  useEffect(() => {
    if (!profile.canMinimize || showDesktopSidebar) return;
    const handler = (rawY: number) => {
      const p = profileRef.current;
      const y = Math.max(0, rawY);
      if (Date.now() < ignoreScrollUntilRef.current) {
        lastNativeScrollYRef.current = y;
        return;
      }
      if (lastNativeScrollYRef.current === null) {
        lastNativeScrollYRef.current = y;
        return;
      }
      if (Math.abs(y - lastNativeScrollYRef.current) >= p.scrollTriggerPx) {
        lastNativeScrollYRef.current = y;
        minimizeBar();
      }
    };
    g.CatDoesStore.scrollListeners.push(handler);
    return () => {
      g.CatDoesStore.scrollListeners = g.CatDoesStore.scrollListeners.filter(
        (fn: any) => fn !== handler
      );
    };
  }, [profile.canMinimize, showDesktopSidebar, minimizeBar]);

  // Web PWA global capture-phase listener using device-specific thresholds from profileRef
  useEffect(() => {
    if (
      !isWeb ||
      !viewport.ready ||
      !profile.canMinimize ||
      showDesktopSidebar ||
      hideNavBar ||
      typeof window === 'undefined' ||
      typeof document === 'undefined'
    ) {
      return;
    }

    const handleScroll = (event: Event) => {
      const p = profileRef.current;
      if (!p.canMinimize) return;

      const rawTarget = event.target;
      if (!rawTarget || typeof rawTarget !== 'object') return;

      const lastMap = lastScrollMapRef.current;
      let keyObj: object = rawTarget;
      let rawY = 0;
      let maxScroll = 0;

      if (
        rawTarget === document ||
        rawTarget === window ||
        rawTarget === document.documentElement ||
        rawTarget === document.body
      ) {
        keyObj = document;
        const docEl = document.documentElement;
        rawY = window.scrollY || docEl.scrollTop || document.body.scrollTop || 0;
        maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
        if (maxScroll < p.minScrollableGapPx) return;
      } else {
        const el = rawTarget as HTMLElement;
        if (typeof el.scrollTop !== 'number') return;

        // Ignore small dropdown menus and horizontal-only scroll strips
        if (el.clientHeight < p.minContainerPx) return;
        maxScroll = el.scrollHeight - el.clientHeight;
        if (maxScroll < p.minScrollableGapPx) return;

        // Ignore scroll events inside modal dialogs
        if (typeof el.closest === 'function' && el.closest('[aria-modal="true"]')) return;

        rawY = el.scrollTop;
      }

      // Clamp iOS Safari rubber-band bounce so bouncing at page edges doesn't trigger falsely
      const currentY = Math.max(0, Math.min(rawY, maxScroll));

      // Respect cooldown right after tapping Home to expand so momentum scroll keeps the bar open
      if (Date.now() < ignoreScrollUntilRef.current) {
        lastMap.set(keyObj, currentY);
        return;
      }

      if (!lastMap.has(keyObj)) {
        lastMap.set(keyObj, currentY);
        return;
      }

      const prevY = lastMap.get(keyObj) as number;
      if (Math.abs(currentY - prevY) >= p.scrollTriggerPx) {
        lastMap.set(keyObj, currentY);
        minimizeBar();
      }
    };

    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isWeb, viewport.ready, profile.canMinimize, showDesktopSidebar, hideNavBar, minimizeBar]);

  // Hide desktop navigation on the logged-out landing page (/) so it renders full-width
  if (hideNavBar) {
    return null;
  }

  // WEB DESKTOP: Render Upwork-style fixed left sidebar rail with hover flyout menus
  if (showDesktopSidebar) {
    return (
      <DesktopSidebarRail
        state={state}
        navigation={navigation}
        role={role}
        isLoggedIn={isLoggedIn}
        appIconUrl={appIconUrl}
      />
    );
  }

  const isTop = profile.positionMode === 'top';
  const showMinimized = profile.canMinimize && isMinimized;
  const shellKeySuffix = profile.positionMode;
  const activeVisibleTabs = isWeb && isLoggedIn ? MOBILE_WEB_LOGGED_IN_TABS : VISIBLE_TABS;

  const renderTabIcon = (kind: GlyphKind, focused: boolean, showBadge = false) => (
    <View
      style={[
        styles.pillItem,
        {
          width: profile.pillSize,
          height: profile.pillSize,
          borderRadius: profile.pillSize / 2,
        },
        focused && { backgroundColor: colors.tabPillActive },
      ]}
    >
      <NavGlyph
        kind={kind}
        focused={focused}
        size={profile.glyphSize}
        activeColor={colors.tabIconActive}
        inactiveColor={colors.tabIconInactive}
      />
      {showBadge && !focused && (
        <View style={[styles.badge, { borderColor: colors.tabBarBg }]}>
          <Text style={styles.badgeText}>1</Text>
        </View>
      )}
    </View>
  );

  const tabButtons = activeVisibleTabs.map((tab) => {
    const route = state.routes.find((r: any) => r.name === tab.name);
    if (!route) return null;
    const routeIndex = state.routes.indexOf(route);
    const isFocused = state.index === routeIndex;

    const onPress = () => {
      if (showMinimized) return;
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
      }
    };

    const onLongPress = () => {
      if (showMinimized) return;
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <TouchableOpacity
        key={tab.name}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.tabItem}
      >
        {renderTabIcon(tab.kind, isFocused, !!tab.showBadge && isLoggedIn)}
      </TouchableOpacity>
    );
  });

  // WEB PWA (Mobile / Tablet): Plain View + CSS transition
  if (isWeb) {
    const shellPositionStyle = viewport.ready
      ? {
          ...(isTop
            ? { top: profile.webTopCss as any, bottom: 'auto' as any }
            : { bottom: profile.webBottomCss as any, top: 'auto' as any }),
          left: showMinimized ? profile.minimizedLeft : profile.expandedLeft,
          width: showMinimized ? profile.minimizedSize : profile.expandedWidth,
          height: profile.barHeight,
          borderRadius: profile.barHeight / 2,
        }
      : {
          bottom: 'max(14px, env(safe-area-inset-bottom, 0px))' as any,
          left: 20,
          right: 20,
          maxWidth: 420,
          marginLeft: 'auto' as any,
          marginRight: 'auto' as any,
          height: 52,
          borderRadius: 26,
        };

    const webShellTransition = webTransitionsReady
      ? ({
          transition: showMinimized
            ? `width ${profile.minimizeDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), left ${profile.minimizeDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease`
            : 'width 260ms cubic-bezier(0.34, 1.2, 0.64, 1), left 260ms cubic-bezier(0.34, 1.2, 0.64, 1), box-shadow 180ms ease',
        } as any)
      : null;

    return (
      <View
        key={viewport.ready ? `${profile.tier}-${shellKeySuffix}` : 'web-init'}
        style={[
          styles.barShell,
          shellPositionStyle,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: colors.tabBarBorder,
            shadowOpacity: isDark ? 0.3 : showMinimized ? 0.14 : 0.08,
          },
          {
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          } as any,
          webShellTransition,
        ]}
      >
        {/* Full Button Row */}
        <View
          style={[
            styles.expandedRow,
            showMinimized
              ? { width: profile.expandedWidth }
              : { left: 0, right: 0, width: '100%' },
            {
              paddingHorizontal: profile.horizontalPadding,
              opacity: showMinimized ? 0 : 1,
            },
            {
              pointerEvents: showMinimized ? 'none' : 'auto',
              transition: showMinimized
                ? 'opacity 90ms ease-in'
                : 'opacity 180ms ease-out 70ms',
            } as any,
          ]}
        >
          {tabButtons}
        </View>

        {/* Minimized Single Circular Home Button */}
        {profile.canMinimize && viewport.ready && (
          <View
            style={[
              styles.minimizedHomeOverlay,
              {
                width: profile.minimizedSize,
                height: profile.barHeight,
                borderRadius: profile.barHeight / 2,
                opacity: showMinimized ? 1 : 0,
                transform: [{ scale: showMinimized ? 1 : 0.78 }],
              },
              {
                pointerEvents: showMinimized ? 'auto' : 'none',
                transition: showMinimized
                  ? 'opacity 160ms ease-out 90ms, transform 200ms cubic-bezier(0.34, 1.35, 0.64, 1) 70ms'
                  : 'opacity 100ms ease-in, transform 140ms ease-in',
              } as any,
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Expand navigation bar"
              onPress={expandBar}
              style={[
                styles.minimizedHomeBtn,
                {
                  width: profile.minimizedSize,
                  height: profile.barHeight,
                  borderRadius: profile.barHeight / 2,
                },
              ]}
            >
              <NavGlyph
                kind="home"
                focused={true}
                size={profile.glyphSize + 2}
                activeColor={colors.tabIconActive}
                inactiveColor={colors.tabIconInactive}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  // NATIVE iOS / Android: Smooth React Native Animated interpolation (UNCHANGED)
  const animatedWidth = profile.canMinimize
    ? collapseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [profile.expandedWidth, profile.minimizedSize],
      })
    : profile.expandedWidth;

  const animatedLeft = profile.canMinimize
    ? collapseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [profile.expandedLeft, profile.minimizedLeft],
      })
    : profile.expandedLeft;

  const expandedOpacity = profile.canMinimize
    ? collapseAnim.interpolate({
        inputRange: [0, 0.34, 1],
        outputRange: [1, 0, 0],
      })
    : 1;

  const minimizedOpacity = profile.canMinimize
    ? collapseAnim.interpolate({
        inputRange: [0, 0.44, 1],
        outputRange: [0, 0, 1],
      })
    : 0;

  const minimizedScale = profile.canMinimize
    ? collapseAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.78, 0.85, 1],
      })
    : 1;

  const verticalPosStyle = isTop
    ? { top: profile.topInset }
    : { bottom: profile.bottomInset };

  return (
    <Animated.View
      key={`${profile.tier}-${shellKeySuffix}`}
      style={[
        styles.barShell,
        verticalPosStyle,
        {
          left: animatedLeft,
          width: animatedWidth,
          height: profile.barHeight,
          borderRadius: profile.barHeight / 2,
          backgroundColor: colors.tabBarBg,
          borderColor: colors.tabBarBorder,
          elevation: isDark ? 10 : showMinimized ? 8 : 6,
          shadowOpacity: isDark ? 0.3 : showMinimized ? 0.14 : 0.08,
        },
      ]}
    >
      <Animated.View
        pointerEvents={showMinimized ? 'none' : 'auto'}
        style={[
          styles.expandedRow,
          showMinimized
            ? { width: profile.expandedWidth }
            : { left: 0, right: 0, width: '100%' },
          {
            paddingHorizontal: profile.horizontalPadding,
            opacity: expandedOpacity,
          },
        ]}
      >
        {tabButtons}
      </Animated.View>

      {profile.canMinimize && (
        <Animated.View
          pointerEvents={showMinimized ? 'auto' : 'none'}
          style={[
            styles.minimizedHomeOverlay,
            {
              width: profile.minimizedSize,
              height: profile.barHeight,
              borderRadius: profile.barHeight / 2,
              opacity: minimizedOpacity,
              transform: [{ scale: minimizedScale }],
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Expand navigation bar"
            onPress={expandBar}
            style={[
              styles.minimizedHomeBtn,
              {
                width: profile.minimizedSize,
                height: profile.barHeight,
                borderRadius: profile.barHeight / 2,
              },
            ]}
          >
            <NavGlyph
              kind="home"
              focused={true}
              size={profile.glyphSize + 2}
              activeColor={colors.tabIconActive}
              inactiveColor={colors.tabIconInactive}
            />
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );
}

function TabsInner() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const viewport = useViewportSize();
  const isTouchWeb = useIsTouchWeb();
  const [role, setRole] = useState<AppRole>(g.CatDoesStore.role || 'buyer');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(Platform.OS !== 'web');
  const [appIconUrl, setAppIconUrl] = useState('');

  // Load App Logo from local cache first, then sync with platform_settings.app_icon_url
  useEffect(() => {
    let mounted = true;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const cached = window.localStorage.getItem(APP_ICON_CACHE_KEY);
        if (cached && mounted) setAppIconUrl(cached);
      } catch {}
    }

    const fetchAppIcon = async () => {
      try {
        const { data, error } = await supabase
          .from('platform_settings')
          .select('value')
          .eq('key', 'app_icon_url')
          .maybeSingle();

        if (!mounted || error) return;
        const nextUrl = typeof data?.value === 'string' ? data.value.trim() : '';
        if (nextUrl) {
          setAppIconUrl(nextUrl);
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            try {
              window.localStorage.setItem(APP_ICON_CACHE_KEY, nextUrl);
            } catch {}
          }
        }
      } catch {}
    };
    fetchAppIcon();

    return () => {
      mounted = false;
    };
  }, []);

  // Immediately pick up updated App Logo cached by Control Panel when returning to tabs
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const cached = (window.localStorage.getItem(APP_ICON_CACHE_KEY) || '').trim();
      if (cached && cached !== appIconUrl) {
        setAppIconUrl(cached);
      }
    } catch {}
  }, [pathname, appIconUrl]);

  useEffect(() => {
    let mounted = true;
    const syncAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setIsLoggedIn(!!data?.session?.user);
        setAuthChecked(true);
      } catch {
        if (mounted) setAuthChecked(true);
      }
    };
    syncAuth();

    let subscription: { unsubscribe?: () => void } | undefined;
    try {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        setIsLoggedIn(!!session?.user);
        setAuthChecked(true);
      });
      subscription = data?.subscription;
    } catch {}

    return () => {
      mounted = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  const isLandingRoute = pathname === '/' || pathname === '/index';
  const isWebDesktop =
    Platform.OS === 'web' && viewport.ready && !isTouchWeb && viewport.width >= 1024;
  // On desktop Web, keep the logged-out landing page full-width without the app sidebar
  const hideDesktopNavOnLanding =
    isWebDesktop && isLandingRoute && (!authChecked || !isLoggedIn);
  const showDesktopSidebar = isWebDesktop && !hideDesktopNavOnLanding;

  useEffect(() => {
    const unsubscribe = g.CatDoesStore.subscribe((newRole: AppRole) => {
      setRole(newRole);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const globalWipeout = () => {
        try {
          const allElements = document.getElementsByTagName('*');
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i] as HTMLElement;
            if (el.textContent?.includes('▼ (tabs)') || el.textContent?.includes('+not-found')) {
              let current: HTMLElement | null = el;
              while (current && current !== document.body) {
                const style = window.getComputedStyle(current);
                if (style.position === 'fixed' || style.position === 'absolute' || style.zIndex === '2147483647') {
                  current.style.setProperty('display', 'none', 'important');
                }
                current = current.parentElement;
              }
            }
          }
        } catch (e) {}
      };
      const killerTimer = setInterval(globalWipeout, 100);
      return () => clearInterval(killerTimer);
    }
  }, []);

  const renderTabBar = useCallback(
    (props: any) => (
      <FloatingTabBar
        {...props}
        viewport={viewport}
        isTouchWeb={isTouchWeb}
        showDesktopSidebar={showDesktopSidebar}
        hideNavBar={hideDesktopNavOnLanding}
        role={role}
        isLoggedIn={isLoggedIn}
        appIconUrl={appIconUrl}
      />
    ),
    [viewport, isTouchWeb, showDesktopSidebar, hideDesktopNavOnLanding, role, isLoggedIn, appIconUrl]
  );

  return (
    <View
      style={[
        styles.layoutRoot,
        { backgroundColor: colors.bg },
        showDesktopSidebar && styles.layoutRootDesktopWeb,
      ]}
    >
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: false,
        }}
        tabBar={renderTabBar}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="inbox" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="workspace" />
        <Tabs.Screen name="orders" />
        <Tabs.Screen name="two" />
        <Tabs.Screen name="explore" options={{ href: null }} />
        <Tabs.Screen name="edit-service" options={{ href: null }} />
      </Tabs>
    </View>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <TabsInner />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  layoutRoot: {
    flex: 1,
    width: '100%',
  },
  layoutRootDesktopWeb: {
    paddingLeft: SIDEBAR_WIDTH,
    ...Platform.select({ web: { boxSizing: 'border-box' as any }, default: {} }),
  },

  // Upwork-Style Web Desktop Left Sidebar Rail
  sidebarRail: {
    borderRightWidth: 1,
    paddingTop: 18,
    paddingBottom: 20,
    alignItems: 'center',
    zIndex: 9999,
  },
  sidebarLogoBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FDCB02',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  sidebarLogoImg: {
    width: '100%',
    height: '100%',
  },
  sidebarLogoTxt: {
    fontFamily: FONT_SANS,
    fontSize: 23,
    fontWeight: '700',
    color: '#18181B',
    letterSpacing: -0.6,
    lineHeight: 26,
  },
  sidebarNavList: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
  },
  sidebarItem: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  sidebarIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sidebarBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#FF4D79',
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 3,
    zIndex: 10,
  },
  sidebarLabel: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    letterSpacing: -0.1,
  },

  // Hover Flyout Popover
  flyoutBridgeWrap: {
    paddingLeft: 8,
    paddingRight: 4,
    paddingVertical: 2,
  },
  flyoutCard: {
    minWidth: 232,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  flyoutItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: 'center',
  },
  flyoutItemTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  flyoutDivider: {
    height: 1,
    marginVertical: 6,
    marginHorizontal: 10,
  },

  // Mobile / Tablet / Native Floating Tab Bar
  barShell: {
    position: 'absolute',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    zIndex: 9999,
  },
  expandedRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  minimizedHomeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  minimizedHomeBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillItem: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF4D79',
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 3,
    zIndex: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
});