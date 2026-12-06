// components/admin/AdminRolesTab.tsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

const ROLE_RANK: Record<string, number> = {
  owner: 5,
  manager: 4,
  super_admin: 3,
  operations_manager: 2,
  accountant: 1,
};

const ROLE_OPTIONS = [
  { key: 'owner', label: 'Owner (最高权限)', desc: 'Full access + Download/Export all data + Delete any records & manage all admins' },
  { key: 'manager', label: 'Manager (全权经理)', desc: 'Full access (no data download/delete), can delete services & remove lower-rank staff' },
  { key: 'super_admin', label: 'Super Admin (业务主管)', desc: 'Manage Services approval, Users (Providers/Buyers) & Support Chat' },
  { key: 'operations_manager', label: 'Operations Manager (运营调度)', desc: 'View Platform Overview, Orders/Escrow tracking & Support Chat' },
  { key: 'accountant', label: 'Accountant (财务管账)', desc: 'View Financial Overview & Orders/Billing records only' },
];

export default function AdminRolesTab({ currentRole, showBanner }: any) {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('super_admin');

  const myRank = ROLE_RANK[currentRole] || 0;

  const fetchAdmins = async () => {
    setLoading(true);
    const { data } = await supabase.from('admin_roles').select('*').order('created_at', { ascending: true });
    setAdmins(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAddAdmin = async () => {
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showBanner('error', '⚠️ Please enter a valid email address.');
      return;
    }
    if (cleanEmail === 'cosmoseedssg@gmail.com') {
      showBanner('error', '⚠️ Primary Owner role is protected.');
      return;
    }

    const targetRank = ROLE_RANK[selectedRole] || 0;
    if (currentRole !== 'owner' && targetRank >= myRank) {
      showBanner('error', '⚠️ You can only assign roles lower than your own rank.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('admin_roles').upsert({
        email: cleanEmail,
        name: newName.trim() || cleanEmail.split('@')[0],
        role: selectedRole,
      });
      if (error) throw error;
      showBanner('success', `✅ ${cleanEmail} assigned as ${selectedRole.replace('_', ' ').toUpperCase()}!`);
      setNewEmail('');
      setNewName('');
      await fetchAdmins();
    } catch (err: any) {
      showBanner('error', `❌ Failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAdmin = async (adm: any) => {
    if (adm.email.toLowerCase() === 'cosmoseedssg@gmail.com') {
      showBanner('error', '⚠️ Primary Owner cannot be removed.');
      return;
    }
    const targetRank = ROLE_RANK[adm.role] || 0;
    if (currentRole !== 'owner' && targetRank >= myRank) {
      showBanner('error', '⚠️ You cannot remove an admin of equal or higher rank.');
      return;
    }

    try {
      const { error } = await supabase.from('admin_roles').delete().eq('email', adm.email);
      if (error) throw error;
      showBanner('success', `✅ Removed ${adm.email} from Admin Team.`);
      await fetchAdmins();
    } catch (err: any) {
      showBanner('error', `❌ Error: ${err.message}`);
    }
  };

  // Manager 只能分配比自己低级（rank < 4）的职位；Owner 可分配全部职位
  const assignableRoles = ROLE_OPTIONS.filter((r) => currentRole === 'owner' || (ROLE_RANK[r.key] || 0) < myRank);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Add / Update Admin Team Member</Text>
      <View style={styles.formCard}>
        <Text style={styles.label}>Staff Email (Must match their registered 5minute email)</Text>
        <TextInput
          style={styles.input}
          placeholder="staff@example.com"
          placeholderTextColor="#94A3B8"
          value={newEmail}
          onChangeText={setNewEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Staff Name / Title</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Sarah (Accountant) / Jason (Manager)"
          placeholderTextColor="#94A3B8"
          value={newName}
          onChangeText={setNewName}
        />

        <Text style={styles.label}>Select Permission Role</Text>
        {assignableRoles.map((r) => {
          const active = selectedRole === r.key;
          return (
            <TouchableOpacity
              key={r.key}
              style={[styles.roleOption, active && styles.roleOptionActive]}
              onPress={() => setSelectedRole(r.key)}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{ fontSize: 14, marginRight: 8 }}>{active ? '🟡' : '⚪'}</Text>
                <Text style={styles.roleTitle}>{r.label}</Text>
              </View>
              <Text style={styles.roleDesc}>{r.desc}</Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.addBtn} onPress={handleAddAdmin} disabled={saving}>
          {saving ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.addBtnTxt}>+ Grant Admin Access</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Active Admin Team ({admins.length})</Text>
      {loading ? (
        <ActivityIndicator color="#FDCB02" />
      ) : (
        admins.map((adm) => {
          const isPrimaryOwner = adm.email.toLowerCase() === 'cosmoseedssg@gmail.com';
          const canRemove = !isPrimaryOwner && (currentRole === 'owner' || (ROLE_RANK[adm.role] || 0) < myRank);
          return (
            <View key={adm.email} style={styles.adminCard}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <Text style={styles.adminName}>{adm.name || 'Admin'}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeTxt}>{adm.role.replace('_', ' ').toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.adminEmail}>{adm.email}</Text>
              </View>
              {canRemove && (
                <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemoveAdmin(adm)}>
                  <Text style={styles.removeBtnTxt}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12, marginTop: 6 },
  formCard: { backgroundColor: '#FFF', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 24 },
  label: { fontSize: 12, fontWeight: '800', color: '#334155', marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 11, fontSize: 14, color: '#1E293B' },
  roleOption: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', marginBottom: 8 },
  roleOptionActive: { borderColor: '#FDCB02', backgroundColor: '#FEFCE8' },
  roleTitle: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  roleDesc: { fontSize: 11, color: '#64748B', marginLeft: 22, lineHeight: 16 },
  addBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 14 },
  addBtnTxt: { fontSize: 14, fontWeight: '900', color: '#1E1E1E' },
  adminCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 },
  adminName: { fontSize: 15, fontWeight: '900', color: '#1E293B' },
  badge: { backgroundColor: '#1E1E1E', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeTxt: { fontSize: 10, fontWeight: '900', color: '#FDCB02' },
  adminEmail: { fontSize: 12, color: '#64748B' },
  removeBtn: { backgroundColor: '#FFF1F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  removeBtnTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' }
});