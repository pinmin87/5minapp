// components/admin/AdminReportsTab.tsx
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const PERIODS = [
  { key: 'daily', label: 'Daily (Today)' },
  { key: 'weekly', label: 'Weekly (7 Days)' },
  { key: 'monthly', label: 'Monthly (This Month)' },
  { key: 'yearly', label: 'Yearly (This Year)' },
];

export default function AdminReportsTab({ orders, services, canDownload, showBanner }: any) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const serviceCatMap: Record<string, string> = {};
  services.forEach((s: any) => {
    const majorCat = (s.category_name || 'General Services').split('/')[0].trim();
    serviceCatMap[s.id] = majorCat;
  });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sevenDaysAgo = now.getTime() - 7 * 24 * 3600 * 1000;
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

  const filteredOrders = orders.filter((o: any) => {
    const t = new Date(o.created_at).getTime();
    if (period === 'daily') return t >= startOfToday;
    if (period === 'weekly') return t >= sevenDaysAgo;
    if (period === 'monthly') return t >= startOfMonth;
    return t >= startOfYear;
  });

  let totalSales = 0;
  let completedSales = 0;
  let pendingEscrowSales = 0;
  const categoryStats: Record<string, { sales: number; count: number }> = {};

  filteredOrders.forEach((o: any) => {
    const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
    const st = (o.status || '').toLowerCase();
    if (st !== 'cancelled' && st !== 'canceled') {
      totalSales += price;
      if (st === 'completed') completedSales += price;
      else pendingEscrowSales += price;

      const cat = serviceCatMap[o.service_id] || (o.service?.category_name || 'General Services').split('/')[0].trim();
      if (!categoryStats[cat]) categoryStats[cat] = { sales: 0, count: 0 };
      categoryStats[cat].sales += price;
      categoryStats[cat].count += 1;
    }
  });

  const sortedCategories = Object.entries(categoryStats)
    .map(([name, val]) => ({ name, ...val }))
    .sort((a, b) => b.sales - a.sales);

  const avgOrderValue = filteredOrders.length > 0 ? totalSales / filteredOrders.length : 0;

  const handleDownloadReportCSV = () => {
    if (!canDownload) return;
    if (Platform.OS === 'web') {
      try {
        const lines = ['Period,Category,Orders_Count,Total_Sales_MYR'];
        sortedCategories.forEach((c) => {
          lines.push(`${period.toUpperCase()},"${c.name.replace(/"/g, '')}",${c.count},${c.sales.toFixed(2)}`);
        });
        lines.push(`${period.toUpperCase()},TOTAL_ALL_CATEGORIES,${filteredOrders.length},${totalSales.toFixed(2)}`);

        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `5minute_Sales_Report_${period}_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showBanner?.('success', `✅ ${period.toUpperCase()} Sales Report exported!`);
      } catch (err: any) {
        showBanner?.('error', `Export failed: ${err.message}`);
      }
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <View style={styles.periodRow}>
        {PERIODS.map((p) => {
          const active = period === p.key;
          return (
            <TouchableOpacity key={p.key} style={[styles.periodChip, active && styles.periodChipActive]} onPress={() => setPeriod(p.key as any)}>
              <Text style={[styles.periodTxt, active && styles.periodTxtActive]}>{p.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {canDownload && (
        <TouchableOpacity style={styles.exportBtn} onPress={handleDownloadReportCSV}>
          <Text style={styles.exportBtnTxt}>📥 Export {period.toUpperCase()} Sales Report (CSV · Owner Only)</Text>
        </TouchableOpacity>
      )}

      <View style={styles.summaryCard}>
        <Text style={styles.summarySub}>{period.toUpperCase()} GROSS SALES (MYR)</Text>
        <Text style={styles.summaryBig}>MYR {totalSales.toFixed(2)}</Text>

        <View style={styles.divider} />

        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Orders</Text>
            <Text style={styles.metricVal}>{filteredOrders.length}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Completed</Text>
            <Text style={[styles.metricVal, { color: '#4ADE80' }]}>MYR {completedSales.toFixed(0)}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Avg Order</Text>
            <Text style={styles.metricVal}>MYR {avgOrderValue.toFixed(0)}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Sales Breakdown by Category ({sortedCategories.length})</Text>
      {sortedCategories.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 34, marginBottom: 8 }}>📊</Text>
          <Text style={styles.emptyTxt}>No sales recorded in this period yet.</Text>
        </View>
      ) : (
        sortedCategories.map((cat) => {
          const pct = totalSales > 0 ? Math.round((cat.sales / totalSales) * 100) : 0;
          return (
            <View key={cat.name} style={styles.catCard}>
              <View style={styles.catHeader}>
                <Text style={styles.catName} numberOfLines={1}>{cat.name}</Text>
                <Text style={styles.catSales}>MYR {cat.sales.toFixed(2)}</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${Math.max(pct, 4)}%` }]} />
              </View>
              <View style={styles.catFooter}>
                <Text style={styles.catMeta}>{cat.count} order(s)</Text>
                <Text style={styles.catPct}>{pct}% of total</Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  periodChip: { width: '48.5%', paddingVertical: 11, borderRadius: 8, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  periodChipActive: { backgroundColor: '#FDCB02', borderColor: '#1E1E1E' },
  periodTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  periodTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  exportBtn: { backgroundColor: '#1E1E1E', paddingVertical: 13, borderRadius: 10, alignItems: 'center', marginBottom: 16, borderWidth: 1.5, borderColor: '#FDCB02' },
  exportBtnTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '900' },
  summaryCard: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 22, marginBottom: 22 },
  summarySub: { fontSize: 11, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.8, marginBottom: 6 },
  summaryBig: { fontSize: 34, fontWeight: '900', color: '#FFF' },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 16 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metricItem: { flex: 1 },
  metricLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 4 },
  metricVal: { fontSize: 16, fontWeight: '900', color: '#FFF' },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  emptyBox: { alignItems: 'center', backgroundColor: '#FFF', padding: 40, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  emptyTxt: { fontSize: 13, fontWeight: '700', color: '#94A3B8' },
  catCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  catName: { flex: 1, fontSize: 14, fontWeight: '800', color: '#1E293B', marginRight: 10 },
  catSales: { fontSize: 15, fontWeight: '900', color: '#15803D' },
  barBg: { height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  barFill: { height: 8, backgroundColor: '#FDCB02', borderRadius: 4 },
  catFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  catMeta: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  catPct: { fontSize: 11, color: '#1E293B', fontWeight: '800' }
});