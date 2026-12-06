// app/become-seller.tsx (全链路联动版：补齐11项完整度字段 + 本地服务区域 + PWA防遮挡 + Carsome黄)
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const POPULAR_LANGS = ['English', 'Mandarin', 'Malay'];
const OTHER_LANGS = ['Arabic', 'Bengali', 'Danish', 'Dutch', 'French', 'German', 'Hindi', 'Indonesian', 'Italian', 'Japanese', 'Korean', 'Portuguese', 'Russian', 'Spanish', 'Tamil', 'Thai', 'Turkish', 'Vietnamese'];
const ALL_COUNTRIES = ['Malaysia', 'Singapore', 'United States', 'Indonesia', 'Thailand', 'Brunei', 'Philippines', 'Vietnam', 'China', 'Hong Kong', 'Taiwan', 'Australia', 'United Kingdom', 'Canada', 'New Zealand', 'India', 'Japan', 'South Korea', 'France', 'Germany', 'Italy', 'Spain', 'UAE', 'Saudi Arabia'];
const SERVICE_AREAS_MY_SG = [
  'Johor Bahru (JB / Skudai / Mount Austin / Kulai)',
  'Kuala Lumpur & Selangor (Klang Valley)',
  'Penang (Island & Butterworth)',
  'Melaka & Negeri Sembilan',
  'Perak (Ipoh)',
  'Sabah & Sarawak',
  'All Malaysia (Nationwide / Remote)',
  'Singapore (Islandwide)',
];

export default function BecomeSellerScreen() {
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollView>(null);

  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedLangs, setSelectedLangs] = useState<string[]>(['English']);
  const [customLang, setCustomLang] = useState('');
  const [country, setCountry] = useState('Malaysia');
  const [serviceArea, setServiceArea] = useState('');
  const [title, setTitle] = useState('');
  const [about, setAbout] = useState('');
  const [skills, setSkills] = useState('');
  const [workExp, setWorkExp] = useState('');
  const [education, setEducation] = useState('');
  const [certifications, setCertifications] = useState('');
  const [introVideo, setIntroVideo] = useState('');
  const [portfolio, setPortfolio] = useState('');

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isAreaOpen, setIsAreaOpen] = useState(false);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setFeedback({ type, text });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    async function fetchProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
        if (data) {
          setAvatarUrl(data.avatar_url || '');
          setDisplayName(data.display_name || data.full_name || '');
          setCountry(data.country || 'Malaysia');
          setTitle(data.title || '');
          setAbout(data.about || '');
          setSkills(data.skills_and_expertise || '');
          setWorkExp(data.work_experience || '');
          setEducation(data.education || '');
          setCertifications(data.certifications || '');
          setIntroVideo(data.intro_video || '');
          setPortfolio(data.portfolio_website || '');

          if (data.speak_language) {
            const splitLangs = data.speak_language.split(',').map((s: string) => s.trim()).filter(Boolean);
            const nativeMatch = splitLangs.filter((l: string) => POPULAR_LANGS.includes(l) || OTHER_LANGS.includes(l));
            const customMatch = splitLangs.filter((l: string) => !POPULAR_LANGS.includes(l) && !OTHER_LANGS.includes(l));
            setSelectedLangs(nativeMatch);
            if (customMatch.length > 0) setCustomLang(customMatch.join(', '));
          }
        } else {
          setDisplayName(session.user.email?.split('@')[0] || '');
        }
      }
      setInitLoading(false);
    }
    fetchProfile();
  }, []);

  // 实时计算与 two.tsx 完全一致的 11 项资料完整度
  const finalLangPreview = [...selectedLangs, ...(customLang.trim() ? [customLang.trim()] : [])].join(', ');
  const strengthFields = [
    displayName,
    finalLangPreview,
    title,
    country,
    about,
    skills,
    workExp,
    education,
    certifications,
    introVideo,
    portfolio,
  ];
  const filledCount = strengthFields.filter((v) => v && v.trim() !== '').length;
  const strengthPct = Math.round((filledCount / 11) * 100);

  const pickAvatar = async () => {
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
    });

    if (!result.canceled) {
      setLoading(true);
      try {
        const img = result.assets[0];
        const fileName = `avatar_${Date.now()}.jpg`;
        const response = await fetch(img.uri);
        const blob = await response.blob();

        const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setAvatarUrl(data.publicUrl);
        showBanner('success', '✅ Profile photo uploaded successfully!');
      } catch (err: any) {
        showBanner('error', `❌ Photo upload failed: ${err.message || 'Check avatars bucket permissions'}`);
      } finally {
        setLoading(false);
      }
    }
  };

  const toggleLanguage = (lang: string) => {
    if (selectedLangs.includes(lang)) {
      setSelectedLangs(selectedLangs.filter(l => l !== lang));
    } else {
      setSelectedLangs([...selectedLangs, lang]);
    }
  };

  const handleSubmit = async () => {
    setFeedback(null);
    if (!displayName.trim()) {
      showBanner('error', '⚠️ Display Name / Business Name is required.');
      return;
    }

    const finalLangs = [...selectedLangs];
    if (customLang.trim()) finalLangs.push(customLang.trim());
    if (finalLangs.length === 0) {
      showBanner('error', '⚠️ Please select or type at least one spoken language.');
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Please sign in first.');

      // 若选择了具体服务区域，自动拼接到 Country 方便前后台统一展示（不破坏现有数据库列结构）
      const formattedRegion = serviceArea.trim()
        ? `${country || 'Malaysia'} · ${serviceArea.trim()}`
        : (country || 'Malaysia');

      const updates = {
        id: session.user.id,
        avatar_url: avatarUrl,
        display_name: displayName.trim(),
        full_name: displayName.trim(),
        speak_language: finalLangs.join(', '),
        title: title.trim(),
        country: formattedRegion,
        about: about.trim(),
        skills_and_expertise: skills.trim(),
        work_experience: workExp.trim(),
        education: education.trim(),
        certifications: certifications.trim(),
        intro_video: introVideo.trim(),
        portfolio_website: portfolio.trim(),
        is_seller: true,
      };

      const { error } = await supabase.from('profiles').upsert(updates);
      if (error) throw error;

      showBanner('success', '✅ Provider profile saved & synced across platform! Redirecting...');
      setTimeout(() => {
        router.replace({ pathname: '/public-profile', params: { id: session.user.id } });
      }, 900);
    } catch (err: any) {
      showBanner('error', `❌ Save failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/two');
    }
  };

  if (initLoading) return <View style={styles.center}><ActivityIndicator size="large" color="#FDCB02" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service Provider Profile</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {feedback && (
          <View
            style={{
              backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FFF1F2',
              borderColor: feedback.type === 'success' ? '#10B981' : '#F43F5E',
              borderWidth: 1,
              borderRadius: 10,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: feedback.type === 'success' ? '#065F46' : '#BE123C',
                fontSize: 13,
                fontWeight: '700',
                lineHeight: 19,
              }}
            >
              {feedback.text}
            </Text>
          </View>
        )}

        {/* 实时资料完整度进度条（与 two.tsx 完全同步） */}
        <View style={styles.strengthCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={styles.strengthLabel}>Profile Strength (Synced with Dashboard)</Text>
            <Text style={styles.strengthVal}>{strengthPct}%</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${strengthPct}%` }]} />
          </View>
          <Text style={styles.strengthHint}>
            {country && about.trim() && skills.trim()
              ? '✅ Service publishing unlocked! Fill more fields to reach 100%.'
              : '⚠️ Complete Country, About & Skills to unlock publishing live services.'}
          </Text>
        </View>

        <View style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarBox} onPress={pickAvatar} disabled={loading}>
            {loading ? <ActivityIndicator color="#1E1E1E" /> : avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatarImg} /> : (
              <View style={styles.avatarPlaceholderBox}>
                <Text style={styles.avatarEmoji}>📷</Text>
                <Text style={styles.avatarPlaceholderTxt}>Upload</Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Clear logo or profile photo builds trust with local customers.</Text>
        </View>

        <View style={styles.formBox}>
          <Text style={styles.sectionHeader}>1. Mandatory Credentials</Text>

          <Text style={styles.label}>Display Name / Business Name <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={styles.input} placeholder="e.g. Master Cool Aircond / Alex Studio" placeholderTextColor="#94A3B8" value={displayName} onChangeText={setDisplayName} />

          <Text style={styles.label}>Spoken Languages <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsLangOpen(!isLangOpen)}>
            <Text style={styles.dropdownTriggerTxt} numberOfLines={1}>{selectedLangs.length > 0 ? selectedLangs.join(', ') : 'Select Languages...'}</Text>
            <Text style={styles.arrowIcon}>{isLangOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isLangOpen && (
            <ScrollView style={styles.dropdownMenuBox} nestedScrollEnabled>
              <Text style={styles.menuGroupTitle}>Preferred Languages</Text>
              {POPULAR_LANGS.map(lang => (
                <TouchableOpacity key={lang} style={styles.menuItemRow} onPress={() => toggleLanguage(lang)}>
                  <Text style={[styles.menuItemText, selectedLangs.includes(lang) && styles.menuItemTextActive]}>
                    {selectedLangs.includes(lang) ? '✅ ' : '⬜ '} {lang}
                  </Text>
                </TouchableOpacity>
              ))}
              <Text style={styles.menuGroupTitle}>All Languages (A-Z)</Text>
              {OTHER_LANGS.map(lang => (
                <TouchableOpacity key={lang} style={styles.menuItemRow} onPress={() => toggleLanguage(lang)}>
                  <Text style={[styles.menuItemText, selectedLangs.includes(lang) && styles.menuItemTextActive]}>
                    {selectedLangs.includes(lang) ? '✅ ' : '⬜ '} {lang}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          <TextInput style={[styles.input, { marginTop: 8 }]} placeholder="Not found? Type other languages here" placeholderTextColor="#94A3B8" value={customLang} onChangeText={setCustomLang} />

          <View style={styles.divider} />

          <Text style={styles.sectionHeader}>2. Service Coverage & Core Expertise</Text>

          <Text style={styles.label}>Country <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsCountryOpen(!isCountryOpen)}>
            <Text style={styles.dropdownTriggerTxt}>{country || 'Select Country...'}</Text>
            <Text style={styles.arrowIcon}>{isCountryOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isCountryOpen && (
            <ScrollView style={styles.dropdownMenuBox} nestedScrollEnabled>
              {ALL_COUNTRIES.map(c => (
                <TouchableOpacity key={c} style={styles.menuItemRow} onPress={() => { setCountry(c.split(' · ')[0]); setIsCountryOpen(false); }}>
                  <Text style={[styles.menuItemText, country.startsWith(c) && { fontWeight: '900', color: '#1E1E1E' }]}>
                    {country.startsWith(c) ? '📍 ' : ''}{c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <Text style={styles.label}>Service Coverage Area / City (Quick Pick or Type)</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsAreaOpen(!isAreaOpen)}>
            <Text style={styles.dropdownTriggerTxt} numberOfLines={1}>{serviceArea || 'Select coverage area (e.g. Johor Bahru, KL)...'}</Text>
            <Text style={styles.arrowIcon}>{isAreaOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isAreaOpen && (
            <ScrollView style={styles.dropdownMenuBox} nestedScrollEnabled>
              {SERVICE_AREAS_MY_SG.map(area => (
                <TouchableOpacity key={area} style={styles.menuItemRow} onPress={() => { setServiceArea(area); setIsAreaOpen(false); }}>
                  <Text style={[styles.menuItemText, serviceArea === area && { fontWeight: '900', color: '#1E1E1E' }]}>
                    {serviceArea === area ? '📌 ' : ''}{area}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          <TextInput style={[styles.input, { marginTop: 8 }]} placeholder="Or type specific areas (e.g. Skudai, Mount Austin, Bukit Indah)" placeholderTextColor="#94A3B8" value={serviceArea} onChangeText={setServiceArea} />

          <Text style={styles.label}>Headline / Trade Title</Text>
          <TextInput style={styles.input} placeholder="e.g. Licensed Aircond Technician / Web Designer" placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} />

          <Text style={styles.label}>About (Experience & Service Guarantees) <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { height: 90 }]} placeholder="Introduce your years of experience, service coverage area, warranty, and guarantees..." placeholderTextColor="#94A3B8" value={about} onChangeText={setAbout} multiline textAlignVertical="top" />

          <Text style={styles.label}>Skills and Expertise (Separate with commas) <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={styles.input} placeholder="e.g. Aircond Servicing, Chemical Cleaning, Wiring, Plumbing" placeholderTextColor="#94A3B8" value={skills} onChangeText={setSkills} />

          <View style={styles.divider} />

          <Text style={styles.sectionHeader}>3. Credentials & Portfolio (100% Strength)</Text>

          <Text style={styles.label}>Work Experience / Years in Business</Text>
          <TextInput style={styles.input} placeholder="e.g. 8 Years in HVAC & Residential Aircond Servicing" placeholderTextColor="#94A3B8" value={workExp} onChangeText={setWorkExp} />

          <Text style={styles.label}>Education / Technical Training</Text>
          <TextInput style={styles.input} placeholder="e.g. Diploma in Electrical Engineering / Technical Vocational" placeholderTextColor="#94A3B8" value={education} onChangeText={setEducation} />

          <Text style={styles.label}>Licenses & Certifications (CIDB / SSM / Suruhanjaya Tenaga)</Text>
          <TextInput style={styles.input} placeholder="e.g. CIDB Green Card / SSM Registered / Suruhanjaya Tenaga" placeholderTextColor="#94A3B8" value={certifications} onChangeText={setCertifications} />

          <Text style={styles.label}>Portfolio / Facebook / Instagram / Website Link</Text>
          <TextInput style={styles.input} placeholder="https://..." placeholderTextColor="#94A3B8" value={portfolio} onChangeText={setPortfolio} autoCapitalize="none" />

          <Text style={styles.label}>Intro Video / Work Demo Link (YouTube / TikTok / Drive)</Text>
          <TextInput style={styles.input} placeholder="https://..." placeholderTextColor="#94A3B8" value={introVideo} onChangeText={setIntroVideo} autoCapitalize="none" />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.submitBtnTxt}>Save Provider Profile ⚡️</Text>}
        </TouchableOpacity>

        {/* 物理防遮挡占位 */}
        <View style={{ height: 150, width: '100%' }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 4 },
  backTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  scroll: { padding: 20 },
  strengthCard: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 16 },
  strengthLabel: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  strengthVal: { fontSize: 12, fontWeight: '900', color: '#D97706' },
  progressBg: { height: 7, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: 7, backgroundColor: '#FDCB02', borderRadius: 4 },
  strengthHint: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  avatarSection: { alignItems: 'center', marginBottom: 20, marginTop: 6 },
  avatarBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F1F5F9', borderWidth: 2, borderColor: '#FDCB02', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarPlaceholderBox: { alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 28, marginBottom: 4 },
  avatarPlaceholderTxt: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  avatarHint: { fontSize: 12, color: '#64748B', marginTop: 10, fontWeight: '500' },
  formBox: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  sectionHeader: { fontSize: 12, fontWeight: '900', color: '#1E1E1E', backgroundColor: '#FDCB02', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, textTransform: 'uppercase', marginBottom: 10, marginTop: 6 },
  label: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, fontSize: 14, color: '#334155', backgroundColor: '#F8FAFC' },
  dropdownTrigger: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, backgroundColor: '#F8FAFC' },
  dropdownTriggerTxt: { fontSize: 14, color: '#334155', flex: 1 },
  arrowIcon: { fontSize: 12, color: '#94A3B8' },
  dropdownMenuBox: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, marginTop: 4, padding: 4, maxHeight: 200 },
  menuGroupTitle: { fontSize: 10, fontWeight: '900', color: '#94A3B8', padding: 6, backgroundColor: '#F8FAFC', textTransform: 'uppercase' },
  menuItemRow: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuItemText: { fontSize: 13, color: '#64748B' },
  menuItemTextActive: { color: '#1E1E1E', fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 20 },
  submitBtn: { backgroundColor: '#FDCB02', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  submitBtnTxt: { fontSize: 16, fontWeight: '900', color: '#1E1E1E' }
});