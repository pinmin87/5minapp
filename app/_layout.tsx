// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // 隐藏顶部的默认 header，让页面更清爽
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#111111', // 选中状态的纯黑色
        tabBarInactiveTintColor: '#94A3B8', // 未选中时的莫兰迪灰
        tabBarStyle: {
          position: 'absolute', // 重点：悬浮脱离文档流
          bottom: 24, // 距离底部一点距离
          left: 20, // 左右留白
          right: 20,
          backgroundColor: '#ffffff', // 纯白胶囊
          borderRadius: 32, // 超大圆角
          height: 64, // 增加高度
          borderTopWidth: 0, // 去除讨厌的自带顶边框
          // 悬浮立体阴影特效
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.08,
          shadowRadius: 20,
          elevation: 10, 
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '800',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Text style={{ fontSize: 20, color: color }}>🏠</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Post',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Text style={{ fontSize: 20, color: color }}>✨</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Text style={{ fontSize: 20, color: color }}>👤</Text>
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    padding: 6,
    borderRadius: 20,
  },
  iconBoxActive: {
    backgroundColor: '#FFFBEB', // 激活时给图标加一个非常轻柔的 5minute 品牌色底座
  }
});