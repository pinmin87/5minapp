// components/admin/AdminUsersTab.tsx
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
  const [roleFilter, setRoleFilter] = useState<'all' | 'seller' | 'buyer'>('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = users.filter((u: any) => {
    const matchRole = roleFilter === 'all' || (roleFilter === 'seller' ? u.is_seller : !u.is_seller);
    const name = (u.display_name || u.full_name || '').toLowerCase();
    const country = (u.country || '').toLowerCase();
    const state = (u.service_state || '').toLowerCase();
    const areas = parseJsonArray(u.service_areas).join(' ').toLowerCase();
    const title = (u.title || '').toLowerCase();
    const skills = (u.skills_and_expertise || '').toLowerCase();
    const q = search.toLowerCase();
    return matchRole && (!q || name.includes(q) || country.includes(q) || state.includes(q) || areas.includes(q) || title.includes(q) || skills.includes(q));
  });

  const toggleAccountStatus = async (u: any) => {
    const isDeactivated = u.account_status === 'deactivated';
    const nextStatus = isDeactivated ? 'active' : 'deactivated';
    setUpdatingId(u.id);
    try {
      const { error } = await supabase.from('profiles').update({ account_status: nextStatus }).eq('id', u.id);
      if (error) throw error;
      showBanner('success', `✅ User ${u.display_name || u.full_name || 'Account'} is now ${nextStatus}.`);
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Error: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleLicenseVerify = async (u: any) => {
    const nextVerified = !u.license_verified;
    setUpdatingId(u.id);
    try {
      const { error } = await supabase.from('profiles').update({ license_verified: nextVerified }).eq('id', u.id);
      if (error) throw error;
      showBanner(
        'success',
        nextVerified
          ? `🏅 License verified for ${u.display_name || u.full_name || 'Provider'}!`
          : `⚠️ License verification revoked for ${u.display_name || u.full_name || 'Provider'}.`
      );
      await onRefresh();
    } catch (err: any) {
      showBanner('error', `❌ Verification update failed: ${err.message}`);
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

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search name, state, district, license, or skills..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filterRow}>
          {[
            { key: 'all', label: `All (${users.length})` },
            { key: 'seller', label: `Providers (${users.filter((u: any) => u.is_seller).length})` },
            { key: 'buyer', label: `Buyers (${users.filter((u: any) => !u.is_seller).length})` },
          ].map((t) => (
            <TouchableOpacity key={t.key} style={[styles.chip, roleFilter === t.key && styles.chipActive]} onPress={() => setRoleFilter(t.key as any)}>
              <Text style={[styles.chipTxt, roleFilter === t.key && styles.chipTxtActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {filtered.map((u: any) => {
          const displayName = u.display_name || u.full_name || 'Unnamed User';
          const isDeactivated = u.account_status === 'deactivated';
          const areas = parseJsonArray(u.service_areas);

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
                  {areas.length > 0 && (
                    <Text style={styles.areaListTxt} numberOfLines={2}>
                      📌 {areas.join(', ')}
                    </Text>
                  )}
                  {u.skills_and_expertise ? (
                    <Text style={styles.skills} numberOfLines={1}>🛠️ {u.skills_and_expertise}</Text>
                  ) : null}
                </View>
              </View>

              {/* 独立执照核验区块（仅当服务商填写了执照或上传了文件时显示） */}
              {u.is_seller && (u.certifications || u.license_doc_url) && (
                <View style={styles.licenseBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.licenseLabel}>
                      {u.license_verified ? '✅ License Verified' : '⏳ License Awaiting Verification'}
                    </Text>
                    {u.certifications ? <Text style={styles.licenseVal}>{u.certifications}</Text> : null}
                    {u.license_doc_url ? (
                      <TouchableOpacity onPress={() => Linking.openURL(u.license_doc_url)}>
                        <Text style={styles.docLink}>📄 Open License Document →</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    style={[styles.verifyActionBtn, u.license_verified ? styles.revokeBtn : styles.approveVerifyBtn]}
                    onPress={() => toggleLicenseVerify(u)}
                    disabled={updatingId === u.id}
                  >
                    <Text style={[styles.verifyActionTxt, { color: u.license_verified ? '#E11D48' : '#1E1E1E' }]}>
                      {u.license_verified ? 'Revoke' : '🏅 Verify'}
                    </Text>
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
                  onPress={() => toggleAccountStatus(u)}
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
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: { padding: 15, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  searchInput: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 13, color: '#1E293B', marginBottom: 10 },
  filterRow: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center' },
  chipActive: { backgroundColor: '#FDCB02' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },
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
  verifiedBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  verifiedBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#065F46' },
  suspendedBadge: { backgroundColor: '#FFE4E6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  suspendedTxt: { fontSize: 9, fontWeight: '900', color: '#E11D48' },
  meta: { fontSize: 12, color: '#64748B', marginTop: 4 },
  areaListTxt: { fontSize: 11, color: '#334155', fontWeight: '600', marginTop: 2 },
  skills: { fontSize: 11, color: '#475569', marginTop: 3 },
  licenseBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 10, gap: 10 },
  licenseLabel: { fontSize: 11, fontWeight: '900', color: '#1E293B', marginBottom: 2 },
  licenseVal: { fontSize: 12, color: '#334155', fontWeight: '600' },
  docLink: { fontSize: 11, fontWeight: '800', color: '#2563EB', marginTop: 4 },
  verifyActionBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  approveVerifyBtn: { backgroundColor: '#FDCB02' },
  revokeBtn: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  verifyActionTxt: { fontSize: 11, fontWeight: '900' },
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