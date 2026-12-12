// app/public-profile.tsx (Separated About {Provider} & Services Offered + Admin-Gated Past Work Gallery)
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
import { useTheme } from '../theme';

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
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

const normalizeWhatsAppNumber = (raw: string): string => {
  let digits = (raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('600')) {
    digits = '60' + digits.slice(3);
  } else if (digits.startsWith('01')) {
    digits = '60' + digits.slice(1);
  } else if (digits.startsWith('650')) {
    digits = '65' + digits.slice(3);
  }
  return digits;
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
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(full, '_blank', 'noopener,noreferrer');
  } else {
    Linking.openURL(full);
  }
};

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const isDesktop = width >= 768;
  const cardWidth = Math.floor((width - 45) / 2);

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
  const cleanWa = normalizeWhatsAppNumber(profile?.whatsapp_number || '');
  const hasWhatsAppDirect = !!profile?.is_subscribed && cleanWa.length >= 8;

  const handleOpenWhatsApp = () => {
    if (!hasWhatsAppDirect) return;
    const text = encodeURIComponent(
      `Hi ${sellerName}, I saw your page on 5minute and would like to ask for a quote.`
    );
    const waUrl = `https://wa.me/${cleanWa}?text=${text}`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(waUrl);
    }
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
              last_message: 'Hi, I would like to ask about your services.',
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

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.bg }]}>
        <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Page not found.</Text>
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
  const isWorkGalleryApproved = !!profile.portfolio_verified;
  const socialLinks = parseLinksList(profile.portfolio_website);
  const videoWorkLinks = parseLinksList(profile.intro_video);

  const categoryDisplay = [profile.primary_category, profile.sub_category].filter(Boolean).join(' › ');
  const servicesOfferedText =
    profile.services_offered ||
    (categoryDisplay ? `${categoryDisplay}${displaySkills.length > 0 ? ` — ${displaySkills.join(', ')}` : ''}` : '');

  const renderHeader = () => (
    <View style={[styles.headerSection, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.profileCard,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.avatarWrapper}>
          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View
              style={[
                styles.avatarPlaceholder,
                { backgroundColor: colors.brandSoft, borderColor: colors.brand },
              ]}
            >
              <Text style={[styles.avatarInitial, { color: isDark ? colors.brand : '#1E1E1E' }]}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={[styles.onlineDot, { borderColor: colors.surface }]} />
        </View>

        <Text style={[styles.name, { color: colors.text }]}>{sellerName}</Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          {profile.title || (profile.is_seller ? 'Local Service Provider' : '5minute Member')}
        </Text>

        <View style={styles.badgesWrap}>
          {profile.is_subscribed && (
            <View style={styles.proPill}>
              <Text style={styles.proPillTxt}>👑 PRO PROVIDER</Text>
            </View>
          )}
          {profile.license_verified && (
            <View
              style={[
                styles.verifiedPill,
                { backgroundColor: colors.successSoft, borderColor: colors.success },
              ]}
            >
              <Text style={[styles.verifiedPillTxt, { color: colors.success }]}>
                🏅 LICENSE VERIFIED
              </Text>
            </View>
          )}
        </View>

        {categoryDisplay ? (
          <View
            style={[
              styles.categoryQuoteStrip,
              { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
            ]}
          >
            <Text style={[styles.catStripTxt, { color: colors.text }]}>{categoryDisplay}</Text>
          </View>
        ) : null}

        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={[styles.ratingScore, { color: colors.text }]}>5.0</Text>
          <Text style={[styles.ratingCount, { color: colors.textMuted }]}>
            ({profile.is_seller ? 'Active Provider' : 'Member'})
          </Text>
        </View>

        {isOwner ? (
          <View style={{ width: '100%', gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity
                style={[
                  styles.editBtn,
                  {
                    flex: 1,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.borderStrong,
                  },
                ]}
                onPress={() => router.push('/become-seller')}
              >
                <Text style={[styles.editBtnTxt, { color: colors.text }]}>
                  Edit Profile & Photos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.contactBtn, { flex: 1, backgroundColor: colors.brand }]}
                onPress={() => router.push('/(tabs)/explore')}
              >
                <Text style={[styles.contactBtnTxt, { color: colors.brandText }]}>+ Add Package</Text>
              </TouchableOpacity>
            </View>

            {!profile.is_subscribed ? (
              <TouchableOpacity style={styles.ownerUpgradeBanner} onPress={() => router.push('/upgrade-pro')}>
                <Text style={styles.ownerUpgradeTxt}>
                  👑 Upgrade to Pro to Show WhatsApp Button on This Page →
                </Text>
              </TouchableOpacity>
            ) : hasWhatsAppDirect ? (
              <TouchableOpacity
                style={styles.whatsappDirectBtn}
                activeOpacity={0.85}
                onPress={handleOpenWhatsApp}
              >
                <Text style={styles.whatsappDirectTxt}>
                  💬 WhatsApp Direct (+{cleanWa}) · Tap to Test
                </Text>
              </TouchableOpacity>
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
              <TouchableOpacity
                style={styles.whatsappDirectBtn}
                activeOpacity={0.85}
                onPress={handleOpenWhatsApp}
              >
                <Text style={styles.whatsappDirectTxt}>💬 WhatsApp Direct · Ask for Quote</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.contactBtn,
                hasWhatsAppDirect
                  ? {
                      backgroundColor: colors.surfaceMuted,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                    }
                  : { backgroundColor: colors.brand },
              ]}
              onPress={handleContactMe}
              disabled={contacting}
            >
              {contacting ? (
                <ActivityIndicator color={colors.brandText} size="small" />
              ) : (
                <Text
                  style={[
                    styles.contactBtnTxt,
                    { color: hasWhatsAppDirect ? colors.text : colors.brandText },
                  ]}
                >
                  {hasWhatsAppDirect ? 'Message in App' : 'Ask for Quote / Message'}
                </Text>
              )}
            </TouchableOpacity>

            {!hasWhatsAppDirect && (
              <Text style={[styles.lockedWaNote, { color: colors.textMuted }]}>
                Tap Message above to chat and get a quote directly.
              </Text>
            )}
          </View>
        )}
      </View>

      <View
        style={[
          styles.statsGrid,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>State / Area</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {profile.service_state || profile.country || 'Malaysia'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Joined</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{joinDate}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Experience</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {profile.work_experience || 'Experienced'}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Service Hours</Text>
          <Text style={[styles.statValue, { color: colors.text }]} numberOfLines={2}>
            {profile.service_hours || (profile.accepts_custom_orders !== false ? 'Open for Jobs' : 'By Appointment')}
          </Text>
        </View>
      </View>

      {/* Past Work Gallery (Shown publicly ONLY when approved by Admin; Owner sees Pending notice) */}
      {workGallery.length > 0 && isWorkGalleryApproved && (
        <View
          style={[
            styles.aboutSection,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Photos of Past Work ({workGallery.length})
          </Text>
          <View style={styles.galleryGrid}>
            {workGallery.map((imgUrl: string, idx: number) => (
              <TouchableOpacity
                key={`${imgUrl}_${idx}`}
                activeOpacity={0.9}
                style={[
                  styles.galleryItem,
                  isDesktop && styles.galleryItemDesktop,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
                onPress={() => setPreviewPhoto(imgUrl)}
              >
                <Image source={{ uri: imgUrl }} style={styles.galleryImg} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {workGallery.length > 0 && !isWorkGalleryApproved && isOwner && (
        <View
          style={[
            styles.aboutSection,
            {
              backgroundColor: colors.brandSoft,
              borderTopColor: colors.brandBorder,
              borderBottomColor: colors.brandBorder,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: isDark ? colors.brand : '#854D0E', marginBottom: 4 }]}>
            ⏳ Photos of Past Work ({workGallery.length} photo{workGallery.length > 1 ? 's' : ''}) — Pending Admin Approval
          </Text>
          <Text style={[styles.bioText, { color: colors.textSecondary, fontSize: 13 }]}>
            Your uploaded work photos are currently under review by our Admin team and will be visible to customers once approved.
          </Text>
        </View>
      )}

      {/* Separate Item 1: About {Provider Name} */}
      <View
        style={[
          styles.aboutSection,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          About {sellerName}
        </Text>
        <Text style={[styles.bioText, { color: colors.textSecondary }]}>
          {profile.about || profile.bio || `Trusted local service specialist on 5minute.`}
        </Text>
      </View>

      {/* Separate Item 2: Services Offered */}
      <View
        style={[
          styles.aboutSection,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Services Offered
        </Text>
        <Text style={[styles.bioText, { color: colors.textSecondary }]}>
          {servicesOfferedText || 'Message us anytime to discuss your job and get a quote.'}
        </Text>

        {profile.service_hours ? (
          <>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Service Hours</Text>
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              {profile.service_hours}
            </Text>
          </>
        ) : null}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Main Skills</Text>
        <View style={styles.skillsWrapper}>
          {displaySkills.length > 0 ? (
            displaySkills.map((skill: string, i: number) => (
              <View
                key={i}
                style={[
                  styles.skillChip,
                  { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                ]}
              >
                <Text style={[styles.skillTxt, { color: colors.text }]}>{skill}</Text>
              </View>
            ))
          ) : (
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              Custom service requests welcome.
            </Text>
          )}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Languages</Text>
        <Text style={[styles.bioText, { color: colors.textSecondary }]}>
          {displayLangs.length > 0 ? displayLangs.join('  •  ') : 'English'}
        </Text>

        {(socialLinks.length > 0 || videoWorkLinks.length > 0) && (
          <>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Links & Work Videos</Text>
            <View style={{ gap: 8 }}>
              {socialLinks.map((lnk, idx) => (
                <TouchableOpacity
                  key={`soc_${idx}`}
                  style={[
                    styles.linkBtn,
                    { backgroundColor: colors.bg, borderColor: colors.borderStrong },
                  ]}
                  onPress={() => openSafeUrl(lnk)}
                >
                  <Text style={[styles.linkBtnTxt, { color: isDark ? colors.brand : '#2563EB' }]}>
                    {formatLinkLabel(lnk, false)}
                  </Text>
                </TouchableOpacity>
              ))}
              {videoWorkLinks.map((vlnk, idx) => (
                <TouchableOpacity
                  key={`vid_${idx}`}
                  style={[
                    styles.linkBtn,
                    { backgroundColor: colors.bg, borderColor: colors.borderStrong },
                  ]}
                  onPress={() => openSafeUrl(vlnk)}
                >
                  <Text style={[styles.linkBtnTxt, { color: isDark ? colors.brand : '#2563EB' }]}>
                    {formatLinkLabel(vlnk, true)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </View>

      {coverageDistricts.length > 0 && (
        <View
          style={[
            styles.aboutSection,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Areas Covered ({profile.service_state || 'Malaysia'})
          </Text>
          <View style={styles.skillsWrapper}>
            {coverageDistricts.map((area: string, idx: number) => (
              <View
                key={idx}
                style={[
                  styles.areaBadge,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                ]}
              >
                <Text style={[styles.areaBadgeTxt, { color: colors.text }]}>{area}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {(profile.certifications || profile.license_doc_url || profile.education) && (
        <View
          style={[
            styles.aboutSection,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderBottomColor: colors.border,
            },
            profile.license_verified && { borderColor: colors.success, borderWidth: 1.5 },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
              Business License & Training
            </Text>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: profile.license_verified ? colors.successSoft : colors.brandSoft },
              ]}
            >
              <Text
                style={[
                  styles.statusPillTxt,
                  { color: profile.license_verified ? colors.success : (isDark ? colors.brand : '#854D0E') },
                ]}
              >
                {profile.license_verified ? 'VERIFIED' : 'PENDING APPROVAL'}
              </Text>
            </View>
          </View>

          {profile.license_type ? (
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              • Type: {profile.license_type}
            </Text>
          ) : null}
          {profile.certifications ? (
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              • License No: {profile.certifications}
            </Text>
          ) : null}
          {profile.education ? (
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              • Training: {profile.education}
            </Text>
          ) : null}
          {profile.license_doc_url && (profile.license_verified || isOwner) ? (
            <TouchableOpacity
              style={[
                styles.linkBtn,
                { marginTop: 10, backgroundColor: colors.bg, borderColor: colors.borderStrong },
              ]}
              onPress={() => openSafeUrl(profile.license_doc_url)}
            >
              <Text style={[styles.linkBtnTxt, { color: isDark ? colors.brand : '#2563EB' }]}>
                View License Photo →
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {services.length > 0 && (
        <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: 20, marginBottom: 12, marginTop: 10 }]}>
          Service Packages ({services.length})
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.topNav,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.topNavInner}>
          <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
            <Text style={[styles.backTxt, { color: colors.text }]}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.shareBtn,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
            ]}
            onPress={handleShareProfile}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>Share</Text>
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
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={null}
        renderItem={({ item }) => {
          const safeImgs = parseJsonArray(item.image_urls);
          return (
            <TouchableOpacity
              style={[
                styles.productCard,
                {
                  width: cardWidth,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              activeOpacity={0.9}
              onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
            >
              {safeImgs.length > 0 ? (
                <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
              ) : (
                <View
                  style={[
                    styles.productCoverImg,
                    { backgroundColor: colors.brandSoft, justifyContent: 'center', alignItems: 'center' },
                  ]}
                >
                  <Text style={{ color: '#D97706', fontSize: 20 }}>⚡️</Text>
                </View>
              )}
              <View style={styles.productCardContent}>
                <Text style={[styles.productTitleText, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.ratingRowCard}>
                  <Text style={styles.starIconCard}>★</Text>
                  <Text style={[styles.ratingScoreCard, { color: colors.text }]}>
                    {item.rating || '5.0'}
                  </Text>
                </View>
                <View style={[styles.priceRowCard, { borderTopColor: colors.border }]}>
                  <Text style={[styles.fromTxtCard, { color: colors.textMuted }]}>FROM</Text>
                  <Text style={[styles.actualPriceCard, { color: colors.accentPrice }]}>
                    MYR {item.price_lite}
                  </Text>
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
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { borderBottomWidth: 1, zIndex: 10 },
  topNavInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, width: '100%' },
  backBtn: { paddingVertical: 5 },
  backTxt: { fontSize: 15, fontWeight: '800' },
  shareBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1 },
  toastBar: { backgroundColor: '#1E1E1E', padding: 10, alignItems: 'center' },
  toastTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800' },
  headerSection: { paddingBottom: 10 },
  profileCard: { alignItems: 'center', padding: 26, paddingBottom: 24, borderBottomWidth: 1 },
  avatarWrapper: { position: 'relative', marginBottom: 14 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: '#FDCB02' },
  avatarPlaceholder: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 34, fontWeight: '900' },
  onlineDot: { position: 'absolute', bottom: 4, right: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: '#10B981', borderWidth: 3 },
  name: { fontSize: 22, fontWeight: '800', marginBottom: 4, textAlign: 'center' },
  tagline: { fontSize: 14, fontWeight: '500', marginBottom: 10, textAlign: 'center' },
  badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 10 },
  proPill: { backgroundColor: '#1E1E1E', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: '#FDCB02' },
  proPillTxt: { fontSize: 10, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.4 },
  verifiedPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  verifiedPillTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  categoryQuoteStrip: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1, marginBottom: 10 },
  catStripTxt: { fontSize: 12, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  star: { color: '#F59E0B', fontSize: 16, marginRight: 4, marginTop: -2 },
  ratingScore: { fontSize: 15, fontWeight: '800', marginRight: 6 },
  ratingCount: { fontSize: 13, fontWeight: '500' },
  whatsappDirectBtn: { backgroundColor: '#25D366', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 10, width: '100%', alignItems: 'center' },
  whatsappDirectTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  contactBtn: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 10, width: '100%', alignItems: 'center' },
  contactBtnTxt: { fontSize: 15, fontWeight: '800' },
  lockedWaNote: { fontSize: 11, textAlign: 'center', marginTop: 2 },
  editBtn: { paddingVertical: 14, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
  editBtnTxt: { fontSize: 13, fontWeight: '700' },
  ownerUpgradeBanner: { backgroundColor: '#1E1E1E', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1.5, borderColor: '#FDCB02', alignItems: 'center' },
  ownerUpgradeTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 20, marginBottom: 10, borderBottomWidth: 1 },
  statBox: { width: '50%', marginBottom: 14, paddingRight: 8 },
  statLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  statValue: { fontSize: 13, fontWeight: '700' },
  aboutSection: { padding: 20, marginBottom: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  bioText: { fontSize: 14, lineHeight: 22 },
  divider: { height: 1, marginVertical: 18 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  galleryItem: { width: '48%', aspectRatio: 1.25, borderRadius: 10, overflow: 'hidden', borderWidth: 1 },
  galleryItemDesktop: { width: '31.5%' },
  galleryImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  skillTxt: { fontSize: 13, fontWeight: '600' },
  areaBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  areaBadgeTxt: { fontSize: 12, fontWeight: '600' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPillTxt: { fontSize: 10, fontWeight: '800' },
  linkBtn: { padding: 12, borderRadius: 8, borderWidth: 1 },
  linkBtnTxt: { fontSize: 13, fontWeight: '700' },
  listContent: { paddingBottom: 140, width: '100%' },
  listRow: { paddingHorizontal: 15, justifyContent: 'space-between', marginBottom: 15 },
  productCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  productCoverImg: { width: '100%', height: 115, resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  productTitleText: { fontSize: 13, fontWeight: '600', lineHeight: 18, height: 36, marginBottom: 8 },
  ratingRowCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  starIconCard: { color: '#F59E0B', fontSize: 11, marginRight: 2, marginTop: -2 },
  ratingScoreCard: { fontSize: 11, fontWeight: '700' },
  priceRowCard: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fromTxtCard: { fontSize: 9, fontWeight: '700' },
  actualPriceCard: { fontSize: 14, fontWeight: '800' },
  lightboxOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  lightboxCloseBtn: { position: 'absolute', top: 50, right: 24, backgroundColor: '#FDCB02', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, zIndex: 20 },
  lightboxCloseTxt: { fontSize: 13, fontWeight: '800', color: '#1E1E1E' },
  lightboxImg: { width: '100%', height: '75%' },
});