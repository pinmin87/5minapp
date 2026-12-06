// components/admin/AdminUsersTab.tsx (含待核验执照专属筛选 + 证件大图直接预览 + 一键Verify按钮 + 订阅广告控制)
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

export default function AdminUsersTab({ users, onRefresh, showBanner, canDeleteRecords }: any) {
  const [roleFilter, setRoleFilter] = useState<'all' | 'seller' | 'pending_license' | 'buyer'>('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const pendingLicenseUsers = users.filter(
    (u: any) => u.is_seller && !u.license_verified && (u.certifications?.trim() || u.license_doc_url?.trim())
  );

  const filtered = users.filter((u: any) => {
    const matchRole =
      roleFilter === 'all' ||
      (roleFilter === 'seller' && u.is_seller) ||
      (roleFilter === 'buyer' && !u.is_seller) ||
      (roleFilter === 'pending_license' && u.is_seller && !u.license_verified && (u.certifications?.trim() || u.license_doc_url?.trim()));

    const name = (u.display_name || u.full_name || '').toLowerCase();
    const country = (u.country || '').toLowerCase();
    const state = (u.service_state || '').toLowerCase();
    const areas = parseJsonArray(u.service_areas).join(' ').toLowerCase();
    const title = (u.title || '').toLowerCase();
    const skills = (u.skills_and_expertise || '').toLowerCase();
    const wa = (u.whatsapp_number || '').toLowerCase();
    const cert = (u.certifications || '').toLowerCase();
    const q = search.toLowerCase();
    return matchRole && (!q || name.includes(q) || country.includes(q) || state.includes(q) || areas.includes(q) || title.includes(q) || skills.includes(q) || wa.includes(q) || cert.includes(q));
  });

  const updateProviderFlags = async (u: any, patch: Record<string, any>, successMsg: string) => {
    setUpdatingId(u.id);
    try {
      const { error } = await supabase.from('profiles').update(patch).eq('id', u.id);
      if (error) throw error;
      showBanner('success', successMsg);
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Error: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUserProfile = async (u: any) => {
    if (!canDeleteRecords) return;
    setUpdatingId(u.id);
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', u.id);
      if (error) throw error;
      showBanner('success', `🗑️ Profile record for ${u.display_name || u.full_name || 'User'} deleted.`);
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Delete failed: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const getPublicRegistryUrl = (u: any) => {
    const licType = (u.license_type || '').toLowerCase();
    const isSg = (u.country || '').toLowerCase().includes('singapore');
    if (isSg) {
      if (licType.includes('bca')) return 'https://www1.bca.gov.sg/bca-directory';
      if (licType.includes('ema')) return 'https://elise.ema.gov.sg/';
      return 'https://www.tis.bizfile.gov.sg/';
    }
    if (licType.includes('cidb')) return 'https://cims.cidb.gov.my/smis/regcontractor/reglocalsearchcontractor.vbhtml';
    if (licType.includes('suruhanjaya') || licType.includes('tenaga')) return 'https://ecos.st.gov.my/';
    return 'https://www.mydata-ssm.com.my/';
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search name, WhatsApp, state, district, or license..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[
            { key: 'all', label: `All (${users.length})` },
            { key: 'pending_license', label: `⏳ Pending License (${pendingLicenseUsers.length})` },
            { key: 'seller', label: `Providers (${users.filter((u: any) => u.is_seller).length})` },
            { key: 'buyer', label: `Buyers (${users.filter((u: any) => !u.is_seller).length})` },
          ].map((t) => (
            <TouchableOpacity key={t.key} style={[styles.chip, roleFilter === t.key && styles.chipActive]} onPress={() => setRoleFilter(t.key as any)}>
              <Text style={[styles.chipTxt, roleFilter === t.key && styles.chipTxtActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 36, marginBottom: 10 }}>✅</Text>
            <Text style={styles.emptyTxt}>No users matching this filter.</Text>
          </View>
        ) : (
          filtered.map((u: any) => {
            const displayName = u.display_name || u.full_name || 'Unnamed User';
            const isDeactivated = u.account_status === 'deactivated';
            const areas = parseJsonArray(u.service_areas);
            const hasLicenseSubmission = !!(u.certifications?.trim() || u.license_doc_url?.trim() || u.license_type?.trim());

            return (
              <View key={u.id} style={styles.card}>
                <View style={styles.userRow}>
                  {u.avatar_url ? (
                    <Image source={{ uri: u.avatar_url }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarFallback}><Text style={styles.avatarInitial}>{displayName.charAt(0).toUpperCase()}</Text></View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={styles.name}>{displayName}</Text>
                      <View style={[styles.roleBadge, u.is_seller ? styles.sellerBadge : styles.buyerBadge]}>
                        <Text style={styles.roleBadgeTxt}>{u.is_seller ? 'PROVIDER' : 'BUYER'}</Text>
                      </View>
                      {u.is_subscribed && (
                        <View style={styles.subBadge}><Text style={styles.subBadgeTxt}>👑 PRO WA</Text></View>
                      )}
                      {u.is_featured_ad && (
                        <View style={styles.adBadge}><Text style={styles.adBadgeTxt}>⚡️ AD BOOST</Text></View>
                      )}
                      {u.license_verified && (
                        <View style={styles.verifiedBadge}><Text style={styles.verifiedBadgeTxt}>🏅 VERIFIED</Text></View>
                      )}
                      {isDeactivated && (
                        <View style={styles.suspendedBadge}><Text style={styles.suspendedTxt}>SUSPENDED</Text></View>
                      )}
                    </View>
                    {u.title ? <Text style={styles.titleTxt}>{u.title}</Text> : null}
                    <Text style={styles.meta}>
                      📍 {u.service_state ? `${u.service_state} (${areas.length} areas)` : (u.country || 'Not set')} · 🗣️ {u.speak_language || 'Not set'}
                    </Text>
                    {u.whatsapp_number ? (
                      <Text style={styles.waTxt}>📱 WhatsApp: +{u.whatsapp_number} ({u.is_subscribed ? 'Public on Profile' : 'Locked - Free Plan'})</Text>
                    ) : null}
                    {areas.length > 0 && (
                      <Text style={styles.areaListTxt} numberOfLines={2}>📌 {areas.join(', ')}</Text>
                    )}
                    {u.skills_and_expertise ? (
                      <Text style={styles.skills} numberOfLines={1}>🛠️ {u.skills_and_expertise}</Text>
                    ) : null}
                  </View>
                </View>

                {/* 订阅与广告推广控制栏（针对 Provider 变现管理） */}
                {u.is_seller && (
                  <View style={styles.monetizeRow}>
                    <TouchableOpacity
                      style={[styles.monoBtn, u.is_subscribed ? styles.monoBtnOn : styles.monoBtnOff]}
                      onPress={() =>
                        updateProviderFlags(
                          u,
                          { is_subscribed: !u.is_subscribed, subscription_plan: !u.is_subscribed ? 'monthly' : 'free' },
                          !u.is_subscribed
                            ? `👑 Activated Pro Subscription & WhatsApp button for ${displayName}!`
                            : `⚠️ Deactivated Pro Subscription for ${displayName}.`
                        )
                      }
                      disabled={updatingId === u.id}
                    >
                      <Text style={styles.monoBtnTxt}>
                        {u.is_subscribed ? '👑 Pro Sub: ON (WhatsApp Live)' : '🔒 Enable Pro Sub (WhatsApp)'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.monoBtn, u.is_featured_ad ? styles.adBtnOn : styles.monoBtnOff]}
                      onPress={() =>
                        updateProviderFlags(
                          u,
                          { is_featured_ad: !u.is_featured_ad },
                          !u.is_featured_ad
                            ? `⚡️ Featured Ad Boost enabled for ${displayName}!`
                            : `Ad Boost paused for ${displayName}.`
                        )
                      }
                      disabled={updatingId === u.id}
                    >
                      <Text style={[styles.monoBtnTxt, u.is_featured_ad && { color: '#FDCB02' }]}>
                        {u.is_featured_ad ? '⚡️ Featured Ad: ON' : '📢 Boost Ad'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* 官方免费公开执照审阅与一键 Verify 按钮区块 */}
                {u.is_seller && hasLicenseSubmission && (
                  <View style={[styles.licenseBox, u.license_verified && { borderColor: '#10B981', backgroundColor: '#ECFDF5' }]}>
                    <View style={styles.licenseHeaderRow}>
                      <Text style={styles.licenseLabel}>
                        {u.license_verified ? '✅ Official Registry Verified' : '⏳ License Uploaded — Awaiting Your Verification'}
                      </Text>
                      <TouchableOpacity onPress={() => Linking.openURL(getPublicRegistryUrl(u))}>
                        <Text style={styles.registryCheckLink}>🔍 Official Registry Check ↗</Text>
                      </TouchableOpacity>
                    </View>

                    {u.license_type ? <Text style={styles.licenseTypeTxt}>Registry: {u.license_type}</Text> : null}
                    {u.certifications ? <Text style={styles.licenseVal}>Reg / License No.: {u.certifications}</Text> : null}

                    {/* 直接内嵌预览 Provider 上传的证件图，点击可全屏打开 */}
                    {u.license_doc_url ? (
                      <TouchableOpacity style={styles.docPreviewWrap} onPress={() => Linking.openURL(u.license_doc_url)}>
                        <Image source={{ uri: u.license_doc_url }} style={styles.docPreviewImg} />
                        <Text style={styles.docLink}>📄 Tap image to view full-screen document ↗</Text>
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={[styles.verifyFullBtn, u.license_verified ? styles.revokeFullBtn : styles.approveVerifyFullBtn]}
                      onPress={() =>
                        updateProviderFlags(
                          u,
                          { license_verified: !u.license_verified },
                          !u.license_verified
                            ? `🏅 Official License verified for ${displayName}!`
                            : `⚠️ License verification revoked for ${displayName}.`
                        )
                      }
                      disabled={updatingId === u.id}
                    >
                      {updatingId === u.id ? (
                        <ActivityIndicator size="small" color="#1E1E1E" />
                      ) : (
                        <Text style={[styles.verifyFullBtnTxt, { color: u.license_verified ? '#E11D48' : '#1E1E1E' }]}>
                          {u.license_verified ? '❌ Revoke License Verification' : '🏅 Verify Official License Now'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => router.push({ pathname: '/public-profile', params: { id: u.id } })}
                  >
                    <Text style={styles.viewBtnTxt}>View Public Profile</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.statusBtn, isDeactivated ? styles.reactivateBtn : styles.suspendBtn]}
                    onPress={() =>
                      updateProviderFlags(
                        u,
                        { account_status: isDeactivated ? 'active' : 'deactivated' },
                        `✅ User ${displayName} is now ${isDeactivated ? 'active' : 'deactivated'}.`
                      )
                    }
                    disabled={updatingId === u.id}
                  >
                    {updatingId === u.id ? (
                      <ActivityIndicator size="small" color="#1E1E1E" />
                    ) : (
                      <Text style={[styles.statusBtnTxt, isDeactivated ? { color: '#15803D' } : { color: '#E11D48' }]}>
                        {isDeactivated ? 'Reactivate' : 'Deactivate'}
                      </Text>
                    )}
                  </TouchableOpacity>
                  {canDeleteRecords && (
                    <TouchableOpacity
                      style={styles.delRecordBtn}
                      onPress={() => handleDeleteUserProfile(u)}
                      disabled={updatingId === u.id}
                    >
                      <Text style={styles.delRecordTxt}>🗑</Text>
                    </TouchableOpacity>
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
  topBar: { padding: 15, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  searchInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 13, color: '#1E293B', marginBottom: 10 },
  filterRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center' },
  chipActive: { backgroundColor: '#FDCB02' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: '#94A3B8' },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  userRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#FDCB02' },
  avatarInitial: { fontSize: 18, fontWeight: '900', color: '#1E1E1E' },
  name: { fontSize: 15, fontWeight: '900', color: '#1E293B' },
  titleTxt: { fontSize: 12, fontWeight: '700', color: '#D97706', marginTop: 2 },
  roleBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  sellerBadge: { backgroundColor: '#FEF9C3' },
  buyerBadge: { backgroundColor: '#E2E8F0' },
  roleBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#1E1E1E' },
  subBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  subBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#065F46' },
  adBadge: { backgroundColor: '#1E1E1E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  adBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  verifiedBadge: { backgroundColor: '#DBEAFE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  verifiedBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#1E40AF' },
  suspendedBadge: { backgroundColor: '#FFE4E6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  suspendedTxt: { fontSize: 9, fontWeight: '900', color: '#E11D48' },
  meta: { fontSize: 12, color: '#64748B', marginTop: 4 },
  waTxt: { fontSize: 11, color: '#15803D', fontWeight: '700', marginTop: 2 },
  areaListTxt: { fontSize: 11, color: '#334155', fontWeight: '600', marginTop: 2 },
  skills: { fontSize: 11, color: '#475569', marginTop: 3 },
  monetizeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  monoBtn: { flex: 1, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center', borderWidth: 1 },
  monoBtnOff: { backgroundColor: '#F8FAFC', borderColor: '#CBD5E1' },
  monoBtnOn: { backgroundColor: '#FEF9C3', borderColor: '#FDCB02' },
  adBtnOn: { backgroundColor: '#1E1E1E', borderColor: '#FDCB02' },
  monoBtnTxt: { fontSize: 11, fontWeight: '800', color: '#1E1E1E' },
  licenseBox: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', marginTop: 12 },
  licenseHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 },
  licenseLabel: { fontSize: 12, fontWeight: '900', color: '#1E293B' },
  registryCheckLink: { fontSize: 11, fontWeight: '800', color: '#2563EB', textDecorationLine: 'underline' },
  licenseTypeTxt: { fontSize: 11, color: '#475569', fontWeight: '700', marginBottom: 3 },
  licenseVal: { fontSize: 12, color: '#1E293B', fontWeight: '800', marginBottom: 6 },
  docPreviewWrap: { marginTop: 6, marginBottom: 10, backgroundColor: '#FFF', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  docPreviewImg: { width: '100%', height: 150, borderRadius: 6, resizeMode: 'cover', backgroundColor: '#F1F5F9' },
  docLink: { fontSize: 11, fontWeight: '800', color: '#2563EB', marginTop: 6, textAlign: 'center' },
  verifyFullBtn: { paddingVertical: 11, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  approveVerifyFullBtn: { backgroundColor: '#FDCB02' },
  revokeFullBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  verifyFullBtnTxt: { fontSize: 12, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#F1F5F9' },
  viewBtn: { flex: 1, backgroundColor: '#F8FAFC', paddingVertical: 9, borderRadius: 6, alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1' },
  viewBtnTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  statusBtn: { flex: 1, paddingVertical: 9, borderRadius: 6, alignItems: 'center' },
  suspendBtn: { backgroundColor: '#FFF1F2' },
  reactivateBtn: { backgroundColor: '#ECFDF5' },
  statusBtnTxt: { fontSize: 12, fontWeight: '800' },
  delRecordBtn: { paddingHorizontal: 12, backgroundColor: '#1E1E1E', borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  delRecordTxt: { fontSize: 13 }
});