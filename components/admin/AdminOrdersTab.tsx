// components/admin/AdminOrdersTab.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminOrdersTab({ orders }: any) {
  const [filter, setFilter] = useState<'all' | 'paid_escrow' | 'completed' | 'unpaid'>('all');

  const getPaymentMeta = (o: any) => {
    const st = (o.status || '').toLowerCase();
    const paySt = (o.payment_status || '').toLowerCase();

    if (paySt === 'unpaid' || st === 'unpaid' || st === 'awaiting_payment') {
      return {
        invoiceStatus: 'UNPAID INVOICE',
        invoiceColor: '#E11D48',
        invoiceBg: '#FFE4E6',
        escrowText: 'Awaiting Buyer Payment',
      };
    }
    if (st === 'cancelled' || st === 'canceled') {
      return {
        invoiceStatus: 'REFUNDED / VOID',
        invoiceColor: '#64748B',
        invoiceBg: '#F1F5F9',
        escrowText: 'Order Cancelled',
      };
    }
    if (st === 'completed') {
      const completedDate = new Date(o.updated_at || o.created_at).getTime();
      const daysPassed = (new Date().getTime() - completedDate) / (1000 * 3600 * 24);
      if (daysPassed < 7) {
        const left = Math.ceil(7 - daysPassed);
        return {
          invoiceStatus: 'PAID · CLEARING',
          invoiceColor: '#2563EB',
          invoiceBg: '#DBEAFE',
          escrowText: `7-Day Escrow (${left}d left)`,
        };
      }
      return {
        invoiceStatus: 'PAID · SETTLED',
        invoiceColor: '#15803D',
        invoiceBg: '#DCFCE7',
        escrowText: 'Cleared & Available to Provider',
      };
    }
    return {
      invoiceStatus: 'PAID · IN ESCROW',
      invoiceColor: '#D97706',
      invoiceBg: '#FEF3C7',
      escrowText: 'Funds Held Safely in Escrow',
    };
  };

  const filtered = orders.filter((o: any) => {
    const st = (o.status || '').toLowerCase();
    const paySt = (o.payment_status || '').toLowerCase();
    if (filter === 'unpaid') return paySt === 'unpaid' || st === 'unpaid' || st === 'awaiting_payment';
    if (filter === 'completed') return st === 'completed';
    if (filter === 'paid_escrow') return st === 'pending' || st === 'in_progress' || st === 'delivered';
    return true;
  });

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar} contentContainerStyle={{ paddingHorizontal: 15, gap: 8, alignItems: 'center' }}>
        {[
          { key: 'all', label: `All (${orders.length})` },
          { key: 'paid_escrow', label: 'Paid · In Escrow' },
          { key: 'completed', label: 'Paid · Completed' },
          { key: 'unpaid', label: 'Unpaid' },
        ].map((t) => (
          <TouchableOpacity key={t.key} style={[styles.chip, filter === t.key && styles.chipActive]} onPress={() => setFilter(t.key as any)}>
            <Text style={[styles.chipTxt, filter === t.key && styles.chipTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}><Text style={styles.emptyTxt}>No orders or invoices in this status.</Text></View>
        ) : (
          filtered.map((o: any) => {
            const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
            const payMeta = getPaymentMeta(o);
            const shortId = o.id.slice(0, 8).toUpperCase();
            const createdStr = o.created_at ? new Date(o.created_at).toLocaleDateString('en-GB') : '';

            return (
              <TouchableOpacity
                key={o.id}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => router.push({ pathname: '/order-detail', params: { id: o.id } })}
              >
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.orderId}>ORDER #{shortId} · INV-{shortId}</Text>
                    <Text style={styles.dateTxt}>Issued: {createdStr}</Text>
                  </View>
                  <View style={[styles.payBadge, { backgroundColor: payMeta.invoiceBg }]}>
                    <Text style={[styles.payBadgeTxt, { color: payMeta.invoiceColor }]}>{payMeta.invoiceStatus}</Text>
                  </View>
                </View>

                <Text style={styles.serviceTitle} numberOfLines={1}>{o.service?.title || 'Custom Service Order'}</Text>

                <View style={styles.partiesBox}>
                  <Text style={styles.partyTxt}>🛒 Buyer: <Text style={{ fontWeight: '800', color: '#1E293B' }}>{o.buyer_name || 'Buyer'}</Text></Text>
                  <Text style={styles.partyTxt}>🛠️ Provider: <Text style={{ fontWeight: '800', color: '#1E293B' }}>{o.seller_name || 'Provider'}</Text></Text>
                  <Text style={styles.partyTxt}>🏦 Payment & Escrow: <Text style={{ fontWeight: '700', color: '#334155' }}>{payMeta.escrowText}</Text></Text>
                </View>

                <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: '#F1F5F9' }]}>
                  <Text style={styles.statusLabel}>Order Work Status: <Text style={{ fontWeight: '900', color: '#1E293B' }}>{(o.status || 'pending').toUpperCase()}</Text></Text>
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
  filterBar: { maxHeight: 58, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#F1F5F9' },
  chipActive: { backgroundColor: '#FDCB02' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: '#94A3B8' },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderId: { fontSize: 11, fontWeight: '900', color: '#1E293B' },
  dateTxt: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  payBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  payBadgeTxt: { fontSize: 10, fontWeight: '900' },
  serviceTitle: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginVertical: 8 },
  partiesBox: { backgroundColor: '#F8FAFC', padding: 10, borderRadius: 8, gap: 4 },
  partyTxt: { fontSize: 12, color: '#64748B' },
  statusLabel: { fontSize: 12, color: '#64748B' },
  amountTxt: { fontSize: 16, fontWeight: '900', color: '#15803D' }
});