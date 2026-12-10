// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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

function NavGlyph({
  kind,
  focused,
  size,
  activeColor,
  inactiveColor,
}: {
  kind: 'home' | 'inbox' | 'search' | 'orders' | 'profile';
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

function TabsInner() {
  const [role, setRole] = useState<'buyer' | 'seller'>(g.CatDoesStore.role);
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const isMobile = width < 768;
  const isSmallPhone = width < 390;

  const barHeight = isMobile ? 52 : 56;
  const sideInset = isMobile ? (isSmallPhone ? 18 : 28) : Math.max(24, (width - 420) / 2);
  const bottomInset = Platform.OS === 'ios' ? (isMobile ? 16 : 22) : isMobile ? 12 : 20;
  const pillSize = isMobile ? 38 : 42;
  const glyphSize = isMobile ? 21 : 23;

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

  const renderTabIcon = (
    kind: 'home' | 'inbox' | 'search' | 'orders' | 'profile',
    focused: boolean,
    showBadge = false
  ) => (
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
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: bottomInset,
          left: sideInset,
          right: sideInset,
          height: barHeight,
          borderRadius: barHeight / 2,
          backgroundColor: colors.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: colors.tabBarBorder,
          borderWidth: 1,
          borderColor: colors.tabBarBorder,
          paddingBottom: 0,
          paddingHorizontal: isMobile ? 6 : 10,
          elevation: isDark ? 10 : 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 12,
          zIndex: 9999,
        },
        tabBarItemStyle: {
          flex: 1,
          height: barHeight,
          justifyContent: 'center',
          alignItems: 'center',
        },
      }}
    >
      <Tabs.Screen name="index" options={{ tabBarIcon: ({ focused }) => renderTabIcon('home', focused) }} />
      <Tabs.Screen name="inbox" options={{ tabBarIcon: ({ focused }) => renderTabIcon('inbox', focused, true) }} />
      <Tabs.Screen name="search" options={{ tabBarIcon: ({ focused }) => renderTabIcon('search', focused) }} />
      <Tabs.Screen name="orders" options={{ tabBarIcon: ({ focused }) => renderTabIcon('orders', focused) }} />
      <Tabs.Screen name="two" options={{ tabBarIcon: ({ focused }) => renderTabIcon('profile', focused) }} />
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