// components/admin/AdminOrdersTab.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminOrdersTab({ orders }: any) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = orders.filter((o: any) => {
    const st = (o.status || '').toLowerCase();
    if (statusFilter === 'active') return st === 'pending' || st === 'in_progress' || st === 'delivered';
    if (statusFilter === 'completed') return st === 'completed';
    return true;
  });

  const getEscrowLabel = (o: any) => {
    const st = (o.status || '').toLowerCase();
    if (st !== 'completed') return { text: 'In Escrow (Active)', color: '#D97706', bg: '#FEF3C7' };
    const completedDate = new Date(o.updated_at || o.created_at).getTime();
    const daysPassed = (new Date().getTime() - completedDate) / (1000 * 3600 * 24);
    if (daysPassed < 7) {
      const left = Math.ceil(7 - daysPassed);
      return { text: `Clearing (${left}d left)`, color: '#2563EB', bg: '#DBEAFE' };
    }
    return { text: 'Cleared / Available', color: '#15803D', bg: '#DCFCE7' };
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {[
          { key: 'all', label: `All Orders (${orders.length})` },
          { key: 'active', label: 'In Progress' },
          { key: 'completed', label: 'Completed' },
        ].map((t) => (
          <TouchableOpacity key={t.key} style={[styles.chip, statusFilter === t.key && styles.chipActive]} onPress={() => setStatusFilter(t.key as any)}>
            <Text style={[styles.chipTxt, statusFilter === t.key && styles.chipTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}><Text style={styles.emptyTxt}>No orders found.</Text></View>
        ) : (
          filtered.map((o: any) => {
            const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
            const escrow = getEscrowLabel(o);
            return (
              <TouchableOpacity
                key={o.id}
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => router.push({ pathname: '/order-detail', params: { id: o.id } })}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.orderId}>#{o.id.slice(0, 8).toUpperCase()}</Text>
                  <View style={[styles.escrowBadge, { backgroundColor: escrow.bg }]}>
                    <Text style={[styles.escrowTxt, { color: escrow.color }]}>{escrow.text}</Text>
                  </View>
                </View>

                <Text style={styles.serviceTitle} numberOfLines={1}>{o.service?.title || 'Custom Service Order'}</Text>

                <View style={styles.partiesBox}>
                  <Text style={styles.partyTxt}>🛒 Buyer: <Text style={{ fontWeight: '800', color: '#1E293B' }}>{o.buyer_name || 'Buyer'}</Text></Text>
                  <Text style={styles.partyTxt}>🛠️ Provider: <Text style={{ fontWeight: '800', color: '#1E293B' }}>{o.seller_name || 'Provider'}</Text></Text>
                </View>

                <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: '#F1F5F9' }]}>
                  <Text style={styles.statusLabel}>Status: <Text style={{ fontWeight: '900', color: '#1E293B' }}>{(o.status || 'pending').toUpperCase()}</Text></Text>
                  <Text style={styles.amountTxt}>MYR {price.toFixed(2)}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  filterRow: { flexDirection: 'row', padding: 15, gap: 8, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  chip: { flex: 1, paddingVertical: 9, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center' },
  chipActive: { backgroundColor: '#FDCB02' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: '#94A3B8' },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 11, fontWeight: '800', color: '#94A3B8' },
  escrowBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  escrowTxt: { fontSize: 10, fontWeight: '900' },
  serviceTitle: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginVertical: 6 },
  partiesBox: { backgroundColor: '#F8FAFC', padding: 10, borderRadius: 8, gap: 4 },
  partyTxt: { fontSize: 12, color: '#64748B' },
  statusLabel: { fontSize: 12, color: '#64748B' },
  amountTxt: { fontSize: 16, fontWeight: '900', color: '#15803D' }
});