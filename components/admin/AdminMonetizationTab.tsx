import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

export default function AdminMonetizationTab({ canEditPricing, showBanner, onRefreshParent }: any) {
  const [subTab, setSubTab] = useState<'requests' | 'active_ads' | 'pricing'>('requests');
  const [requests, setRequests] = useState<any[]>([]);
  const [activeAds, setActiveAds] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadMonetization = async () => {
    setLoading(true);
    const [reqRes, adsRes, setRes] = await Promise.all([
      supabase.from('monetization_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('active_ads').select('*').order('created_at', { ascending: false }),
      supabase.from('monetization_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    setRequests(reqRes.data || []);
    setActiveAds(adsRes.data || []);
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

      const { data: sellerProf } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', req.seller_id)
        .maybeSingle();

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

        await supabase.from('active_ads').insert({
          seller_id: req.seller_id,
          seller_name: sellerProf?.display_name || sellerProf?.full_name || req.seller_name || 'Verified Provider',
          ad_slot: req.item_code,
          headline: sellerProf?.title || sellerProf?.about?.slice(0, 60) || 'Trusted Local Specialist · Fast Response',
          banner_image_url: sellerProf?.avatar_url || '',
          has_custom_banner: false,
          creative_status: 'approved',
          target_state: sellerProf?.service_state || 'All Malaysia',
          target_category: sellerProf?.skills_and_expertise || 'All',
          whatsapp_number: sellerProf?.whatsapp_number || '',
          is_subscribed: !!sellerProf?.is_subscribed,
          expires_at: expiresAt,
          is_active: true,
        });
      }

      showBanner('success', `Approved & Activated "${req.item_label}" for ${req.seller_name}!`);
      await loadMonetization();
      onRefreshParent?.();
    } catch (err: any) {
      showBanner('error', `Approve failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRequest = async (req: any) => {
    setBusyId(req.id);
    try {
      await supabase.from('monetization_requests').update({ status: 'rejected' }).eq('id', req.id);
      showBanner('success', 'Request rejected.');
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  // 审核商家在 My Ads Manager 提交的新 Banner / 促销文案
  const handleApproveCreative = async (ad: any) => {
    setBusyId(ad.id);
    try {
      const nextBanner = ad.pending_banner_url !== null ? ad.pending_banner_url : ad.banner_image_url;
      const nextHasCustomBanner = ad.ad_slot === 'hero_banner' && !!(ad.pending_banner_url || (ad.has_custom_banner && ad.banner_image_url));

      const { error } = await supabase
        .from('active_ads')
        .update({
          banner_image_url: nextBanner,
          has_custom_banner: nextHasCustomBanner,
          headline: ad.pending_headline || ad.headline,
          target_state: ad.pending_target_state || ad.target_state,
          target_service_id: ad.pending_target_service_id || null,
          pending_banner_url: null,
          pending_headline: null,
          pending_target_state: null,
          pending_target_service_id: null,
          creative_status: 'approved',
          creative_reject_reason: null,
        })
        .eq('id', ad.id);

      if (error) throw error;
      showBanner('success', `Creative approved & published live for ${ad.seller_name}!`);
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Approve creative failed: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectCreative = async (ad: any) => {
    setBusyId(ad.id);
    try {
      const { error } = await supabase
        .from('active_ads')
        .update({
          pending_banner_url: null,
          pending_headline: null,
          pending_target_state: null,
          pending_target_service_id: null,
          creative_status: 'rejected',
          creative_reject_reason: 'Banner or headline did not meet platform guidelines.',
        })
        .eq('id', ad.id);

      if (error) throw error;
      showBanner('success', `Creative update declined for ${ad.seller_name}.`);
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAdStatus = async (ad: any) => {
    setBusyId(ad.id);
    try {
      const nextActive = !ad.is_active;
      await supabase.from('active_ads').update({ is_active: nextActive }).eq('id', ad.id);
      showBanner('success', nextActive ? 'Ad placement resumed.' : 'Ad placement paused.');
      await loadMonetization();
    } catch (err: any) {
      showBanner('error', `Error: ${err.message}`);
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
      showBanner('success', 'Global subscription, commission & ad rates updated across platform!');
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const approvedRevenue = requests
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount_myr) || 0), 0);

  const pendingOrderCount = requests.filter((r) => r.status === 'pending').length;
  const pendingCreativeCount = activeAds.filter((a) => a.creative_status === 'pending_review').length;

  // 将待审核素材的广告排在最前面
  const sortedActiveAds = [...activeAds].sort(
    (a, b) => (b.creative_status === 'pending_review' ? 1 : 0) - (a.creative_status === 'pending_review' ? 1 : 0)
  );

  return (
    <View style={styles.container}>
      <View style={styles.switchRow}>
        <TouchableOpacity style={[styles.swBtn, subTab === 'requests' && styles.swBtnActive]} onPress={() => setSubTab('requests')}>
          <Text style={[styles.swTxt, subTab === 'requests' && styles.swTxtActive]}>Orders ({pendingOrderCount})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.swBtn, subTab === 'active_ads' && styles.swBtnActive]} onPress={() => setSubTab('active_ads')}>
          <Text style={[styles.swTxt, subTab === 'active_ads' && styles.swTxtActive]}>
            Ads & Creatives {pendingCreativeCount > 0 ? `(${pendingCreativeCount} Review)` : `(${activeAds.length})`}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.swBtn, subTab === 'pricing' && styles.swBtnActive]} onPress={() => setSubTab('pricing')}>
          <Text style={[styles.swTxt, subTab === 'pricing' && styles.swTxtActive]}>Rates</Text>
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

                {r.status === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleApproveRequest(r)} disabled={busyId === r.id}>
                      <Text style={styles.approveTxt}>Approve & Activate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleRejectRequest(r)} disabled={busyId === r.id}>
                      <Text style={styles.rejectTxt}>Reject</Text>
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
      ) : subTab === 'active_ads' ? (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          <Text style={styles.secHead}>Active Ad Placements & Creative Approvals ({activeAds.length})</Text>
          {sortedActiveAds.length === 0 ? (
            <Text style={styles.emptyTxt}>No active ad placements yet. Approve an ad order to publish it live.</Text>
          ) : (
            sortedActiveAds.map((ad) => {
              const isCreativePending = ad.creative_status === 'pending_review';
              return (
                <View key={ad.id} style={[styles.reqCard, isCreativePending && styles.pendingCreativeCard]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={styles.reqSeller}>{ad.seller_name}</Text>
                    <View style={styles.slotPill}>
                      <Text style={styles.slotPillTxt}>{ad.ad_slot.replace('_', ' ').toUpperCase()}</Text>
                    </View>
                  </View>

                  <Text style={styles.reqTitle}>
                    Live Region: {ad.target_state || 'All'} · Expires: {new Date(ad.expires_at).toLocaleDateString('en-GB')}
                  </Text>
                  <Text style={styles.reqSub}>Live Headline: {ad.headline || 'Default'}</Text>

                  {ad.has_custom_banner && ad.banner_image_url && !isCreativePending ? (
                    <Image source={{ uri: ad.banner_image_url }} style={styles.adminBannerPreview} />
                  ) : null}

                  {/* 待审批的新上传 Banner / 文案预览盒 */}
                  {isCreativePending && (
                    <View style={styles.creativeReviewBox}>
                      <Text style={styles.creativeReviewBadge}>⏳ NEW CREATIVE SUBMITTED FOR APPROVAL</Text>
                      {ad.pending_banner_url ? (
                        <Image source={{ uri: ad.pending_banner_url }} style={styles.adminBannerPreview} />
                      ) : null}
                      <Text style={styles.reviewMeta}>
                        Proposed Headline: <Text style={{ fontWeight: '900' }}>{ad.pending_headline || ad.headline}</Text>
                      </Text>
                      <Text style={styles.reviewMeta}>
                        Proposed Region: <Text style={{ fontWeight: '900' }}>{ad.pending_target_state || ad.target_state}</Text>
                      </Text>

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => handleApproveCreative(ad)}
                          disabled={busyId === ad.id}
                        >
                          <Text style={styles.approveTxt}>Approve Creative</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => handleRejectCreative(ad)}
                          disabled={busyId === ad.id}
                        >
                          <Text style={styles.rejectTxt}>Reject Creative</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  <TouchableOpacity
                    style={[styles.toggleAdBtn, ad.is_active ? styles.pauseAdBtn : styles.resumeAdBtn]}
                    onPress={() => handleToggleAdStatus(ad)}
                    disabled={busyId === ad.id}
                  >
                    <Text style={styles.toggleAdTxt}>{ad.is_active ? 'Pause Ad Placement' : 'Resume Ad Placement'}</Text>
                  </TouchableOpacity>
                </View>
              );
            })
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
              { key: 'ad_hero_weekly_myr', label: '1. Regional Home Hero Banner - Weekly (MYR)' },
              { key: 'ad_hero_monthly_myr', label: '1. Regional Home Hero Banner - Monthly (MYR)' },
              { key: 'ad_category_weekly_myr', label: '2. Category & District Pool - Weekly (MYR)' },
              { key: 'ad_category_monthly_myr', label: '2. Category & District Pool - Monthly (MYR)' },
              { key: 'ad_featured_weekly_myr', label: '3. Local Featured Carousel - Weekly (MYR)' },
              { key: 'ad_featured_monthly_myr', label: '3. Local Featured Carousel - Monthly (MYR)' },
              { key: 'ad_urgent_lead_myr', label: '4. Urgent Job Lead Direct Push (MYR)' },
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
              {savingSettings ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.saveBtnTxt}>Save Global Pricing Rules</Text>}
            </TouchableOpacity>
          ) : (
            <Text style={styles.readOnlyNote}>Only Platform Owner can edit global rates.</Text>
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
  swTxt: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  swTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  revCard: { backgroundColor: '#1E1E1E', borderRadius: 14, padding: 20, marginBottom: 18 },
  revLabel: { fontSize: 11, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6, marginBottom: 4 },
  revAmount: { fontSize: 30, fontWeight: '900', color: '#FFF' },
  revHint: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
  emptyTxt: { textAlign: 'center', color: '#94A3B8', marginTop: 40, fontWeight: '700' },
  reqCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  pendingCreativeCard: { borderColor: '#FDCB02', borderWidth: 2 },
  reqSeller: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  reqAmt: { fontSize: 15, fontWeight: '900', color: '#15803D' },
  reqTitle: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 3 },
  reqSub: { fontSize: 12, color: '#64748B', marginBottom: 4 },
  slotPill: { backgroundColor: '#1E1E1E', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  slotPillTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  creativeReviewBox: { backgroundColor: '#FEFCE8', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#FDCB02', marginTop: 8, marginBottom: 4 },
  creativeReviewBadge: { fontSize: 10, fontWeight: '900', color: '#854D0E', marginBottom: 8 },
  adminBannerPreview: { width: '100%', aspectRatio: 2, borderRadius: 8, marginVertical: 8, backgroundColor: '#E2E8F0' },
  reviewMeta: { fontSize: 12, color: '#334155', marginBottom: 3 },
  toggleAdBtn: { marginTop: 10, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  pauseAdBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  resumeAdBtn: { backgroundColor: '#DCFCE7' },
  toggleAdTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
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