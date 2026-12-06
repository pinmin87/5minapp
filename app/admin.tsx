// app/admin.tsx (5minute 5级权限总控台 + 商业变现中心 + 销售报表 + 订单账单 + 客服/纠纷隔离)
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AdminChatTab from '../components/admin/AdminChatTab';
import AdminMonetizationTab from '../components/admin/AdminMonetizationTab';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminReportsTab from '../components/admin/AdminReportsTab';
import AdminRolesTab from '../components/admin/AdminRolesTab';
import AdminServicesTab from '../components/admin/AdminServicesTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import { supabase } from '../lib/supabase';

const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: ['overview', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'roles'],
  manager: ['overview', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'roles'],
  super_admin: ['services', 'users', 'chat'],
  operations_manager: ['overview', 'reports', 'orders', 'chat'],
  accountant: ['overview', 'monetization', 'reports', 'orders'],
};

const ALL_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'monetization', label: 'Monetization' },
  { key: 'reports', label: 'Reports' },
  { key: 'services', label: 'Services' },
  { key: 'users', label: 'Users' },
  { key: 'orders', label: 'Orders & Invoices' },
  { key: 'chat', label: 'Support Chat' },
  { key: 'roles', label: 'Team & Roles' },
];

export default function AdminDashboardScreen() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [adminRole, setAdminRole] = useState<string>('owner');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('overview');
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
      if (!session || !email) {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      let resolvedRole: string | null = email === 'cosmoseedssg@gmail.com' ? 'owner' : null;
      const { data: roleRow } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('email', email)
        .maybeSingle();

      if (roleRow?.role && email !== 'cosmoseedssg@gmail.com') {
        resolvedRole = roleRow.role;
      }

      if (!resolvedRole) {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setAuthorized(true);
      setAdminRole(resolvedRole);

      const allowed = ROLE_PERMISSIONS[resolvedRole] || ['overview'];
      setActiveTab((prev) => (allowed.includes(prev) ? prev : allowed[0]));

      const [profilesRes, servicesRes, ordersRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*, service:services(title, price_lite, category_name)').order('created_at', { ascending: false }),
      ]);

      const profileList = profilesRes.data || [];
      const profileMap: Record<string, string> = {};
      profileList.forEach((p: any) => {
        profileMap[p.id] = p.display_name || p.full_name || 'User';
      });

      setUsers(profileList);
      setServices((servicesRes.data || []).map((s: any) => ({
        ...s,
        seller_name: profileMap[s.seller_id] || 'Unknown Provider',
      })));
      setOrders((ordersRes.data || []).map((o: any) => ({
        ...o,
        buyer_name: profileMap[o.buyer_id] || 'Buyer',
        seller_name: profileMap[o.seller_id] || 'Provider',
      })));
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
        <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 24, textAlign: 'center' }}>
          Your email is not assigned to any Admin role. Ask the Owner or Manager to grant access.
        </Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.backHomeTxt}>Back to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const allowedTabs = ALL_TABS.filter((t) => (ROLE_PERMISSIONS[adminRole] || []).includes(t.key));
  const isOwner = adminRole === 'owner';
  const canDeleteServices = adminRole === 'owner' || adminRole === 'manager';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)/two')} style={styles.headerBtn}>
          <Text style={styles.headerBackTxt}>← Profile</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>🛡️ 5minute Admin</Text>
          <Text style={styles.headerSub}>Role: {adminRole.replace('_', ' ').toUpperCase()}</Text>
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

      <View style={styles.tabBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
          {allowedTabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity key={tab.key} style={[styles.tabItem, isActive && styles.tabItemActive]} onPress={() => setActiveTab(tab.key)}>
                <Text style={[styles.tabTxt, isActive && styles.tabTxtActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#FDCB02" /></View>
      ) : (
        <View style={{ flex: 1 }}>
          {activeTab === 'overview' && (
            <AdminOverviewTab
              users={users}
              services={services}
              orders={orders}
              onSwitchTab={setActiveTab}
              canDownload={isOwner}
              showBanner={showBanner}
            />
          )}
          {activeTab === 'monetization' && (
            <AdminMonetizationTab
              canEditPricing={isOwner}
              showBanner={showBanner}
              onRefreshParent={fetchAllAdminData}
            />
          )}
          {activeTab === 'reports' && (
            <AdminReportsTab
              orders={orders}
              services={services}
              canDownload={isOwner}
              showBanner={showBanner}
            />
          )}
          {activeTab === 'services' && (
            <AdminServicesTab
              services={services}
              onRefresh={fetchAllAdminData}
              showBanner={showBanner}
              canDeleteServices={canDeleteServices}
            />
          )}
          {activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              onRefresh={fetchAllAdminData}
              showBanner={showBanner}
              canDeleteRecords={isOwner}
            />
          )}
          {activeTab === 'orders' && <AdminOrdersTab orders={orders} />}
          {activeTab === 'chat' && <AdminChatTab users={users} showBanner={showBanner} />}
          {activeTab === 'roles' && <AdminRolesTab currentRole={adminRole} showBanner={showBanner} />}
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
  headerSub: { color: '#FDCB02', fontSize: 10, fontWeight: '800', marginTop: 2 },
  refreshTxt: { color: '#FDCB02', fontSize: 13, fontWeight: '800' },
  banner: { padding: 12, borderBottomWidth: 1 },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  bannerError: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
  bannerTxt: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  tabBarWrapper: { backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  tabBarScroll: { paddingHorizontal: 10 },
  tabItem: { paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', borderBottomWidth: 3, borderColor: 'transparent' },
  tabItemActive: { borderColor: '#FDCB02' },
  tabTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  tabTxtActive: { color: '#1E1E1E', fontWeight: '900' }
});