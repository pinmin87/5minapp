// components/admin/AdminMonetizationTab.tsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

export default function AdminMonetizationTab({ canEditPricing, showBanner, onRefreshParent }: any) {
  const [subTab, setSubTab] = useState<'requests' | 'pricing'>('requests');
  const [requests, setRequests] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadMonetization = async () => {
    setLoading(true);
    const [reqRes, setRes] = await Promise.all([
      supabase.from('monetization_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('monetization_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    setRequests(reqRes.data || []);
    setSettings(setRes.data || {});
    setLoading(false);
  };

  useEffect(() => {
    loadMonetization();
  }, []);

  const handleApproveRequest = async (req: any) => {
    setBusyId(req.id);
    try {
      const expiresAt = new Date(Date.now() + (req.duration_days || 30) * 24 * 3600 * 1000).toISOString();

      await supabase.from('monetization_requests').update({
        status: 'approved',
        approved_at: new Date().toISOString(),
      }).eq('id', req.id);

      if (req.request_type === 'subscription') {
        await supabase.from('profiles').update({
          is_subscribed: true,
          subscription_plan: req.item_code,
          subscription_expires_at: expiresAt,
        }).eq('id', req.seller_id);
      } else if (req.request_type === 'ad_boost') {
        await supabase.from('profiles').update({
          is_featured_ad: true,
        }).eq('id', req.seller_id);
      }

      showBanner('success', `✅ Approved "${req.item_label}" for ${req.seller_name}!`);
      await loadMonetization();
      onRefreshParent?.();
    } catch (err: any) {
      showBanner('error', `❌ Approve failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRequest = async (req: any) => {
    setBusyId(req.id);
    try {
      await supabase.from('monetization_requests').update({ status: 'rejected' }).eq('id', req.id);
      showBanner('success', `⚠️ Request rejected.`);
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `❌ Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    if (!canEditPricing) return;
    setSavingSettings(true);
    try {
      const payload = {
        id: 1,
        pro_monthly_myr: Number(settings.pro_monthly_myr) || 59,
        pro_yearly_myr: Number(settings.pro_yearly_myr) || 590,
        comm_free_pct: Number(settings.comm_free_pct) || 12,
        comm_monthly_pct: Number(settings.comm_monthly_pct) || 8,
        comm_yearly_pct: Number(settings.comm_yearly_pct) || 5,
        buyer_fee_pct: Number(settings.buyer_fee_pct) || 5,
        buyer_fee_min_myr: Number(settings.buyer_fee_min_myr) || 3,
        buyer_fee_max_myr: Number(settings.buyer_fee_max_myr) || 30,
        ad_hero_weekly_myr: Number(settings.ad_hero_weekly_myr) || 199,
        ad_hero_monthly_myr: Number(settings.ad_hero_monthly_myr) || 599,
        ad_category_weekly_myr: Number(settings.ad_category_weekly_myr) || 39,
        ad_category_monthly_myr: Number(settings.ad_category_monthly_myr) || 119,
        ad_featured_weekly_myr: Number(settings.ad_featured_weekly_myr) || 79,
        ad_featured_monthly_myr: Number(settings.ad_featured_monthly_myr) || 229,
        ad_urgent_lead_myr: Number(settings.ad_urgent_lead_myr) || 15,
        early_bird_limit: Number(settings.early_bird_limit) || 100,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('monetization_settings').upsert(payload);
      if (error) throw error;
      showBanner('success', '✅ Global subscription, commission & ad rates updated across platform!');
    } catch (err: any) {
      showBanner('error', `❌ Save failed: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const approvedRevenue = requests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <View style={styles.container}>
      <View style={styles.switchRow}>
        <TouchableOpacity style={[styles.swBtn, subTab === 'requests' && styles.swBtnActive]} onPress={() => setSubTab('requests')}>
          <Text style={[styles.swTxt, subTab === 'requests' && styles.swTxtActive]}>💰 Sub & Ad Orders ({pendingCount} Pending)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.swBtn, subTab === 'pricing' && styles.swBtnActive]} onPress={() => setSubTab('pricing')}>
          <Text style={[styles.swTxt, subTab === 'pricing' && styles.swTxtActive]}>⚙️ Rates & Pricing</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
      ) : subTab === 'requests' ? (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          <View style={styles.revCard}>
            <Text style={styles.revLabel}>SUBSCRIPTION & AD REVENUE (APPROVED)</Text>
            <Text style={styles.revAmount}>MYR {approvedRevenue.toFixed(2)}</Text>
            <Text style={styles.revHint}>Total {requests.length} monetization records</Text>
          </View>

          {requests.length === 0 ? (
            <Text style={styles.emptyTxt}>No subscription or ad requests submitted yet.</Text>
          ) : (
            requests.map((r) => (
              <View key={r.id} style={styles.reqCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={styles.reqSeller}>{r.seller_name}</Text>
                  <Text style={styles.reqAmt}>MYR {Number(r.amount_myr).toFixed(2)}</Text>
                </View>
                <Text style={styles.reqTitle}>{r.item_label}</Text>
                {r.payment_ref ? <Text style={styles.reqRef}>Ref: {r.payment_ref}</Text> : null}

                {r.status === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleApproveRequest(r)} disabled={busyId === r.id}>
                      <Text style={styles.approveTxt}>✅ Approve & Activate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleRejectRequest(r)} disabled={busyId === r.id}>
                      <Text style={styles.rejectTxt}>❌ Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text style={[styles.doneTag, { color: r.status === 'approved' ? '#15803D' : '#E11D48' }]}>
                    ● {r.status.toUpperCase()}
                  </Text>
                )}
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          <Text style={styles.secHead}>1. Subscription Plans & Early-Bird Quota</Text>
          <View style={styles.box}>
            {[
              { key: 'pro_monthly_myr', label: 'Pro Monthly Price (MYR)' },
              { key: 'pro_yearly_myr', label: 'Pro Yearly Price (MYR)' },
              { key: 'early_bird_limit', label: 'Early-Bird Free 30-Day Trial Quota' },
            ].map((f) => (
              <View key={f.key} style={styles.fieldRow}>
                <Text style={styles.fLabel}>{f.label}</Text>
                <TextInput
                  style={styles.fInput}
                  editable={canEditPricing}
                  keyboardType="numeric"
                  value={String(settings?.[f.key] ?? '')}
                  onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                />
              </View>
            ))}
          </View>

          <Text style={styles.secHead}>2. Order Commission & Buyer 5% Protection Fee</Text>
          <View style={styles.box}>
            {[
              { key: 'comm_free_pct', label: 'Free Seller Commission (%)' },
              { key: 'comm_monthly_pct', label: 'Pro Monthly Commission (%)' },
              { key: 'comm_yearly_pct', label: 'Pro Yearly Commission (%)' },
              { key: 'buyer_fee_pct', label: 'Buyer Protection Fee (%)' },
              { key: 'buyer_fee_min_myr', label: 'Buyer Fee Minimum (MYR)' },
              { key: 'buyer_fee_max_myr', label: 'Buyer Fee Maximum Cap (MYR)' },
            ].map((f) => (
              <View key={f.key} style={styles.fieldRow}>
                <Text style={styles.fLabel}>{f.label}</Text>
                <TextInput
                  style={styles.fInput}
                  editable={canEditPricing}
                  keyboardType="numeric"
                  value={String(settings?.[f.key] ?? '')}
                  onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                />
              </View>
            ))}
          </View>

          <Text style={styles.secHead}>3. Featured Ad Placements (MYR)</Text>
          <View style={styles.box}>
            {[
              { key: 'ad_hero_weekly_myr', label: 'Home Hero Banner - Weekly (MYR)' },
              { key: 'ad_hero_monthly_myr', label: 'Home Hero Banner - Monthly (MYR)' },
              { key: 'ad_category_weekly_myr', label: 'Category Top 3 - Weekly (MYR)' },
              { key: 'ad_category_monthly_myr', label: 'Category Top 3 - Monthly (MYR)' },
              { key: 'ad_featured_weekly_myr', label: 'Home Featured Strip - Weekly (MYR)' },
              { key: 'ad_featured_monthly_myr', label: 'Home Featured Strip - Monthly (MYR)' },
              { key: 'ad_urgent_lead_myr', label: 'Urgent Job Lead Push (MYR)' },
            ].map((f) => (
              <View key={f.key} style={styles.fieldRow}>
                <Text style={styles.fLabel}>{f.label}</Text>
                <TextInput
                  style={styles.fInput}
                  editable={canEditPricing}
                  keyboardType="numeric"
                  value={String(settings?.[f.key] ?? '')}
                  onChangeText={(v) => setSettings({ ...settings, [f.key]: v })}
                />
              </View>
            ))}
          </View>

          {canEditPricing ? (
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSettings} disabled={savingSettings}>
              {savingSettings ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.saveBtnTxt}>Save Global Pricing Rules ⚡️</Text>}
            </TouchableOpacity>
          ) : (
            <Text style={styles.readOnlyNote}>🔒 Only Platform Owner can edit global rates.</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  switchRow: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  swBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center' },
  swBtnActive: { backgroundColor: '#FDCB02' },
  swTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  swTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  revCard: { backgroundColor: '#1E1E1E', borderRadius: 14, padding: 20, marginBottom: 18 },
  revLabel: { fontSize: 11, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6, marginBottom: 4 },
  revAmount: { fontSize: 30, fontWeight: '900', color: '#FFF' },
  revHint: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', marginTop: 40, fontWeight: '700' },
  reqCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  reqSeller: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  reqAmt: { fontSize: 15, fontWeight: '900', color: '#15803D' },
  reqTitle: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 4 },
  reqRef: { fontSize: 11, color: '#64748B' },
  approveBtn: { flex: 1, backgroundColor: '#FDCB02', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  approveTxt: { fontSize: 12, fontWeight: '900', color: '#1E1E1E' },
  rejectBtn: { flex: 1, backgroundColor: '#FFF1F2', paddingVertical: 10, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#FECDD3' },
  rejectTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' },
  doneTag: { fontSize: 11, fontWeight: '900', marginTop: 8 },
  secHead: { fontSize: 12, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginBottom: 8, marginTop: 10 },
  box: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 14 },
  fieldRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  fLabel: { flex: 1, fontSize: 12, fontWeight: '700', color: '#334155', paddingRight: 10 },
  fInput: { width: 90, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, padding: 8, textAlign: 'right', fontSize: 13, fontWeight: '800', color: '#1E293B' },
  saveBtn: { backgroundColor: '#FDCB02', paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  saveBtnTxt: { fontSize: 14, fontWeight: '900', color: '#1E1E1E' },
  readOnlyNote: { textAlign: 'center', fontSize: 12, color: '#64748B', marginTop: 10 }
});