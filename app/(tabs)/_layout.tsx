// app/(tabs)/_layout.tsx (Device-Adaptive Scroll-to-Minimize Floating Tab Bar + Safe-Area PWA Support + Full 5-Button Expand on Home Tap)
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
  webBottomCss: string;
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

// Hydration-safe web touch detection (distinguishes real iPad / emulated mobile vs MacBook trackpad)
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
  isStandalonePWA: boolean
): DeviceTabProfile {
  const isNativeTouch = Platform.OS === 'ios' || Platform.OS === 'android';
  const isTouchDevice = isNativeTouch || isTouchWeb;
  const isPhoneLandscape = height < 520 && width < 960;

  // 1. Small Phone (< 390px, e.g. iPhone SE / mini)
  if (width < 390) {
    const sideInset = 14;
    const barHeight = 48;
    return {
      tier: 'small_phone',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 36,
      glyphSize: 19,
      expandedLeft: sideInset,
      expandedWidth: Math.max(barHeight, width - sideInset * 2),
      minimizedLeft: sideInset,
      horizontalPadding: 4,
      bottomInset: Platform.OS === 'ios' ? 14 : 10,
      webBottomCss: isStandalonePWA
        ? 'max(14px, env(safe-area-inset-bottom, 0px))'
        : 'max(10px, env(safe-area-inset-bottom, 0px))',
      scrollTriggerPx: 10,
      minContainerPx: 180,
      minScrollableGapPx: 32,
      expandCooldownMs: 520,
      minimizeDurationMs: 190,
      expandSpringSpeed: 19,
    };
  }

  // 2. Standard Phone (390px – 479px, e.g. iPhone 14/15/16)
  if (width < 480) {
    const sideInset = 22;
    const barHeight = 52;
    return {
      tier: 'standard_phone',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 38,
      glyphSize: 21,
      expandedLeft: sideInset,
      expandedWidth: Math.max(barHeight, width - sideInset * 2),
      minimizedLeft: 20,
      horizontalPadding: 6,
      bottomInset: Platform.OS === 'ios' ? 16 : 12,
      webBottomCss: isStandalonePWA
        ? 'max(16px, env(safe-area-inset-bottom, 0px))'
        : 'max(12px, env(safe-area-inset-bottom, 0px))',
      scrollTriggerPx: 12,
      minContainerPx: 220,
      minScrollableGapPx: 36,
      expandCooldownMs: 550,
      minimizeDurationMs: 210,
      expandSpringSpeed: 18,
    };
  }

  // 3. Phone Landscape (rotated phone, e.g. 844×390 or 932×430)
  if (isPhoneLandscape) {
    const barHeight = 46;
    const expandedWidth = Math.min(400, Math.max(barHeight, width - 88));
    return {
      tier: 'phone_landscape',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 34,
      glyphSize: 19,
      expandedLeft: Math.max(24, (width - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 32,
      horizontalPadding: 8,
      bottomInset: Platform.OS === 'ios' ? 10 : 8,
      webBottomCss: 'max(10px, env(safe-area-inset-bottom, 0px))',
      scrollTriggerPx: 8,
      minContainerPx: 140,
      minScrollableGapPx: 24,
      expandCooldownMs: 600,
      minimizeDurationMs: 180,
      expandSpringSpeed: 20,
    };
  }

  // 4. Large Phone / Foldable (480px – 767px)
  if (width < 768) {
    const barHeight = 54;
    const expandedWidth = Math.min(420, Math.max(barHeight, width - 48));
    return {
      tier: 'large_phone',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 40,
      glyphSize: 21,
      expandedLeft: Math.max(20, (width - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 20,
      horizontalPadding: 8,
      bottomInset: Platform.OS === 'ios' ? 18 : 14,
      webBottomCss: isStandalonePWA
        ? 'max(18px, env(safe-area-inset-bottom, 0px))'
        : 'max(14px, env(safe-area-inset-bottom, 0px))',
      scrollTriggerPx: 14,
      minContainerPx: 240,
      minScrollableGapPx: 40,
      expandCooldownMs: 580,
      minimizeDurationMs: 220,
      expandSpringSpeed: 17,
    };
  }

  // 5. Tablet Portrait (768px – 1023px) & Touch Tablet Landscape (iPad / iPad Pro ≤ 1366px)
  if (width < 1024 || (isTouchDevice && width <= 1366)) {
    const barHeight = 56;
    const expandedWidth = Math.min(460, Math.max(barHeight, width - 64));
    return {
      tier: 'tablet',
      canMinimize: true,
      barHeight,
      minimizedSize: barHeight,
      pillSize: 42,
      glyphSize: 22,
      expandedLeft: Math.max(24, (width - expandedWidth) / 2),
      expandedWidth,
      minimizedLeft: 24,
      horizontalPadding: 10,
      bottomInset: Platform.OS === 'ios' ? 22 : 18,
      webBottomCss: 'max(18px, env(safe-area-inset-bottom, 0px))',
      scrollTriggerPx: isTouchDevice ? 22 : 28,
      minContainerPx: 300,
      minScrollableGapPx: 48,
      expandCooldownMs: 650,
      minimizeDurationMs: 240,
      expandSpringSpeed: 16,
    };
  }

  // 6. Desktop / Laptop (≥ 1024px non-touch): Always expanded, zero scroll minimize
  const isWideDesktop = width >= 1440;
  const barHeight = isWideDesktop ? 58 : 56;
  const expandedWidth = isWideDesktop ? 460 : 420;
  return {
    tier: 'desktop',
    canMinimize: false,
    barHeight,
    minimizedSize: barHeight,
    pillSize: isWideDesktop ? 44 : 42,
    glyphSize: isWideDesktop ? 24 : 23,
    expandedLeft: Math.max(24, (width - expandedWidth) / 2),
    expandedWidth,
    minimizedLeft: 24,
    horizontalPadding: 10,
    bottomInset: isWideDesktop ? 22 : 20,
    webBottomCss: isWideDesktop ? '22px' : '20px',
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
  const { width, height } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const isTouchWeb = useIsTouchWeb();
  const isStandalonePWA = useIsStandalonePWA();

  const profile = useMemo(
    () => getDeviceTabProfile(width, height, isTouchWeb, isStandalonePWA),
    [width, height, isTouchWeb, isStandalonePWA]
  );

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [isMinimized, setIsMinimized] = useState(false);
  const isMinimizedRef = useRef(false);
  const ignoreScrollUntilRef = useRef(0);
  const lastScrollMapRef = useRef<WeakMap<object, number>>(new WeakMap());
  const lastNativeScrollYRef = useRef<number | null>(null);
  const collapseAnim = useRef(new Animated.Value(0)).current; // 0 = expanded (5 icons), 1 = minimized (Home circle)

  const minimizeBar = useCallback(() => {
    const p = profileRef.current;
    if (!p.canMinimize || isMinimizedRef.current) return;
    isMinimizedRef.current = true;
    setIsMinimized(true);
    Animated.timing(collapseAnim, {
      toValue: 1,
      duration: p.minimizeDurationMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [collapseAnim]);

  const expandBar = useCallback(() => {
    const p = profileRef.current;
    ignoreScrollUntilRef.current = Date.now() + p.expandCooldownMs;
    if (!isMinimizedRef.current) return;
    isMinimizedRef.current = false;
    setIsMinimized(false);
    Animated.spring(collapseAnim, {
      toValue: 0,
      bounciness: 4,
      speed: p.expandSpringSpeed,
      useNativeDriver: false,
    }).start();
  }, [collapseAnim]);

  // Immediately restore expanded 5-button bar when moving to a non-minimizing desktop profile
  useEffect(() => {
    if (!profile.canMinimize && isMinimizedRef.current) {
      isMinimizedRef.current = false;
      setIsMinimized(false);
      collapseAnim.setValue(0);
    }
  }, [profile.canMinimize, collapseAnim]);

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
      Platform.OS !== 'web' ||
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
  }, [profile.canMinimize, minimizeBar]);

  // Animate BOTH width and left so centered bars (large phones, landscape, tablets) glide smoothly into bottom-left corner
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

  return (
    <Animated.View
      style={[
        styles.barShell,
        {
          bottom:
            Platform.OS === 'web'
              ? (profile.webBottomCss as any)
              : profile.bottomInset,
          left: animatedLeft,
          width: animatedWidth,
          height: profile.barHeight,
          borderRadius: profile.barHeight / 2,
          backgroundColor: colors.tabBarBg,
          borderColor: colors.tabBarBorder,
          elevation: isDark ? 10 : isMinimized ? 8 : 6,
          shadowOpacity: isDark ? 0.3 : isMinimized ? 0.14 : 0.08,
        },
        Platform.OS === 'web'
          ? ({
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            } as any)
          : null,
      ]}
    >
      {/* Full 5-Button Navigation Row */}
      <Animated.View
        pointerEvents={profile.canMinimize && isMinimized ? 'none' : 'auto'}
        style={[
          styles.expandedRow,
          {
            width: profile.expandedWidth,
            height: profile.barHeight,
            paddingHorizontal: profile.horizontalPadding,
            opacity: expandedOpacity,
          },
          Platform.OS === 'web'
            ? ({ pointerEvents: profile.canMinimize && isMinimized ? 'none' : 'auto' } as any)
            : null,
        ]}
      >
        {VISIBLE_TABS.map((tab) => {
          const route = state.routes.find((r: any) => r.name === tab.name);
          if (!route) return null;
          const routeIndex = state.routes.indexOf(route);
          const isFocused = state.index === routeIndex;

          const onPress = () => {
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
              style={[styles.tabItem, { height: profile.barHeight }]}
            >
              {renderTabIcon(tab.kind, isFocused, !!tab.showBadge)}
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {/* Minimized Single Circular Home Button (Phones, Foldables, Landscape & Tablets) */}
      {profile.canMinimize && (
        <Animated.View
          pointerEvents={isMinimized ? 'auto' : 'none'}
          style={[
            styles.minimizedHomeOverlay,
            {
              width: profile.minimizedSize,
              height: profile.barHeight,
              borderRadius: profile.barHeight / 2,
              opacity: minimizedOpacity,
              transform: [{ scale: minimizedScale }],
            },
            Platform.OS === 'web'
              ? ({ pointerEvents: isMinimized ? 'auto' : 'none' } as any)
              : null,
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

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
      }}
      tabBar={(props) => <FloatingTabBar {...props} />}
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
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