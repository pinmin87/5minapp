// components/admin/AdminServicesTab.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

export default function AdminServicesTab({ services, onRefresh, showBanner, canDeleteServices }: any) {
  const [filter, setFilter] = useState<'pending_approval' | 'active' | 'requires_modification'>('pending_approval');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = services.filter((s: any) => {
    const st = (s.status || 'active').toLowerCase();
    return st === filter;
  });

  const handleUpdateStatus = async (serviceId: string, nextStatus: string, label: string) => {
    setUpdatingId(serviceId);
    try {
      const { error } = await supabase.from('services').update({ status: nextStatus }).eq('id', serviceId);
      if (error) throw error;
      showBanner('success', `✅ Service marked as ${label}!`);
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Failed: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!canDeleteServices) return;
    setUpdatingId(serviceId);
    try {
      const { error } = await supabase.from('services').delete().eq('id', serviceId);
      if (error) throw error;
      setConfirmDeleteId(null);
      showBanner('success', '🗑️ Service permanently deleted.');
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Delete failed: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {[
          { key: 'pending_approval', label: 'Pending' },
          { key: 'active', label: 'Active' },
          { key: 'requires_modification', label: 'Rejected' },
        ].map((tab) => {
          const count = services.filter((s: any) => (s.status || 'active').toLowerCase() === tab.key).length;
          const active = filter === tab.key;
          return (
            <TouchableOpacity key={tab.key} style={[styles.chip, active && styles.chipActive]} onPress={() => setFilter(tab.key as any)}>
              <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{tab.label} ({count})</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 36, marginBottom: 10 }}>✨</Text>
            <Text style={styles.emptyTxt}>No services in this status.</Text>
          </View>
        ) : (
          filtered.map((item: any) => {
            const imgs = parseJsonArray(item.image_urls);
            const isBusy = updatingId === item.id;
            const isConfirmingDel = confirmDeleteId === item.id;
            return (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={styles.cardTop}
                  onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
                >
                  {imgs.length > 0 ? (
                    <Image source={{ uri: imgs[0] }} style={styles.thumb} />
                  ) : (
                    <View style={styles.thumbPlaceholder}><Text style={{ fontSize: 20 }}>⚡️</Text></View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catTxt} numberOfLines={1}>{item.category_name || 'General Service'}</Text>
                    <Text style={styles.titleTxt} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.priceTxt}>Lite: MYR {item.price_lite} {item.price_plus > 0 ? `| Plus: MYR ${item.price_plus}` : ''}</Text>
                    <Text style={styles.sellerTxt}>Provider: {item.seller_name || 'Unknown'}</Text>
                  </View>
                </TouchableOpacity>

                {item.description ? (
                  <Text style={styles.descTxt} numberOfLines={3}>{item.description}</Text>
                ) : null}

                <View style={styles.actionRow}>
                  {isBusy ? (
                    <ActivityIndicator color="#1E1E1E" />
                  ) : isConfirmingDel ? (
                    <>
                      <TouchableOpacity style={styles.confirmDelBtn} onPress={() => handleDeleteService(item.id)}>
                        <Text style={styles.confirmDelTxt}>Confirm Delete</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.cancelDelBtn} onPress={() => setConfirmDeleteId(null)}>
                        <Text style={styles.cancelDelTxt}>Cancel</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      {filter !== 'active' && (
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleUpdateStatus(item.id, 'active', 'Active (Live)')}
                        >
                          <Text style={styles.approveBtnTxt}>✅ Approve</Text>
                        </TouchableOpacity>
                      )}
                      {filter !== 'requires_modification' && (
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => handleUpdateStatus(item.id, 'requires_modification', 'Requires Modification')}
                        >
                          <Text style={styles.rejectBtnTxt}>❌ Reject</Text>
                        </TouchableOpacity>
                      )}
                      {canDeleteServices && (
                        <TouchableOpacity
                          style={styles.deleteBtn}
                          onPress={() => setConfirmDeleteId(item.id)}
                        >
                          <Text style={styles.deleteBtnTxt}>🗑 Delete</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  filterRow: { flexDirection: 'row', padding: 15, gap: 10, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  chip: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center' },
  chipActive: { backgroundColor: '#FDCB02' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: '#94A3B8' },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 15 },
  cardTop: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  thumb: { width: 76, height: 76, borderRadius: 8, backgroundColor: '#F1F5F9' },
  thumbPlaceholder: { width: 76, height: 76, borderRadius: 8, backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center' },
  catTxt: { fontSize: 10, fontWeight: '800', color: '#D97706', textTransform: 'uppercase', marginBottom: 3 },
  titleTxt: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginBottom: 4 },
  priceTxt: { fontSize: 13, fontWeight: '800', color: '#15803D', marginBottom: 2 },
  sellerTxt: { fontSize: 11, color: '#64748B' },
  descTxt: { fontSize: 12, color: '#475569', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 6, marginBottom: 12, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderColor: '#F1F5F9', paddingTop: 12 },
  approveBtn: { flex: 1, backgroundColor: '#FDCB02', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  approveBtnTxt: { fontSize: 12, fontWeight: '900', color: '#1E1E1E' },
  rejectBtn: { flex: 1, backgroundColor: '#FFF1F2', paddingVertical: 11, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#FECDD3' },
  rejectBtnTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' },
  deleteBtn: { paddingHorizontal: 14, backgroundColor: '#1E1E1E', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  deleteBtnTxt: { fontSize: 12, fontWeight: '800', color: '#FFF' },
  confirmDelBtn: { flex: 1, backgroundColor: '#E11D48', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  confirmDelTxt: { fontSize: 12, fontWeight: '900', color: '#FFF' },
  cancelDelBtn: { flex: 1, backgroundColor: '#F1F5F9', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  cancelDelTxt: { fontSize: 12, fontWeight: '800', color: '#334155' }
});