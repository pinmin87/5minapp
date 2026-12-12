// app/public-profile.tsx (完整版：已通过与新增待审核作品独立展示 + Fiverr iOS 风格 + 轻量化 5minute. 浮水印 + 全图防保存保护)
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
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook Page';
  if (lower.includes('instagram.com')) return 'Instagram Page';
  if (lower.includes('tiktok.com')) return isVideo ? 'Watch TikTok Video' : 'TikTok Page';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return isVideo ? 'Watch YouTube Video' : 'YouTube Channel';
  if (lower.includes('drive.google.com')) return isVideo ? 'Watch Google Drive Video' : 'Google Drive Folder';
  if (isVideo) return `Work Video: ${url.replace(/^https?:\/\//i, '').slice(0, 28)}`;
  return url.replace(/^https?:\/\//i, '').slice(0, 36);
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

const blockContextMenu = (e: any) => {
  e?.preventDefault?.();
  e?.stopPropagation?.();
};

function AntiSaveMediaShield() {
  return (
    <View
      style={styles.antiSaveShield}
      // @ts-ignore - web anti-save attributes
      dataSet={{ protectedMedia: 'true' }}
      onContextMenu={blockContextMenu}
    />
  );
}

function FiveMinuteWatermark({ large = false }: { large?: boolean }) {
  return (
    <View
      style={styles.watermarkLayer}
      // @ts-ignore - web anti-save attributes
      dataSet={{ protectedMedia: 'true' }}
      onContextMenu={blockContextMenu}
    >
      <View style={styles.watermarkCenterWrap}>
        <Text style={[styles.watermarkDiagTxt, large && styles.watermarkDiagTxtLarge]}>
          5minute.
        </Text>
      </View>

      <View style={[styles.watermarkCornerBadge, large && styles.watermarkCornerBadgeLarge]}>
        <Text style={[styles.watermarkCornerTxt, large && styles.watermarkCornerTxtLarge]}>
          5minute<Text style={{ color: 'rgba(253, 203, 2, 0.85)' }}>.</Text>
        </Text>
      </View>
    </View>
  );
}

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;
  const numCols = isDesktop ? 4 : isTablet ? 3 : 2;
  const horizontalPad = 18;
  const cardGap = 12;
  const cardWidth = Math.floor((width - horizontalPad * 2 - cardGap * (numCols - 1)) / numCols);
  const galleryCardHeight = Math.round(cardWidth * 0.78);

  const [profile, setProfile] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [activeSectionTab, setActiveSectionTab] = useState<'all' | 'packages'>('all');

  const [lightboxState, setLightboxState] = useState<{
    visible: boolean;
    images: string[];
    index: number;
    caption?: string;
  }>({
    visible: false,
    images: [],
    index: 0,
    caption: '',
  });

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

        const [profileRes, servicesRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', id).single(),
          supabase
            .from('services')
            .select('*')
            .eq('seller_id', id)
            .order('created_at', { ascending: false }),
        ]);

        if (profileRes.error) throw profileRes.error;
        setProfile(profileRes.data);

        if (!servicesRes.error && servicesRes.data) {
          const activeServices = servicesRes.data.filter((item) => {
            if (!item.status) return true;
            return item.status.toLowerCase() === 'active';
          });
          setServices(activeServices);
        }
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
      `Hi ${sellerName}, I found your profile on 5minute and would like to ask for a quote.`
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
        showToast('Profile link copied!');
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

  const openWatermarkedLightbox = (imgs: string[], startIndex = 0, caption = '') => {
    if (!imgs || imgs.length === 0) return;
    setLightboxState({
      visible: true,
      images: imgs,
      index: startIndex,
      caption,
    });
  };

  const hairline = isDark ? colors.border : '#EFEFEF';
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.loader, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <Text style={{ color: secondaryText, fontWeight: '700' }}>Provider profile not found.</Text>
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

  // Separate Approved Photos (shown publicly) vs Newly Uploaded Pending Photos (owner-only)
  const isWorkGalleryApproved = !!profile.portfolio_verified;
  const approvedWorkGallery = isWorkGalleryApproved ? workGallery : [];
  const rawPendingGallery = parseJsonArray(profile.portfolio_pending_images);
  const pendingWorkGallery = isWorkGalleryApproved
    ? rawPendingGallery.filter((u) => !approvedWorkGallery.includes(u))
    : !profile.portfolio_reject_reason
    ? Array.from(new Set([...rawPendingGallery, ...workGallery]))
    : [];

  const isLicenseVerified = !!profile.license_verified;
  const socialLinks = parseLinksList(profile.portfolio_website);
  const videoWorkLinks = parseLinksList(profile.intro_video);

  const categoryDisplay = [profile.primary_category, profile.sub_category].filter(Boolean).join(' › ');
  const servicesOfferedText =
    profile.services_offered ||
    (categoryDisplay ? `${categoryDisplay}${displaySkills.length > 0 ? ` — ${displaySkills.join(', ')}` : ''}` : '');

  const hasPublicLicenseInfo =
    isLicenseVerified && (profile.license_type || profile.certifications || profile.license_doc_url);
  const hasTrainingInfo = !!profile.education;
  const showLicenseSection = isOwner
    ? !!(profile.certifications || profile.license_doc_url || profile.education)
    : !!(hasPublicLicenseInfo || hasTrainingInfo);

  const renderHeader = () => (
    <View style={[styles.headerSection, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      {/* Hero Profile Banner */}
      <View
        style={[
          styles.profileCard,
          { backgroundColor: colors.surface, borderBottomColor: hairline },
        ]}
      >
        <View style={styles.avatarWrapper}>
          {profile.avatar_url ? (
            <View style={styles.avatarClip}>
              <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
              <AntiSaveMediaShield />
            </View>
          ) : (
            <View
              style={[
                styles.avatarPlaceholder,
                { backgroundColor: colors.brandSoft, borderColor: colors.brand },
              ]}
            >
              <Text style={[styles.avatarInitial, { color: isDark ? colors.brand : '#18181B' }]}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={[styles.onlineDot, { borderColor: colors.surface }]} />
        </View>

        <Text style={[styles.name, { color: primaryText }]}>{sellerName}</Text>

        {profile.title ? (
          <Text style={[styles.tagline, { color: secondaryText }]}>{profile.title}</Text>
        ) : null}

        {(profile.is_subscribed || isLicenseVerified) && (
          <View style={styles.badgesWrap}>
            {profile.is_subscribed && (
              <View style={styles.proPill}>
                <Text style={styles.proPillTxt}>👑 PRO PROVIDER</Text>
              </View>
            )}
            {isLicenseVerified && (
              <View
                style={[
                  styles.verifiedPill,
                  { backgroundColor: colors.successSoft, borderColor: colors.success },
                ]}
              >
                <Text style={[styles.verifiedPillTxt, { color: colors.success }]}>
                  ✓ LICENSE VERIFIED
                </Text>
              </View>
            )}
          </View>
        )}

        {categoryDisplay ? (
          <View
            style={[
              styles.categoryQuoteStrip,
              { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
            ]}
          >
            <Text style={[styles.catStripTxt, { color: isDark ? colors.brand : '#222325' }]}>
              {categoryDisplay}
            </Text>
          </View>
        ) : null}

        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={[styles.ratingScore, { color: primaryText }]}>5.0</Text>
          <Text style={[styles.ratingCount, { color: colors.textMuted }]}>
            · {profile.service_state || 'Malaysia'}
          </Text>
        </View>

        {/* Owner vs Visitor Action Controls */}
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
                <Text style={[styles.editBtnTxt, { color: primaryText }]}>
                  ✏️ Edit Profile & Photos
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
                  👑 Upgrade to Pro to Show Direct WhatsApp Button on Your Profile →
                </Text>
              </TouchableOpacity>
            ) : hasWhatsAppDirect ? (
              <TouchableOpacity
                style={styles.whatsappDirectBtn}
                activeOpacity={0.85}
                onPress={handleOpenWhatsApp}
              >
                <Text style={styles.whatsappDirectTxt}>
                  💬 WhatsApp Direct (+{cleanWa})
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
          <View style={[styles.visitorCtaRow, (isTablet || isDesktop) ? styles.visitorCtaRowWide : null]}>
            {hasWhatsAppDirect && (
              <TouchableOpacity
                style={[styles.whatsappDirectBtn, (isTablet || isDesktop) && { flex: 1 }]}
                activeOpacity={0.85}
                onPress={handleOpenWhatsApp}
              >
                <Text style={styles.whatsappDirectTxt}>💬 WhatsApp Direct</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.contactBtn,
                (isTablet || isDesktop) && { flex: 1 },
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
                    { color: hasWhatsAppDirect ? primaryText : colors.brandText },
                  ]}
                >
                  {hasWhatsAppDirect ? 'Message in App' : 'Ask for Quote / Message'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Fiverr iOS Underline Section Tabs (Overview & Packages) */}
      <View
        style={[
          styles.sectionTabsBar,
          { backgroundColor: colors.surface, borderBottomColor: hairline },
        ]}
      >
        {[
          { id: 'all', label: 'Overview' },
          { id: 'packages', label: `Packages (${services.length})` },
        ].map((tab) => {
          const active = activeSectionTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.sectionTabBtn,
                active && {
                  borderBottomColor: isDark ? colors.brand : '#222325',
                  borderBottomWidth: 2.5,
                },
              ]}
              onPress={() => setActiveSectionTab(tab.id as any)}
            >
              <Text
                style={[
                  styles.sectionTabTxt,
                  { color: active ? primaryText : colors.textMuted },
                  active && { fontWeight: '700' },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Overview Content */}
      {activeSectionTab === 'all' && (
        <>
          {/* 2x2 Key Facts Strip */}
          <View
            style={[
              styles.statsGrid,
              { backgroundColor: colors.surface, borderBottomColor: hairline },
            ]}
          >
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>LOCATION</Text>
              <Text style={[styles.statValue, { color: primaryText }]}>
                {profile.service_state || profile.country || 'Malaysia'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>MEMBER SINCE</Text>
              <Text style={[styles.statValue, { color: primaryText }]}>{joinDate}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>EXPERIENCE</Text>
              <Text style={[styles.statValue, { color: primaryText }]}>
                {profile.work_experience || 'Experienced'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>SERVICE HOURS</Text>
              <Text style={[styles.statValue, { color: primaryText }]} numberOfLines={2}>
                {profile.service_hours || 'By Appointment'}
              </Text>
            </View>
          </View>

          {/* Public Approved Past Work Gallery with Subtle 5minute. Watermark */}
          {approvedWorkGallery.length > 0 && (
            <View
              style={[
                styles.aboutSection,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: hairline,
                  borderBottomColor: hairline,
                },
              ]}
            >
              <View style={styles.sectionHeaderInline}>
                <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
                  Photos of Past Work ({approvedWorkGallery.length})
                </Text>
                <Text style={[styles.tapHintTxt, { color: colors.textMuted }]}>Tap to enlarge</Text>
              </View>

              <View style={[styles.galleryGrid, { marginTop: 14 }]}>
                {approvedWorkGallery.map((imgUrl: string, idx: number) => (
                  <TouchableOpacity
                    key={`pub_work_${idx}`}
                    activeOpacity={0.9}
                    style={[
                      styles.galleryItem,
                      {
                        width: cardWidth,
                        height: galleryCardHeight,
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      openWatermarkedLightbox(
                        approvedWorkGallery,
                        idx,
                        `${sellerName} · Past Work (${idx + 1}/${approvedWorkGallery.length})`
                      )
                    }
                  >
                    <Image
                      source={{ uri: imgUrl }}
                      style={{ width: cardWidth, height: galleryCardHeight }}
                      resizeMode="cover"
                    />
                    <FiveMinuteWatermark />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Owner-Only Newly Added Pending Work Photos Card (Hidden from visitors) */}
          {isOwner && pendingWorkGallery.length > 0 && (
            <View
              style={[
                styles.aboutSection,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: hairline,
                  borderBottomColor: hairline,
                },
              ]}
            >
              <View style={styles.sectionHeaderInline}>
                <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
                  New Photos ({pendingWorkGallery.length})
                </Text>
                <View
                  style={[
                    styles.fiverrReviewPill,
                    { backgroundColor: isDark ? '#27272C' : '#F1F2F4' },
                  ]}
                >
                  <Text
                    style={[
                      styles.fiverrReviewPillTxt,
                      { color: isDark ? '#A1A1AA' : '#404145' },
                    ]}
                  >
                    In review
                  </Text>
                </View>
              </View>

              <Text style={[styles.ownerReviewSubTxt, { color: secondaryText }]}>
                Visible only to you while our team reviews your new uploads.
              </Text>

              <View style={[styles.galleryGrid, { marginTop: 14 }]}>
                {pendingWorkGallery.map((imgUrl: string, idx: number) => (
                  <TouchableOpacity
                    key={`owner_pending_${idx}`}
                    activeOpacity={0.9}
                    style={[
                      styles.galleryItem,
                      {
                        width: cardWidth,
                        height: galleryCardHeight,
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      openWatermarkedLightbox(
                        pendingWorkGallery,
                        idx,
                        `${sellerName} · New Photo (${idx + 1}/${pendingWorkGallery.length})`
                      )
                    }
                  >
                    <Image
                      source={{ uri: imgUrl }}
                      style={{ width: cardWidth, height: galleryCardHeight }}
                      resizeMode="cover"
                    />
                    <FiveMinuteWatermark />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Separate Item 1: About {Provider Name} */}
          <View
            style={[
              styles.aboutSection,
              {
                backgroundColor: colors.surface,
                borderTopColor: hairline,
                borderBottomColor: hairline,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: primaryText }]}>About {sellerName}</Text>
            <Text style={[styles.bioText, { color: secondaryText }]}>
              {profile.about || profile.bio || 'Trusted local service provider on 5minute.'}
            </Text>
          </View>

          {/* Separate Item 2: Services Offered, Skills, Hours, Languages & Links */}
          <View
            style={[
              styles.aboutSection,
              {
                backgroundColor: colors.surface,
                borderTopColor: hairline,
                borderBottomColor: hairline,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: primaryText }]}>Services Offered</Text>
            <Text style={[styles.bioText, { color: secondaryText }]}>
              {servicesOfferedText || 'Message directly to discuss your requirements and get a quote.'}
            </Text>

            {profile.service_hours ? (
              <>
                <View style={[styles.divider, { backgroundColor: hairline }]} />
                <Text style={[styles.sectionTitle, { color: primaryText }]}>Service Hours</Text>
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  🕒 {profile.service_hours}
                </Text>
              </>
            ) : null}

            <View style={[styles.divider, { backgroundColor: hairline }]} />
            <Text style={[styles.sectionTitle, { color: primaryText }]}>Main Skills</Text>
            <View style={styles.skillsWrapper}>
              {displaySkills.length > 0 ? (
                displaySkills.map((skill: string, i: number) => (
                  <View
                    key={i}
                    style={[
                      styles.skillChip,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.skillTxt, { color: primaryText }]}>{skill}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  Custom service requests welcome.
                </Text>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: hairline }]} />
            <Text style={[styles.sectionTitle, { color: primaryText }]}>Languages</Text>
            <Text style={[styles.bioText, { color: secondaryText }]}>
              {displayLangs.length > 0 ? displayLangs.join('  •  ') : 'English'}
            </Text>

            {(socialLinks.length > 0 || videoWorkLinks.length > 0) && (
              <>
                <View style={[styles.divider, { backgroundColor: hairline }]} />
                <Text style={[styles.sectionTitle, { color: primaryText }]}>Links & Work Videos</Text>
                <View style={{ gap: 8 }}>
                  {socialLinks.map((lnk, idx) => (
                    <TouchableOpacity
                      key={`soc_${idx}`}
                      style={[
                        styles.linkRowBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                      onPress={() => openSafeUrl(lnk)}
                    >
                      <Text style={[styles.linkRowTxt, { color: primaryText }]}>
                        🔗 {formatLinkLabel(lnk, false)}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                  ))}
                  {videoWorkLinks.map((vlnk, idx) => (
                    <TouchableOpacity
                      key={`vid_${idx}`}
                      style={[
                        styles.linkRowBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                      onPress={() => openSafeUrl(vlnk)}
                    >
                      <Text style={[styles.linkRowTxt, { color: primaryText }]}>
                        🎬 {formatLinkLabel(vlnk, true)}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>

          {/* Areas Covered */}
          {coverageDistricts.length > 0 && (
            <View
              style={[
                styles.aboutSection,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: hairline,
                  borderBottomColor: hairline,
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: primaryText }]}>
                Areas Covered ({profile.service_state || 'Malaysia'})
              </Text>
              <View style={styles.skillsWrapper}>
                {coverageDistricts.map((area: string, idx: number) => (
                  <View
                    key={idx}
                    style={[
                      styles.areaBadge,
                      { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.areaBadgeTxt, { color: primaryText }]}>📍 {area}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Business License & Training */}
          {showLicenseSection && (
            <View
              style={[
                styles.aboutSection,
                {
                  backgroundColor: colors.surface,
                  borderTopColor: hairline,
                  borderBottomColor: hairline,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
                  Business License & Training
                </Text>

                {isLicenseVerified ? (
                  <View style={[styles.statusPill, { backgroundColor: colors.successSoft }]}>
                    <Text style={[styles.statusPillTxt, { color: colors.success }]}>✓ VERIFIED</Text>
                  </View>
                ) : isOwner ? (
                  <View
                    style={[
                      styles.fiverrReviewPill,
                      { backgroundColor: isDark ? '#27272C' : '#F1F2F4' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fiverrReviewPillTxt,
                        { color: isDark ? '#A1A1AA' : '#404145' },
                      ]}
                    >
                      In review
                    </Text>
                  </View>
                ) : null}
              </View>

              {(isLicenseVerified || isOwner) && profile.license_type ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • License Type: {profile.license_type}
                </Text>
              ) : null}

              {(isLicenseVerified || isOwner) && profile.certifications ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • Registration No: {profile.certifications}
                </Text>
              ) : null}

              {profile.education ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • Training / Certificate: {profile.education}
                </Text>
              ) : null}

              {profile.license_doc_url && (isLicenseVerified || isOwner) ? (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={[
                    styles.licensePreviewCard,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
                  ]}
                  onPress={() =>
                    openWatermarkedLightbox(
                      [profile.license_doc_url],
                      0,
                      `${sellerName} · ${profile.license_type || 'Business License'}`
                    )
                  }
                >
                  <Image source={{ uri: profile.license_doc_url }} style={styles.licensePreviewImg} />
                  <FiveMinuteWatermark />
                  <View style={styles.licensePreviewFooter}>
                    <Text style={styles.licensePreviewFooterTxt}>
                      Tap to view document
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </>
      )}

      {services.length > 0 && (
        <View style={styles.packagesSectionHeader}>
          <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
            Service Packages ({services.length})
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      <View
        style={[
          styles.topNav,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        <View style={styles.topNavInner}>
          <TouchableOpacity onPress={handleSafeBack} style={styles.backBtn}>
            <Text style={[styles.backTxt, { color: primaryText }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.topBarTitle, { color: primaryText }]} numberOfLines={1}>
            {sellerName}
          </Text>
          <TouchableOpacity
            style={[
              styles.shareBtn,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
            onPress={handleShareProfile}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: primaryText }}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      {bannerMsg && (
        <View style={styles.toastBar}>
          <Text style={styles.toastTxt}>{bannerMsg}</Text>
        </View>
      )}

      <FlatList
        key={`packages_grid_${numCols}`}
        data={services}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        numColumns={numCols}
        columnWrapperStyle={numCols > 1 ? styles.listRow : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          activeSectionTab === 'packages' ? (
            <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 }}>
              <Text style={{ fontSize: 30, marginBottom: 8 }}>📦</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: secondaryText, textAlign: 'center' }}>
                No fixed packages listed yet. Tap Message above to request a custom quote.
              </Text>
            </View>
          ) : null
        }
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
                !isDark && styles.cardShadowLight,
              ]}
              activeOpacity={0.92}
              onPress={() => router.push({ pathname: '/service-detail', params: { id: item.id } })}
            >
              <View style={styles.productCoverWrap}>
                {safeImgs.length > 0 ? (
                  <>
                    <Image source={{ uri: safeImgs[0] }} style={styles.productCoverImg} />
                    <AntiSaveMediaShield />
                  </>
                ) : (
                  <View
                    style={[
                      styles.productCoverImg,
                      { backgroundColor: colors.brandSoft, justifyContent: 'center', alignItems: 'center' },
                    ]}
                  >
                    <Text style={{ color: '#D97706', fontSize: 22 }}>⚡️</Text>
                  </View>
                )}
              </View>
              <View style={styles.productCardContent}>
                <Text style={[styles.productTitleText, { color: primaryText }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={styles.priceRowCard}>
                  <View style={styles.ratingRowCard}>
                    <Text style={[styles.starIconCard, { color: primaryText }]}>★</Text>
                    <Text style={[styles.ratingScoreCard, { color: primaryText }]}>
                      {item.rating || '5.0'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                    <Text style={[styles.fromTxtCard, { color: secondaryText }]}>From</Text>
                    <Text style={[styles.actualPriceCard, { color: colors.accentPrice }]}>
                      MYR {item.price_lite}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Fullscreen Watermarked + Protected Lightbox Modal */}
      <Modal visible={lightboxState.visible} transparent animationType="fade">
        <View
          style={styles.lightboxOverlay}
          // @ts-ignore - web anti-save attributes
          dataSet={{ protectedMedia: 'true' }}
          onContextMenu={blockContextMenu}
        >
          <View style={styles.lightboxTopBar}>
            <Text style={styles.lightboxCaption} numberOfLines={1}>
              {lightboxState.caption}
            </Text>
            <TouchableOpacity
              style={styles.lightboxCloseBtn}
              onPress={() => setLightboxState((prev) => ({ ...prev, visible: false }))}
            >
              <Text style={styles.lightboxCloseTxt}>✕ Close</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.lightboxImageFrame}>
            {lightboxState.images[lightboxState.index] ? (
              <>
                <Image
                  source={{ uri: lightboxState.images[lightboxState.index] }}
                  style={styles.lightboxImg}
                  resizeMode="contain"
                />
                <FiveMinuteWatermark large />
              </>
            ) : null}

            {lightboxState.images.length > 1 && (
              <>
                <TouchableOpacity
                  style={[styles.lightboxNavBtn, { left: 12 }]}
                  onPress={() =>
                    setLightboxState((prev) => ({
                      ...prev,
                      index: (prev.index - 1 + prev.images.length) % prev.images.length,
                    }))
                  }
                >
                  <Text style={styles.lightboxNavTxt}>‹</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.lightboxNavBtn, { right: 12 }]}
                  onPress={() =>
                    setLightboxState((prev) => ({
                      ...prev,
                      index: (prev.index + 1) % prev.images.length,
                    }))
                  }
                >
                  <Text style={styles.lightboxNavTxt}>›</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { borderBottomWidth: 1, zIndex: 10 },
  topNavInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    width: '100%',
  },
  backBtn: { paddingVertical: 5, minWidth: 60 },
  backTxt: { fontSize: 15, fontWeight: '700' },
  topBarTitle: { fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' },
  shareBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 60,
    alignItems: 'center',
  },
  toastBar: { backgroundColor: '#18181B', padding: 10, alignItems: 'center' },
  toastTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800' },

  headerSection: { paddingBottom: 8 },
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 22,
    borderBottomWidth: 1,
  },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatarClip: {
    width: 92,
    height: 92,
    borderRadius: 46,
    overflow: 'hidden',
    position: 'relative',
  },
  avatar: { width: 92, height: 92, borderRadius: 46, borderWidth: 2, borderColor: '#FDCB02' },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: { fontSize: 32, fontWeight: '800' },
  onlineDot: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#22C55E',
    borderWidth: 3,
    zIndex: 5,
  },
  name: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3, marginBottom: 4, textAlign: 'center' },
  tagline: { fontSize: 14, fontWeight: '400', marginBottom: 10, textAlign: 'center', lineHeight: 20 },
  badgesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  proPill: {
    backgroundColor: '#18181B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proPillTxt: { fontSize: 10, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.4 },
  verifiedPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  verifiedPillTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  categoryQuoteStrip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  catStripTxt: { fontSize: 12, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  star: { color: '#F59E0B', fontSize: 15, marginRight: 4, marginTop: -1 },
  ratingScore: { fontSize: 14, fontWeight: '800', marginRight: 5 },
  ratingCount: { fontSize: 13, fontWeight: '500' },

  visitorCtaRow: { width: '100%', gap: 10 },
  visitorCtaRowWide: { flexDirection: 'row' },
  whatsappDirectBtn: {
    backgroundColor: '#25D366',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappDirectTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  contactBtn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBtnTxt: { fontSize: 15, fontWeight: '800' },
  editBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  editBtnTxt: { fontSize: 13, fontWeight: '700' },
  ownerUpgradeBanner: {
    backgroundColor: '#18181B',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FDCB02',
    alignItems: 'center',
  },
  ownerUpgradeTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800', textAlign: 'center' },

  sectionTabsBar: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    gap: 24,
  },
  sectionTabBtn: {
    paddingVertical: 13,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  sectionTabTxt: {
    fontSize: 14,
    fontWeight: '500',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 6,
    marginBottom: 10,
    borderBottomWidth: 1,
  },
  statBox: { width: '50%', marginBottom: 14, paddingRight: 10 },
  statLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4, marginBottom: 3 },
  statValue: { fontSize: 14, fontWeight: '700' },

  fiverrReviewPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  fiverrReviewPillTxt: {
    fontSize: 12,
    fontWeight: '600',
  },
  ownerReviewSubTxt: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 5,
  },

  aboutSection: {
    paddingHorizontal: 18,
    paddingVertical: 20,
    marginBottom: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  sectionHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tapHintTxt: { fontSize: 12, fontWeight: '500' },
  sectionTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2, marginBottom: 10 },
  bioText: { fontSize: 14, lineHeight: 22, fontWeight: '400' },
  divider: { height: 1, marginVertical: 18 },

  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  galleryItem: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },

  antiSaveShield: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    zIndex: 4,
  },

  watermarkLayer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    zIndex: 4,
  },
  watermarkCenterWrap: {
    transform: [{ rotate: '-22deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkDiagTxt: {
    fontSize: 18,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.30)',
    letterSpacing: 0.6,
    textShadowColor: 'rgba(0, 0, 0, 0.16)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  watermarkDiagTxtLarge: {
    fontSize: 32,
    color: 'rgba(255, 255, 255, 0.26)',
  },
  watermarkCornerBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(24, 24, 27, 0.38)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  watermarkCornerBadgeLarge: {
    bottom: 14,
    right: 14,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  watermarkCornerTxt: {
    fontSize: 9,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  watermarkCornerTxtLarge: {
    fontSize: 12,
  },

  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  skillTxt: { fontSize: 13, fontWeight: '500' },
  areaBadge: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  areaBadgeTxt: { fontSize: 12, fontWeight: '500' },

  linkRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
  },
  linkRowTxt: { fontSize: 14, fontWeight: '600' },

  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  statusPillTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },

  licensePreviewCard: {
    marginTop: 14,
    width: '100%',
    maxWidth: 420,
    height: 190,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  licensePreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  licensePreviewFooter: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(24, 24, 27, 0.55)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    zIndex: 5,
  },
  licensePreviewFooterTxt: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },

  packagesSectionHeader: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  listContent: { paddingBottom: 130, width: '100%' },
  listRow: { paddingHorizontal: 18, justifyContent: 'space-between', marginBottom: 12 },
  productCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  productCoverWrap: {
    width: '100%',
    aspectRatio: 1.48,
    position: 'relative',
  },
  productCoverImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  productCardContent: { padding: 12 },
  productTitleText: { fontSize: 14, fontWeight: '500', lineHeight: 19, height: 38, marginBottom: 10 },
  priceRowCard: {
    borderTopWidth: 1,
    paddingTop: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  ratingRowCard: { flexDirection: 'row', alignItems: 'center' },
  starIconCard: { fontSize: 12, marginRight: 3 },
  ratingScoreCard: { fontSize: 12, fontWeight: '700' },
  fromTxtCard: { fontSize: 11, fontWeight: '400' },
  actualPriceCard: { fontSize: 15, fontWeight: '800' },

  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  lightboxTopBar: {
    position: 'absolute',
    top: 44,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 30,
    gap: 12,
  },
  lightboxCaption: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  lightboxCloseBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  lightboxCloseTxt: { fontSize: 13, fontWeight: '800', color: '#18181B' },
  lightboxImageFrame: {
    width: '100%',
    height: '74%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImg: { width: '100%', height: '100%' },
  lightboxNavBtn: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 25,
  },
  lightboxNavTxt: {
    fontSize: 24,
    fontWeight: '800',
    color: '#18181B',
    marginTop: -2,
  },
});