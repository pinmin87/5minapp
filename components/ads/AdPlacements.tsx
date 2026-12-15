// components/ads/AdPlacements.tsx (Restored Multi-Slide Regional Hero Banner Carousel + Arrows + Dots + Featured & Urgent Ads)
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTheme } from '../../theme';

const openWhatsApp = (phone: string, sellerName: string) => {
  let digits = (phone || '').replace(/[^0-9]/g, '');
  if (!digits) return;
  if (digits.startsWith('600')) digits = '60' + digits.slice(3);
  else if (digits.startsWith('01')) digits = '60' + digits.slice(1);
  else if (digits.startsWith('650')) digits = '65' + digits.slice(3);
  const msg = encodeURIComponent(`Hi ${sellerName}, I saw your featured listing on 5minute and would like to inquire.`);
  Linking.openURL(`https://wa.me/${digits}?text=${msg}`);
};

const navigateToAdDestination = (ad: any) => {
  if (ad.target_service_id) {
    router.push({ pathname: '/service-detail', params: { id: ad.target_service_id } });
  } else if (ad.seller_id) {
    router.push({ pathname: '/public-profile', params: { id: ad.seller_id } });
  } else if (ad.fallback_route) {
    router.push(ad.fallback_route);
  }
};

const PLATFORM_DEFAULT_HERO_SLIDES = [
  {
    id: 'platform_slot_advertise',
    isPlatformSlide: true,
    badge: 'FEATURED SPOTLIGHT · AVAILABLE',
    title: 'GROW YOUR BUSINESS\nACROSS MALAYSIA & SG',
    headline: 'Showcase your brand on the 5minute Home screen and connect directly with local customers.',
    ctaText: 'Advertise Here →',
    emblemEmoji: '⚡️',
    emblemLabel: '5MINUTE PRO',
    fallback_route: '/upgrade-pro',
  },
  {
    id: 'platform_slot_explore',
    isPlatformSlide: true,
    badge: '5MINUTE LOCAL MARKETPLACE',
    title: 'VERIFIED SKILLED WORKERS\nREADY IN MINUTES',
    headline: 'Compare transparent fixed packages or connect directly with Pro specialists near you.',
    ctaText: 'Explore Services →',
    emblemEmoji: '🛠️',
    emblemLabel: '5MINUTE. APP',
    fallback_route: '/(tabs)/search',
  },
];

// 1. Regional Home Hero Banner (Multi-slide full-width panoramic banner carousel)
export function RegionalHeroBannerCarousel({
  ads,
  selectedState,
  loading = false,
}: {
  ads: any[];
  selectedState?: string;
  loading?: boolean;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const bannerHeight = isDesktop ? Math.min(400, Math.max(300, Math.round(width * 0.27))) : Math.round(width * 0.52);

  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const heroAds = ads.filter((a) => {
    if (a.ad_slot !== 'hero_banner' || !a.is_active) return false;
    if (a.expires_at && new Date(a.expires_at).getTime() < Date.now()) return false;
    if (!selectedState || selectedState === 'All') return true;
    return (
      !a.target_state ||
      a.target_state === 'All Malaysia' ||
      a.target_state === 'All Singapore' ||
      a.target_state === selectedState
    );
  });

  // Always combine active sponsor banners with platform spotlight slides so carousel rotates smoothly
  const carouselSlides =
    heroAds.length === 0
      ? PLATFORM_DEFAULT_HERO_SLIDES
      : heroAds.length === 1
      ? [...heroAds, ...PLATFORM_DEFAULT_HERO_SLIDES]
      : [...heroAds, PLATFORM_DEFAULT_HERO_SLIDES[0]];

  useEffect(() => {
    if (activeIndex >= carouselSlides.length) {
      setActiveIndex(0);
    }
  }, [carouselSlides.length, activeIndex]);

  useEffect(() => {
    if (carouselSlides.length <= 1) return;
    const timer = setInterval(() => {
      const next = (activeIndex + 1) % carouselSlides.length;
      setActiveIndex(next);
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [activeIndex, carouselSlides.length, width]);

  const goToSlide = (index: number) => {
    if (carouselSlides.length === 0) return;
    const target = (index + carouselSlides.length) % carouselSlides.length;
    setActiveIndex(target);
    scrollRef.current?.scrollTo({ x: target * width, animated: true });
  };

  const handleScroll = (e: any) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    if (width > 0 && carouselSlides.length > 0) {
      const idx = Math.round(offsetX / width);
      if (idx !== activeIndex && idx >= 0 && idx < carouselSlides.length) {
        setActiveIndex(idx);
      }
    }
  };

  if (loading && ads.length === 0) {
    return (
      <View style={[styles.fullHeroContainer, styles.skeletonCenter, { width, height: bannerHeight }]}>
        <ActivityIndicator size="small" color="#FDCB02" />
      </View>
    );
  }

  return (
    <View style={[styles.fullHeroContainer, { width, height: bannerHeight }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={{ width, height: bannerHeight }}
      >
        {carouselSlides.map((slide: any) => {
          if (slide.isPlatformSlide) {
            return (
              <TouchableOpacity
                key={slide.id}
                style={[styles.fullHeroDefaultBg, { width, height: bannerHeight }]}
                activeOpacity={0.95}
                onPress={() => navigateToAdDestination(slide)}
              >
                <View style={[styles.heroInnerGrid, isDesktop && styles.heroInnerGridDesktop]}>
                  <View style={{ flex: 1, paddingRight: isDesktop ? 32 : 12 }}>
                    <View style={styles.goldTagPill}>
                      <Text style={styles.goldTagPillTxt}>{slide.badge}</Text>
                    </View>
                    <Text
                      style={[styles.bigHeroHeading, isDesktop && styles.bigHeroHeadingDesktop]}
                      numberOfLines={2}
                    >
                      {slide.title}
                    </Text>
                    <Text
                      style={[styles.bigHeroSub, isDesktop && styles.bigHeroSubDesktop]}
                      numberOfLines={2}
                    >
                      {slide.headline}
                    </Text>
                    <View style={styles.floatingDarkCta}>
                      <Text style={styles.floatingDarkCtaTxt}>{slide.ctaText}</Text>
                    </View>
                  </View>

                  <View style={[styles.heroEmblemCard, isDesktop && styles.heroEmblemCardDesktop]}>
                    <Text style={{ fontSize: isDesktop ? 54 : 32 }}>{slide.emblemEmoji}</Text>
                    <Text style={styles.emblemLabel}>{slide.emblemLabel}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }

          if (slide.has_custom_banner && slide.banner_image_url) {
            return (
              <TouchableOpacity
                key={slide.id}
                style={{ width, height: bannerHeight, position: 'relative', backgroundColor: '#18181B' }}
                activeOpacity={0.95}
                onPress={() => navigateToAdDestination(slide)}
              >
                <Image
                  source={{ uri: slide.banner_image_url }}
                  style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                />

                <View style={styles.topLeftSponsored}>
                  <Text style={styles.topLeftSponsoredTxt}>
                    SPONSORED · {slide.target_state || 'FEATURED'}
                  </Text>
                </View>

                <View style={[styles.bottomRightFloatingCta, isDesktop && { bottom: 24, right: 76 }]}>
                  <Text style={styles.bottomRightFloatingCtaTxt}>
                    {slide.target_service_id ? 'Book Now →' : 'View Profile →'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              key={slide.id}
              style={[styles.fullHeroDefaultBg, { width, height: bannerHeight }]}
              activeOpacity={0.95}
              onPress={() => navigateToAdDestination(slide)}
            >
              <View style={[styles.heroInnerGrid, isDesktop && styles.heroInnerGridDesktop]}>
                <View style={{ flex: 1, paddingRight: isDesktop ? 32 : 12 }}>
                  <View style={styles.goldTagPill}>
                    <Text style={styles.goldTagPillTxt}>
                      SPONSORED · {slide.target_state || 'ALL MALAYSIA'}
                    </Text>
                  </View>
                  <Text
                    style={[styles.bigHeroHeading, isDesktop && styles.bigHeroHeadingDesktop]}
                    numberOfLines={1}
                  >
                    {slide.seller_name}
                  </Text>
                  <Text
                    style={[styles.bigHeroSub, isDesktop && styles.bigHeroSubDesktop]}
                    numberOfLines={2}
                  >
                    {slide.headline || 'Trusted Local Specialist · Fast Response & Guaranteed Quality'}
                  </Text>
                  <View style={styles.floatingDarkCta}>
                    <Text style={styles.floatingDarkCtaTxt}>
                      {slide.target_service_id ? 'Book Service →' : 'View Profile →'}
                    </Text>
                  </View>
                </View>

                {slide.banner_image_url ? (
                  <Image
                    source={{ uri: slide.banner_image_url }}
                    style={[styles.heroShowcasePhoto, isDesktop && styles.heroShowcasePhotoDesktop]}
                  />
                ) : (
                  <View style={[styles.heroEmblemCard, isDesktop && styles.heroEmblemCardDesktop]}>
                    <Text style={{ fontSize: isDesktop ? 54 : 32 }}>⚡️</Text>
                    <Text style={styles.emblemLabel}>VERIFIED PRO</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {carouselSlides.length > 1 && (
        <>
          <TouchableOpacity
            style={[
              styles.arrowCircleBtn,
              { left: isDesktop ? 22 : 10, top: bannerHeight / 2 - 20 },
            ]}
            activeOpacity={0.85}
            onPress={() => goToSlide(activeIndex - 1)}
          >
            <Text style={styles.arrowCircleTxt}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.arrowCircleBtn,
              { right: isDesktop ? 22 : 10, top: bannerHeight / 2 - 20 },
            ]}
            activeOpacity={0.85}
            onPress={() => goToSlide(activeIndex + 1)}
          >
            <Text style={styles.arrowCircleTxt}>›</Text>
          </TouchableOpacity>
        </>
      )}

      {carouselSlides.length > 1 && (
        <View style={styles.dotsRow}>
          {carouselSlides.map((slide: any, idx: number) => {
            const isCurrent = idx === activeIndex;
            return (
              <TouchableOpacity
                key={slide.id}
                onPress={() => goToSlide(idx)}
                style={[styles.dotBase, isCurrent ? styles.dotActive : styles.dotInactive]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

// 3. Local Featured Providers Carousel (Light / Dark Mode Adaptive)
export function LocalFeaturedProvidersCarousel({ ads, selectedState }: { ads: any[]; selectedState?: string }) {
  const { colors, isDark } = useTheme();

  const featuredAds = ads.filter((a) => {
    if (a.ad_slot !== 'featured_strip' || !a.is_active) return false;
    if (a.expires_at && new Date(a.expires_at).getTime() < Date.now()) return false;
    if (!selectedState || selectedState === 'All') return true;
    return !a.target_state || a.target_state === 'All Malaysia' || a.target_state === 'All Singapore' || a.target_state === selectedState;
  });

  return (
    <View style={styles.featuredSection}>
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Featured Local Providers</Text>
        <Text
          style={[
            styles.sectionTag,
            { color: colors.textSecondary, backgroundColor: colors.surfaceMuted },
          ]}
        >
          SPONSORED
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 20 }}>
        {featuredAds.map((ad) => {
          const hasWa = !!ad.is_subscribed && !!(ad.whatsapp_number || '').trim();
          return (
            <View
              key={ad.id}
              style={[
                styles.featCard,
                { backgroundColor: colors.surface, borderColor: colors.brand },
              ]}
            >
              <TouchableOpacity
                style={styles.featTop}
                onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
              >
                {ad.banner_image_url ? (
                  <Image source={{ uri: ad.banner_image_url }} style={styles.featAvatar} />
                ) : (
                  <View
                    style={[
                      styles.featAvatarFallback,
                      { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                    ]}
                  >
                    <Text style={[styles.featInitial, { color: isDark ? colors.brand : '#1E1E1E' }]}>
                      {(ad.seller_name || 'P').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featName, { color: colors.text }]} numberOfLines={1}>
                    {ad.seller_name}
                  </Text>
                  <Text style={[styles.featState, { color: colors.textSecondary }]} numberOfLines={1}>
                    📍 {ad.target_state || 'Verified'}
                  </Text>
                  <Text style={styles.featRating}>★ 5.0 · Featured Pro</Text>
                </View>
              </TouchableOpacity>

              <Text style={[styles.featHeadline, { color: colors.textSecondary }]} numberOfLines={2}>
                {ad.headline}
              </Text>

              {hasWa ? (
                <TouchableOpacity style={styles.waBtn} onPress={() => openWhatsApp(ad.whatsapp_number, ad.seller_name)}>
                  <Text style={styles.waBtnTxt}>WhatsApp Direct</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.profileBtn}
                  onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
                >
                  <Text style={styles.profileBtnTxt}>View Profile</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        <TouchableOpacity
          style={[
            styles.featSlotCard,
            {
              backgroundColor: isDark ? colors.surface : '#FFFDF5',
              borderColor: colors.brand,
            },
          ]}
          activeOpacity={0.85}
          onPress={() => router.push('/upgrade-pro')}
        >
          <Text style={styles.slotBadgeMini}>OPEN SLOT</Text>
          <Text style={[styles.slotCardTitle, { color: colors.text }]}>Feature Your Brand Here</Text>
          <Text style={[styles.slotCardDesc, { color: colors.textSecondary }]}>
            Show your logo, coverage area & WhatsApp button to local buyers.
          </Text>
          <View style={styles.slotCardBtn}>
            <Text style={styles.slotCardBtnTxt}>Get Featured →</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// 4. Urgent Job Lead Direct Push Banner (Light / Dark Mode Adaptive)
export function UrgentLeadDirectPushList({ ads }: { ads: any[] }) {
  const { colors, isDark } = useTheme();

  const urgentAds = ads.filter(
    (a) => a.ad_slot === 'urgent_lead' && a.is_active && (!a.expires_at || new Date(a.expires_at).getTime() >= Date.now())
  );

  return (
    <View style={styles.urgentWrap}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={[styles.urgentHeader, { color: colors.textSecondary }]}>
          Priority Urgent-Response Providers
        </Text>
        <TouchableOpacity onPress={() => router.push('/upgrade-pro')}>
          <Text style={[styles.pushLinkTxt, { color: isDark ? colors.brand : '#D97706' }]}>
            Boost Lead →
          </Text>
        </TouchableOpacity>
      </View>

      {urgentAds.length === 0 ? (
        <TouchableOpacity
          style={[
            styles.urgentSlotCard,
            {
              backgroundColor: isDark ? colors.surface : '#FFFDF5',
              borderColor: colors.brand,
            },
          ]}
          onPress={() => router.push('/upgrade-pro')}
        >
          <Text style={[styles.urgentSlotTxt, { color: colors.text }]}>
            ⚡ Pin your business at the top of urgent job leads
          </Text>
          <Text style={[styles.urgentArrow, { color: isDark ? colors.brand : '#1E1E1E' }]}>
            Boost →
          </Text>
        </TouchableOpacity>
      ) : (
        urgentAds.map((ad) => (
          <TouchableOpacity
            key={ad.id}
            style={[
              styles.urgentCard,
              {
                backgroundColor: isDark ? colors.surfaceElevated : '#FEFCE8',
                borderColor: colors.brand,
              },
            ]}
            onPress={() => router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Text style={[styles.urgentName, { color: colors.text }]}>{ad.seller_name}</Text>
                <View style={styles.urgentBadge}><Text style={styles.urgentBadgeTxt}>URGENT PUSH</Text></View>
              </View>
              <Text style={[styles.urgentSub, { color: colors.textSecondary }]} numberOfLines={1}>
                📍 {ad.target_state} · {ad.headline}
              </Text>
            </View>
            <Text style={[styles.urgentArrow, { color: isDark ? colors.brand : '#1E1E1E' }]}>
              View →
            </Text>
          </TouchableOpacity>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fullHeroContainer: {
    position: 'relative',
    backgroundColor: '#18181B',
    overflow: 'hidden',
  },
  skeletonCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullHeroDefaultBg: {
    flex: 1,
    backgroundColor: '#18181B',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#FDCB02',
  },
  heroInnerGrid: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroInnerGridDesktop: {
    paddingHorizontal: 76,
  },
  goldTagPill: {
    backgroundColor: '#FDCB02',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 10,
  },
  goldTagPillTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1E1E1E',
    letterSpacing: 0.6,
  },
  bigHeroHeading: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: -0.4,
    lineHeight: 27,
    marginBottom: 6,
  },
  bigHeroHeadingDesktop: {
    fontSize: 38,
    lineHeight: 44,
    marginBottom: 10,
  },
  bigHeroSub: {
    fontSize: 12,
    color: '#E2E8F0',
    fontWeight: '600',
    lineHeight: 17,
    marginBottom: 14,
    maxWidth: 540,
  },
  bigHeroSubDesktop: {
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 20,
  },
  floatingDarkCta: {
    backgroundColor: '#FDCB02',
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
  },
  floatingDarkCtaTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1E1E1E',
  },
  heroShowcasePhoto: {
    width: 112,
    height: 112,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#FDCB02',
    backgroundColor: '#27272A',
  },
  heroShowcasePhotoDesktop: {
    width: 220,
    height: 220,
    borderRadius: 28,
    borderWidth: 3,
  },
  heroEmblemCard: {
    width: 104,
    height: 104,
    borderRadius: 20,
    backgroundColor: '#27272A',
    borderWidth: 2,
    borderColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroEmblemCardDesktop: {
    width: 190,
    height: 190,
    borderRadius: 28,
  },
  emblemLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FDCB02',
    marginTop: 6,
    letterSpacing: 0.5,
  },

  topLeftSponsored: {
    position: 'absolute',
    top: 14,
    left: 16,
    backgroundColor: 'rgba(24, 24, 27, 0.82)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(253, 203, 2, 0.6)',
  },
  topLeftSponsoredTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },
  bottomRightFloatingCta: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#FDCB02',
  },
  bottomRightFloatingCtaTxt: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FDCB02',
  },

  arrowCircleBtn: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 20,
  },
  arrowCircleTxt: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E1E1E',
    lineHeight: 24,
    marginTop: -2,
  },
  dotsRow: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    zIndex: 20,
  },
  dotBase: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
    backgroundColor: '#FDCB02',
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },

  featuredSection: { marginBottom: 20 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  sectionTag: { fontSize: 10, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  featCard: {
    width: 210,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
  },
  featSlotCard: {
    width: 200,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'space-between',
  },
  slotBadgeMini: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E1E1E',
    color: '#FDCB02',
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  slotCardTitle: { fontSize: 14, fontWeight: '900', marginBottom: 4 },
  slotCardDesc: { fontSize: 11, lineHeight: 16, marginBottom: 12 },
  slotCardBtn: { backgroundColor: '#FDCB02', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  slotCardBtnTxt: { fontSize: 11, fontWeight: '900', color: '#1E1E1E' },
  featTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  featAvatar: { width: 44, height: 44, borderRadius: 22 },
  featAvatarFallback: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  featInitial: { fontSize: 16, fontWeight: '900' },
  featName: { fontSize: 13, fontWeight: '900' },
  featState: { fontSize: 11, marginTop: 1 },
  featRating: { fontSize: 11, fontWeight: '800', color: '#D97706', marginTop: 1 },
  featHeadline: { fontSize: 11, lineHeight: 16, height: 32, marginBottom: 10 },
  waBtn: { backgroundColor: '#25D366', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  waBtnTxt: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  profileBtn: { backgroundColor: '#FDCB02', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  profileBtnTxt: { color: '#1E1E1E', fontSize: 11, fontWeight: '900' },

  urgentWrap: { marginBottom: 16 },
  urgentHeader: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
  pushLinkTxt: { fontSize: 11, fontWeight: '800', textDecorationLine: 'underline' },
  urgentSlotCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 12,
  },
  urgentSlotTxt: { fontSize: 12, fontWeight: '700', flex: 1, paddingRight: 8 },
  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  urgentName: { fontSize: 14, fontWeight: '900' },
  urgentBadge: { backgroundColor: '#1E1E1E', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  urgentBadgeTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  urgentSub: { fontSize: 12 },
  urgentArrow: { fontSize: 12, fontWeight: '900' },
});