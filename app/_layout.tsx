// app/_layout.tsx (铁律守护：全局路由总闸)
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack 
      // 全局默认隐藏丑陋的原生顶栏，由我们自己手写的高颜值 Header 接管
      screenOptions={{ headerShown: false }}
    >
      {/* 1. 注册核心底层：放行所有的底部 Tab 导航页面 */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      
      {/* 
        🔥 2. 架构师核心修改：正式向总闸注册 chat 文件夹！
        加上 slide_from_right，让进入聊天室的动作像微信一样丝滑
      */}
      <Stack.Screen 
        name="chat" 
        options={{ 
          headerShown: false,
          animation: 'slide_from_right' 
        }} 
      />
      
      {/* 3. 注册其他可能用到的全局模态框 (如果有用到 modal.tsx) */}
      <Stack.Screen 
        name="modal" 
        options={{ presentation: 'modal', headerShown: false }} 
      />
      
      {/* 4. 防崩溃托底：找不到页面时的 404 捕获 */}
      <Stack.Screen name="+not-found" options={{ title: 'Oops!' }} />
    </Stack>
  );
}