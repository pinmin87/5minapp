// app/become-seller.tsx (全链路联动版：仅限Malaysia & Singapore + 州县市多选 + 独立可核验执照板块 + Carsome黄)
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const POPULAR_LANGS = ['English', 'Mandarin', 'Malay'];
const OTHER_LANGS = ['Tamil', 'Hindi', 'Indonesian', 'Japanese', 'Korean', 'Thai', 'Vietnamese', 'Arabic', 'French', 'German', 'Spanish'];
const ALLOWED_COUNTRIES = ['Malaysia', 'Singapore'];

// 马来西亚全州与主要县市字典
export const MALAYSIA_LOCATIONS: Record<string, string[]> = {
  'Johor': ['Johor Bahru (JB)', 'Skudai', 'Mount Austin', 'Iskandar Puteri / Nusajaya', 'Bukit Indah', 'Kulai', 'Senai', 'Pasir Gudang', 'Masai', 'Ulu Tiram', 'Pekan Nanas', 'Pontian', 'Batu Pahat', 'Kluang', 'Muar', 'Segamat', 'Kota Tinggi', 'Mersing'],
  'Kuala Lumpur': ['KLCC / Bukit Bintang', 'Cheras', 'Kepong', 'Mont Kiara / Sri Hartamas', 'Bangsar / Mid Valley', 'Setapak / Wangsa Maju', 'Sentul', 'Seputeh / Old Klang Road', 'Taman Tun Dr Ismail (TTDI)', 'Bukit Jalil / Sri Petaling'],
  'Selangor': ['Petaling Jaya (PJ)', 'Subang Jaya / USJ', 'Shah Alam', 'Puchong', 'Klang', 'Kajang', 'Cheras Selangor', 'Seri Kembangan', 'Cyberjaya', 'Sepang', 'Ampang', 'Damansara / Kota Damansara', 'Rawang', 'Sungai Buloh', 'Bangi'],
  'Penang': ['George Town', 'Bayan Lepas', 'Gelugor', 'Tanjung Tokong / Tanjung Bungah', 'Air Itam', 'Butterworth', 'Bukit Mertajam', 'Batu Kawan', 'Nibong Tebal', 'Kepala Batas'],
  'Melaka': ['Melaka City', 'Ayer Keroh', 'Batu Berendam', 'Cheng', 'Alor Gajah', 'Jasin', 'Klebang'],
  'Negeri Sembilan': ['Seremban', 'Nilai', 'Port Dickson', 'Senawang', 'Bahau', 'Tampin'],
  'Perak': ['Ipoh', 'Taiping', 'Sitiawan / Manjung', 'Teluk Intan', 'Kampar', 'Batu Gajah', 'Sungai Siput'],
  'Pahang': ['Kuantan', 'Bentong / Genting', 'Temerloh', 'Cameron Highlands', 'Raub', 'Pekan'],
  'Kedah': ['Alor Setar', 'Sungai Petani', 'Kulim', 'Langkawi', 'Jitra'],
  'Kelantan': ['Kota Bharu', 'Pasir Mas', 'Tanah Merah', 'Tumpat'],
  'Terengganu': ['Kuala Terengganu', 'Kemaman', 'Dungun', 'Besut'],
  'Perlis': ['Kangar', 'Arau', 'Padang Besar'],
  'Putrajaya': ['All Putrajaya Precincts'],
  'Sabah': ['Kota Kinabalu', 'Sandakan', 'Tawau', 'Lahad Datu', 'Penampang', 'Keningau'],
  'Sarawak': ['Kuching', 'Miri', 'Sibu', 'Bintulu', 'Kota Samarahan'],
  'All Malaysia': ['Nationwide / Remote Service'],
};

// 新加坡区域字典
export const SINGAPORE_LOCATIONS: Record<string, string[]> = {
  'Central Region': ['Orchard / Somerset', 'Bugis / City Hall', 'Tanjong Pagar / Raffles', 'Novena / Toa Payoh', 'Bishan / Ang Mo Kio', 'Bukit Merah / Tiong Bahru', 'Queenstown / Holland Village', 'Geylang / Kallang'],
  'East Region': ['Tampines', 'Bedok', 'Pasir Ris', 'Paya Lebar / Eunos', 'Changi / Simei', 'Marine Parade / Katong'],
  'North-East Region': ['Sengkang', 'Punggol', 'Hougang', 'Serangoon', 'Seletar'],
  'North Region': ['Woodlands', 'Yishun', 'Sembawang', 'Admiralty / Marsiling'],
  'West Region': ['Jurong East / Jurong West', 'Clementi', 'Bukit Batok', 'Choa Chu Kang', 'Bukit Panjang', 'Boon Lay / Pioneer'],
  'All Singapore': ['Islandwide / Remote Service'],
};

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

export default function BecomeSellerScreen() {
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollView>(null);

  const [loading, setLoading] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedLangs, setSelectedLangs] = useState<string[]>(['English']);
  const [customLang, setCustomLang] = useState('');

  // 国家与服务覆盖州/区域及县市
  const [country, setCountry] = useState<'Malaysia' | 'Singapore'>('Malaysia');
  const [serviceState, setServiceState] = useState('Johor');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [customArea, setCustomArea] = useState('');

  const [title, setTitle] = useState('');
  const [about, setAbout] = useState('');
  const [skills, setSkills] = useState('');
  const [workExp, setWorkExp] = useState('');
  const [education, setEducation] = useState('');

  // 独立可核验执照与证书
  const [certifications, setCertifications] = useState('');
  const [licenseDocUrl, setLicenseDocUrl] = useState('');
  const [licenseVerified, setLicenseVerified] = useState(false);

  const [introVideo, setIntroVideo] = useState('');
  const [portfolio, setPortfolio] = useState('');

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);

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

          const rawCountry = (data.country || 'Malaysia').split('·')[0].trim();
          const resolvedCountry: 'Malaysia' | 'Singapore' = rawCountry === 'Singapore' ? 'Singapore' : 'Malaysia';
          setCountry(resolvedCountry);

          const locationMap = resolvedCountry === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS;
          const validStates = Object.keys(locationMap);
          const resolvedState = data.service_state && validStates.includes(data.service_state)
            ? data.service_state
            : validStates[0];
          setServiceState(resolvedState);

          const savedAreas = parseJsonArray(data.service_areas);
          if (savedAreas.length > 0) {
            const stateList = locationMap[resolvedState] || [];
            const matched = savedAreas.filter((a) => stateList.includes(a));
            const extra = savedAreas.filter((a) => !stateList.includes(a));
            setSelectedAreas(matched);
            if (extra.length > 0) setCustomArea(extra.join(', '));
          }

          setTitle(data.title || '');
          setAbout(data.about || '');
          setSkills(data.skills_and_expertise || '');
          setWorkExp(data.work_experience || '');
          setEducation(data.education || '');
          setCertifications(data.certifications || '');
          setLicenseDocUrl(data.license_doc_url || '');
          setLicenseVerified(!!data.license_verified);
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

  const locationDict = country === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS;
  const availableStates = Object.keys(locationDict);
  const currentStateDistricts = locationDict[serviceState] || [];

  const finalLangPreview = [...selectedLangs, ...(customLang.trim() ? [customLang.trim()] : [])].join(', ');
  const finalAreasPreview = [
    ...selectedAreas,
    ...customArea.split(',').map((s) => s.trim()).filter(Boolean),
  ];

  const strengthFields = [
    displayName,
    finalLangPreview,
    title,
    finalAreasPreview.length > 0 ? 'ok' : '',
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

  const pickLicenseDoc = async () => {
    setFeedback(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.5,
    });

    if (!result.canceled) {
      setUploadingLicense(true);
      try {
        const img = result.assets[0];
        const fileName = `license_${Date.now()}.jpg`;
        const response = await fetch(img.uri);
        const blob = await response.blob();

        const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setLicenseDocUrl(data.publicUrl);
        setLicenseVerified(false);
        showBanner('success', '✅ License / Certificate image uploaded! Save profile to submit for Admin verification.');
      } catch (err: any) {
        showBanner('error', `❌ Document upload failed: ${err.message}`);
      } finally {
        setUploadingLicense(false);
      }
    }
  };

  const toggleLanguage = (lang: string) => {
    if (selectedLangs.includes(lang)) {
      setSelectedLangs(selectedLangs.filter((l) => l !== lang));
    } else {
      setSelectedLangs([...selectedLangs, lang]);
    }
  };

  const toggleDistrict = (area: string) => {
    if (selectedAreas.includes(area)) {
      setSelectedAreas(selectedAreas.filter((a) => a !== area));
    } else {
      setSelectedAreas([...selectedAreas, area]);
    }
  };

  const selectAllDistrictsInState = () => {
    if (selectedAreas.length === currentStateDistricts.length) {
      setSelectedAreas([]);
    } else {
      setSelectedAreas([...currentStateDistricts]);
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

    if (finalAreasPreview.length === 0) {
      showBanner('error', `⚠️ Please select at least one area in ${serviceState} that you cover.`);
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Please sign in first.');

      const formattedCountrySummary = `${country} · ${serviceState} (${finalAreasPreview.slice(0, 3).join(', ')}${finalAreasPreview.length > 3 ? ` +${finalAreasPreview.length - 3}` : ''})`;

      const updates = {
        id: session.user.id,
        avatar_url: avatarUrl,
        display_name: displayName.trim(),
        full_name: displayName.trim(),
        speak_language: finalLangs.join(', '),
        title: title.trim(),
        country: formattedCountrySummary,
        service_state: serviceState,
        service_areas: finalAreasPreview,
        about: about.trim(),
        skills_and_expertise: skills.trim(),
        work_experience: workExp.trim(),
        education: education.trim(),
        certifications: certifications.trim(),
        license_doc_url: licenseDocUrl.trim(),
        license_verified: licenseVerified,
        intro_video: introVideo.trim(),
        portfolio_website: portfolio.trim(),
        is_seller: true,
      };

      const { error } = await supabase.from('profiles').upsert(updates);
      if (error) throw error;

      showBanner('success', '✅ Provider profile & service coverage synced across platform! Redirecting...');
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

        <View style={styles.strengthCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={styles.strengthLabel}>Profile Strength (Synced with Dashboard)</Text>
            <Text style={styles.strengthVal}>{strengthPct}%</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${strengthPct}%` }]} />
          </View>
          <Text style={styles.strengthHint}>
            {finalAreasPreview.length > 0 && about.trim() && skills.trim()
              ? '✅ Service publishing unlocked! Complete more fields to reach 100%.'
              : '⚠️ Complete Service Area, About & Skills to unlock publishing live services.'}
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

        {/* 板块 1：基本认证信息 */}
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
              <Text style={styles.menuGroupTitle}>Other Languages</Text>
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
        </View>

        {/* 板块 2：精细化服务覆盖州属与县市（仅 Malaysia & Singapore） */}
        <View style={[styles.formBox, { marginTop: 16 }]}>
          <Text style={styles.sectionHeader}>2. Service Coverage Area (State & Districts)</Text>
          <Text style={styles.subHelper}>Select the exact State / Region and Districts you cover so local buyers can filter and find you quickly.</Text>

          <Text style={styles.label}>Country <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => { setIsCountryOpen(!isCountryOpen); setIsStateOpen(false); }}>
            <Text style={styles.dropdownTriggerTxt}>{country === 'Malaysia' ? '🇲🇾 Malaysia' : '🇸🇬 Singapore'}</Text>
            <Text style={styles.arrowIcon}>{isCountryOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isCountryOpen && (
            <View style={styles.dropdownMenuBox}>
              {ALLOWED_COUNTRIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={styles.menuItemRow}
                  onPress={() => {
                    const nextC = c as 'Malaysia' | 'Singapore';
                    setCountry(nextC);
                    const nextStates = Object.keys(nextC === 'Singapore' ? SINGAPORE_LOCATIONS : MALAYSIA_LOCATIONS);
                    setServiceState(nextStates[0]);
                    setSelectedAreas([]);
                    setIsCountryOpen(false);
                  }}
                >
                  <Text style={[styles.menuItemText, country === c && { fontWeight: '900', color: '#1E1E1E' }]}>
                    {country === c ? '📍 ' : ''}{c === 'Malaysia' ? '🇲🇾 Malaysia' : '🇸🇬 Singapore'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>
            {country === 'Malaysia' ? 'State in Malaysia' : 'Region in Singapore'} <Text style={{ color: '#EF4444' }}>*</Text>
          </Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => { setIsStateOpen(!isStateOpen); setIsCountryOpen(false); }}>
            <Text style={styles.dropdownTriggerTxt}>📌 {serviceState}</Text>
            <Text style={styles.arrowIcon}>{isStateOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isStateOpen && (
            <ScrollView style={styles.dropdownMenuBox} nestedScrollEnabled>
              {availableStates.map(st => (
                <TouchableOpacity
                  key={st}
                  style={styles.menuItemRow}
                  onPress={() => {
                    setServiceState(st);
                    setSelectedAreas([]);
                    setIsStateOpen(false);
                  }}
                >
                  <Text style={[styles.menuItemText, serviceState === st && { fontWeight: '900', color: '#1E1E1E' }]}>
                    {serviceState === st ? '📌 ' : ''}{st}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 8 }}>
            <Text style={[styles.label, { marginTop: 0, marginBottom: 0 }]}>
              Areas Covered in {serviceState} ({selectedAreas.length}) <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity onPress={selectAllDistrictsInState}>
              <Text style={styles.selectAllTxt}>
                {selectedAreas.length === currentStateDistricts.length ? 'Clear All' : 'Select All'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chipsContainer}>
            {currentStateDistricts.map((area) => {
              const active = selectedAreas.includes(area);
              return (
                <TouchableOpacity
                  key={area}
                  style={[styles.areaChip, active && styles.areaChipActive]}
                  onPress={() => toggleDistrict(area)}
                >
                  <Text style={[styles.areaChipTxt, active && styles.areaChipTxtActive]}>
                    {active ? '✓ ' : '+ '}{area}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Additional Towns / Neighbourhoods (Optional, separate with commas)</Text>
          <TextInput
            style={styles.input}
            placeholder={country === 'Malaysia' ? 'e.g. Taman Molek, Setia Tropika, Bandar Dato Onn' : 'e.g. Tampines Hub, Jurong Point'}
            placeholderTextColor="#94A3B8"
            value={customArea}
            onChangeText={setCustomArea}
          />
        </View>

        {/* 板块 3：独立可核验执照与专业证书 */}
        <View style={[styles.formBox, { marginTop: 16, borderColor: licenseVerified ? '#10B981' : '#E2E8F0' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={[styles.sectionHeader, { marginBottom: 0 }]}>3. Verifiable Licenses & Certifications</Text>
            <View style={[styles.verifyBadge, licenseVerified ? styles.verifyBadgeDone : styles.verifyBadgePending]}>
              <Text style={[styles.verifyBadgeTxt, { color: licenseVerified ? '#065F46' : '#854D0E' }]}>
                {licenseVerified ? '✅ VERIFIED BY 5MINUTE' : '⏳ PENDING VERIFICATION'}
              </Text>
            </View>
          </View>
          <Text style={styles.subHelper}>
            {country === 'Malaysia'
              ? 'Submit your SSM Registration, CIDB Green Card, Suruhanjaya Tenaga, or trade certificates for official platform verification.'
              : 'Submit your ACRA BizFile UEN, BCA / EMA license, or professional certificates for official platform verification.'}
          </Text>

          <Text style={styles.label}>License / Registration Details & Numbers</Text>
          <TextInput
            style={styles.input}
            placeholder={country === 'Malaysia' ? 'e.g. SSM: 202403123456 / CIDB Green Card / Suruhanjaya Tenaga' : 'e.g. ACRA UEN: 202412345A / EMA Licensed Electrician'}
            placeholderTextColor="#94A3B8"
            value={certifications}
            onChangeText={(txt) => {
              setCertifications(txt);
              if (licenseVerified) setLicenseVerified(false);
            }}
          />

          <Text style={styles.label}>Supporting Certificate / License Photo or Document Link</Text>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 }}>
            <TouchableOpacity style={styles.uploadDocBtn} onPress={pickLicenseDoc} disabled={uploadingLicense}>
              {uploadingLicense ? (
                <ActivityIndicator size="small" color="#1E1E1E" />
              ) : (
                <Text style={styles.uploadDocBtnTxt}>📎 Upload Certificate Photo</Text>
              )}
            </TouchableOpacity>
            {licenseDocUrl ? <Text style={{ fontSize: 12, fontWeight: '800', color: '#15803D' }}>✓ Document Attached</Text> : null}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Or paste Google Drive / PDF certificate URL..."
            placeholderTextColor="#94A3B8"
            value={licenseDocUrl}
            onChangeText={(txt) => {
              setLicenseDocUrl(txt);
              if (licenseVerified) setLicenseVerified(false);
            }}
            autoCapitalize="none"
          />
        </View>

        {/* 板块 4：专业技能、经验与作品集 */}
        <View style={[styles.formBox, { marginTop: 16 }]}>
          <Text style={styles.sectionHeader}>4. Expertise, Experience & Portfolio</Text>

          <Text style={styles.label}>Headline / Trade Title</Text>
          <TextInput style={styles.input} placeholder="e.g. Licensed Aircond Technician / Web Designer" placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} />

          <Text style={styles.label}>About (Experience & Service Guarantees) <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { height: 90 }]} placeholder="Introduce your years of experience, warranty, and service standards..." placeholderTextColor="#94A3B8" value={about} onChangeText={setAbout} multiline textAlignVertical="top" />

          <Text style={styles.label}>Skills and Expertise (Separate with commas) <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={styles.input} placeholder="e.g. Aircond Servicing, Chemical Cleaning, Wiring, Plumbing" placeholderTextColor="#94A3B8" value={skills} onChangeText={setSkills} />

          <Text style={styles.label}>Work Experience / Years in Business</Text>
          <TextInput style={styles.input} placeholder="e.g. 8 Years in HVAC & Residential Aircond Servicing" placeholderTextColor="#94A3B8" value={workExp} onChangeText={setWorkExp} />

          <Text style={styles.label}>Education / Technical Training</Text>
          <TextInput style={styles.input} placeholder="e.g. Diploma in Electrical Engineering / Technical Vocational" placeholderTextColor="#94A3B8" value={education} onChangeText={setEducation} />

          <Text style={styles.label}>Portfolio / Facebook / Instagram / Website Link</Text>
          <TextInput style={styles.input} placeholder="https://..." placeholderTextColor="#94A3B8" value={portfolio} onChangeText={setPortfolio} autoCapitalize="none" />

          <Text style={styles.label}>Intro Video / Work Demo Link (YouTube / TikTok / Drive)</Text>
          <TextInput style={styles.input} placeholder="https://..." placeholderTextColor="#94A3B8" value={introVideo} onChangeText={setIntroVideo} autoCapitalize="none" />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#1E1E1E" /> : <Text style={styles.submitBtnTxt}>Save Provider Profile ⚡️</Text>}
        </TouchableOpacity>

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
  sectionHeader: { fontSize: 12, fontWeight: '900', color: '#1E1E1E', backgroundColor: '#FDCB02', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, textTransform: 'uppercase', marginBottom: 10, marginTop: 4 },
  subHelper: { fontSize: 11, color: '#64748B', lineHeight: 16, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, fontSize: 14, color: '#334155', backgroundColor: '#F8FAFC' },
  dropdownTrigger: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, backgroundColor: '#F8FAFC' },
  dropdownTriggerTxt: { fontSize: 14, color: '#334155', flex: 1, fontWeight: '600' },
  arrowIcon: { fontSize: 12, color: '#94A3B8' },
  dropdownMenuBox: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, marginTop: 4, padding: 4, maxHeight: 210 },
  menuGroupTitle: { fontSize: 10, fontWeight: '900', color: '#94A3B8', padding: 6, backgroundColor: '#F8FAFC', textTransform: 'uppercase' },
  menuItemRow: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuItemText: { fontSize: 13, color: '#64748B' },
  menuItemTextActive: { color: '#1E1E1E', fontWeight: 'bold' },
  selectAllTxt: { fontSize: 12, fontWeight: '800', color: '#D97706', textDecorationLine: 'underline' },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  areaChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  areaChipActive: { backgroundColor: '#FEF9C3', borderColor: '#FDCB02' },
  areaChipTxt: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  areaChipTxtActive: { color: '#1E1E1E', fontWeight: '800' },
  verifyBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  verifyBadgeDone: { backgroundColor: '#DCFCE7' },
  verifyBadgePending: { backgroundColor: '#FEF9C3' },
  verifyBadgeTxt: { fontSize: 10, fontWeight: '900' },
  uploadDocBtn: { backgroundColor: '#F1F5F9', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' },
  uploadDocBtnTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  submitBtn: { backgroundColor: '#FDCB02', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  submitBtnTxt: { fontSize: 16, fontWeight: '900', color: '#1E1E1E' }
});