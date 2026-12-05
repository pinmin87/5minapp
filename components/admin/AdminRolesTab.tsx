// components/admin/AdminRolesTab.tsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

const ROLE_OPTIONS = [
  { key: 'super_admin', label: 'Super Admin', desc: 'Full access: Overview, Services, Users, Orders, Support & Team' },
  { key: 'manager', label: 'Operations Manager', desc: 'Approve Services, Manage Users & Reply Support Chat' },
  { key: 'accountant', label: 'Accountant (管账)', desc: 'View Financial Overview & Orders / Escrow Billing only' },
];

export default function AdminRolesTab({ showBanner }: any) {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [selectedRole, setSelectedRole] = useState<'super_admin' | 'manager' | 'accountant'>('manager');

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
    setSaving(true);
    try {
      const { error } = await supabase.from('admin_roles').upsert({
        email: cleanEmail,
        name: newName.trim() || cleanEmail.split('@')[0],
        role: selectedRole,
      });
      if (error) throw error;
      showBanner('success', `✅ ${cleanEmail} assigned as ${selectedRole.toUpperCase()}!`);
      setNewEmail('');
      setNewName('');
      await fetchAdmins();
    } catch (err: any) {
      showBanner('error', `❌ Failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    if (email.toLowerCase() === 'cosmoseedssg@gmail.com') {
      showBanner('error', '⚠️ Primary Owner cannot be removed.');
      return;
    }
    try {
      const { error } = await supabase.from('admin_roles').delete().eq('email', email);
      if (error) throw error;
      showBanner('success', `✅ Removed ${email} from Admin Team.`);
      await fetchAdmins();
    } catch (err: any) {
      showBanner('error', `❌ Error: ${err.message}`);
    }
  };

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
          placeholder="e.g. Sarah (Finance) / Jason (Ops)"
          placeholderTextColor="#94A3B8"
          value={newName}
          onChangeText={setNewName}
        />

        <Text style={styles.label}>Select Permission Role</Text>
        {ROLE_OPTIONS.map((r) => {
          const active = selectedRole === r.key;
          return (
            <TouchableOpacity
              key={r.key}
              style={[styles.roleOption, active && styles.roleOptionActive]}
              onPress={() => setSelectedRole(r.key as any)}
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
        admins.map((adm) => (
          <View key={adm.email} style={styles.adminCard}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Text style={styles.adminName}>{adm.name || 'Admin'}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>{adm.role.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.adminEmail}>{adm.email}</Text>
            </View>
            {adm.email.toLowerCase() !== 'cosmoseedssg@gmail.com' && (
              <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemoveAdmin(adm.email)}>
                <Text style={styles.removeBtnTxt}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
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
  roleDesc: { fontSize: 11, color: '#64748B', marginLeft: 22 },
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