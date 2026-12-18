// app/(tabs)/_layout.tsx (Mobile Scroll-to-Minimize Floating Tab Bar into Home Circle + Click Home to Expand)
import { Tabs } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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

const SCROLL_TRIGGER_PX = 12;
const MIN_VERTICAL_CONTAINER_PX = 220;
const EXPAND_COOLDOWN_MS = 550;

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
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const isMobile = width < 768;
  const isSmallPhone = width < 390;

  const barHeight = isMobile ? 52 : 56;
  const sideInset = isMobile ? (isSmallPhone ? 18 : 28) : Math.max(24, (width - 420) / 2);
  const bottomInset = Platform.OS === 'ios' ? (isMobile ? 16 : 22) : isMobile ? 12 : 20;
  const pillSize = isMobile ? 38 : 42;
  const glyphSize = isMobile ? 21 : 23;
  const expandedWidth = Math.max(barHeight, width - sideInset * 2);

  const [isMinimized, setIsMinimized] = useState(false);
  const isMinimizedRef = useRef(false);
  const ignoreScrollUntilRef = useRef(0);
  const lastScrollMapRef = useRef<WeakMap<object, number>>(new WeakMap());
  const lastNativeScrollYRef = useRef<number | null>(null);
  const collapseAnim = useRef(new Animated.Value(0)).current; // 0 = expanded (5 icons), 1 = minimized (Home circle)

  const minimizeBar = useCallback(() => {
    if (!isMobile || isMinimizedRef.current) return;
    isMinimizedRef.current = true;
    setIsMinimized(true);
    Animated.timing(collapseAnim, {
      toValue: 1,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isMobile, collapseAnim]);

  const expandBar = useCallback(() => {
    ignoreScrollUntilRef.current = Date.now() + EXPAND_COOLDOWN_MS;
    if (!isMinimizedRef.current) return;
    isMinimizedRef.current = false;
    setIsMinimized(false);
    Animated.spring(collapseAnim, {
      toValue: 0,
      bounciness: 5,
      speed: 18,
      useNativeDriver: false,
    }).start();
  }, [collapseAnim]);

  // Keep desktop permanently expanded if viewport widens past 768px
  useEffect(() => {
    if (!isMobile && isMinimizedRef.current) {
      isMinimizedRef.current = false;
      setIsMinimized(false);
      collapseAnim.setValue(0);
    }
  }, [isMobile, collapseAnim]);

  // Reset native scroll baseline when switching tabs
  useEffect(() => {
    lastNativeScrollYRef.current = null;
  }, [state.index]);

  // Listen to optional native scroll notifications (for future iOS/Android builds)
  useEffect(() => {
    if (!isMobile) return;
    const handler = (rawY: number) => {
      const y = Math.max(0, rawY);
      if (Date.now() < ignoreScrollUntilRef.current) {
        lastNativeScrollYRef.current = y;
        return;
      }
      if (lastNativeScrollYRef.current === null) {
        lastNativeScrollYRef.current = y;
        return;
      }
      if (Math.abs(y - lastNativeScrollYRef.current) >= SCROLL_TRIGGER_PX) {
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
  }, [isMobile, minimizeBar]);

  // Web PWA global capture-phase listener: detects vertical scroll up or down across all tabs without per-page edits
  useEffect(() => {
    if (Platform.OS !== 'web' || !isMobile || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const lastMap = lastScrollMapRef.current;

    const handleScroll = (event: Event) => {
      const rawTarget = event.target;
      if (!rawTarget || typeof rawTarget !== 'object') return;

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
        if (maxScroll < 36) return;
      } else {
        const el = rawTarget as HTMLElement;
        if (typeof el.scrollTop !== 'number') return;

        // Ignore small dropdown menus and horizontal-only scroll strips
        if (el.clientHeight < MIN_VERTICAL_CONTAINER_PX) return;
        maxScroll = el.scrollHeight - el.clientHeight;
        if (maxScroll < 36) return;

        // Ignore scroll events inside modal dialogs
        if (typeof el.closest === 'function' && el.closest('[aria-modal="true"]')) return;

        rawY = el.scrollTop;
      }

      // Clamp iOS Safari rubber-band bounce so bouncing at the edge doesn't trigger falsely
      const currentY = Math.max(0, Math.min(rawY, maxScroll));

      // Respect cooldown right after tapping Home to expand so momentum scroll keeps bar open
      if (Date.now() < ignoreScrollUntilRef.current) {
        lastMap.set(keyObj, currentY);
        return;
      }

      if (!lastMap.has(keyObj)) {
        lastMap.set(keyObj, currentY);
        return;
      }

      const prevY = lastMap.get(keyObj) as number;
      if (Math.abs(currentY - prevY) >= SCROLL_TRIGGER_PX) {
        lastMap.set(keyObj, currentY);
        minimizeBar();
      }
    };

    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isMobile, minimizeBar]);

  const animatedWidth = isMobile
    ? collapseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [expandedWidth, barHeight],
      })
    : expandedWidth;

  const expandedOpacity = isMobile
    ? collapseAnim.interpolate({
        inputRange: [0, 0.38, 1],
        outputRange: [1, 0, 0],
      })
    : 1;

  const minimizedOpacity = isMobile
    ? collapseAnim.interpolate({
        inputRange: [0, 0.48, 1],
        outputRange: [0, 0, 1],
      })
    : 0;

  const renderTabIcon = (kind: GlyphKind, focused: boolean, showBadge = false) => (
    <View
      style={[
        styles.pillItem,
        {
          width: pillSize,
          height: pillSize,
          borderRadius: pillSize / 2,
        },
        focused && { backgroundColor: colors.tabPillActive },
      ]}
    >
      <NavGlyph
        kind={kind}
        focused={focused}
        size={glyphSize}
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
          bottom: bottomInset,
          left: sideInset,
          width: animatedWidth,
          height: barHeight,
          borderRadius: barHeight / 2,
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
        pointerEvents={isMobile && isMinimized ? 'none' : 'auto'}
        style={[
          styles.expandedRow,
          {
            width: expandedWidth,
            height: barHeight,
            paddingHorizontal: isMobile ? 6 : 10,
            opacity: expandedOpacity,
          },
          Platform.OS === 'web'
            ? ({ pointerEvents: isMobile && isMinimized ? 'none' : 'auto' } as any)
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
              style={[styles.tabItem, { height: barHeight }]}
            >
              {renderTabIcon(tab.kind, isFocused, !!tab.showBadge)}
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {/* Minimized Single Circular Home Button (Mobile Only) */}
      {isMobile && (
        <Animated.View
          pointerEvents={isMinimized ? 'auto' : 'none'}
          style={[
            styles.minimizedHomeOverlay,
            {
              width: barHeight,
              height: barHeight,
              borderRadius: barHeight / 2,
              opacity: minimizedOpacity,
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
                width: barHeight,
                height: barHeight,
                borderRadius: barHeight / 2,
              },
            ]}
          >
            <NavGlyph
              kind="home"
              focused={true}
              size={glyphSize + 2}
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