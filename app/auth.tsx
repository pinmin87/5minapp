// app/auth.tsx (Direct Web Redirect to /(tabs)/search After Sign In / Instant Sign Up + Web Alert Fallback + Preserved Native Flow)
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const postAuthRoute = Platform.OS === 'web' ? '/(tabs)/search' : '/(tabs)';

  const handleAuthAction = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      showAlert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    Keyboard.dismiss();

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
        if (error) throw error;

        if (data?.session) {
          router.replace(postAuthRoute as any);
          return;
        }

        showAlert('Success', 'Registration successful! Please sign in.');
        setIsSignUp(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;

        if (data?.session) {
          router.replace(postAuthRoute as any);
        } else if (router.canGoBack()) {
          router.back();
        }
      }
    } catch (error: any) {
      showAlert('Authentication Error', error.message || 'Action failed');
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
            onSubmitEditing={handleAuthAction}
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
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  logoText: { fontSize: 28, fontWeight: '900', color: '#111111', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666666', textAlign: 'center', marginBottom: 32 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: '#111111', marginBottom: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111111',
  },
  primaryBtn: { backgroundColor: '#FFD100', borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: '#111111' },
  toggleBtn: { marginTop: 20, alignItems: 'center' },
  toggleText: { fontSize: 13, color: '#666666', fontWeight: '600' },
});