// components/admin/AdminOverviewTab.tsx
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminOverviewTab({ users, services, orders, onSwitchTab, canDownload, showBanner }: any) {
  const totalUsers = users.length;
  const sellerCount = users.filter((u: any) => u.is_seller).length;
  const buyerCount = totalUsers - sellerCount;

  const pendingServicesCount = services.filter((s: any) => (s.status || '').toLowerCase() === 'pending_approval').length;
  const activeServicesCount = services.filter((s: any) => (s.status || '').toLowerCase() === 'active').length;

  let totalGmv = 0;
  let clearingEscrow = 0;
  let activeEscrow = 0;
  const now = new Date().getTime();

  orders.forEach((o: any) => {
    const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
    const status = (o.status || '').toLowerCase();
    if (status === 'completed') {
      totalGmv += price;
      const completedTime = new Date(o.updated_at || o.created_at).getTime();
      const days = (now - completedTime) / (1000 * 3600 * 24);
      if (days < 7) clearingEscrow += price;
    } else if (status === 'pending' || status === 'in_progress' || status === 'delivered') {
      activeEscrow += price;
    }
  });

  const handleExportAllDataCSV = () => {
    if (!canDownload) return;
    if (Platform.OS === 'web') {
      try {
        const lines = ['Type,ID,Title_Or_Name,Status_Or_Role,Amount_MYR,Date'];
        users.forEach((u: any) => lines.push(`User,${u.id},"${(u.display_name || u.full_name || '').replace(/"/g, '')}",${u.is_seller ? 'Provider' : 'Buyer'},0,${u.created_at || ''}`));
        services.forEach((s: any) => lines.push(`Service,${s.id},"${(s.title || '').replace(/"/g, '')}",${s.status || ''},${s.price_lite || 0},${s.created_at || ''}`));
        orders.forEach((o: any) => lines.push(`Order,${o.id},"${(o.service?.title || 'Order').replace(/"/g, '')}",${o.status || ''},${o.price_paid || o.service?.price_lite || 0},${o.created_at || ''}`));

        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `5minute_Full_Platform_Export_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showBanner?.('success', '✅ Full platform data exported (CSV).');
      } catch (e: any) {
        showBanner?.('error', `Export failed: ${e.message}`);
      }
    } else {
      showBanner?.('success', '✅ CSV export is available on Web / Desktop browser.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      {canDownload && (
        <TouchableOpacity style={styles.exportBtn} onPress={handleExportAllDataCSV}>
          <Text style={styles.exportBtnTxt}>📥 Download All Platform Data (CSV · Owner Only)</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.sectionTitle}>Platform Financial Summary (MYR)</Text>
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>TOTAL COMPLETED GMV</Text>
        <Text style={styles.heroAmount}>MYR {totalGmv.toFixed(2)}</Text>
        <View style={styles.heroDivider} />
        <View style={styles.heroSubRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subLabel}>7-Day Holding (Clearing)</Text>
            <Text style={styles.subVal}>MYR {clearingEscrow.toFixed(2)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.subLabel}>Active Orders Escrow</Text>
            <Text style={styles.subVal}>MYR {activeEscrow.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Action Required</Text>
      <TouchableOpacity style={styles.alertCard} onPress={() => onSwitchTab('services')}>
        <View style={{ flex: 1 }}>
          <Text style={styles.alertTitle}>⏳ Pending Service Approvals</Text>
          <Text style={styles.alertSub}>New or edited services waiting for your review</Text>
        </View>
        <View style={[styles.badge, pendingServicesCount > 0 && { backgroundColor: '#FDCB02' }]}>
          <Text style={styles.badgeTxt}>{pendingServicesCount}</Text>
        </View>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Marketplace Metrics</Text>
      <View style={styles.grid}>
        <TouchableOpacity style={styles.statCard} onPress={() => onSwitchTab('users')}>
          <Text style={styles.statEmoji}>👥</Text>
          <Text style={styles.statVal}>{totalUsers}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
          <Text style={styles.statHint}>{sellerCount} Providers · {buyerCount} Buyers</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.statCard} onPress={() => onSwitchTab('services')}>
          <Text style={styles.statEmoji}>⚡️</Text>
          <Text style={styles.statVal}>{activeServicesCount}</Text>
          <Text style={styles.statLabel}>Live Services</Text>
          <Text style={styles.statHint}>{services.length} Total Listed</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.statCard} onPress={() => onSwitchTab('orders')}>
          <Text style={styles.statEmoji}>📦</Text>
          <Text style={styles.statVal}>{orders.length}</Text>
          <Text style={styles.statLabel}>Total Orders</Text>
          <Text style={styles.statHint}>Tap to inspect billing</Text>
        </TouchableOpacity>

        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>🇲🇾</Text>
          <Text style={styles.statVal}>MYR</Text>
          <Text style={styles.statLabel}>Active Currency</Text>
          <Text style={styles.statHint}>Malaysia & SG Ready</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  exportBtn: { backgroundColor: '#1E1E1E', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', marginBottom: 16, borderWidth: 1.5, borderColor: '#FDCB02' },
  exportBtnTxt: { color: '#FDCB02', fontSize: 13, fontWeight: '900' },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12, marginTop: 10 },
  heroCard: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 22, marginBottom: 20 },
  heroLabel: { fontSize: 11, fontWeight: '800', color: '#FDCB02', letterSpacing: 1, marginBottom: 6 },
  heroAmount: { fontSize: 34, fontWeight: '900', color: '#FFFFFF' },
  heroDivider: { height: 1, backgroundColor: '#334155', marginVertical: 16 },
  heroSubRow: { flexDirection: 'row', gap: 15 },
  subLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 4 },
  subVal: { fontSize: 16, fontWeight: '800', color: '#F8FAFC' },
  alertCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 20 },
  alertTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  alertSub: { fontSize: 12, color: '#64748B' },
  badge: { backgroundColor: '#F1F5F9', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  badgeTxt: { fontSize: 15, fontWeight: '900', color: '#1E1E1E' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  statCard: { width: '48%', backgroundColor: '#FFF', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 4 },
  statEmoji: { fontSize: 22, marginBottom: 8 },
  statVal: { fontSize: 24, fontWeight: '900', color: '#1E293B', marginBottom: 4 },
  statLabel: { fontSize: 13, fontWeight: '800', color: '#334155', marginBottom: 4 },
  statHint: { fontSize: 11, color: '#94A3B8' }
});