// app/public-profile.tsx (纯净展示版：自动切割并排版)
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// 图片处理安全函数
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
        
        // 允许没有填写状态的旧服务显示
        const activeServices = (servicesData || []).filter(item => {
          if (!item.status) return true; 
          return item.status.toLowerCase() === 'active';
        });
        setServices(activeServices);

      } catch (err: any) { 
        console.error("加载主页失败:", err.message); 
      } finally { 
        setLoading(false); 
      }
    }
    fetchProfileAndServices();
  }, [id]);

  const handleContactMe = async () => {
    if (contacting) return;
    setContacting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return alert('🔒 Please sign in to contact this expert.');
      const buyerId = session.user.id;
      const { data: existingConvo } = await supabase.from('conversations').select('id').eq('buyer_id', buyerId).eq('seller_id', id).limit(1).maybeSingle();

      if (existingConvo) {
        router.push({ pathname: '/chat/[id]', params: { id: existingConvo.id } });
      } else {
        const { data: newConvo, error } = await supabase.from('conversations').insert([{ job_title: `Inquiry for ${profile?.display_name || profile?.full_name || 'Seller'}`, buyer_id: buyerId, seller_id: id, last_message: 'Hello, I have a question about your services.' }]).select().single();
        if (error) throw error;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) { 
      alert("Failed to connect: " + err.message); 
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

  if (loading) return <ActivityIndicator style={styles.loader} size="large" color="#10B981" />;
  if (!profile) return <View style={styles.loader}><Text style={{color: '#64748B'}}>Profile not found.</Text></View>;

  const sellerName = profile.display_name || profile.full_name || 'Verified Expert';
  const joinDate = profile.created_at ? new Date(profile.created_at).getFullYear() : '2026';
  
  // 提取文本，并通过逗号进行切割，生成数组供下方渲染标签
  let displayLangs: string[] = [];
  if (profile.speak_language) {
    displayLangs = profile.speak_language.split(',').map((s:string) => s.trim()).filter(Boolean);
  }

  let displaySkills: string[] = [];
  if (profile.skills_and_expertise) {
    displaySkills = profile.skills_and_expertise.split(',').map((s:string) => s.trim()).filter(Boolean);
  }

  const displayEdu = profile.education || '';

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
        <Text style={styles.tagline}>{profile.title || 'Professional Freelancer'}</Text>
        
        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.ratingScore}>5.0</Text>
          <Text style={styles.ratingCount}>(Verified Pro)</Text>
        </View>

        {isOwner ? (
          <TouchableOpacity style={styles.editBtn} onPress={() => router.push('/become-seller')}>
            <Text style={styles.editBtnTxt}>✏️ Edit Profile</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.contactBtn} onPress={handleContactMe} disabled={contacting}>
            {contacting ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.contactBtnTxt}>Contact Me</Text>}
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statBox}><Text style={styles.statLabel}>From</Text><Text style={styles.statValue}>{profile.country || 'Global'}</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Member since</Text><Text style={styles.statValue}>{joinDate}</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Avg. response time</Text><Text style={styles.statValue}>1 hour</Text></View>
        <View style={styles.statBox}><Text style={styles.statLabel}>Last delivery</Text><Text style={styles.statValue}>About 2 hours</Text></View>
      </View>

      <View style={styles.aboutSection}>
        <Text style={styles.sectionTitle}>About {sellerName}</Text>
        <Text style={styles.bioText}>{profile.about || profile.bio || "This expert hasn't written a bio yet, but their work speaks for itself! Reach out to discuss your next project."}</Text>
        
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Languages</Text>
        {displayLangs.length > 0 ? (
          displayLangs.map((lang: string, i: number) => <Text key={i} style={styles.bioText}>• {lang}</Text>)
        ) : (
          <Text style={styles.bioText}>No languages listed.</Text>
        )}

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Skills</Text>
        <View style={styles.skillsWrapper}>
          {displaySkills.length > 0 ? (
            displaySkills.map((skill: string, i: number) => (
              <View key={i} style={styles.skillChip}><Text style={styles.skillTxt}>{skill}</Text></View>
            ))
          ) : (
            <Text style={styles.bioText}>No skills listed yet.</Text>
          )}
        </View>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Education</Text>
        {displayEdu ? (
          <View style={styles.eduRow}><Text style={styles.eduDegree}>{displayEdu}</Text></View>
        ) : (
          <Text style={styles.bioText}>No education listed yet.</Text>
        )}
      </View>

      <Text style={[styles.sectionTitle, { marginLeft: 20, marginBottom: 15, marginTop: 10 }]}>{isOwner ? "My Active Services" : "Active Services"}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}><Text style={styles.backTxt}>← Back</Text></TouchableOpacity>
        <TouchableOpacity style={styles.shareBtn}><Text style={{fontSize: 16}}>📤</Text></TouchableOpacity>
      </View>

      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        numColumns={2}
        columnWrapperStyle={styles.listRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={{fontSize: 40, marginBottom: 10}}>🏝️</Text>
            <Text style={{color: '#94A3B8', fontWeight: '600'}}>{isOwner ? "You haven't published any services yet." : "No active services at the moment."}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const safeImgs = parseJsonArray(item.image_urls);
          return (
            <TouchableOpacity style={styles.productCard} activeOpacity={0.9} onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}>
              {safeImgs.length > 0 ? (
                <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
              ) : (
                <View style={[styles.productCoverImg, { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: '#94A3B8', fontSize: 10 }}>No Image</Text></View>
              )}
              <View style={styles.productCardContent}>
                <Text style={styles.productTitleText} numberOfLines={2}>{item.title}</Text>
                <View style={styles.ratingRowCard}><Text style={styles.starIconCard}>★</Text><Text style={styles.ratingScoreCard}>{item.rating || '5.0'}</Text></View>
                <View style={styles.priceRowCard}><Text style={styles.fromTxtCard}>STARTING AT</Text><Text style={styles.actualPriceCard}>US${item.price_lite}</Text></View>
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
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#FFF', zIndex: 10 },
  backBtn: { paddingVertical: 5 }, 
  backTxt: { fontSize: 15, fontWeight: '800', color: '#1E293B' }, 
  shareBtn: { paddingVertical: 5 },
  headerSection: { backgroundColor: '#F8FAFC', paddingBottom: 10 },
  profileCard: { alignItems: 'center', backgroundColor: '#FFF', padding: 30, paddingBottom: 25, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  avatarWrapper: { position: 'relative', marginBottom: 15 }, 
  avatar: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 36, fontWeight: '900', color: '#D97706' }, 
  onlineDot: { position: 'absolute', bottom: 5, right: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#10B981', borderWidth: 3, borderColor: '#FFF' },
  name: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 4 }, 
  tagline: { fontSize: 14, color: '#64748B', fontWeight: '500', marginBottom: 10, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 }, 
  star: { color: '#F59E0B', fontSize: 16, marginRight: 4, marginTop: -2 },
  ratingScore: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginRight: 6 }, 
  ratingCount: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
  contactBtn: { backgroundColor: '#111', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 8, width: '100%', alignItems: 'center' }, 
  contactBtnTxt: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  editBtn: { backgroundColor: '#F1F5F9', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 8, width: '100%', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' }, 
  editBtnTxt: { color: '#475569', fontSize: 15, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  statBox: { width: '50%', marginBottom: 20 }, 
  statLabel: { fontSize: 12, color: '#64748B', fontWeight: '600', marginBottom: 4 }, 
  statValue: { fontSize: 14, color: '#1E293B', fontWeight: '800' },
  aboutSection: { backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginBottom: 12 }, 
  bioText: { fontSize: 14, color: '#475569', lineHeight: 22 }, 
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 20 },
  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, 
  skillChip: { backgroundColor: '#F8FAFC', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' }, 
  skillTxt: { fontSize: 13, color: '#334155', fontWeight: '600' },
  eduRow: { marginBottom: 12 }, 
  eduDegree: { fontSize: 14, color: '#1E293B', fontWeight: '700', marginBottom: 2 }, 
  eduSchool: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  listContent: { paddingBottom: 100 }, 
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