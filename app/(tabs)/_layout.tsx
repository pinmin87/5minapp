// app/(tabs)/_layout.tsx (自适应手机/电脑响应式 + IMG_2099紧凑悬浮黑胶囊 + 全局角色联动)
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

// 🎯 核心黑科技：全平台 100% 稳定的纯净状态发射塔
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

export default function TabLayout() {
  const [role, setRole] = useState<'buyer' | 'seller'>(g.CatDoesStore.role);
  const { width } = useWindowDimensions();

  // 📱💻 跨设备响应式断点：手机窄屏 (<768px) vs 电脑/平板宽屏 (>=768px)
  const isCompact = width < 768;
  const isVeryNarrow = width < 380;

  const barHeight = isCompact ? 54 : 58;
  const horizontalMargin = isCompact ? (isVeryNarrow ? 18 : 28) : Math.max(24, (width - 440) / 2);
  const bottomOffset = Platform.OS === 'ios' ? (isCompact ? 18 : 22) : isCompact ? 14 : 20;
  const iconBoxSize = isCompact ? 38 : 42;
  const iconFontSize = isCompact ? 17 : 18;

  useEffect(() => {
    const unsubscribe = g.CatDoesStore.subscribe((newRole: 'buyer' | 'seller') => {
      setRole(newRole);
    });
    return () => unsubscribe();
  }, []);

  // 隐藏云端预览多余的调试面板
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
        tabBarStyle: {
          position: 'absolute',
          bottom: bottomOffset,
          left: horizontalMargin,
          right: horizontalMargin,
          backgroundColor: '#1E1E1E',
          borderRadius: barHeight / 2,
          height: barHeight,
          borderTopWidth: 1,
          borderTopColor: '#323234',
          borderWidth: 1,
          borderColor: '#323234',
          paddingBottom: 0,
          paddingHorizontal: isCompact ? 8 : 12,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 14,
          zIndex: 9999,
        },
        tabBarItemStyle: {
          height: barHeight,
          justifyContent: 'center',
          alignItems: 'center',
        },
      }}
    >
      {/* 1. 首屏 */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.iconWrapper,
                { width: iconBoxSize, height: iconBoxSize, borderRadius: iconBoxSize / 2 },
                focused && styles.activeIconWrapper,
              ]}
            >
              <Text
                style={[
                  styles.emojiIcon,
                  { fontSize: iconFontSize, opacity: focused ? 1 : 0.72, color: '#FFFFFF' },
                ]}
              >
                {role === 'buyer' ? '⌂' : '📈'}
              </Text>
            </View>
          ),
        }}
      />

      {/* 2. 消息中心 (带有粉色角标) */}
      <Tabs.Screen
        name="inbox"
        options={{
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.iconWrapper,
                { width: iconBoxSize, height: iconBoxSize, borderRadius: iconBoxSize / 2 },
                focused && styles.activeIconWrapper,
              ]}
            >
              <Text
                style={[
                  styles.emojiIcon,
                  { fontSize: iconFontSize, opacity: focused ? 1 : 0.72, color: '#FFFFFF' },
                ]}
              >
                {role === 'buyer' ? '✉' : '📥'}
              </Text>
              {!focused && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>1</Text>
                </View>
              )}
            </View>
          ),
        }}
      />

      {/* 3. 搜索/服务管理 */}
      <Tabs.Screen
        name="search"
        options={{
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.iconWrapper,
                { width: iconBoxSize, height: iconBoxSize, borderRadius: iconBoxSize / 2 },
                focused && styles.activeIconWrapper,
              ]}
            >
              <Text
                style={[
                  styles.emojiIcon,
                  { fontSize: iconFontSize, opacity: focused ? 1 : 0.72, color: '#FFFFFF' },
                ]}
              >
                {role === 'buyer' ? '🔍' : '📦'}
              </Text>
            </View>
          ),
        }}
      />

      {/* 4. 订单系统 */}
      <Tabs.Screen
        name="orders"
        options={{
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.iconWrapper,
                { width: iconBoxSize, height: iconBoxSize, borderRadius: iconBoxSize / 2 },
                focused && styles.activeIconWrapper,
              ]}
            >
              <Text
                style={[
                  styles.emojiIcon,
                  { fontSize: iconFontSize, opacity: focused ? 1 : 0.72, color: '#FFFFFF' },
                ]}
              >
                {role === 'buyer' ? '📋' : '🔔'}
              </Text>
            </View>
          ),
        }}
      />

      {/* 5. 用户中心 */}
      <Tabs.Screen
        name="two"
        options={{
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.iconWrapper,
                { width: iconBoxSize, height: iconBoxSize, borderRadius: iconBoxSize / 2 },
                focused && styles.activeIconWrapper,
              ]}
            >
              <Text
                style={[
                  styles.emojiIcon,
                  { fontSize: iconFontSize, opacity: focused ? 1 : 0.72, color: '#FFFFFF' },
                ]}
              >
                {role === 'buyer' ? '👤' : '💼'}
              </Text>
            </View>
          ),
        }}
      />

      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="edit-service" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeIconWrapper: {
    backgroundColor: '#353538',
  },
  emojiIcon: {
    lineHeight: 20,
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -2,
    backgroundColor: '#FF5A82',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#1E1E1E',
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