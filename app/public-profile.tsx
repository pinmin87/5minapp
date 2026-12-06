// app/public-profile.tsx (全链路联动版：MYR币种 + 完整资质作品集展示 + 一键分享链接 + Carsome黄主题)
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, Linking, Platform, SafeAreaView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();

  const [profile, setProfile] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3000);
  };

  useEffect(() => {
    async function fetchProfileAndServices() {
      if (!id) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user.id === id) {
          setIsOwner(true);
        }

        const { data: profileData, error: profileErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();
        if (profileErr) throw profileErr;
        setProfile(profileData);

        const { data: servicesData, error: servicesErr } = await supabase
          .from('services')
          .select('*')
          .eq('seller_id', id)
          .order('created_at', { ascending: false });
        if (servicesErr) throw servicesErr;

        const activeServices = (servicesData || []).filter(item => {
          if (!item.status) return true;
          return item.status.toLowerCase() === 'active';
        });
        setServices(activeServices);
      } catch (err: any) {
        console.error('加载主页失败:', err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchProfileAndServices();
  }, [id]);

  const handleShareProfile = async () => {
    const shareUrl = Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.href
      : `https://5minute.app/public-profile?id=${id}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('✅ Profile link copied to clipboard!');
      } else {
        await Share.share({ message: `Check out ${sellerName} on 5minute: ${shareUrl}` });
      }
    } catch {
      showToast(`🔗 Link: ${shareUrl}`);
    }
  };

  const handleContactMe = async () => {
    if (contacting) return;
    setContacting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showToast('🔒 Please sign in from Profile tab to contact this expert.');
        setContacting(false);
        return;
      }
      const buyerId = session.user.id;
      const { data: existingConvo } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', buyerId)
        .eq('seller_id', id)
        .limit(1)
        .maybeSingle();

      if (existingConvo) {
        router.push({ pathname: '/chat/[id]', params: { id: existingConvo.id } });
      } else {
        const { data: newConvo, error } = await supabase
          .from('conversations')
          .insert([{
            job_title: `Inquiry for ${profile?.display_name || profile?.full_name || 'Seller'}`,
            buyer_id: buyerId,
            seller_id: id,
            last_message: 'Hello, I have a question about your services.'
          }])
          .select()
          .single();
        if (error) throw error;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) {
      showToast(`❌ Failed to connect: ${err.message}`);
    } finally {
      setContacting(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (loading) return <ActivityIndicator style={styles.loader} size="large" color="#FDCB02" />;
  if (!profile) return <View style={styles.loader}><Text style={{ color: '#64748B' }}>Profile not found.</Text></View>;

  const sellerName = profile.display_name || profile.full_name || 'Verified Expert';
  const joinDate = profile.created_at ? new Date(profile.created_at).getFullYear() : '2026';

  let displayLangs: string[] = [];
  if (profile.speak_language) {
    displayLangs = profile.speak_language.split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  let displaySkills: string[] = [];
  if (profile.skills_and_expertise) {
    displaySkills = profile.skills_and_expertise.split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.profileCard}>
        <View style={styles.avatarWrapper}>
          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}><Text style={styles.avatarInitial}>{sellerName.charAt(0).toUpperCase()}</Text></View>
          )}
          <View style={styles.onlineDot} />
        </View>
        <Text style={styles.name}>{sellerName}</Text>
        <Text style={styles.tagline}>{profile.title || (profile.is_seller ? 'Verified Service Provider' : '5minute Member')}</Text>

        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.ratingScore}>5.0</Text>
          <Text style={styles.ratingCount}>({profile.is_seller ? 'Verified Pro' : 'Verified Member'})</Text>
        </View>

        {isOwner ? (
          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            <TouchableOpacity style={[styles.editBtn, { flex: 1 }]} onPress={() => router.push('/become-seller')}>
              <Text style={styles.editBtnTxt}>✏️ Edit Profile</Text>
            </TouchableOpacity>
            {profile.is_seller && (
              <TouchableOpacity style={[styles.contactBtn, { flex: 1, backgroundColor: '#FDCB02' }]} onPress={() => router.push('/(tabs)/explore')}>
                <Text style={[styles.contactBtnTxt, { color: '#1E1E1E' }]}>+ New Service</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity style={styles.contactBtn} onPress={handleContactMe} disabled={contacting}>
            {contacting ? <ActivityIndicator color="#1E1E1E" size="small" /> : <Text style={styles.contactBtnTxt}>💬 Contact Me</Text>}
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statBox}><Text style={styles.statLabel}>Region / Service Area</Text><Text style={styles.statValue}>{profile.country || 'Malaysia'}</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Member since</Text><Text style={styles.statValue}>{joinDate}</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Experience</Text><Text style={styles.statValue}>{profile.work_experience || 'Verified'}</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Custom Orders</Text><Text style={styles.statValue}>{profile.accepts_custom_orders !== false ? '✅ Accepting' : '⏸️ Paused'}</Text></View>
      </View>

      <View style={styles.aboutSection}>
        <Text style={styles.sectionTitle}>About {sellerName}</Text>
        <Text style={styles.bioText}>{profile.about || profile.bio || "Welcome to my 5minute profile! Feel free to reach out to discuss your service needs."}</Text>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Languages</Text>
        {displayLangs.length > 0 ? (
          displayLangs.map((lang: string, i: number) => <Text key={i} style={styles.bioText}>• {lang}</Text>)
        ) : (
          <Text style={styles.bioText}>No languages listed.</Text>
        )}

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Skills & Expertise</Text>
        <View style={styles.skillsWrapper}>
          {displaySkills.length > 0 ? (
            displaySkills.map((skill: string, i: number) => (
              <View key={i} style={styles.skillChip}><Text style={styles.skillTxt}>{skill}</Text></View>
            ))
          ) : (
            <Text style={styles.bioText}>No skills listed yet.</Text>
          )}
        </View>

        {(profile.education || profile.certifications) && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Licenses, Certifications & Education</Text>
            {profile.certifications ? <Text style={styles.bioText}>🏅 {profile.certifications}</Text> : null}
            {profile.education ? <Text style={styles.bioText}>🎓 {profile.education}</Text> : null}
          </>
        )}

        {(profile.portfolio_website || profile.intro_video) && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Portfolio & Media Links</Text>
            {profile.portfolio_website ? (
              <TouchableOpacity style={styles.linkBtn} onPress={() => Linking.openURL(profile.portfolio_website)}>
                <Text style={styles.linkBtnTxt}>🌐 View Portfolio / Social Page →</Text>
              </TouchableOpacity>
            ) : null}
            {profile.intro_video ? (
              <TouchableOpacity style={[styles.linkBtn, { marginTop: 8 }]} onPress={() => Linking.openURL(profile.intro_video)}>
                <Text style={styles.linkBtnTxt}>🎬 Watch Intro / Work Demo Video →</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>

      {profile.is_seller && (
        <Text style={[styles.sectionTitle, { marginLeft: 20, marginBottom: 15, marginTop: 10 }]}>
          {isOwner ? 'My Active Services' : 'Active Services'}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShareProfile}><Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B' }}>📤 Share</Text></TouchableOpacity>
      </View>

      {bannerMsg && (
        <View style={styles.toastBar}>
          <Text style={styles.toastTxt}>{bannerMsg}</Text>
        </View>
      )}

      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        numColumns={2}
        columnWrapperStyle={styles.listRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          profile.is_seller ? (
            <View style={styles.emptyState}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>⚡️</Text>
              <Text style={{ color: '#94A3B8', fontWeight: '600' }}>{isOwner ? "You haven't published any active services yet." : "No active services at the moment."}</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const safeImgs = parseJsonArray(item.image_urls);
          return (
            <TouchableOpacity style={styles.productCard} activeOpacity={0.9} onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}>
              {safeImgs.length > 0 ? (
                <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
              ) : (
                <View style={[styles.productCoverImg, { backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: '#D97706', fontSize: 20 }}>⚡️</Text></View>
              )}
              <View style={styles.productCardContent}>
                <Text style={styles.productTitleText} numberOfLines={2}>{item.title}</Text>
                <View style={styles.ratingRowCard}><Text style={styles.starIconCard}>★</Text><Text style={styles.ratingScoreCard}>{item.rating || '5.0'}</Text></View>
                <View style={styles.priceRowCard}><Text style={styles.fromTxtCard}>STARTING AT</Text><Text style={styles.actualPriceCard}>MYR {item.price_lite}</Text></View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#F1F5F9', zIndex: 10 },
  backBtn: { paddingVertical: 5 },
  backTxt: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  shareBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  toastBar: { backgroundColor: '#1E1E1E', padding: 10, alignItems: 'center' },
  toastTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800' },
  headerSection: { backgroundColor: '#F8FAFC', paddingBottom: 10 },
  profileCard: { alignItems: 'center', backgroundColor: '#FFF', padding: 30, paddingBottom: 25, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  avatarWrapper: { position: 'relative', marginBottom: 15 },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FEF9C3', borderWidth: 2, borderColor: '#FDCB02', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 36, fontWeight: '900', color: '#1E1E1E' },
  onlineDot: { position: 'absolute', bottom: 5, right: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#10B981', borderWidth: 3, borderColor: '#FFF' },
  name: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 4 },
  tagline: { fontSize: 14, color: '#64748B', fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  star: { color: '#F59E0B', fontSize: 16, marginRight: 4, marginTop: -2 },
  ratingScore: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginRight: 6 },
  ratingCount: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
  contactBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10, width: '100%', alignItems: 'center' },
  contactBtnTxt: { color: '#1E1E1E', fontSize: 15, fontWeight: '900' },
  editBtn: { backgroundColor: '#F1F5F9', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  editBtnTxt: { color: '#1E293B', fontSize: 14, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  statBox: { width: '50%', marginBottom: 16, paddingRight: 8 },
  statLabel: { fontSize: 11, color: '#64748B', fontWeight: '700', marginBottom: 4 },
  statValue: { fontSize: 13, color: '#1E293B', fontWeight: '800' },
  aboutSection: { backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginBottom: 12 },
  bioText: { fontSize: 14, color: '#475569', lineHeight: 22 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 20 },
  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  skillChip: { backgroundColor: '#FEFCE8', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#FDCB02' },
  skillTxt: { fontSize: 13, color: '#1E293B', fontWeight: '700' },
  linkBtn: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' },
  linkBtnTxt: { fontSize: 13, fontWeight: '800', color: '#2563EB' },
  listContent: { paddingBottom: 120 },
  listRow: { paddingHorizontal: 15, justifyContent: 'space-between', marginBottom: 15 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  productCard: { backgroundColor: '#FFF', width: (SCREEN_WIDTH - 45) / 2, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  productCoverImg: { width: '100%', height: 110, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  productTitleText: { fontSize: 12, fontWeight: '700', color: '#1E293B', lineHeight: 18, height: 36, marginBottom: 8 },
  ratingRowCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIconCard: { color: '#F59E0B', fontSize: 11, marginRight: 2, marginTop: -2 },
  ratingScoreCard: { fontSize: 11, fontWeight: '800', color: '#1E293B' },
  priceRowCard: { borderTopWidth: 1, borderColor: '#F1F5F9', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxtCard: { fontSize: 8, fontWeight: '800', color: '#94A3B8' },
  actualPriceCard: { fontSize: 13, fontWeight: '900', color: '#1E293B' }
});