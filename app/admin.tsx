// app/admin.tsx (5minute 平台管理员总控台 - 模块化架构)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminServicesTab from '../components/admin/AdminServicesTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import { supabase } from '../lib/supabase';

// 🛡️ 管理员白名单邮箱（仅名单内账号可进入）
export const ADMIN_EMAILS = ['cosmoseedssg@gmail.com'];

export default function AdminDashboardScreen() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'users' | 'orders'>('overview');
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 3500);
  };

  const fetchAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const email = session?.user?.email?.toLowerCase() || '';
      if (!session || !ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email)) {
        setAuthorized(false);
        setLoading(false);
        return;
      }
      setAuthorized(true);

      const [profilesRes, servicesRes, ordersRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*, service:services(title, price_lite)').order('created_at', { ascending: false }),
      ]);

      const profileList = profilesRes.data || [];
      const profileMap: Record<string, string> = {};
      profileList.forEach((p: any) => {
        profileMap[p.id] = p.display_name || p.full_name || 'User';
      });

      const enrichedServices = (servicesRes.data || []).map((s: any) => ({
        ...s,
        seller_name: profileMap[s.seller_id] || 'Unknown Provider',
      }));

      const enrichedOrders = (ordersRes.data || []).map((o: any) => ({
        ...o,
        buyer_name: profileMap[o.buyer_id] || 'Buyer',
        seller_name: profileMap[o.seller_id] || 'Provider',
      }));

      setUsers(profileList);
      setServices(enrichedServices);
      setOrders(enrichedOrders);
    } catch (err: any) {
      showBanner('error', `Load error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllAdminData();
  }, [fetchAllAdminData]);

  if (authorized === false) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>🚫</Text>
        <Text style={{ fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 8 }}>Access Restricted</Text>
        <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 24 }}>Only authorized 5minute administrators can access this console.</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.backHomeTxt}>Back to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/two')} style={styles.headerBtn}>
          <Text style={styles.headerBackTxt}>← Profile</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>🛡️ 5minute Admin</Text>
          <Text style={styles.headerSub}>Platform Control Center</Text>
        </View>
        <TouchableOpacity onPress={fetchAllAdminData} style={styles.headerBtn}>
          <Text style={styles.refreshTxt}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {banner && (
        <View style={[styles.banner, banner.type === 'success' ? styles.bannerSuccess : styles.bannerError]}>
          <Text style={[styles.bannerTxt, { color: banner.type === 'success' ? '#065F46' : '#BE123C' }]}>{banner.text}</Text>
        </View>
      )}

      <View style={styles.tabBar}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'services', label: 'Services' },
          { key: 'users', label: 'Users' },
          { key: 'orders', label: 'Orders' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity key={tab.key} style={[styles.tabItem, isActive && styles.tabItemActive]} onPress={() => setActiveTab(tab.key as any)}>
              <Text style={[styles.tabTxt, isActive && styles.tabTxtActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#FDCB02" /></View>
      ) : (
        <View style={{ flex: 1 }}>
          {activeTab === 'overview' && <AdminOverviewTab users={users} services={services} orders={orders} onSwitchTab={setActiveTab} />}
          {activeTab === 'services' && <AdminServicesTab services={services} onRefresh={fetchAllAdminData} showBanner={showBanner} />}
          {activeTab === 'users' && <AdminUsersTab users={users} onRefresh={fetchAllAdminData} showBanner={showBanner} />}
          {activeTab === 'orders' && <AdminOrdersTab orders={orders} />}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#FFF' },
  backHomeBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 10 },
  backHomeTxt: { fontSize: 14, fontWeight: '900', color: '#1E1E1E' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#1E1E1E' },
  headerBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  headerBackTxt: { color: '#FDCB02', fontSize: 13, fontWeight: '800' },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  headerSub: { color: '#94A3B8', fontSize: 10, fontWeight: '600' },
  refreshTxt: { color: '#FDCB02', fontSize: 13, fontWeight: '800' },
  banner: { padding: 12, borderBottomWidth: 1 },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  bannerError: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
  bannerTxt: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  tabBar: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  tabItem: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  tabItemActive: { borderColor: '#FDCB02' },
  tabTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  tabTxtActive: { color: '#1E1E1E', fontWeight: '900' }
});