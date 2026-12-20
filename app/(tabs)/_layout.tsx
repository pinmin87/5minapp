// app/(tabs)/_layout.tsx (Desktop: Home Top-Left Auto-Minimize + Other 4 Tabs Top-Center Always Expanded (No Scroll Minimize) + Mobile/Tablet Completely Unchanged)
import { Tabs } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { ThemeProvider, useTheme } from '../../theme';

const g = global as any;
if (!g.CatDoesStore) {
  g.CatDoesStore = {
    role: 'buyer',
    listeners: [],
    setRole(newRole: 'buyer' | 'seller') {
      this.role = newRole;
      this.listeners.forEach((l: any) => l(newRole));
    },
    subscribe(listener: any) {
      this.listeners.push(listener);
      return () => {
        this.listeners = this.listeners.filter((l: any) => l !== listener);
      };
    },
  };
}

// Optional hook for future native iOS/Android builds (pass e.nativeEvent.contentOffset.y from onScroll)
if (!g.CatDoesStore.scrollListeners) {
  g.CatDoesStore.scrollListeners = [];
}

export function notifyTabBarScroll(offsetY: number) {
  const listeners = g.CatDoesStore?.scrollListeners;
  if (Array.isArray(listeners)) {
    listeners.forEach((fn: (y: number) => void) => fn(offsetY));
  }
}

type GlyphKind = 'home' | 'inbox' | 'search' | 'orders' | 'profile';

type DeviceTier =
  | 'small_phone'
  | 'standard_phone'
  | 'phone_landscape'
  | 'large_phone'
  | 'tablet'
  | 'desktop';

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

const VISIBLE_TABS: Array<{
  name: string;
  kind: GlyphKind;
  showBadge?: boolean;
}> = [
  { name: 'index', kind: 'home' },
  { name: 'inbox', kind: 'inbox', showBadge: true },
  { name: 'search', kind: 'search' },
  { name: 'orders', kind: 'orders' },
  { name: 'two', kind: 'profile' },
];

// Read real browser viewport after mount so SSR width=0 never locks inline styles to 48px
function useViewportSize() {
  const nativeDim = useWindowDimensions();
  const [webSize, setWebSize] = useState<{ width: number; height: number; ready: boolean }>({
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

  // 6. Desktop / Laptop (≥ 1024px non-touch)
  const isWideDesktop = safeW >= 1440;
  const barHeight = isWideDesktop ? 48 : 46;
  const expandedWidth = isWideDesktop ? 268 : 250;

  // 6a. Home page ('index'): Top-left pill aligned with Popular services left edge & subtitle baseline, auto-minimizes on scroll down OR up
  if (isHomeRoute) {
    const contentWidth = 1130;
    const leftInset = Math.max(20, Math.round((safeW - contentWidth) / 2));
    const topInset = isWideDesktop ? 24 : 23;
    return {
      tier: 'desktop',
      positionMode: 'top',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: isWideDesktop ? 36 : 34,
      glyphSize: isWideDesktop ? 19 : 18,
      expandedLeft: leftInset,
      expandedWidth,
      minimizedLeft: leftInset,
      horizontalPadding: 6,
      bottomInset: 0,
      topInset,
      webBottomCss: '',
      webTopCss: `${topInset}px`,
      scrollTriggerPx: 14,
      minContainerPx: 220,
      minScrollableGapPx: 36,
      expandCooldownMs: 550,
      minimizeDurationMs: 210,
      expandSpringSpeed: 18,
    };
  }

  // 6b. Other 4 tabs ('inbox', 'search', 'orders', 'two'): Top-center pill, ALWAYS expanded (no scroll-to-minimize)
  const topInset = isWideDesktop ? 12 : 11;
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

function FloatingTabBar({ state, navigation }: any) {
  const isWeb = Platform.OS === 'web';
  const viewport = useViewportSize();
  const { colors, isDark } = useTheme();
  const isTouchWeb = useIsTouchWeb();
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

  // Immediately restore expanded 5-button bar when moving to a non-minimizing profile
  useEffect(() => {
    if (!profile.canMinimize && isMinimizedRef.current) {
      isMinimizedRef.current = false;
      setIsMinimized(false);
      if (!isWeb) collapseAnim.setValue(0);
    }
  }, [isWeb, profile.canMinimize, collapseAnim]);

  // Reset scroll baselines on tab switch so reusing a scroll view never triggers a false minimize
  useEffect(() => {
    lastNativeScrollYRef.current = null;
    lastScrollMapRef.current = new WeakMap();
  }, [state.index]);

  // Optional listener for future native iOS/Android builds
  useEffect(() => {
    if (!profile.canMinimize) return;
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
  }, [profile.canMinimize, minimizeBar]);

  // Web PWA global capture-phase listener using device-specific thresholds from profileRef
  useEffect(() => {
    if (
      !isWeb ||
      !viewport.ready ||
      !profile.canMinimize ||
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
  }, [isWeb, viewport.ready, profile.canMinimize, minimizeBar]);

  const isTop = profile.positionMode === 'top';
  const isDesktop = profile.tier === 'desktop';
  const showMinimized = profile.canMinimize && isMinimized;
  const shellKeySuffix = isDesktop
    ? isHomeRoute
      ? 'home-top'
      : 'other-top'
    : profile.positionMode;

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

  const tabButtons = VISIBLE_TABS.map((tab) => {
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
        {renderTabIcon(tab.kind, isFocused, !!tab.showBadge)}
      </TouchableOpacity>
    );
  });

  // WEB PWA: Plain View + CSS transition (keyed so switching Home <-> other tabs snaps cleanly without flying across the logo)
  if (isWeb) {
    const shellPositionStyle = viewport.ready
      ? {
          ...(isDesktop ? { position: 'fixed' as any } : {}),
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
        {/* Full 5-Button Row */}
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

  // NATIVE iOS / Android: Smooth React Native Animated interpolation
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
  const [, setRole] = useState<'buyer' | 'seller'>(g.CatDoesStore.role);

  useEffect(() => {
    const unsubscribe = g.CatDoesStore.subscribe((newRole: 'buyer' | 'seller') => {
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

  const renderTabBar = useCallback((props: any) => <FloatingTabBar {...props} />, []);

  return (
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
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="two" />
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="edit-service" options={{ href: null }} />
    </Tabs>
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