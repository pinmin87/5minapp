// app/become-seller.tsx (强制转码极速上传版)
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

const POPULAR_LANGS = ['English', 'Mandarin', 'Malay'];
const OTHER_LANGS = ['Arabic', 'Bengali', 'Danish', 'Dutch', 'French', 'German', 'Hindi', 'Indonesian', 'Italian', 'Japanese', 'Korean', 'Portuguese', 'Russian', 'Spanish', 'Tamil', 'Thai', 'Turkish', 'Vietnamese'];
const ALL_COUNTRIES = ['Malaysia', 'Singapore', 'Indonesia', 'Thailand', 'Brunei', 'Philippines', 'Vietnam', 'China', 'Hong Kong', 'Taiwan', 'Australia', 'United States', 'United Kingdom', 'Canada', 'New Zealand', 'India', 'Japan', 'South Korea', 'France', 'Germany', 'Italy', 'Spain', 'UAE', 'Saudi Arabia'];

export default function BecomeSellerScreen() {
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);

  // 头像存储状态
  const [avatarUrl, setAvatarUrl] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [selectedLangs, setSelectedLangs] = useState<string[]>([]);
  const [customLang, setCustomLang] = useState('');
  const [country, setCountry] = useState('');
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

  useEffect(() => {
    async function fetchProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
        if (data) {
          setAvatarUrl(data.avatar_url || ''); // 拉取已有头像
          setDisplayName(data.display_name || '');
          setCountry(data.country || '');
          setTitle(data.title || '');
          setAbout(data.about || '');
          setSkills(data.skills_and_expertise || '');
          setWorkExp(data.work_experience || '');
          setEducation(data.education || '');
          setCertifications(data.certifications || '');
          setIntroVideo(data.intro_video || '');
          setPortfolio(data.portfolio_website || '');
          
          if (data.speak_language) {
            const splitLangs = data.speak_language.split(', ').map((s: string) => s.trim());
            const nativeMatch = splitLangs.filter((l: string) => POPULAR_LANGS.includes(l) || OTHER_LANGS.includes(l));
            const customMatch = splitLangs.filter((l: string) => !POPULAR_LANGS.includes(l) && !OTHER_LANGS.includes(l));
            setSelectedLangs(nativeMatch);
            if (customMatch.length > 0) setCustomLang(customMatch.join(', '));
          }
        }
      }
      setInitLoading(false);
    }
    fetchProfile();
  }, []);

  // 🎯 修复了网页端 Blob 后缀丢失的终极上传引擎
  const pickAvatar = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // 强制正方形裁剪，让头像更完美
      quality: 0.3,   // 压缩图片体积，确保秒传
    });

    if (!result.canceled) {
      setLoading(true);
      try {
        const img = result.assets[0];
        
        // 🎯 杀手锏：不依赖系统的后缀识别，强制转化为干净的 jpg 格式！
        const fileName = `avatar_${Date.now()}.jpg`;

        // 全平台兼容：将图片转化为二进制 Blob 流
        const response = await fetch(img.uri);
        const blob = await response.blob();

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { 
            contentType: 'image/jpeg', // 强制指定为标准图片格式
            upsert: true 
          });

        if (uploadError) throw uploadError;

        // 上传成功后立刻获取公开链接展示
        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        setAvatarUrl(data.publicUrl);
        
        Alert.alert('Success', 'Photo uploaded! Remember to press Save below. 👇');
      } catch (err: any) {
        Alert.alert('Upload Error', err.message || 'Failed to upload photo.');
        console.error("Upload detail:", err);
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
    if (!displayName.trim()) return Alert.alert('Required Field', 'Display Name is mandatory.');

    let finalLangs = [...selectedLangs];
    if (customLang.trim()) finalLangs.push(customLang.trim());
    if (finalLangs.length === 0) return Alert.alert('Required Field', 'Please select or type at least one spoken language.');

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Authentication error.");

      const { error } = await supabase.from('profiles').update({
        avatar_url: avatarUrl, // 🎯 将刚才生成的头像 URL 存档进大数据库
        display_name: displayName.trim(), 
        speak_language: finalLangs.join(', '),
        title: title.trim(), 
        country: country, 
        about: about.trim(),
        skills_and_expertise: skills.trim(), 
        work_experience: workExp.trim(),
        education: education.trim(), 
        certifications: certifications.trim(),
        intro_video: introVideo.trim(), 
        portfolio_website: portfolio.trim(),
        is_seller: true, 
      }).eq('id', session.user.id);

      if (error) throw error;
      Alert.alert('Success', 'Profile saved successfully.');
      router.replace('/(tabs)/two'); 
    } catch (err: any) { Alert.alert('Error', err.message); } finally { setLoading(false); }
  };

  if (initLoading) return <View style={styles.center}><ActivityIndicator size="large" color="#FFD100" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><Text style={styles.backTxt}>← Cancel</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Seller Profile</Text>
        <View style={{width: 60}}/>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        
        {/* 🎯 头像上传展示组件 */}
        <View style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarBox} onPress={pickAvatar} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#111" />
            ) : avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarPlaceholderBox}>
                <Text style={styles.avatarEmoji}>📷</Text>
                <Text style={styles.avatarPlaceholderTxt}>Upload</Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Professional photo helps build trust.</Text>
        </View>

        <View style={styles.formBox}>
          <Text style={styles.sectionHeader}>Mandatory Credentials</Text>
          
          <Text style={styles.label}>Display Name <Text style={{color:'#EF4444'}}>*</Text></Text>
          <TextInput style={styles.input} placeholder="e.g. Alex Studio" placeholderTextColor="#94A3B8" value={displayName} onChangeText={setDisplayName} />

          <Text style={styles.label}>Spoken Languages <Text style={{color:'#EF4444'}}>*</Text></Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsLangOpen(!isLangOpen)}>
            <Text style={styles.dropdownTriggerTxt} numberOfLines={1}>
              {selectedLangs.length > 0 ? selectedLangs.join(', ') : 'Select Languages...'}
            </Text>
            <Text style={styles.arrowIcon}>{isLangOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          
          {isLangOpen && (
            <View style={styles.dropdownMenuBox}>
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
            </View>
          )}
          <TextInput style={[styles.input, {marginTop: 8}]} placeholder="Not found? Type other languages here" placeholderTextColor="#94A3B8" value={customLang} onChangeText={setCustomLang} />

          <View style={styles.divider} />
          <Text style={styles.sectionHeader}>Professional Information</Text>

          <Text style={styles.label}>Country</Text>
          <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsCountryOpen(!isCountryOpen)}>
            <Text style={styles.dropdownTriggerTxt}>{country || 'Select Country...'}</Text>
            <Text style={styles.arrowIcon}>{isCountryOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          
          {isCountryOpen && (
            <View style={styles.dropdownMenuBox}>
              {ALL_COUNTRIES.map(c => (
                <TouchableOpacity key={c} style={styles.menuItemRow} onPress={() => { setCountry(c); setIsCountryOpen(false); }}>
                  <Text style={[styles.menuItemText, country === c && {fontWeight: '900', color: '#111'}]}>
                    {country === c ? '📍 ' : ''}{c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Professional Title</Text>
          <TextInput style={styles.input} placeholder="e.g. Senior UI/UX Designer" placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} />

          <Text style={styles.label}>About (Bio)</Text>
          <TextInput style={[styles.input, {height: 80}]} placeholder="Introduce yourself to potential buyers..." placeholderTextColor="#94A3B8" value={about} onChangeText={setAbout} multiline textAlignVertical="top" />

          <Text style={styles.label}>Skills and Expertise</Text>
          <TextInput style={styles.input} placeholder="e.g. Logo Design, Vector, Branding" placeholderTextColor="#94A3B8" value={skills} onChangeText={setSkills} />

          <Text style={styles.label}>Work Experience (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g. 3 years lead artist at agency" placeholderTextColor="#94A3B8" value={workExp} onChangeText={setWorkExp} />

          <Text style={styles.label}>Education (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g. Bachelor of Fine Arts" placeholderTextColor="#94A3B8" value={education} onChangeText={setEducation} />

          <Text style={styles.label}>Certifications (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g. Adobe Certified Expert" placeholderTextColor="#94A3B8" value={certifications} onChangeText={setCertifications} />

          <Text style={styles.label}>Intro Video URL (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g. YouTube or Vimeo link" placeholderTextColor="#94A3B8" value={introVideo} onChangeText={setIntroVideo} />

          <Text style={styles.label}>Portfolio or Website (Private)</Text>
          <TextInput style={styles.input} placeholder="https://yourwork.com" placeholderTextColor="#94A3B8" value={portfolio} onChangeText={setPortfolio} />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#111" /> : <Text style={styles.submitBtnTxt}>Save</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' }, center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 4 }, backTxt: { fontSize: 15, fontWeight: '700', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' }, scroll: { padding: 20, paddingBottom: 60 },
  
  avatarSection: { alignItems: 'center', marginBottom: 25, marginTop: 10 },
  avatarBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F1F5F9', borderWidth: 2, borderColor: '#E2E8F0', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarPlaceholderBox: { alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 28, marginBottom: 4 },
  avatarPlaceholderTxt: { fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  avatarHint: { fontSize: 12, color: '#94A3B8', marginTop: 10, fontWeight: '500' },

  formBox: { backgroundColor: '#fff', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  sectionHeader: { fontSize: 12, fontWeight: '900', color: '#10B981', textTransform: 'uppercase', marginBottom: 10, marginTop: 10 },
  label: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 6, marginTop: 12 }, 
  
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, fontSize: 14, color: '#334155', backgroundColor: '#F8FAFC' },
  dropdownTrigger: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 12, backgroundColor: '#F8FAFC' },
  dropdownTriggerTxt: { fontSize: 14, color: '#334155', flex: 1 },
  arrowIcon: { fontSize: 12, color: '#94A3B8' },
  dropdownMenuBox: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, marginTop: 4, padding: 4, maxHeight: 200, overflow: 'scroll' },
  menuGroupTitle: { fontSize: 10, fontWeight: '900', color: '#94A3B8', padding: 6, backgroundColor: '#F8FAFC', textTransform: 'uppercase' },
  menuItemRow: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuItemText: { fontSize: 13, color: '#64748B' }, menuItemTextActive: { color: '#111', fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 20 },
  submitBtn: { backgroundColor: '#FFD100', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  submitBtnTxt: { fontSize: 16, fontWeight: '900', color: '#111' }
});