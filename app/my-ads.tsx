// app/my-ads.tsx (My Ads Manager: 1440px WebP HD Compression + CDN Upload + Creative Review Flow)
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const TARGET_STATES = [
  'All Malaysia',
  'Johor',
  'Kuala Lumpur',
  'Selangor',
  'Penang',
  'Melaka',
  'Negeri Sembilan',
  'Perak',
  'Sabah',
  'Sarawak',
  'All Singapore',
];

const SLOT_TITLES: Record<string, string> = {
  hero_banner: '1. Regional Home Hero Banner',
  category_top: '2. Category & District Sponsored Pool',
  featured_strip: '3. Local Featured Providers Carousel',
  urgent_lead: '4. Urgent Job Lead Direct Push',
};

// Compress banner on Web Canvas to 1440px WebP (quality 0.82) for sharp text at ~80-120KB
const compressBannerForFastLoad = async (rawUri: string): Promise<string> => {
  if (Platform.OS !== 'web') return rawUri;
  return new Promise((resolve) => {
    try {
      const img = new (window as any).Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxWidth = 1440;
        let targetW = img.width || 1440;
        let targetH = img.height || 540;
        if (targetW > maxWidth) {
          targetH = Math.round((targetH * maxWidth) / targetW);
          targetW = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(rawUri);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const webpData = canvas.toDataURL('image/webp', 0.82);
        if (webpData.startsWith('data:image/webp')) {
          resolve(webpData);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      img.onerror = () => resolve(rawUri);
      img.src = rawUri;
    } catch {
      resolve(rawUri);
    }
  });
};

// Upload compressed banner to Supabase Storage CDN bucket (falls back to lightweight compressed data URL)
const uploadBannerToCdnOrFallback = async (dataUrl: string, adId: string): Promise<string> => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  try {
    const isWebp = dataUrl.startsWith('data:image/webp');
    const ext = isWebp ? 'webp' : 'jpg';
    const mime = isWebp ? 'image/webp' : 'image/jpeg';
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const filePath = `banners/${adId}_${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('ad-banners')
      .upload(filePath, blob, { contentType: mime, upsert: true });
    if (!error) {
      const { data: pub } = supabase.storage.from('ad-banners').getPublicUrl(filePath);
      if (pub?.publicUrl) return pub.publicUrl;
    }
  } catch {}
  return dataUrl;
};

export default function MyAdsManagerScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ads, setAds] = useState<any[]>([]);
  const [myServices, setMyServices] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [editingAd, setEditingAd] = useState<any | null>(null);
  const [bannerUri, setBannerUri] = useState<string>('');
  const [headline, setHeadline] = useState<string>('');
  const [targetState, setTargetState] = useState<string>('All Malaysia');
  const [targetServiceId, setTargetServiceId] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) {
        router.replace('/(tabs)/two');
        return;
      }

      const [adsRes, svcRes] = await Promise.all([
        supabase
          .from('active_ads')
          .select('*')
          .eq('seller_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('services')
          .select('id, title, price_lite, status')
          .eq('seller_id', session.user.id)
          .order('created_at', { ascending: false }),
      ]);

      setAds(adsRes.data || []);
      setMyServices((svcRes.data || []).filter((s: any) => (s.status || 'active').toLowerCase() === 'active'));
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Failed to load ads: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditor = (ad: any) => {
    setEditingAd(ad);
    setBannerUri(ad.pending_banner_url || (ad.has_custom_banner ? ad.banner_image_url : '') || '');
    setHeadline(ad.pending_headline || ad.headline || '');
    setTargetState(ad.pending_target_state || ad.target_state || 'All Malaysia');
    setTargetServiceId(ad.pending_target_service_id || ad.target_service_id || '');
  };

  const handlePickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [8, 3],
      quality: 0.85,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const raw = result.assets[0].base64
        ? `data:image/jpeg;base64,${result.assets[0].base64}`
        : result.assets[0].uri;
      const optimized = await compressBannerForFastLoad(raw);
      setBannerUri(optimized);
    }
  };

  const handleSubmitCreative = async () => {
    if (!editingAd) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cleanHeadline = headline.trim();
      let finalBannerUrl: string | null = null;
      if (editingAd.ad_slot === 'hero_banner' && bannerUri) {
        finalBannerUrl = await uploadBannerToCdnOrFallback(bannerUri, editingAd.id);
      }

      const { error } = await supabase
        .from('active_ads')
        .update({
          pending_banner_url: finalBannerUrl,
          pending_headline: cleanHeadline || editingAd.headline,
          pending_target_state: targetState,
          pending_target_service_id: targetServiceId || null,
          creative_status: 'pending_review',
          creative_reject_reason: null,
        })
        .eq('id', editingAd.id);

      if (error) throw error;

      setEditingAd(null);
      setFeedback({
        type: 'success',
        text: 'Ad creative submitted! Your existing ad remains active while Admin reviews your updated banner/details.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Submission failed: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: any) => {
    try {
      const nextState = !ad.is_active;
      const { error } = await supabase.from('active_ads').update({ is_active: nextState }).eq('id', ad.id);
      if (error) throw error;
      setFeedback({
        type: 'success',
        text: nextState ? 'Ad campaign resumed.' : 'Ad campaign paused.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) router.back();
    else router.replace('/(tabs)/two');
  };

  const getDaysRemaining = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSafeBack}>
          <Text style={styles.backTxt}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Ads Manager</Text>
        <TouchableOpacity onPress={() => router.push('/upgrade-pro')}>
          <Text style={styles.newAdLink}>+ Book Ad</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.responsiveWrapper}>
          {feedback && (
            <View style={[styles.banner, feedback.type === 'success' ? styles.bannerOk : styles.bannerErr]}>
              <Text style={[styles.bannerTxt, { color: feedback.type === 'success' ? '#065F46' : '#BE123C' }]}>
                {feedback.text}
              </Text>
            </View>
          )}

          <View style={styles.specCard}>
            <Text style={styles.specTitle}>Creative & Banner Guidelines</Text>
            <Text style={styles.specLine}>• Hero Banner: 1440 × 540 px (8:3 panoramic widescreen). Auto-optimized to HD WebP (~100 KB) for instant loading.</Text>
            <Text style={styles.specLine}>• Category Top Pool: Uses your selected service cover photo (16:9) automatically.</Text>
            <Text style={styles.specLine}>• Featured Carousel & Urgent Push: Syncs your Provider Profile avatar & WhatsApp.</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 40 }} />
          ) : ads.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 38, marginBottom: 10 }}>📢</Text>
              <Text style={styles.emptyTitle}>No Active Ad Campaigns Yet</Text>
              <Text style={styles.emptyDesc}>
                Boost your visibility on the Home screen, Category search results, and Urgent Job Leads.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/upgrade-pro')}>
                <Text style={styles.primaryBtnTxt}>Explore Ad Placements →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            ads.map((ad) => {
              const daysLeft = getDaysRemaining(ad.expires_at);
              const isExpired = daysLeft === 0;
              const linkedSvc = myServices.find((s) => s.id === ad.target_service_id);
              const cStatus = ad.creative_status || 'approved';

              return (
                <View key={ad.id} style={styles.adCard}>
                  <View style={styles.adTopRow}>
                    <Text style={styles.adSlotTitle}>{SLOT_TITLES[ad.ad_slot] || ad.ad_slot}</Text>
                    <View
                      style={[
                        styles.statusPill,
                        isExpired ? styles.pillGray : ad.is_active ? styles.pillGreen : styles.pillRed,
                      ]}
                    >
                      <Text style={styles.statusPillTxt}>
                        {isExpired ? 'EXPIRED' : ad.is_active ? `LIVE · ${daysLeft}D LEFT` : 'PAUSED'}
                      </Text>
                    </View>
                  </View>

                  {cStatus === 'pending_review' && (
                    <View style={styles.reviewNotice}>
                      <Text style={styles.reviewNoticeTxt}>
                        ⏳ Updated banner/headline is pending Admin approval.
                      </Text>
                    </View>
                  )}

                  {cStatus === 'rejected' && (
                    <View style={styles.rejectNotice}>
                      <Text style={styles.rejectNoticeTxt}>
                        ⚠️ Creative update was declined{ad.creative_reject_reason ? `: ${ad.creative_reject_reason}` : '. Please revise and resubmit.'}
                      </Text>
                    </View>
                  )}

                  {ad.ad_slot === 'hero_banner' && ad.has_custom_banner && ad.banner_image_url ? (
                    <Image source={{ uri: ad.banner_image_url }} style={styles.bannerPreviewThumb} />
                  ) : null}

                  <Text style={styles.metaLine}>
                    <Text style={styles.metaBold}>Headline:</Text> {ad.headline || 'Default Provider Headline'}
                  </Text>
                  <Text style={styles.metaLine}>
                    <Text style={styles.metaBold}>Target Region:</Text> {ad.target_state || 'All Malaysia'}
                  </Text>
                  <Text style={styles.metaLine}>
                    <Text style={styles.metaBold}>Destination:</Text>{' '}
                    {linkedSvc ? `Service: ${linkedSvc.title}` : 'Provider Public Profile'}
                  </Text>

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.editCreativeBtn}
                      onPress={() => openEditor(ad)}
                      disabled={isExpired}
                    >
                      <Text style={styles.editCreativeTxt}>
                        {ad.ad_slot === 'hero_banner' ? 'Upload Banner & Edit' : 'Customize Ad'}
                      </Text>
                    </TouchableOpacity>

                    {!isExpired && (
                      <TouchableOpacity
                        style={styles.toggleBtn}
                        onPress={() => handleToggleActive(ad)}
                      >
                        <Text style={styles.toggleBtnTxt}>{ad.is_active ? 'Pause' : 'Resume'}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
        <View style={{ height: 140 }} />
      </ScrollView>

      <Modal visible={!!editingAd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Customize Ad Creative</Text>
              <TouchableOpacity onPress={() => setEditingAd(null)}>
                <Text style={styles.closeTxt}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {editingAd?.ad_slot === 'hero_banner' && (
                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>Panoramic Hero Banner (Recommended: 1440 × 540 px · 8:3)</Text>
                  <Text style={styles.hint}>
                    Keep main text and pricing inside the center 75% safe zone for mobile & desktop screens.
                  </Text>

                  {bannerUri ? (
                    <View style={styles.uploadedWrap}>
                      <Image source={{ uri: bannerUri }} style={styles.uploadedBanner} />
                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                        <TouchableOpacity style={styles.secondarySmallBtn} onPress={handlePickBanner}>
                          <Text style={styles.secondarySmallTxt}>Replace Banner</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.removeSmallBtn} onPress={() => setBannerUri('')}>
                          <Text style={styles.removeSmallTxt}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.uploadBox} onPress={handlePickBanner}>
                      <Text style={{ fontSize: 26, marginBottom: 6 }}>🖼️</Text>
                      <Text style={styles.uploadBoxTitle}>Tap to Upload Panoramic Hero Banner</Text>
                      <Text style={styles.uploadBoxSub}>JPG / PNG / WebP · 1440 × 540 px (8:3)</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {editingAd?.ad_slot !== 'category_top' && (
                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>Promotional Headline / Tagline (Max 60 chars)</Text>
                  <TextInput
                    style={styles.input}
                    maxLength={60}
                    value={headline}
                    onChangeText={setHeadline}
                    placeholder="e.g. Same-Day Aircond Chemical Wash · From MYR 120"
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              )}

              <View style={styles.fieldBlock}>
                <Text style={styles.label}>Target State / Region</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {TARGET_STATES.map((st) => {
                    const active = targetState === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setTargetState(st)}
                      >
                        <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>{st}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {(editingAd?.ad_slot === 'hero_banner' || editingAd?.ad_slot === 'category_top') && (
                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>Linked Service (Optional)</Text>
                  <Text style={styles.hint}>
                    Select a specific service to highlight, or leave unselected to link to your Provider Profile.
                  </Text>
                  <TouchableOpacity
                    style={[styles.svcOption, !targetServiceId && styles.svcOptionActive]}
                    onPress={() => setTargetServiceId('')}
                  >
                    <Text style={styles.svcOptionTxt}>Provider Public Profile (Default)</Text>
                  </TouchableOpacity>
                  {myServices.map((svc) => (
                    <TouchableOpacity
                      key={svc.id}
                      style={[styles.svcOption, targetServiceId === svc.id && styles.svcOptionActive]}
                      onPress={() => setTargetServiceId(svc.id)}
                    >
                      <Text style={styles.svcOptionTxt} numberOfLines={1}>
                        {svc.title} · MYR {svc.price_lite}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmitCreative}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#1E1E1E" />
                ) : (
                  <Text style={styles.submitBtnTxt}>Submit Creative for Admin Approval</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  backTxt: { fontSize: 15, fontWeight: '800', color: '#64748B' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  newAdLink: { fontSize: 13, fontWeight: '900', color: '#1E1E1E', backgroundColor: '#FDCB02', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  scroll: { padding: 18 },
  responsiveWrapper: { width: '100%', maxWidth: 720, alignSelf: 'center' },

  banner: { padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 14 },
  bannerOk: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  bannerErr: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
  bannerTxt: { fontSize: 13, fontWeight: '700', lineHeight: 19 },

  specCard: {
    backgroundColor: '#FEFCE8',
    borderWidth: 1,
    borderColor: '#FDCB02',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  specTitle: { fontSize: 13, fontWeight: '900', color: '#1E1E1E', marginBottom: 6 },
  specLine: { fontSize: 12, color: '#475569', lineHeight: 18, marginBottom: 2 },

  emptyBox: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B', marginBottom: 6 },
  emptyDesc: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  primaryBtn: { backgroundColor: '#FDCB02', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  primaryBtnTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' },

  adCard: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  adTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  adSlotTitle: { flex: 1, fontSize: 15, fontWeight: '900', color: '#1E293B' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  pillGreen: { backgroundColor: '#DCFCE7' },
  pillRed: { backgroundColor: '#FFE4E6' },
  pillGray: { backgroundColor: '#F1F5F9' },
  statusPillTxt: { fontSize: 10, fontWeight: '900', color: '#1E1E1E' },

  reviewNotice: { backgroundColor: '#FEF9C3', padding: 10, borderRadius: 8, marginBottom: 10 },
  reviewNoticeTxt: { fontSize: 12, fontWeight: '800', color: '#854D0E' },
  rejectNotice: { backgroundColor: '#FFF1F2', padding: 10, borderRadius: 8, marginBottom: 10 },
  rejectNoticeTxt: { fontSize: 12, fontWeight: '800', color: '#BE123C' },

  bannerPreviewThumb: { width: '100%', aspectRatio: 8 / 3, borderRadius: 10, marginBottom: 10, backgroundColor: '#F1F5F9' },
  metaLine: { fontSize: 12, color: '#475569', marginBottom: 4 },
  metaBold: { fontWeight: '800', color: '#1E293B' },

  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  editCreativeBtn: { flex: 2, backgroundColor: '#FDCB02', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  editCreativeTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' },
  toggleBtn: { flex: 1, backgroundColor: '#F1F5F9', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  toggleBtnTxt: { fontSize: 13, fontWeight: '800', color: '#334155' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '88%', width: '100%', maxWidth: 720, alignSelf: 'center' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderColor: '#E2E8F0' },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B' },
  closeTxt: { fontSize: 20, color: '#64748B' },

  fieldBlock: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '800', color: '#1E293B', marginBottom: 6 },
  hint: { fontSize: 11, color: '#64748B', marginBottom: 8, lineHeight: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1E293B',
    backgroundColor: '#FFF',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  uploadBox: {
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#FFFDF5',
    padding: 24,
    alignItems: 'center',
  },
  uploadBoxTitle: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  uploadBoxSub: { fontSize: 11, color: '#64748B', marginTop: 4 },
  uploadedWrap: { alignItems: 'flex-start' },
  uploadedBanner: { width: '100%', aspectRatio: 8 / 3, borderRadius: 10, backgroundColor: '#F1F5F9' },
  secondarySmallBtn: { backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  secondarySmallTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  removeSmallBtn: { backgroundColor: '#FFF1F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  removeSmallTxt: { fontSize: 12, fontWeight: '800', color: '#E11D48' },

  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFF' },
  chipActive: { backgroundColor: '#FDCB02', borderColor: '#1E1E1E' },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTxtActive: { color: '#1E1E1E', fontWeight: '900' },

  svcOption: { padding: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginBottom: 8, backgroundColor: '#FFF' },
  svcOptionActive: { borderColor: '#FDCB02', borderWidth: 2, backgroundColor: '#FEFCE8' },
  svcOptionTxt: { fontSize: 13, fontWeight: '700', color: '#1E293B' },

  submitBtn: { backgroundColor: '#FDCB02', paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 6, marginBottom: 20 },
  submitBtnTxt: { fontSize: 14, fontWeight: '900', color: '#1E1E1E' },
});