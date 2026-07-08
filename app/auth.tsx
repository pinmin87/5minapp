// app/auth.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// 🔌 引入我们的 Supabase 基站
import { supabase } from '../lib/supabase';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleAuthAction = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    Keyboard.dismiss(); // 自动收起手机键盘

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        Alert.alert('Success', 'Registration successful! Please sign in.');
        setIsSignUp(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        
        // 🎯 核心修复：等确切拿到 session 登录态后，再执行丝滑重置路由，直接杀回 Tabs 首页
        if (data?.session) {
          router.replace('/(tabs)');
        } else {
          if (router.canGoBack()) router.back();
        }
      }
    } catch (error: any) {
      Alert.alert('Authentication Error', error.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.logoText}>5minute</Text>
        <Text style={styles.subtitle}>
          {isSignUp ? 'Create your platform account' : 'Sign in to outsource your tasks'}
        </Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="name@example.com"
            placeholderTextColor="#999999"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#999999"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={handleAuthAction} // 🎯 回车直接执行登录
          />
        </View>

        <TouchableOpacity 
          style={styles.primaryBtn} 
          onPress={handleAuthAction}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#111111" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {isSignUp ? 'Sign Up Now' : 'Sign In'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.toggleBtn} 
          onPress={() => setIsSignUp(!isSignUp)}
        >
          <Text style={styles.toggleText}>
            {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#E2E8F0' },
  logoText: { fontSize: 28, fontWeight: '900', color: '#111111', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666666', textAlign: 'center', marginBottom: 32 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: '#111111', marginBottom: 8 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#111111' },
  primaryBtn: { backgroundColor: '#FFD100', borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: '#111111' },
  toggleBtn: { marginTop: 20, alignItems: 'center' },
  toggleText: { fontSize: 13, color: '#666666', fontWeight: '600' }
});