// app/public-profile.tsx (Simple English Storefront + Sub Category Badge + Multi-Link Websites & Videos + Work Gallery)
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return []; }
};

const parseLinksList = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((s) => String(s || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr.map((s) => String(s || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
};

const formatLinkLabel = (url: string, isVideo = false): string => {
  const lower = url.toLowerCase();
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook Page →';
  if (lower.includes('instagram.com')) return 'Instagram Page →';
  if (lower.includes('tiktok.com')) return isVideo ? 'Watch TikTok Video →' : 'TikTok Page →';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return isVideo ? 'Watch YouTube Video →' : 'YouTube Channel →';
  if (lower.includes('drive.google.com')) return isVideo ? 'Watch Google Drive Video →' : 'Google Drive Folder →';
  if (isVideo) return `Watch Work Video: ${url.replace(/^https?:\/\//i, '').slice(0, 28)} →`;
  return `${url.replace(/^https?:\/\//i, '').slice(0, 36)} →`;
};

const openSafeUrl = (rawUrl: string) => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return;
  const full = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  Linking.openURL(full);
};

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();

  const isDesktop = width >= 768;
  const containerMaxWidth = 860;
  const effectiveWidth = Math.min(width, containerMaxWidth);
  const cardWidth = Math.floor((effectiveWidth - 45) / 2);

  const [profile, setProfile] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3200);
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

        const activeServices = (servicesData || []).filter((item) => {
          if (!item.status) return true;
          return item.status.toLowerCase() === 'active';
        });
        setServices(activeServices);
      } catch (err: any) {
        console.error('Public profile load error:', err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchProfileAndServices();
  }, [id]);

  const sellerName = profile?.display_name || profile?.full_name || 'Service Provider';
  const cleanWa = (profile?.whatsapp_number || '').replace(/[^0-9]/g, '');
  const hasWhatsAppDirect = !!profile?.is_subscribed && cleanWa.length >= 8;

  const handleOpenWhatsApp = () => {
    if (!hasWhatsAppDirect) return;
    const text = encodeURIComponent(
      `Hi ${sellerName}, I saw your page on 5minute and would like to ask for a quote.`
    );
    Linking.openURL(`https://wa.me/${cleanWa}?text=${text}`);
  };

  const handleShareProfile = async () => {
    const shareUrl =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.href
        : `https://5minapp.vercel.app/public-profile?id=${id}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Link copied!');
      } else {
        await Share.share({ message: `Check out ${sellerName} on 5minute: ${shareUrl}` });
      }
    } catch {
      showToast(`Link: ${shareUrl}`);
    }
  };

  const handleContactMe = async () => {
    if (contacting) return;
    setContacting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showToast('Please sign in first to send a message.');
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
          .insert([
            {
              job_title: `Quote Inquiry for ${sellerName}`,
              buyer_id: buyerId,
              seller_id: id,
              last_message: 'Hi, I would like to ask about your services and price.',
            },
          ])
          .select()
          .single();
        if (error) throw error;
        router.push({ pathname: '/chat/[id]', params: { id: newConvo.id } });
      }
    } catch (err: any) {
      showToast(`Failed to connect: ${err.message}`);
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
  if (!profile) {
    return (
      <View style={styles.loader}>
        <Text style={{ color: '#64748B', fontWeight: '700' }}>Page not found.</Text>
      </View>
    );
  }

  const joinDate = profile.created_at ? new Date(profile.created_at).getFullYear() : '2026';
  const displayLangs = profile.speak_language
    ? profile.speak_language.split(',').map((s: string) => s.trim()).filter(Boolean)
    : [];
  const displaySkills = profile.skills_and_expertise
    ? profile.skills_and_expertise.split(',').map((s: string) => s.trim()).filter(Boolean)
    : [];
  const coverageDistricts = parseJsonArray(profile.service_areas);
  const workGallery = parseJsonArray(profile.portfolio_images);
  const socialLinks = parseLinksList(profile.portfolio_website);
  const videoWorkLinks = parseLinksList(profile.intro_video);

  const categoryDisplay = [profile.primary_category, profile.sub_category].filter(Boolean).join(' › ');

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.profileCard}>
        <View style={styles.avatarWrapper}>
          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitial}>{sellerName.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.onlineDot} />
        </View>

        <Text style={styles.name}>{sellerName}</Text>
        <Text style={styles.tagline}>
          {profile.title || (profile.is_seller ? 'Local Service Provider' : '5minute Member')}
        </Text>

        <View style={styles.badgesWrap}>
          {profile.is_subscribed && (
            <View style={styles.proPill}>
              <Text style={styles.proPillTxt}>👑 PRO PROVIDER</Text>
            </View>
          )}
          {profile.license_verified && (
            <View style={styles.verifiedPill}>
              <Text style={styles.verifiedPillTxt}>🏅 LICENSE VERIFIED</Text>
            </View>
          )}
        </View>

        {(categoryDisplay || profile.quote_rate_hint) && (
          <View style={styles.categoryQuoteStrip}>
            {categoryDisplay ? (
              <Text style={styles.catStripTxt}>{categoryDisplay}</Text>
            ) : null}
            {profile.quote_rate_hint ? (
              <Text style={styles.rateStripTxt}>· {profile.quote_rate_hint}</Text>
            ) : null}
          </View>
        )}

        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.ratingScore}>5.0</Text>
          <Text style={styles.ratingCount}>({profile.is_seller ? 'Active Provider' : 'Member'})</Text>
        </View>

        {isOwner ? (
          <View style={{ width: '100%', gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity style={[styles.editBtn, { flex: 1 }]} onPress={() => router.push('/become-seller')}>
                <Text style={styles.editBtnTxt}>Edit Profile & Photos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.contactBtn, { flex: 1, backgroundColor: '#FDCB02' }]}
                onPress={() => router.push('/(tabs)/explore')}
              >
                <Text style={[styles.contactBtnTxt, { color: '#1E1E1E' }]}>+ Add Package</Text>
              </TouchableOpacity>
            </View>

            {!profile.is_subscribed ? (
              <TouchableOpacity style={styles.ownerUpgradeBanner} onPress={() => router.push('/upgrade-pro')}>
                <Text style={styles.ownerUpgradeTxt}>
                  👑 Upgrade to Pro to Show WhatsApp Button on This Page →
                </Text>
              </TouchableOpacity>
            ) : hasWhatsAppDirect ? (
              <View style={styles.ownerWaActiveBar}>
                <Text style={styles.ownerWaActiveTxt}>
                  WhatsApp Button is LIVE for customers (+{cleanWa})
                </Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.ownerUpgradeBanner} onPress={() => router.push('/become-seller')}>
                <Text style={styles.ownerUpgradeTxt}>
                  Pro Active! Add your WhatsApp number in Edit Profile to show the button →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={{ width: '100%', gap: 10 }}>
            {hasWhatsAppDirect && (
              <TouchableOpacity style={styles.whatsappDirectBtn} onPress={handleOpenWhatsApp}>
                <Text style={styles.whatsappDirectTxt}>WhatsApp Direct · Ask for Quote</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.contactBtn,
                hasWhatsAppDirect && { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#CBD5E1' },
              ]}
              onPress={handleContactMe}
              disabled={contacting}
            >
              {contacting ? (
                <ActivityIndicator color="#1E1E1E" size="small" />
              ) : (
                <Text style={[styles.contactBtnTxt, hasWhatsAppDirect && { color: '#1E293B' }]}>
                  {hasWhatsAppDirect ? 'Message in App' : 'Ask for Quote / Message'}
                </Text>
              )}
            </TouchableOpacity>

            {!hasWhatsAppDirect && (
              <Text style={styles.lockedWaNote}>
                Tap Message above to chat and get a quote directly.
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>State / Area</Text>
          <Text style={styles.statValue}>{profile.service_state || profile.country || 'Malaysia'}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Joined</Text>
          <Text style={styles.statValue}>{joinDate}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Experience</Text>
          <Text style={styles.statValue}>{profile.work_experience || 'Experienced'}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Status</Text>
          <Text style={styles.statValue}>
            {profile.accepts_custom_orders !== false ? 'Open for Jobs' : 'Busy'}
          </Text>
        </View>
      </View>

      {workGallery.length > 0 && (
        <View style={styles.aboutSection}>
          <Text style={styles.sectionTitle}>Photos of Past Work ({workGallery.length})</Text>
          <View style={styles.galleryGrid}>
            {workGallery.map((imgUrl: string, idx: number) => (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.9}
                style={[styles.galleryItem, isDesktop && styles.galleryItemDesktop]}
                onPress={() => setPreviewPhoto(imgUrl)}
              >
                <Image source={{ uri: imgUrl }} style={styles.galleryImg} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.aboutSection}>
        <Text style={styles.sectionTitle}>Services Offered & About {sellerName}</Text>
        <Text style={styles.bioText}>
          {profile.about || profile.bio || 'Message us anytime to discuss your job and get a quote.'}
        </Text>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Main Skills</Text>
        <View style={styles.skillsWrapper}>
          {displaySkills.length > 0 ? (
            displaySkills.map((skill: string, i: number) => (
              <View key={i} style={styles.skillChip}>
                <Text style={styles.skillTxt}>{skill}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.bioText}>Custom service requests welcome.</Text>
          )}
        </View>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Languages</Text>
        <Text style={styles.bioText}>
          {displayLangs.length > 0 ? displayLangs.join('  •  ') : 'English'}
        </Text>

        {(socialLinks.length > 0 || videoWorkLinks.length > 0) && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Links & Work Videos</Text>
            <View style={{ gap: 8 }}>
              {socialLinks.map((lnk, idx) => (
                <TouchableOpacity key={`soc_${idx}`} style={styles.linkBtn} onPress={() => openSafeUrl(lnk)}>
                  <Text style={styles.linkBtnTxt}>{formatLinkLabel(lnk, false)}</Text>
                </TouchableOpacity>
              ))}
              {videoWorkLinks.map((vlnk, idx) => (
                <TouchableOpacity key={`vid_${idx}`} style={styles.linkBtn} onPress={() => openSafeUrl(vlnk)}>
                  <Text style={styles.linkBtnTxt}>{formatLinkLabel(vlnk, true)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </View>

      {coverageDistricts.length > 0 && (
        <View style={styles.aboutSection}>
          <Text style={styles.sectionTitle}>Areas Covered ({profile.service_state || 'Malaysia'})</Text>
          <View style={styles.skillsWrapper}>
            {coverageDistricts.map((area: string, idx: number) => (
              <View key={idx} style={styles.areaBadge}>
                <Text style={styles.areaBadgeTxt}>{area}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {(profile.certifications || profile.license_doc_url || profile.education) && (
        <View style={[styles.aboutSection, profile.license_verified && { borderColor: '#10B981', borderWidth: 1.5 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Business License & Training</Text>
            <View style={[styles.statusPill, profile.license_verified ? styles.statusPillGreen : styles.statusPillGray]}>
              <Text style={[styles.statusPillTxt, { color: profile.license_verified ? '#065F46' : '#64748B' }]}>
                {profile.license_verified ? 'VERIFIED' : 'SUBMITTED'}
              </Text>
            </View>
          </View>

          {profile.license_type ? <Text style={styles.bioText}>• Type: {profile.license_type}</Text> : null}
          {profile.certifications ? <Text style={styles.bioText}>• License No: {profile.certifications}</Text> : null}
          {profile.education ? <Text style={styles.bioText}>• Training: {profile.education}</Text> : null}
          {profile.license_doc_url ? (
            <TouchableOpacity style={[styles.linkBtn, { marginTop: 10 }]} onPress={() => openSafeUrl(profile.license_doc_url)}>
              <Text style={styles.linkBtnTxt}>View License Photo →</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      <Text style={[styles.sectionTitle, { marginLeft: 20, marginBottom: 12, marginTop: 10 }]}>
        {services.length > 0 ? 'Service Packages' : 'Custom Quote Service'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <View style={styles.topNavInner}>
          <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
            <Text style={styles.backTxt}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShareProfile}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E293B' }}>Share</Text>
          </TouchableOpacity>
        </View>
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
        contentContainerStyle={[styles.listContent, { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.directQuoteBox}>
            <Text style={styles.directQuoteTitle}>Custom Quote Service</Text>
            <Text style={styles.directQuoteDesc}>
              {sellerName} gives custom quotes based on your job details. Message directly to ask for pricing.
            </Text>
            {!isOwner && (
              <TouchableOpacity
                style={hasWhatsAppDirect ? styles.whatsappDirectBtn : styles.contactBtn}
                onPress={hasWhatsAppDirect ? handleOpenWhatsApp : handleContactMe}
              >
                <Text style={hasWhatsAppDirect ? styles.whatsappDirectTxt : styles.contactBtnTxt}>
                  {hasWhatsAppDirect ? 'Chat on WhatsApp Now' : 'Message for Quote'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const safeImgs = parseJsonArray(item.image_urls);
          return (
            <TouchableOpacity
              style={[styles.productCard, { width: cardWidth }]}
              activeOpacity={0.9}
              onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
            >
              {safeImgs.length > 0 ? (
                <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
              ) : (
                <View style={[styles.productCoverImg, { backgroundColor: '#FEF9C3', justifyContent: 'center', alignItems: 'center' }]}>
                  <Text style={{ color: '#D97706', fontSize: 20 }}>⚡️</Text>
                </View>
              )}
              <View style={styles.productCardContent}>
                <Text style={styles.productTitleText} numberOfLines={2}>{item.title}</Text>
                <View style={styles.ratingRowCard}>
                  <Text style={styles.starIconCard}>★</Text>
                  <Text style={styles.ratingScoreCard}>{item.rating || '5.0'}</Text>
                </View>
                <View style={styles.priceRowCard}>
                  <Text style={styles.fromTxtCard}>FROM</Text>
                  <Text style={styles.actualPriceCard}>MYR {item.price_lite}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Modal visible={!!previewPhoto} transparent animationType="fade">
        <View style={styles.lightboxOverlay}>
          <TouchableOpacity style={styles.lightboxCloseBtn} onPress={() => setPreviewPhoto(null)}>
            <Text style={styles.lightboxCloseTxt}>✕ Close</Text>
          </TouchableOpacity>
          {previewPhoto ? (
            <Image source={{ uri: previewPhoto }} style={styles.lightboxImg} resizeMode="contain" />
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#F1F5F9', zIndex: 10 },
  topNavInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, maxWidth: 860, width: '100%', alignSelf: 'center' },
  backBtn: { paddingVertical: 5 },
  backTxt: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  shareBtn: { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  toastBar: { backgroundColor: '#1E1E1E', padding: 10, alignItems: 'center' },
  toastTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800' },
  headerSection: { backgroundColor: '#F8FAFC', paddingBottom: 10 },
  profileCard: { alignItems: 'center', backgroundColor: '#FFF', padding: 26, paddingBottom: 24, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  avatarWrapper: { position: 'relative', marginBottom: 14 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: '#FDCB02' },
  avatarPlaceholder: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#FEF9C3', borderWidth: 2, borderColor: '#FDCB02', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 34, fontWeight: '900', color: '#1E1E1E' },
  onlineDot: { position: 'absolute', bottom: 4, right: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: '#10B981', borderWidth: 3, borderColor: '#FFF' },
  name: { fontSize: 22, fontWeight: '900', color: '#1E293B', marginBottom: 4, textAlign: 'center' },
  tagline: { fontSize: 14, color: '#64748B', fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 10 },
  proPill: { backgroundColor: '#1E1E1E', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: '#FDCB02' },
  proPillTxt: { fontSize: 10, fontWeight: '900', color: '#FDCB02', letterSpacing: 0.4 },
  verifiedPill: { backgroundColor: '#DCFCE7', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: '#10B981' },
  verifiedPillTxt: { fontSize: 10, fontWeight: '900', color: '#065F46', letterSpacing: 0.4 },
  categoryQuoteStrip: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: '#FEFCE8', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#FDCB02', marginBottom: 10 },
  catStripTxt: { fontSize: 12, fontWeight: '800', color: '#1E1E1E' },
  rateStripTxt: { fontSize: 12, fontWeight: '700', color: '#854D0E' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  star: { color: '#F59E0B', fontSize: 16, marginRight: 4, marginTop: -2 },
  ratingScore: { fontSize: 15, fontWeight: '900', color: '#1E293B', marginRight: 6 },
  ratingCount: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
  whatsappDirectBtn: { backgroundColor: '#25D366', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 10, width: '100%', alignItems: 'center' },
  whatsappDirectTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  contactBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10, width: '100%', alignItems: 'center' },
  contactBtnTxt: { color: '#1E1E1E', fontSize: 15, fontWeight: '900' },
  lockedWaNote: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 2 },
  editBtn: { backgroundColor: '#F1F5F9', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  editBtnTxt: { color: '#1E293B', fontSize: 13, fontWeight: '800' },
  ownerUpgradeBanner: { backgroundColor: '#1E1E1E', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1.5, borderColor: '#FDCB02', alignItems: 'center' },
  ownerUpgradeTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  ownerWaActiveBar: { backgroundColor: '#ECFDF5', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#10B981', alignItems: 'center' },
  ownerWaActiveTxt: { color: '#065F46', fontSize: 12, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  statBox: { width: '50%', marginBottom: 14, paddingRight: 8 },
  statLabel: { fontSize: 11, color: '#64748B', fontWeight: '700', marginBottom: 4 },
  statValue: { fontSize: 13, color: '#1E293B', fontWeight: '800' },
  aboutSection: { backgroundColor: '#FFF', padding: 20, marginBottom: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginBottom: 12 },
  bioText: { fontSize: 14, color: '#475569', lineHeight: 22 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 18 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  galleryItem: { width: '48%', aspectRatio: 1.25, borderRadius: 10, overflow: 'hidden', backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
  galleryItemDesktop: { width: '31.5%' },
  galleryImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { backgroundColor: '#FEFCE8', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#FDCB02' },
  skillTxt: { fontSize: 13, color: '#1E293B', fontWeight: '700' },
  areaBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' },
  areaBadgeTxt: { fontSize: 12, color: '#1E293B', fontWeight: '700' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPillGreen: { backgroundColor: '#DCFCE7' },
  statusPillGray: { backgroundColor: '#F1F5F9' },
  statusPillTxt: { fontSize: 10, fontWeight: '900' },
  linkBtn: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' },
  linkBtnTxt: { fontSize: 13, fontWeight: '800', color: '#2563EB' },
  listContent: { paddingBottom: 140 },
  listRow: { paddingHorizontal: 15, justifyContent: 'space-between', marginBottom: 15 },
  directQuoteBox: { marginHorizontal: 16, backgroundColor: '#FFF', borderRadius: 14, padding: 22, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  directQuoteTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginBottom: 6 },
  directQuoteDesc: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19, marginBottom: 16 },
  productCard: { backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  productCoverImg: { width: '100%', height: 115, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  productTitleText: { fontSize: 12, fontWeight: '700', color: '#1E293B', lineHeight: 18, height: 36, marginBottom: 8 },
  ratingRowCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIconCard: { color: '#F59E0B', fontSize: 11, marginRight: 2, marginTop: -2 },
  ratingScoreCard: { fontSize: 11, fontWeight: '800', color: '#1E293B' },
  priceRowCard: { borderTopWidth: 1, borderColor: '#F1F5F9', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxtCard: { fontSize: 8, fontWeight: '800', color: '#94A3B8' },
  actualPriceCard: { fontSize: 13, fontWeight: '900', color: '#1E293B' },
  lightboxOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  lightboxCloseBtn: { position: 'absolute', top: 50, right: 24, backgroundColor: '#FDCB02', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, zIndex: 20 },
  lightboxCloseTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' },
  lightboxImg: { width: '100%', height: '75%' },
});