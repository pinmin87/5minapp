// app/public-profile.tsx (Public Preview Mode + Removed Top Rating Row & Overview Reviews Section + Kept Reviews Tab + Unified Portfolio Photo/Video & Social Links Labels + Compact Centered Action Pills + Cloud Save + Pro Gating Preserved)
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  deleteProviderReview,
  fetchProviderReviews,
  fetchSavedPackageIds,
  fetchSavedProviderIds,
  isProviderSavedLocally,
  ProviderReview,
  saveProviderReview,
  showFeedback,
  subscribeSavedChanges,
  toggleSavePackage,
  toggleSaveProvider,
} from '../lib/savedAndReviews';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';
import { parsePortfolioBuckets } from './become-seller';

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
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'Instagram';
  if (lower.includes('tiktok.com')) return isVideo ? 'Watch TikTok Video' : 'TikTok';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return isVideo ? 'Watch YouTube Video' : 'YouTube';
  if (lower.includes('drive.google.com')) return isVideo ? 'Watch Google Drive Video' : 'Google Drive';
  if (isVideo) return `Video: ${url.replace(/^https?:\/\//i, '').slice(0, 32)}`;
  return url.replace(/^https?:\/\//i, '').slice(0, 38);
};

const formatReviewDate = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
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

function StarIcon({ filled, size = 16, color }: { filled: boolean; size?: number; color: string }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: filled ? color : 'none',
        stroke: color,
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block', flexShrink: 0 },
      },
      createElement('polygon' as any, {
        points:
          '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2',
      })
    );
  }
  return (
    <Text style={{ fontSize: size + 1, color, lineHeight: size + 2 }}>
      {filled ? '★\uFE0E' : '☆'}
    </Text>
  );
}

function HeartIcon({
  saved,
  size = 16,
  color,
  fillColor,
  dropShadow = false,
}: {
  saved: boolean;
  size?: number;
  color: string;
  fillColor?: string;
  dropShadow?: boolean;
}) {
  if (Platform.OS === 'web') {
    const resolvedFill = fillColor !== undefined ? fillColor : saved ? color : 'none';
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: resolvedFill,
        stroke: color,
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: {
          display: 'block',
          flexShrink: 0,
          ...(dropShadow ? { filter: 'drop-shadow(0 1px 2.5px rgba(0,0,0,0.35))' } : {}),
        },
      },
      createElement('path' as any, {
        d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
      })
    );
  }
  return (
    <Text
      style={[
        { fontSize: size + 1, color, lineHeight: size + 2 },
        dropShadow && {
          textShadowColor: 'rgba(0,0,0,0.45)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 3,
        },
      ]}
    >
      {saved ? '♥\uFE0E' : '♡'}
    </Text>
  );
}

export default function PublicProfileScreen() {
  const { id, preview } = useLocalSearchParams();
  const providerId = Array.isArray(id) ? String(id[0] || '') : String(id || '');
  const previewParam = Array.isArray(preview) ? String(preview[0] || '') : String(preview || '');
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  const safeWidth = width > 0 ? width : 390;
  const isDesktop = safeWidth >= 1024;
  const isTablet = safeWidth >= 768 && safeWidth < 1024;
  const numCols = isDesktop ? 4 : isTablet ? 3 : 2;
  const horizontalPad = 18;
  const cardGap = 12;
  const cardWidth = Math.max(
    140,
    Math.floor((safeWidth - horizontalPad * 2 - cardGap * (numCols - 1)) / numCols)
  );
  const galleryCardHeight = Math.round(cardWidth * 0.78);

  const [profile, setProfile] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isPublicPreview, setIsPublicPreview] = useState(previewParam === 'public');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [activeSectionTab, setActiveSectionTab] = useState<'all' | 'reviews' | 'packages'>('all');

  useEffect(() => {
    setIsPublicPreview(previewParam === 'public');
  }, [previewParam]);

  // Cloud Saved Provider & Package state
  const [isProviderSaved, setIsProviderSaved] = useState(false);
  const [savedPackageIds, setSavedPackageIds] = useState<Set<string>>(new Set());
  const savingProviderRef = useRef(false);
  const savingPackageIdsRef = useRef<Set<string>>(new Set());

  // Reviews & Star Ratings state
  const [reviews, setReviews] = useState<ProviderReview[]>([]);
  const [avgRating, setAvgRating] = useState<number>(0);
  const [reviewCount, setReviewCount] = useState<number>(0);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(false);
  const [editingReview, setEditingReview] = useState<boolean>(false);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftComment, setDraftComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [deletingReview, setDeletingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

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

  // Only the actual profile owner can enter public preview mode
  const isActualOwner = Boolean(currentUserId && providerId && currentUserId === providerId);
  const isPreviewMode = isActualOwner && isPublicPreview;
  const isOwner = isActualOwner && !isPreviewMode;

  const myReview = useMemo(
    () => (currentUserId ? reviews.find((r) => r.buyer_id === currentUserId) || null : null),
    [reviews, currentUserId]
  );

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const star = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0)));
      counts[star] += 1;
    });
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: reviews.length > 0 ? Math.round((counts[star] / reviews.length) * 100) : 0,
    }));
  }, [reviews]);

  const toastTimerRef = useRef<any>(null);
  const showToast = useCallback((msg: string) => {
    setBannerMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setBannerMsg(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const syncSavedState = useCallback(async () => {
    if (!providerId) return;
    setIsProviderSaved(isProviderSavedLocally(providerId));
    try {
      const [provIds, pkgIds] = await Promise.all([
        fetchSavedProviderIds(),
        fetchSavedPackageIds(),
      ]);
      setIsProviderSaved(provIds.has(providerId));
      setSavedPackageIds(pkgIds);
    } catch {}
  }, [providerId]);

  const loadReviews = useCallback(
    async (silent = false) => {
      if (!providerId) return;
      if (!silent) setReviewsLoading(true);
      try {
        const res = await fetchProviderReviews(providerId);
        if (!res.error) {
          setReviews(res.reviews);
          setAvgRating(res.averageRating);
          setReviewCount(res.reviewCount);
          setProfile((prev: any) =>
            prev ? { ...prev, rating: res.averageRating, review_count: res.reviewCount } : prev
          );
        }
      } finally {
        if (!silent) setReviewsLoading(false);
      }
    },
    [providerId]
  );

  useEffect(() => {
    let active = true;
    async function fetchProfileAndServices() {
      if (!providerId) {
        if (active) setLoading(false);
        return;
      }
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (active) {
          setCurrentUserId(session?.user?.id || null);
        }

        const [profileRes, servicesRes, revRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', providerId).single(),
          supabase
            .from('services')
            .select('*')
            .eq('seller_id', providerId)
            .order('created_at', { ascending: false }),
          fetchProviderReviews(providerId),
        ]);

        if (profileRes.error) throw profileRes.error;
        if (!active) return;

        const pData = profileRes.data;
        if (!revRes.error) {
          setReviews(revRes.reviews);
          setAvgRating(revRes.averageRating);
          setReviewCount(revRes.reviewCount);
          setProfile({
            ...pData,
            rating: revRes.averageRating,
            review_count: revRes.reviewCount,
          });
        } else {
          setProfile(pData);
          setAvgRating(Number(pData?.rating || 0));
          setReviewCount(Number(pData?.review_count || 0));
        }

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
        if (active) setLoading(false);
      }
    }
    fetchProfileAndServices();
    return () => {
      active = false;
    };
  }, [providerId]);

  useEffect(() => {
    syncSavedState();
    const unsubSaved = subscribeSavedChanges(() => {
      syncSavedState();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUserId(session?.user?.id || null);
      syncSavedState();
    });
    return () => {
      unsubSaved();
      subscription.unsubscribe();
    };
  }, [syncSavedState]);

  useFocusEffect(
    useCallback(() => {
      syncSavedState();
      if (!loading && providerId) {
        loadReviews(true);
      }
    }, [syncSavedState, loadReviews, loading, providerId])
  );

  const handleExitPreview = () => {
    if (previewParam === 'public' && navigation.canGoBack()) {
      router.back();
      return;
    }
    setIsPublicPreview(false);
  };

  const handleToggleSaveProvider = useCallback(async () => {
    if (isPreviewMode || isActualOwner) {
      showToast('Preview mode: Buyers tap here to save your profile.');
      return;
    }
    if (!providerId || savingProviderRef.current) return;
    const next = !isProviderSaved;
    savingProviderRef.current = true;
    setIsProviderSaved(next);

    try {
      const res = await toggleSaveProvider(providerId, next);
      if (!res.ok) {
        setIsProviderSaved(!next);
        showFeedback(
          res.requiresAuth ? 'Sign In Required' : 'Could Not Save',
          res.error || 'Please try again.'
        );
      } else {
        showToast(next ? 'Provider saved to Favorites' : 'Removed from Favorites');
      }
    } catch (err: any) {
      setIsProviderSaved(!next);
      showFeedback('Could Not Save', err?.message || 'Please try again.');
    } finally {
      savingProviderRef.current = false;
    }
  }, [isPreviewMode, isActualOwner, providerId, isProviderSaved, showToast]);

  const handleToggleSavePackage = useCallback(
    async (serviceId: string) => {
      if (isPreviewMode || isActualOwner) {
        showToast('Preview mode: Buyers tap here to save this package.');
        return;
      }
      if (!serviceId || savingPackageIdsRef.current.has(serviceId)) return;
      const nextSaved = !savedPackageIds.has(serviceId);
      savingPackageIdsRef.current.add(serviceId);

      setSavedPackageIds((prev) => {
        const next = new Set(prev);
        if (nextSaved) next.add(serviceId);
        else next.delete(serviceId);
        return next;
      });

      try {
        const res = await toggleSavePackage(serviceId, nextSaved);
        if (!res.ok) {
          setSavedPackageIds((prev) => {
            const revert = new Set(prev);
            if (nextSaved) revert.delete(serviceId);
            else revert.add(serviceId);
            return revert;
          });
          showFeedback(
            res.requiresAuth ? 'Sign In Required' : 'Could Not Save',
            res.error || 'Please try again.'
          );
        } else {
          showToast(nextSaved ? 'Package saved to Favorites' : 'Package removed from Favorites');
        }
      } catch (err: any) {
        setSavedPackageIds((prev) => {
          const revert = new Set(prev);
          if (nextSaved) revert.delete(serviceId);
          else revert.add(serviceId);
          return revert;
        });
        showFeedback('Could Not Save', err?.message || 'Please try again.');
      } finally {
        savingPackageIdsRef.current.delete(serviceId);
      }
    },
    [isPreviewMode, isActualOwner, savedPackageIds, showToast]
  );

  const handleStartEditReview = () => {
    setReviewError(null);
    setDraftRating(myReview?.rating || 5);
    setDraftComment(myReview?.comment || '');
    setEditingReview(true);
  };

  const handleSubmitReview = async () => {
    if (isPreviewMode || isActualOwner) {
      showToast('Preview mode: You cannot review your own profile.');
      return;
    }
    if (!providerId || submittingReview) return;
    setReviewError(null);
    setSubmittingReview(true);
    try {
      const res = await saveProviderReview({
        providerId,
        rating: draftRating,
        comment: draftComment,
      });
      if (!res.ok) {
        if (res.requiresAuth) {
          showFeedback('Sign In Required', res.error || 'Please sign in first to submit a review.');
        } else {
          setReviewError(res.error || 'Could not save your review.');
        }
        return;
      }
      setEditingReview(false);
      await loadReviews(true);
      showToast(myReview ? 'Your review has been updated!' : 'Thank you! Review posted.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const performDeleteReview = async () => {
    if (isPreviewMode || isActualOwner) return;
    if (!providerId || deletingReview) return;
    setReviewError(null);
    setDeletingReview(true);
    try {
      const res = await deleteProviderReview(providerId);
      if (!res.ok) {
        setReviewError(res.error || 'Could not delete your review.');
        return;
      }
      setEditingReview(false);
      setDraftRating(5);
      setDraftComment('');
      await loadReviews(true);
      showToast('Your review was deleted.');
    } finally {
      setDeletingReview(false);
    }
  };

  const handleConfirmDeleteReview = () => {
    if (isPreviewMode || isActualOwner) return;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Delete your rating and comment for this provider?')) {
        performDeleteReview();
      }
      return;
    }
    Alert.alert('Delete Review', 'Delete your rating and comment for this provider?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: performDeleteReview },
    ]);
  };

  // Core Subscription Flag: Unsubscribed providers cannot expose phone/WhatsApp, Portfolio (Photo/Video), Social & Website Links, or Verification
  const isPro = !!profile?.is_subscribed;
  const sellerName = profile?.display_name || profile?.full_name || 'Service Provider';
  const cleanWa = normalizeWhatsAppNumber(profile?.whatsapp_number || '');
  const hasWhatsAppDirect = isPro && cleanWa.length >= 8;

  const handleOpenWhatsApp = () => {
    if (!hasWhatsAppDirect) return;
    if (isPreviewMode) {
      showToast(`Preview mode: Opens WhatsApp (+${cleanWa}) for buyers.`);
      return;
    }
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
        ? `${window.location.origin}/public-profile?id=${providerId}`
        : `https://5minapp.vercel.app/public-profile?id=${providerId}`;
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
    if (isPreviewMode || isActualOwner) {
      showToast('Preview mode: Buyers tap here to start an in-app chat.');
      return;
    }
    if (contacting) return;
    setContacting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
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
        .eq('seller_id', providerId)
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
              seller_id: providerId,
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
  const mutedStarColor = isDark ? '#52525B' : '#CBD5E1';
  const activeStarColor = '#F59E0B';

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

  // Extract Approved vs Pending work photos (only displayed publicly if isPro is true)
  const { approved: approvedWorkGallery, pending: pendingWorkGallery } = parsePortfolioBuckets(profile);
  const totalSavedWorkPhotos = approvedWorkGallery.length + pendingWorkGallery.length;

  // Verification is strictly gated by Pro subscription
  const effectiveLicenseVerified = isPro && !!profile.license_verified;

  // External Social/Website & Video Links (only displayed publicly if isPro is true)
  const socialLinks = parseLinksList(profile.portfolio_website);
  const videoWorkLinks = parseLinksList(profile.intro_video);
  const hasAnyExternalLinks = socialLinks.length > 0 || videoWorkLinks.length > 0;

  const categoryDisplay = [profile.primary_category, profile.sub_category].filter(Boolean).join(' › ');
  const servicesOfferedText =
    profile.services_offered ||
    (categoryDisplay ? `${categoryDisplay}${displaySkills.length > 0 ? ` — ${displaySkills.join(', ')}` : ''}` : '');

  const hasPublicLicenseInfo =
    effectiveLicenseVerified && (profile.license_type || profile.certifications || profile.license_doc_url);
  const hasTrainingInfo = !!profile.education;
  const showLicenseSection = isOwner
    ? !!(profile.certifications || profile.license_doc_url || profile.education)
    : !!(hasPublicLicenseInfo || hasTrainingInfo);

  const hasReviews = reviewCount > 0 && avgRating > 0;
  const displayProviderSaved = isPreviewMode ? false : isProviderSaved;

  const renderReviewsSection = () => (
    <View
      key="reviews-section"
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
          Reviews ({reviewCount})
        </Text>
        {hasReviews ? (
          <View style={styles.reviewHeaderAvgRow}>
            <StarIcon filled size={15} color={activeStarColor} />
            <Text style={[styles.reviewHeaderAvgTxt, { color: primaryText }]}>
              {avgRating.toFixed(1)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Rating Summary & 5 -> 1 Star Distribution */}
      <View
        style={[
          styles.ratingSummaryBox,
          {
            backgroundColor: isDark ? colors.surfaceElevated : '#FAFAFA',
            borderColor: hairline,
          },
        ]}
      >
        <View style={styles.ratingSummaryLeft}>
          <Text style={[styles.ratingBigNum, { color: primaryText }]}>
            {hasReviews ? avgRating.toFixed(1) : 'New'}
          </Text>
          <View style={styles.ratingStarsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <StarIcon
                key={star}
                filled={hasReviews && star <= Math.round(avgRating)}
                size={14}
                color={hasReviews && star <= Math.round(avgRating) ? activeStarColor : mutedStarColor}
              />
            ))}
          </View>
          <Text style={[styles.ratingSummaryCount, { color: secondaryText }]}>
            {reviewCount === 1 ? '1 review' : `${reviewCount} reviews`}
          </Text>
        </View>

        <View style={styles.ratingBarsCol}>
          {ratingBreakdown.map((row) => (
            <View key={row.star} style={styles.ratingBarRow}>
              <Text style={[styles.ratingBarLabel, { color: secondaryText }]}>{row.star}★</Text>
              <View
                style={[
                  styles.ratingBarTrack,
                  { backgroundColor: isDark ? '#27272C' : '#E4E4E7' },
                ]}
              >
                <View
                  style={[
                    styles.ratingBarFill,
                    {
                      width: `${row.pct}%` as any,
                      backgroundColor: activeStarColor,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.ratingBarCount, { color: colors.textMuted }]}>{row.count}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Visitor Review Composer / Preview Notice / Existing Review Actions */}
      {!isOwner && (
        <View
          key="review-composer"
          style={[
            styles.composerCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          {isPreviewMode ? (
            <View style={styles.previewComposerBox}>
              <Text style={[styles.previewComposerTxt, { color: secondaryText }]}>
                👁 Preview mode: Buyers will see the star rating & comment form here to review your service.
              </Text>
            </View>
          ) : !currentUserId ? (
            <View style={styles.signInPromptRow}>
              <Text style={[styles.signInPromptTxt, { color: secondaryText }]}>
                Sign in to give a star rating and leave a comment.
              </Text>
              <TouchableOpacity
                style={[styles.signInPromptBtn, { backgroundColor: colors.brand }]}
                onPress={() => router.push('/(tabs)/two')}
              >
                <Text style={[styles.signInPromptBtnTxt, { color: colors.brandText }]}>
                  Sign In
                </Text>
              </TouchableOpacity>
            </View>
          ) : myReview && !editingReview ? (
            <View style={styles.myReviewBanner}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.myReviewTitle, { color: primaryText }]}>Your review</Text>
                <View style={[styles.ratingStarsRow, { marginTop: 4 }]}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <StarIcon
                      key={star}
                      filled={star <= myReview.rating}
                      size={14}
                      color={star <= myReview.rating ? activeStarColor : mutedStarColor}
                    />
                  ))}
                  <Text style={[styles.myReviewMeta, { color: colors.textMuted }]}>
                    {formatReviewDate(myReview.updated_at || myReview.created_at)}
                  </Text>
                </View>
                {myReview.comment ? (
                  <Text style={[styles.myReviewComment, { color: secondaryText }]}>
                    {myReview.comment}
                  </Text>
                ) : (
                  <Text style={[styles.emptyCommentTxt, { color: colors.textMuted }]}>
                    Rated without a written comment.
                  </Text>
                )}
              </View>

              <View style={styles.myReviewBtns}>
                <TouchableOpacity
                  style={[
                    styles.miniOutlineBtn,
                    { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
                  ]}
                  onPress={handleStartEditReview}
                >
                  <Text style={[styles.miniOutlineBtnTxt, { color: primaryText }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.miniOutlineBtn,
                    { borderColor: 'rgba(239,68,68,0.35)', backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2' },
                  ]}
                  disabled={deletingReview}
                  onPress={handleConfirmDeleteReview}
                >
                  <Text style={[styles.miniOutlineBtnTxt, { color: '#DC2626' }]}>
                    {deletingReview ? '...' : 'Delete'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View>
              <Text style={[styles.composerTitle, { color: primaryText }]}>
                {myReview ? 'Edit your rating & comment' : `Rate ${sellerName}`}
              </Text>

              <View style={styles.starPickerRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    activeOpacity={0.75}
                    onPress={() => setDraftRating(star)}
                    style={styles.starPickerBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Rate ${star} out of 5 stars`}
                  >
                    <StarIcon
                      filled={star <= draftRating}
                      size={26}
                      color={star <= draftRating ? '#FDCB02' : mutedStarColor}
                    />
                  </TouchableOpacity>
                ))}
                <Text style={[styles.starPickerScoreTxt, { color: secondaryText }]}>
                  {draftRating} / 5
                </Text>
              </View>

              <TextInput
                key="provider-review-input"
                style={[
                  styles.reviewInput,
                  {
                    backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                    borderColor: colors.borderStrong,
                    color: primaryText,
                  },
                ]}
                placeholder="Share your experience with this provider (optional, up to 1000 chars)..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={1000}
                value={draftComment}
                onChangeText={(txt) => {
                  setDraftComment(txt);
                  if (reviewError) setReviewError(null);
                }}
              />

              <View style={styles.composerMetaRow}>
                <Text style={[styles.charCounterTxt, { color: colors.textMuted }]}>
                  {draftComment.length}/1000
                </Text>
                {reviewError ? (
                  <Text style={styles.reviewErrorTxt}>{reviewError}</Text>
                ) : null}
              </View>

              <View style={styles.composerActionsRow}>
                <TouchableOpacity
                  style={[styles.reviewSubmitBtn, { backgroundColor: colors.brand }]}
                  disabled={submittingReview}
                  onPress={handleSubmitReview}
                >
                  {submittingReview ? (
                    <ActivityIndicator size="small" color={colors.brandText} />
                  ) : (
                    <Text style={[styles.reviewSubmitBtnTxt, { color: colors.brandText }]}>
                      {myReview ? 'Update Review' : 'Post Review'}
                    </Text>
                  )}
                </TouchableOpacity>

                {myReview ? (
                  <TouchableOpacity
                    style={[
                      styles.reviewCancelBtn,
                      { borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted },
                    ]}
                    onPress={() => {
                      setEditingReview(false);
                      setReviewError(null);
                    }}
                  >
                    <Text style={[styles.reviewCancelBtnTxt, { color: secondaryText }]}>Cancel</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Public Reviews List */}
      {reviewsLoading ? (
        <ActivityIndicator size="small" color={colors.brand} style={{ marginVertical: 18 }} />
      ) : reviews.length === 0 ? (
        <View style={styles.noReviewsBox}>
          <Text style={[styles.noReviewsTxt, { color: secondaryText }]}>
            No reviews yet. Be the first buyer to rate this provider!
          </Text>
        </View>
      ) : (
        <View style={styles.reviewsListWrap}>
          {reviews.map((rev, idx) => {
            const reviewerName =
              rev.buyer?.display_name || rev.buyer?.full_name || '5minute Buyer';
            const isMine = !isPreviewMode && Boolean(currentUserId && rev.buyer_id === currentUserId);
            const wasEdited =
              Boolean(rev.updated_at && rev.created_at) &&
              Math.abs(new Date(rev.updated_at!).getTime() - new Date(rev.created_at).getTime()) >
                5000;

            return (
              <View
                key={rev.id}
                style={[
                  styles.reviewItemRow,
                  idx < reviews.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                ]}
              >
                <View style={styles.reviewItemHeader}>
                  {rev.buyer?.avatar_url ? (
                    <Image source={{ uri: rev.buyer.avatar_url }} style={styles.reviewerAvatar} />
                  ) : (
                    <View
                      style={[
                        styles.reviewerAvatarFallback,
                        { backgroundColor: isDark ? '#27272C' : '#EFEFEF' },
                      ]}
                    >
                      <Text style={[styles.reviewerInitial, { color: primaryText }]}>
                        {reviewerName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.reviewerNameRow}>
                      <Text style={[styles.reviewerNameTxt, { color: primaryText }]} numberOfLines={1}>
                        {reviewerName}
                      </Text>
                      {isMine ? (
                        <View
                          style={[
                            styles.youTagPill,
                            { backgroundColor: colors.brandSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.youTagTxt,
                              { color: isDark ? colors.brand : '#18181B' },
                            ]}
                          >
                            You
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.reviewItemStarsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <StarIcon
                          key={star}
                          filled={star <= rev.rating}
                          size={12.5}
                          color={star <= rev.rating ? activeStarColor : mutedStarColor}
                        />
                      ))}
                      <Text style={[styles.reviewDateTxt, { color: colors.textMuted }]}>
                        {formatReviewDate(rev.updated_at || rev.created_at)}
                        {wasEdited ? ' · edited' : ''}
                      </Text>
                    </View>
                  </View>
                </View>

                {rev.comment ? (
                  <Text style={[styles.reviewBodyTxt, { color: secondaryText }]}>
                    {rev.comment}
                  </Text>
                ) : (
                  <Text style={[styles.emptyCommentTxt, { color: colors.textMuted }]}>
                    Rated {rev.rating} stars without a comment.
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  const renderHeader = () => (
    <View style={[styles.headerSection, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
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

        {/* Badges only shown for Pro / Verified Pro providers */}
        {(isPro || effectiveLicenseVerified) && (
          <View style={styles.badgesWrap}>
            {isPro && (
              <View style={styles.proPill}>
                <Text style={styles.proPillTxt}>👑 PRO PROVIDER</Text>
              </View>
            )}
            {effectiveLicenseVerified && (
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

        {/* Compact Centered Action Pills */}
        {isOwner ? (
          <View style={styles.ownerActionsWrap}>
            <View style={styles.actionPillRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.actionPill,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.borderStrong,
                  },
                ]}
                onPress={() => router.push('/become-seller')}
              >
                <Text style={[styles.actionPillTxt, { color: primaryText }]}>
                  ✏️ Edit Profile
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.actionPill,
                  {
                    backgroundColor: colors.brand,
                    borderColor: colors.brand,
                  },
                ]}
                onPress={() => router.push('/(tabs)/explore')}
              >
                <Text style={[styles.actionPillTxt, { color: colors.brandText, fontWeight: '800' }]}>
                  + Add Package
                </Text>
              </TouchableOpacity>

              {isPro && hasWhatsAppDirect ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`WhatsApp Direct +${cleanWa}`}
                  style={[styles.actionPill, styles.actionPillWhatsapp]}
                  onPress={handleOpenWhatsApp}
                >
                  <Text style={[styles.actionPillTxt, { color: '#FFFFFF', fontWeight: '700' }]}>
                    💬 WhatsApp
                  </Text>
                </TouchableOpacity>
              ) : isPro ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.actionPill, styles.actionPillDark]}
                  onPress={() => router.push('/become-seller')}
                >
                  <Text style={[styles.actionPillTxt, { color: '#FDCB02', fontWeight: '700' }]}>
                    💬 Add WhatsApp
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.actionPill, styles.actionPillDark]}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={[styles.actionPillTxt, { color: '#FDCB02', fontWeight: '700' }]}>
                    👑 Upgrade to Pro
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.actionPillRow}>
            {/* WhatsApp Direct ONLY visible when provider is subscribed (isPro) */}
            {hasWhatsAppDirect && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.actionPill, styles.actionPillWhatsapp]}
                onPress={handleOpenWhatsApp}
              >
                <Text style={[styles.actionPillTxt, { color: '#FFFFFF', fontWeight: '700' }]}>
                  💬 WhatsApp
                </Text>
              </TouchableOpacity>
            )}

            {/* In-App Website Chat is always available for both Free and Pro providers */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.actionPill,
                hasWhatsAppDirect
                  ? {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.borderStrong,
                    }
                  : {
                      backgroundColor: colors.brand,
                      borderColor: colors.brand,
                    },
              ]}
              onPress={handleContactMe}
              disabled={contacting}
            >
              {contacting ? (
                <ActivityIndicator color={hasWhatsAppDirect ? primaryText : colors.brandText} size="small" />
              ) : (
                <Text
                  style={[
                    styles.actionPillTxt,
                    {
                      color: hasWhatsAppDirect ? primaryText : colors.brandText,
                      fontWeight: hasWhatsAppDirect ? '700' : '800',
                    },
                  ]}
                >
                  {hasWhatsAppDirect ? 'Message in App' : 'Chat / Ask for Quote'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Section Tabs: Overview | Reviews | Packages */}
      <View
        style={[
          styles.sectionTabsBar,
          { backgroundColor: colors.surface, borderBottomColor: hairline },
        ]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sectionTabsScroll}>
          {[
            { id: 'all', label: 'Overview' },
            { id: 'reviews', label: `Reviews (${reviewCount})` },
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
        </ScrollView>
      </View>

      {activeSectionTab === 'reviews' && renderReviewsSection()}

      {activeSectionTab === 'all' && (
        <>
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

          {/* Public Approved Portfolio (Photo) (ONLY shown if provider is subscribed to Pro) */}
          {isPro && approvedWorkGallery.length > 0 && (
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
                  Portfolio (Photo) ({approvedWorkGallery.length})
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
                        `${sellerName} · Portfolio (Photo) (${idx + 1}/${approvedWorkGallery.length})`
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

          {/* Owner-Only Newly Added Pending Portfolio (Photo) Card (when Pro) */}
          {isOwner && isPro && pendingWorkGallery.length > 0 && (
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
                  New Portfolio (Photo) ({pendingWorkGallery.length})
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
                        `${sellerName} · Portfolio (Photo) (${idx + 1}/${pendingWorkGallery.length})`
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

          {/* Owner-Only Notice if Unsubscribed Provider Uploaded Portfolio (Photo) */}
          {isOwner && !isPro && totalSavedWorkPhotos > 0 && (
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
                  Portfolio (Photo) ({totalSavedWorkPhotos} saved)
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
                      { color: isDark ? '#FDCB02' : '#404145' },
                    ]}
                  >
                    Pro feature
                  </Text>
                </View>
              </View>
              <Text style={[styles.ownerReviewSubTxt, { color: secondaryText }]}>
                Hidden from visitors on the Free plan. Subscribe to Pro to display your Portfolio (Photo) publicly.
              </Text>
            </View>
          )}

          {/* About {Provider Name} */}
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
              {profile.about || profile.seller_bio || 'Trusted local service provider on 5minute.'}
            </Text>
          </View>

          {/* Services Offered, Service Hours, Main Skills, Languages, Portfolio (Video) & Social Links */}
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
              {servicesOfferedText || 'Message directly in app to discuss your requirements and get a quote.'}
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

            {/* Portfolio (Video): ONLY shown if provider is subscribed (isPro) */}
            {isPro && videoWorkLinks.length > 0 && (
              <>
                <View style={[styles.divider, { backgroundColor: hairline }]} />
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Portfolio (Video) ({videoWorkLinks.length})
                </Text>
                <View style={{ gap: 8 }}>
                  {videoWorkLinks.map((vlnk, idx) => (
                    <TouchableOpacity
                      key={`vid_${idx}`}
                      style={[
                        styles.linkRowBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                      onPress={() => openSafeUrl(vlnk)}
                    >
                      <Text style={[styles.linkRowTxt, { color: primaryText }]} numberOfLines={1}>
                        🎬 {formatLinkLabel(vlnk, true)}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Social & Website Links: ONLY shown if provider is subscribed (isPro) */}
            {isPro && socialLinks.length > 0 && (
              <>
                <View style={[styles.divider, { backgroundColor: hairline }]} />
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Social & Website Links ({socialLinks.length})
                </Text>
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
                      <Text style={[styles.linkRowTxt, { color: primaryText }]} numberOfLines={1}>
                        🔗 {formatLinkLabel(lnk, false)}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontWeight: '700' }}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Owner-only reminder if Free provider entered external links */}
            {isOwner && !isPro && hasAnyExternalLinks && (
              <>
                <View style={[styles.divider, { backgroundColor: hairline }]} />
                <TouchableOpacity
                  style={[
                    styles.linkRowBtn,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={[styles.linkRowTxt, { color: secondaryText, flex: 1 }]}>
                    👑 Portfolio (Video) & Social & Website Links are hidden on Free Plan · Tap to Unlock
                  </Text>
                  <Text style={{ color: primaryText, fontWeight: '700' }}>›</Text>
                </TouchableOpacity>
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

          {/* Business License & Training (Verification strictly requires Pro subscription) */}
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

                {effectiveLicenseVerified ? (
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
                      {isPro ? 'In review' : 'Pro required to verify'}
                    </Text>
                  </View>
                ) : null}
              </View>

              {(effectiveLicenseVerified || isOwner) && profile.license_type ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • License Type: {profile.license_type}
                </Text>
              ) : null}

              {(effectiveLicenseVerified || isOwner) && profile.certifications ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • Registration No: {profile.certifications}
                </Text>
              ) : null}

              {profile.education ? (
                <Text style={[styles.bioText, { color: secondaryText }]}>
                  • Training / Certificate: {profile.education}
                </Text>
              ) : null}

              {profile.license_doc_url && (effectiveLicenseVerified || isOwner) ? (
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

      {activeSectionTab !== 'reviews' && services.length > 0 && (
        <View style={styles.packagesSectionHeader}>
          <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
            Service Packages ({services.length})
          </Text>
        </View>
      )}
    </View>
  );

  const visibleServices = activeSectionTab === 'reviews' ? [] : services;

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
          <View style={styles.topNavActionsRow}>
            {isOwner && (
              <TouchableOpacity
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Preview as public"
                style={[
                  styles.saveTopPill,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setIsPublicPreview(true)}
              >
                <Text style={[styles.saveTopPillTxt, { color: primaryText }]}>
                  👁 Preview
                </Text>
              </TouchableOpacity>
            )}
            {!isOwner && (
              <TouchableOpacity
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={displayProviderSaved ? 'Remove from saved providers' : 'Save provider'}
                accessibilityState={{ selected: displayProviderSaved }}
                style={[
                  styles.saveTopPill,
                  {
                    backgroundColor: displayProviderSaved
                      ? isDark
                        ? 'rgba(239,68,68,0.14)'
                        : '#FEF2F2'
                      : colors.surfaceMuted,
                    borderColor: displayProviderSaved ? 'rgba(239,68,68,0.45)' : colors.border,
                  },
                ]}
                onPress={handleToggleSaveProvider}
              >
                <HeartIcon
                  saved={displayProviderSaved}
                  size={13.5}
                  color={displayProviderSaved ? '#EF4444' : primaryText}
                />
                <Text
                  style={[
                    styles.saveTopPillTxt,
                    { color: displayProviderSaved ? '#EF4444' : primaryText },
                  ]}
                >
                  {displayProviderSaved ? 'Saved' : 'Save'}
                </Text>
              </TouchableOpacity>
            )}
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
      </View>

      {isPreviewMode && (
        <View style={styles.previewBanner}>
          <Text style={styles.previewBannerTxt} numberOfLines={2}>
            👁 Public Preview · Viewing as a buyer (saved info only)
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.previewExitBtn}
            onPress={handleExitPreview}
          >
            <Text style={styles.previewExitBtnTxt}>Exit Preview</Text>
          </TouchableOpacity>
        </View>
      )}

      {bannerMsg && (
        <View style={styles.toastBar}>
          <Text style={styles.toastTxt}>{bannerMsg}</Text>
        </View>
      )}

      <FlatList
        key={`packages_grid_${numCols}`}
        data={visibleServices}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader()}
        keyboardShouldPersistTaps="handled"
        numColumns={numCols}
        columnWrapperStyle={numCols > 1 ? styles.listRow : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          activeSectionTab === 'packages' ? (
            <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 }}>
              <Text style={{ fontSize: 30, marginBottom: 8 }}>📦</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: secondaryText, textAlign: 'center' }}>
                No fixed packages listed yet. Tap Chat above to request a custom quote.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const safeImgs = parseJsonArray(item.image_urls);
          const pkgSaved = isPreviewMode ? false : savedPackageIds.has(String(item.id));
          const svcRating = Number(item.rating ?? 0);
          const hasSvcRating = Number.isFinite(svcRating) && svcRating > 0;
          return (
            <View
              style={[
                styles.productCard,
                {
                  width: cardWidth,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                !isDark && styles.cardShadowLight,
              ]}
            >
              <TouchableOpacity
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
                  <View style={[styles.priceRowCard, { borderTopColor: hairline }]}>
                    <View style={styles.ratingRowCard}>
                      <Text style={[styles.starIconCard, { color: hasSvcRating ? activeStarColor : colors.textMuted }]}>
                        {hasSvcRating ? '★' : '☆'}
                      </Text>
                      <Text style={[styles.ratingScoreCard, { color: hasSvcRating ? primaryText : colors.textMuted }]}>
                        {hasSvcRating ? svcRating.toFixed(1) : 'New'}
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

              {/* Sibling Heart Overlay Button to Save Package without navigating */}
              <TouchableOpacity
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={pkgSaved ? 'Remove package from saved' : 'Save package'}
                accessibilityState={{ selected: pkgSaved }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => handleToggleSavePackage(String(item.id))}
                style={styles.productSaveHeartBtn}
              >
                <HeartIcon
                  saved={pkgSaved}
                  size={18}
                  color={pkgSaved ? '#EF4444' : '#FFFFFF'}
                  fillColor={pkgSaved ? '#EF4444' : 'rgba(24,24,27,0.38)'}
                  dropShadow
                />
              </TouchableOpacity>
            </View>
          );
        }}
      />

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
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
    gap: 8,
  },
  backBtn: { paddingVertical: 5, minWidth: 54, flexShrink: 0 },
  backTxt: { fontSize: 15, fontWeight: '700' },
  topBarTitle: { fontSize: 15.5, fontWeight: '800', flex: 1, textAlign: 'center' },
  topNavActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  saveTopPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  saveTopPillTxt: { fontSize: 12, fontWeight: '700' },
  shareBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  previewBanner: {
    backgroundColor: '#18181B',
    paddingHorizontal: 16,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#FDCB02',
  },
  previewBannerTxt: {
    color: '#FDCB02',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    lineHeight: 16,
  },
  previewExitBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 0,
  },
  previewExitBtnTxt: {
    color: '#18181B',
    fontSize: 11.5,
    fontWeight: '800',
  },
  toastBar: { backgroundColor: '#18181B', padding: 10, alignItems: 'center' },
  toastTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '800' },

  headerSection: { paddingBottom: 8 },
  profileCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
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
  catStripTxt: { fontSize: 12, fontWeight: '700', textAlign: 'center' },

  // Compact Centered Action Pills (Owner & Visitor)
  ownerActionsWrap: {
    alignItems: 'center',
    width: '100%',
  },
  actionPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  actionPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
  },
  actionPillWhatsapp: {
    backgroundColor: '#25D366',
    borderColor: '#25D366',
  },
  actionPillDark: {
    backgroundColor: '#18181B',
    borderColor: '#FDCB02',
  },
  actionPillTxt: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },

  sectionTabsBar: {
    borderBottomWidth: 1,
  },
  sectionTabsScroll: {
    paddingHorizontal: 18,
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

  // ===== Reviews Section Styles =====
  reviewHeaderAvgRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reviewHeaderAvgTxt: { fontSize: 15, fontWeight: '800' },
  ratingSummaryBox: {
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  ratingSummaryLeft: { alignItems: 'center', minWidth: 82 },
  ratingBigNum: { fontSize: 28, fontWeight: '900', letterSpacing: -0.4 },
  ratingStarsRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  ratingSummaryCount: { fontSize: 11.5, fontWeight: '600', marginTop: 4 },
  ratingBarsCol: { flex: 1, gap: 5 },
  ratingBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ratingBarLabel: { fontSize: 11, fontWeight: '700', width: 22 },
  ratingBarTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  ratingBarFill: { height: '100%', borderRadius: 3 },
  ratingBarCount: { fontSize: 11, fontWeight: '600', width: 22, textAlign: 'right' },

  composerCard: {
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  previewComposerBox: {
    paddingVertical: 4,
  },
  previewComposerTxt: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontWeight: '500',
  },
  signInPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  signInPromptTxt: { fontSize: 13.5, flex: 1, minWidth: 180 },
  signInPromptBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8 },
  signInPromptBtnTxt: { fontSize: 13, fontWeight: '800' },

  myReviewBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  myReviewTitle: { fontSize: 14, fontWeight: '800' },
  myReviewMeta: { fontSize: 11.5, marginLeft: 8 },
  myReviewComment: { fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  myReviewBtns: { flexDirection: 'row', gap: 8 },
  miniOutlineBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  miniOutlineBtnTxt: { fontSize: 12, fontWeight: '700' },

  composerTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  starPickerRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  starPickerBtn: { padding: 3 },
  starPickerScoreTxt: { fontSize: 13, fontWeight: '700', marginLeft: 8 },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 88,
    fontSize: 13.5,
    textAlignVertical: 'top',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  composerMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
    marginBottom: 12,
  },
  charCounterTxt: { fontSize: 11 },
  reviewErrorTxt: { fontSize: 12, fontWeight: '600', color: '#DC2626', flexShrink: 1 },
  composerActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewSubmitBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 9, alignItems: 'center', minWidth: 120 },
  reviewSubmitBtnTxt: { fontSize: 13.5, fontWeight: '800' },
  reviewCancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9, borderWidth: 1 },
  reviewCancelBtnTxt: { fontSize: 13, fontWeight: '700' },

  noReviewsBox: { paddingVertical: 20, alignItems: 'center' },
  noReviewsTxt: { fontSize: 13.5, textAlign: 'center' },
  reviewsListWrap: { marginTop: 12 },
  reviewItemRow: { paddingVertical: 16 },
  reviewItemHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  reviewerAvatar: { width: 34, height: 34, borderRadius: 17 },
  reviewerAvatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewerInitial: { fontSize: 14, fontWeight: '700' },
  reviewerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reviewerNameTxt: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  youTagPill: { paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 4 },
  youTagTxt: { fontSize: 10, fontWeight: '800' },
  reviewItemStarsRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  reviewDateTxt: { fontSize: 11.5, marginLeft: 6 },
  reviewBodyTxt: { fontSize: 14, lineHeight: 21 },
  emptyCommentTxt: { fontSize: 12.5, fontStyle: 'italic', marginTop: 4 },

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
    gap: 10,
  },
  linkRowTxt: { fontSize: 14, fontWeight: '600', flex: 1 },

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
  productCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', position: 'relative' },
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
  productSaveHeartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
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