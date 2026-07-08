// app/(tabs)/_layout.tsx (免安装纯净版：自带全局中枢的黑胶囊，完美变身)
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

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
      return () => { this.listeners = this.listeners.filter((l: any) => l !== listener); };
    }
  };
}

export default function TabLayout() {
  const [role, setRole] = useState<'buyer'|'seller'>(g.CatDoesStore.role);

  useEffect(() => {
    // 监听全局信号，一旦 Profile 点了切换，底栏瞬间变身！
    const unsubscribe = g.CatDoesStore.subscribe((newRole: 'buyer'|'seller') => {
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
        tabBarShowLabel: false, // 极致高冷：隐藏文字
        tabBarStyle: {
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? 30 : 20,
          left: 20, right: 20, 
          backgroundColor: '#222222', // 🎯 高级黑灰底色
          borderRadius: 40,
          height: 70,
          borderTopWidth: 1, borderTopColor: '#333333', 
          borderWidth: 1, borderColor: '#333333',
          paddingBottom: 0, paddingHorizontal: 10, 
          elevation: 15, shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.5, shadowRadius: 20,
          zIndex: 9999,
        },
      }}>
      
      {/* 1. 首屏 */}
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              <Text style={[styles.emojiIcon, { opacity: focused ? 1 : 0.5 }]}>
                {role === 'buyer' ? '🏠' : '📈'}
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
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              <Text style={[styles.emojiIcon, { opacity: focused ? 1 : 0.5 }]}>
                {role === 'buyer' ? '✉️' : '📥'}
              </Text>
              {!focused && (
                <View style={styles.badge}><Text style={styles.badgeText}>1</Text></View>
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
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              <Text style={[styles.emojiIcon, { opacity: focused ? 1 : 0.5 }]}>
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
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              <Text style={[styles.emojiIcon, { opacity: focused ? 1 : 0.5 }]}>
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
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              <Text style={[styles.emojiIcon, { opacity: focused ? 1 : 0.5 }]}>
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
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center',
    position: 'relative',
  },
  activeIconWrapper: {
    backgroundColor: '#3A3A3C', // 🎯 选中时的灰色大圆底座
  },
  emojiIcon: { fontSize: 22 },
  badge: {
    position: 'absolute', top: 2, right: 0,
    backgroundColor: '#FF5A82', // 🎯 粉色角标
    minWidth: 18, height: 18, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#222222', 
    paddingHorizontal: 4, zIndex: 10,
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' }
});