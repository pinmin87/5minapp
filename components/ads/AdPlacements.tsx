// components/ads/AdPlacements.tsx (Fixed 5-Slide Sellable Hero Banner Carousel + Fiverr Editorial UI + No Arrows + Animated Progress Dots + Featured & Urgent Ads)
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useResponsiveUI, useTheme } from '../../theme';

export const MAX_HERO_SLIDES = 5;
const AUTO_PLAY_MS = 5500;

const openWhatsApp = (phone: string, sellerName: string) => {
  let digits = (phone || '').replace(/[^0-9]/g, '');
  if (!digits) return;
  if (digits.startsWith('600')) digits = '60' + digits.slice(3);
  else if (digits.startsWith('01')) digits = '60' + digits.slice(1);
  else if (digits.startsWith('650')) digits = '65' + digits.slice(3);
  const msg = encodeURIComponent(
    `Hi ${sellerName}, I saw your featured listing on 5minute and would like to inquire.`
  );
  Linking.openURL(`https://wa.me/${digits}?text=${msg}`);
};

const navigateToAdsBoost = () => {
  router.push({ pathname: '/my-ads', params: { tab: 'boost' } });
};

const navigateToAdDestination = (ad: any) => {
  if (ad.target_service_id) {
    router.push({ pathname: '/service-detail', params: { id: ad.target_service_id } });
  } else if (ad.seller_id) {
    router.push({ pathname: '/public-profile', params: { id: ad.seller_id } });
  } else if (ad.fallback_route === '/my-ads?tab=boost') {
    navigateToAdsBoost();
  } else if (ad.fallback_route) {
    router.push(ad.fallback_route);
  }
};

type SlideVariant = 'advertise' | 'explore' | 'post_job' | 'go_pro' | 'reserve' | 'sponsor';

const PLATFORM_DEFAULT_HERO_SLIDES = [
  {
    id: 'platform_slot_advertise',
    isPlatformSlide: true,
    isSellableSlot: true,
    variant: 'advertise' as SlideVariant,
    badge: 'FEATURED SPOTLIGHT · AVAILABLE',
    titleLine1: 'Grow your business',
    titlePrefix: 'across ',
    titleAccent: 'Malaysia & SG.',
    headline:
      'Showcase your brand on the 5minute Home screen and connect directly with ready-to-book local customers.',
    ctaText: 'Advertise here',
    secondaryText: 'View Pro plans →',
    secondaryRoute: '/upgrade-pro',
    fallback_route: '/my-ads?tab=boost',
  },
  {
    id: 'platform_slot_explore',
    isPlatformSlide: true,
    isSellableSlot: false,
    variant: 'explore' as SlideVariant,
    badge: '5MINUTE LOCAL MARKETPLACE',
    titleLine1: 'Skilled local pros,',
    titlePrefix: 'ready in ',
    titleAccent: 'minutes.',
    headline:
      'Compare transparent fixed packages or connect directly with verified Pro specialists near you.',
    ctaText: 'Explore services',
    secondaryText: 'Post a job →',
    secondaryRoute: '/post-brief',
    fallback_route: '/(tabs)/search',
  },
  {
    id: 'platform_slot_post_job',
    isPlatformSlide: true,
    isSellableSlot: false,
    variant: 'post_job' as SlideVariant,
    badge: 'FREE FOR BUYERS · FAST QUOTES',
    titleLine1: 'Need a service done?',
    titlePrefix: 'Get quotes ',
    titleAccent: 'fast.',
    headline:
      'Describe your job once and let nearby aircond, plumbing, cleaning, or renovation pros reach out to you.',
    ctaText: 'Post a job',
    secondaryText: 'Browse packages →',
    secondaryRoute: '/service-list',
    fallback_route: '/post-brief',
  },
  {
    id: 'platform_slot_go_pro',
    isPlatformSlide: true,
    isSellableSlot: false,
    variant: 'go_pro' as SlideVariant,
    badge: '5MINUTE PRO MEMBERSHIP',
    titleLine1: 'Turn profile views',
    titlePrefix: 'into direct ',
    titleAccent: 'WhatsApp leads.',
    headline:
      'Unlock your WhatsApp button, verified SSM/ACRA license badge, past work gallery, and social links.',
    ctaText: 'Upgrade to Pro',
    secondaryText: 'Edit profile →',
    secondaryRoute: '/become-seller',
    fallback_route: '/upgrade-pro',
  },
  {
    id: 'platform_slot_reserve',
    isPlatformSlide: true,
    isSellableSlot: true,
    variant: 'reserve' as SlideVariant,
    badge: 'HOME HERO BANNER · AVAILABLE',
    titleLine1: 'Put your banner',
    titlePrefix: 'front & ',
    titleAccent: 'center.',
    headline:
      'Only 5 prime Home banner slots available. Upload a 1440 × 540 banner and reach buyers for 7 days.',
    ctaText: 'Book this slot',
    secondaryText: 'Manage ads →',
    secondaryRoute: '/my-ads',
    fallback_route: '/my-ads?tab=boost',
  },
];

// Decorative subtle grid overlay for Web to give Fiverr-style editorial depth
const webGridOverlayStyle =
  Platform.OS === 'web'
    ? ({
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.032) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      } as any)
    : null;

const getSlideWebGradient = (variant: SlideVariant) => {
  if (Platform.OS !== 'web') return null;
  if (variant === 'explore') {
    return {
      backgroundImage:
        'radial-gradient(circle at 82% 24%, rgba(253,203,2,0.16), transparent 46%), radial-gradient(circle at 18% 92%, rgba(16,185,129,0.12), transparent 44%), linear-gradient(125deg, #101113 0%, #17191C 52%, #1C1C18 100%)',
    } as any;
  }
  if (variant === 'post_job') {
    return {
      backgroundImage:
        'radial-gradient(circle at 80% 22%, rgba(56,189,248,0.14), transparent 46%), radial-gradient(circle at 16% 88%, rgba(253,203,2,0.12), transparent 44%), linear-gradient(125deg, #0F1115 0%, #16181F 54%, #1C1B17 100%)',
    } as any;
  }
  if (variant === 'go_pro') {
    return {
      backgroundImage:
        'radial-gradient(circle at 82% 26%, rgba(253,203,2,0.22), transparent 48%), radial-gradient(circle at 20% 90%, rgba(245,158,11,0.10), transparent 44%), linear-gradient(125deg, #111112 0%, #1B1914 56%, #241F12 100%)',
    } as any;
  }
  if (variant === 'reserve' || variant === 'sponsor') {
    return {
      backgroundImage:
        'radial-gradient(circle at 80% 30%, rgba(253,203,2,0.18), transparent 48%), linear-gradient(125deg, #111114 0%, #19191D 58%, #211E15 100%)',
    } as any;
  }
  return {
    backgroundImage:
      'radial-gradient(circle at 84% 22%, rgba(253,203,2,0.20), transparent 48%), radial-gradient(circle at 14% 88%, rgba(253,203,2,0.08), transparent 42%), linear-gradient(125deg, #0F0F12 0%, #18181B 54%, #221E14 100%)',
  } as any;
};

const serifAccentFont = Platform.select({
  web: { fontFamily: 'Georgia, "Times New Roman", serif' } as any,
  ios: { fontFamily: 'Georgia' },
  android: { fontFamily: 'serif' },
  default: {},
});

// Right-side layered UI illustration for "Advertise" & "Reserve" slides
function AdvertiseShowcaseVisual({
  slotNumber,
  isReserve = false,
}: {
  slotNumber: number;
  isReserve?: boolean;
}) {
  return (
    <View style={styles.visualStage}>
      <View style={[styles.backGlassPlate, { transform: [{ rotate: isReserve ? '4deg' : '-5deg' }] }]} />

      <View style={styles.mainShowcaseCard}>
        <View style={styles.showcaseTopBar}>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveChipTxt}>
              SLOT {slotNumber} / {MAX_HERO_SLIDES} · OPEN
            </Text>
          </View>
          <Text style={styles.showcaseMetaMuted}>7 Days</Text>
        </View>

        <View style={styles.miniBannerPreview}>
          <Text style={styles.miniBannerTag}>
            {isReserve ? '1440 × 540 PX · 8:3' : 'HOME & JOB BOARD'}
          </Text>
          <Text style={styles.miniBannerTitle}>
            {isReserve ? 'Upload Your Banner' : 'Your Brand Here'}
          </Text>
          <View style={styles.miniBannerBarTrack}>
            <View style={[styles.miniBannerBarFill, { width: isReserve ? '84%' : '68%' }]} />
          </View>
        </View>

        <View style={styles.showcaseFooterRow}>
          <View>
            <Text style={styles.showcasePriceLabel}>
              {isReserve ? 'TOP HOME BANNER' : 'BOOST FROM'}
            </Text>
            <Text style={styles.showcasePriceVal}>{isReserve ? 'MYR 99' : 'MYR 29'}</Text>
          </View>
          <View style={styles.showcasePillStatic}>
            <Text style={styles.showcasePillStaticTxt}>
              {isReserve ? 'Admin reviewed' : 'Instant setup'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipTopLeft]}>
        <Text style={styles.floatingChipTxt}>
          {isReserve ? `🎯 Only ${MAX_HERO_SLIDES} slots total` : '⚡ Featured Row · MYR 39'}
        </Text>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipBottomRight]}>
        <Text style={styles.floatingChipTxt}>💬 Direct WhatsApp leads</Text>
      </View>
    </View>
  );
}

// Right-side layered UI illustration for "Explore" slide
function ExploreShowcaseVisual() {
  return (
    <View style={styles.visualStage}>
      <View style={[styles.backGlassPlate, { transform: [{ rotate: '4deg' }] }]} />

      <View style={styles.mainShowcaseCard}>
        <View style={styles.mockProHeader}>
          <View style={styles.mockAvatar}>
            <Text style={styles.mockAvatarTxt}>MC</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.mockProName} numberOfLines={1}>
              Master Cool Aircond
            </Text>
            <View style={styles.mockProSubRow}>
              <Text style={styles.mockProRating}>★ 4.9</Text>
              <Text style={styles.mockProLoc}>· Johor Bahru</Text>
            </View>
          </View>
          <View style={styles.mockVerifiedBadge}>
            <Text style={styles.mockVerifiedTxt}>✓ PRO</Text>
          </View>
        </View>

        <View style={styles.mockTagsRow}>
          <View style={styles.mockTag}>
            <Text style={styles.mockTagTxt}>Chemical Wash</Text>
          </View>
          <View style={styles.mockTag}>
            <Text style={styles.mockTagTxt}>Repair</Text>
          </View>
          <View style={styles.mockTag}>
            <Text style={styles.mockTagTxt}>Gas Refill</Text>
          </View>
        </View>

        <View style={[styles.showcaseFooterRow, styles.mockFooterDivider]}>
          <View>
            <Text style={styles.showcasePriceLabel}>STARTING AT</Text>
            <Text style={styles.showcasePriceVal}>MYR 120</Text>
          </View>
          <View style={styles.mockWaPill}>
            <Text style={styles.mockWaPillTxt}>WhatsApp</Text>
          </View>
        </View>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipTopRight]}>
        <Text style={styles.floatingChipTxt}>✓ SSM / ACRA verified</Text>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipBottomLeft]}>
        <Text style={styles.floatingChipTxt}>🛡️ Fixed upfront pricing</Text>
      </View>
    </View>
  );
}

// Right-side layered UI illustration for "Post a job" slide
function PostJobShowcaseVisual() {
  return (
    <View style={styles.visualStage}>
      <View style={[styles.backGlassPlate, { transform: [{ rotate: '-4deg' }] }]} />

      <View style={styles.mainShowcaseCard}>
        <View style={styles.showcaseTopBar}>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveChipTxt}>OPEN FOR QUOTES</Text>
          </View>
          <Text style={styles.showcaseMetaMuted}>Free</Text>
        </View>

        <Text style={styles.mockJobTitle} numberOfLines={1}>
          3-Unit Aircond Chemical Wash
        </Text>
        <Text style={styles.mockJobMeta}>📍 Mount Austin, JB · Fixed budget</Text>

        <View style={styles.mockQuotesRow}>
          <View style={styles.mockQuoteDotStack}>
            <View style={[styles.mockMiniDot, { backgroundColor: '#FDCB02' }]} />
            <View style={[styles.mockMiniDot, { backgroundColor: '#22C55E', marginLeft: -6 }]} />
            <View style={[styles.mockMiniDot, { backgroundColor: '#38BDF8', marginLeft: -6 }]} />
          </View>
          <Text style={styles.mockQuotesTxt}>3 nearby pros ready to quote</Text>
        </View>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipTopRight]}>
        <Text style={styles.floatingChipTxt}>📝 Takes under 2 min</Text>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipBottomLeft]}>
        <Text style={styles.floatingChipTxt}>💬 Zero middleman fees</Text>
      </View>
    </View>
  );
}

// Right-side layered UI illustration for "Go Pro" slide
function GoProShowcaseVisual() {
  return (
    <View style={styles.visualStage}>
      <View style={[styles.backGlassPlate, { transform: [{ rotate: '5deg' }] }]} />

      <View style={[styles.mainShowcaseCard, { borderColor: 'rgba(253, 203, 2, 0.38)' }]}>
        <View style={styles.showcaseTopBar}>
          <View style={styles.proCrownChip}>
            <Text style={styles.proCrownChipTxt}>👑 PRO PLAN</Text>
          </View>
          <Text style={styles.showcaseMetaMuted}>Save 20% yearly</Text>
        </View>

        <View style={styles.proPerkListMini}>
          <Text style={styles.proPerkItemMini}>✓ Direct WhatsApp button</Text>
          <Text style={styles.proPerkItemMini}>✓ Past work photo & video gallery</Text>
          <Text style={styles.proPerkItemMini}>✓ Verified license badge</Text>
        </View>

        <View style={[styles.showcaseFooterRow, styles.mockFooterDivider]}>
          <View>
            <Text style={styles.showcasePriceLabel}>FROM</Text>
            <Text style={styles.showcasePriceVal}>MYR 49 / mo</Text>
          </View>
          <View style={styles.showcasePillStatic}>
            <Text style={styles.showcasePillStaticTxt}>MYR 468 / yr</Text>
          </View>
        </View>
      </View>

      <View style={[styles.floatingChip, styles.floatingChipTopLeft]}>
        <Text style={styles.floatingChipTxt}>⭐ Stand out in search</Text>
      </View>
    </View>
  );
}

// 1. Regional Home Hero Banner (Fiverr-inspired centered rounded 5-slide carousel, no arrows)
export function RegionalHeroBannerCarousel({
  ads,
  selectedState,
  loading = false,
}: {
  ads: any[];
  selectedState?: string;
  loading?: boolean;
}) {
  const { width: rawWidth } = useWindowDimensions();
  const { isDark } = useTheme();
  const { containerMaxWidth } = useResponsiveUI();

  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const maxOuter = containerMaxWidth || 1200;
  const sidePad = 16;
  const cardWidth = Math.max(280, Math.min(viewportWidth, maxOuter) - sidePad * 2);

  const isWide = cardWidth >= 820;
  const isMedium = cardWidth >= 600 && cardWidth < 820;
  const bannerHeight = isWide ? 328 : isMedium ? 286 : 228;

  const scrollRef = useRef<ScrollView>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const heroAds = ads
    .filter((a) => {
      if (a.ad_slot !== 'hero_banner' || !a.is_active) return false;
      if (a.expires_at && new Date(a.expires_at).getTime() < Date.now()) return false;
      if (!selectedState || selectedState === 'All') return true;
      return (
        !a.target_state ||
        a.target_state === 'All Malaysia' ||
        a.target_state === 'All Singapore' ||
        a.target_state === selectedState
      );
    })
    .slice(0, MAX_HERO_SLIDES);

  // Always fill up to exactly MAX_HERO_SLIDES (5) using platform slides for unsold slots
  const remainingSlots = Math.max(0, MAX_HERO_SLIDES - heroAds.length);
  const fillerSlides = PLATFORM_DEFAULT_HERO_SLIDES.slice(0, remainingSlots).map((slide, idx) => {
    const slotNumber = heroAds.length + idx + 1;
    return {
      ...slide,
      slotNumber,
      badge: slide.isSellableSlot
        ? `AD SLOT ${slotNumber} / ${MAX_HERO_SLIDES} · AVAILABLE`
        : slide.badge,
    };
  });

  const carouselSlides = [...heroAds, ...fillerSlides];

  useEffect(() => {
    if (activeIndex >= carouselSlides.length) {
      setActiveIndex(0);
    }
  }, [carouselSlides.length, activeIndex]);

  // Keep scroll offset aligned when resizing browser window
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: activeIndex * cardWidth, animated: false });
  }, [cardWidth]);

  // Auto-play + animated progress bar (pauses on desktop hover)
  useEffect(() => {
    if (carouselSlides.length <= 1 || isHovered) {
      progressAnim.stopAnimation();
      return;
    }
    progressAnim.setValue(0);
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: AUTO_PLAY_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) {
        const next = (activeIndex + 1) % carouselSlides.length;
        setActiveIndex(next);
        scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
      }
    });
    return () => anim.stop();
  }, [activeIndex, carouselSlides.length, cardWidth, isHovered, progressAnim]);

  const goToSlide = (index: number) => {
    if (carouselSlides.length === 0) return;
    const target = (index + carouselSlides.length) % carouselSlides.length;
    setActiveIndex(target);
    scrollRef.current?.scrollTo({ x: target * cardWidth, animated: true });
  };

  const handleScroll = (e: any) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    if (cardWidth > 0 && carouselSlides.length > 0) {
      const idx = Math.round(offsetX / cardWidth);
      if (idx !== activeIndex && idx >= 0 && idx < carouselSlides.length) {
        setActiveIndex(idx);
      }
    }
  };

  const webHoverProps =
    Platform.OS === 'web'
      ? ({
          onMouseEnter: () => setIsHovered(true),
          onMouseLeave: () => setIsHovered(false),
        } as any)
      : {};

  const renderRightVisual = (slide: any) => {
    if (slide.variant === 'explore') return <ExploreShowcaseVisual />;
    if (slide.variant === 'post_job') return <PostJobShowcaseVisual />;
    if (slide.variant === 'go_pro') return <GoProShowcaseVisual />;
    return (
      <AdvertiseShowcaseVisual
        slotNumber={slide.slotNumber || 1}
        isReserve={slide.variant === 'reserve'}
      />
    );
  };

  const shellStyle = [
    styles.heroCardShell,
    {
      width: cardWidth,
      height: bannerHeight,
      borderRadius: isWide ? 22 : 16,
      borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(24,24,27,0.08)',
    },
    !isDark && styles.heroCardShadowLight,
  ];

  if (loading && ads.length === 0) {
    return (
      <View style={[styles.outerWrap, { paddingHorizontal: sidePad, paddingTop: isWide ? 20 : 14 }]}>
        <View style={[shellStyle, styles.skeletonCenter]}>
          <ActivityIndicator size="small" color="#FDCB02" />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.outerWrap, { paddingHorizontal: sidePad, paddingTop: isWide ? 20 : 14 }]}>
      <View style={shellStyle} {...webHoverProps}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ width: cardWidth, height: bannerHeight }}
        >
          {carouselSlides.map((slide: any) => {
            if (slide.isPlatformSlide) {
              const isExplore = slide.variant === 'explore';
              const isPostJob = slide.variant === 'post_job';
              return (
                <View
                  key={slide.id}
                  style={[
                    styles.editorialSlideBg,
                    { width: cardWidth, height: bannerHeight },
                    getSlideWebGradient(slide.variant),
                  ]}
                >
                  {/* Native fallback ambient glow circles */}
                  <View
                    pointerEvents="none"
                    style={[
                      styles.glowOrbTopRight,
                      isExplore && { backgroundColor: 'rgba(253, 203, 2, 0.12)' },
                      isPostJob && { backgroundColor: 'rgba(56, 189, 248, 0.12)' },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      styles.glowOrbBottomLeft,
                      isExplore && { backgroundColor: 'rgba(16, 185, 129, 0.10)' },
                    ]}
                  />
                  {webGridOverlayStyle ? (
                    <View
                      pointerEvents="none"
                      style={[StyleSheet.absoluteFillObject, webGridOverlayStyle]}
                    />
                  ) : null}

                  <View
                    style={[
                      styles.slideInnerRow,
                      isWide
                        ? styles.slideInnerRowWide
                        : isMedium
                        ? styles.slideInnerRowMedium
                        : styles.slideInnerRowMobile,
                    ]}
                  >
                    <View style={[styles.slideTextCol, isWide && { paddingRight: 36 }]}>
                      <View style={styles.eyebrowPill}>
                        <View style={styles.eyebrowDot} />
                        <Text style={styles.eyebrowTxt} numberOfLines={1}>
                          {slide.badge}
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.editorialHeading,
                          isWide
                            ? styles.editorialHeadingWide
                            : isMedium
                            ? styles.editorialHeadingMedium
                            : null,
                        ]}
                        numberOfLines={2}
                      >
                        {slide.titleLine1}
                        {'\n'}
                        {slide.titlePrefix}
                        <Text style={[styles.editorialHeadingAccent, serifAccentFont]}>
                          {slide.titleAccent}
                        </Text>
                      </Text>

                      <Text
                        style={[styles.editorialSub, isWide && styles.editorialSubWide]}
                        numberOfLines={2}
                      >
                        {slide.headline}
                      </Text>

                      <View style={styles.ctaRow}>
                        <TouchableOpacity
                          activeOpacity={0.88}
                          style={styles.primaryCtaBtn}
                          onPress={() => navigateToAdDestination(slide)}
                        >
                          <Text style={styles.primaryCtaTxt}>{slide.ctaText}</Text>
                        </TouchableOpacity>

                        {slide.secondaryText ? (
                          <TouchableOpacity
                            activeOpacity={0.75}
                            style={styles.secondaryLinkBtn}
                            onPress={() => router.push(slide.secondaryRoute)}
                          >
                            <Text style={styles.secondaryLinkTxt}>{slide.secondaryText}</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>

                    {isWide ? renderRightVisual(slide) : null}
                  </View>
                </View>
              );
            }

            if (slide.has_custom_banner && slide.banner_image_url) {
              return (
                <TouchableOpacity
                  key={slide.id}
                  style={{
                    width: cardWidth,
                    height: bannerHeight,
                    position: 'relative',
                    backgroundColor: '#141416',
                  }}
                  activeOpacity={0.96}
                  onPress={() => navigateToAdDestination(slide)}
                >
                  <Image
                    source={{ uri: slide.banner_image_url }}
                    style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                  />

                  {/* Soft bottom scrim so pagination dots remain crisp on bright banners */}
                  <View
                    pointerEvents="none"
                    style={[
                      styles.customBannerBottomScrim,
                      Platform.OS === 'web'
                        ? ({
                            backgroundColor: 'transparent',
                            backgroundImage:
                              'linear-gradient(to top, rgba(16,16,18,0.68) 0%, rgba(16,16,18,0.18) 55%, transparent 100%)',
                          } as any)
                        : null,
                    ]}
                  />

                  <View style={styles.topLeftSponsored}>
                    <View style={styles.eyebrowDot} />
                    <Text style={styles.topLeftSponsoredTxt}>
                      Sponsored · {slide.target_state || 'Featured'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.bottomRightFloatingCta,
                      isWide && { bottom: 22, right: 24 },
                    ]}
                  >
                    <Text style={styles.bottomRightFloatingCtaTxt}>
                      {slide.target_service_id ? 'Book now →' : 'View profile →'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }

            // Paid sponsor slide without a custom uploaded banner image
            return (
              <TouchableOpacity
                key={slide.id}
                style={[
                  styles.editorialSlideBg,
                  { width: cardWidth, height: bannerHeight },
                  getSlideWebGradient('sponsor'),
                ]}
                activeOpacity={0.95}
                onPress={() => navigateToAdDestination(slide)}
              >
                <View pointerEvents="none" style={styles.glowOrbTopRight} />
                {webGridOverlayStyle ? (
                  <View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFillObject, webGridOverlayStyle]}
                  />
                ) : null}

                <View
                  style={[
                    styles.slideInnerRow,
                    isWide
                      ? styles.slideInnerRowWide
                      : isMedium
                      ? styles.slideInnerRowMedium
                      : styles.slideInnerRowMobile,
                  ]}
                >
                  <View style={[styles.slideTextCol, isWide && { paddingRight: 36 }]}>
                    <View style={styles.eyebrowPill}>
                      <View style={styles.eyebrowDot} />
                      <Text style={styles.eyebrowTxt} numberOfLines={1}>
                        SPONSORED · {(slide.target_state || 'ALL MALAYSIA').toUpperCase()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.editorialHeading,
                        isWide
                          ? styles.editorialHeadingWide
                          : isMedium
                          ? styles.editorialHeadingMedium
                          : null,
                      ]}
                      numberOfLines={2}
                    >
                      {slide.seller_name}
                    </Text>
                    <Text
                      style={[styles.editorialSub, isWide && styles.editorialSubWide]}
                      numberOfLines={2}
                    >
                      {slide.headline ||
                        'Trusted local specialist · Fast response & guaranteed workmanship.'}
                    </Text>
                    <View style={styles.ctaRow}>
                      <View style={styles.primaryCtaBtn}>
                        <Text style={styles.primaryCtaTxt}>
                          {slide.target_service_id ? 'Book service' : 'View profile'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {isWide ? (
                    <View style={styles.sponsorVisualWrap}>
                      {slide.banner_image_url ? (
                        <Image
                          source={{ uri: slide.banner_image_url }}
                          style={styles.sponsorShowcasePhoto}
                        />
                      ) : (
                        <View style={styles.sponsorPhotoFallback}>
                          <Text style={styles.sponsorPhotoInitial}>
                            {(slide.seller_name || 'P').charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={[styles.floatingChip, styles.sponsorFloatingTag]}>
                        <Text style={styles.floatingChipTxt}>★ Featured Pro</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Minimal clickable pagination capsules with animated progress (5 dots, no arrows) */}
        {carouselSlides.length > 1 && (
          <View style={[styles.dotsRow, { bottom: isWide ? 16 : 11 }]}>
            <View style={styles.dotsPillTrack}>
              {carouselSlides.map((slide: any, idx: number) => {
                const isCurrent = idx === activeIndex;
                return (
                  <TouchableOpacity
                    key={slide.id}
                    activeOpacity={0.8}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Go to slide ${idx + 1} of ${carouselSlides.length}`}
                    onPress={() => goToSlide(idx)}
                    style={[styles.dotBase, isCurrent ? styles.dotActiveTrack : styles.dotInactive]}
                  >
                    {isCurrent ? (
                      <Animated.View
                        style={[
                          styles.dotActiveFill,
                          {
                            width: progressAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [isHovered ? '100%' : '14%', '100%'],
                            }),
                          },
                        ]}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

// 3. Local Featured Providers Carousel (Light / Dark Mode Adaptive)
export function LocalFeaturedProvidersCarousel({
  ads,
  selectedState,
}: {
  ads: any[];
  selectedState?: string;
}) {
  const { colors, isDark } = useTheme();

  const featuredAds = ads.filter((a) => {
    if (a.ad_slot !== 'featured_strip' || !a.is_active) return false;
    if (a.expires_at && new Date(a.expires_at).getTime() < Date.now()) return false;
    if (!selectedState || selectedState === 'All') return true;
    return (
      !a.target_state ||
      a.target_state === 'All Malaysia' ||
      a.target_state === 'All Singapore' ||
      a.target_state === selectedState
    );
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingRight: 20 }}
      >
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
                onPress={() =>
                  router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })
                }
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
                    <Text
                      style={[styles.featInitial, { color: isDark ? colors.brand : '#1E1E1E' }]}
                    >
                      {(ad.seller_name || 'P').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featName, { color: colors.text }]} numberOfLines={1}>
                    {ad.seller_name}
                  </Text>
                  <Text
                    style={[styles.featState, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    📍 {ad.target_state || 'Verified'}
                  </Text>
                  <Text style={styles.featRating}>★ 5.0 · Featured Pro</Text>
                </View>
              </TouchableOpacity>

              <Text style={[styles.featHeadline, { color: colors.textSecondary }]} numberOfLines={2}>
                {ad.headline}
              </Text>

              {hasWa ? (
                <TouchableOpacity
                  style={styles.waBtn}
                  onPress={() => openWhatsApp(ad.whatsapp_number, ad.seller_name)}
                >
                  <Text style={styles.waBtnTxt}>WhatsApp Direct</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.profileBtn}
                  onPress={() =>
                    router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })
                  }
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
          onPress={navigateToAdsBoost}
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
    (a) =>
      a.ad_slot === 'urgent_lead' &&
      a.is_active &&
      (!a.expires_at || new Date(a.expires_at).getTime() >= Date.now())
  );

  return (
    <View style={styles.urgentWrap}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text style={[styles.urgentHeader, { color: colors.textSecondary }]}>
          Priority Urgent-Response Providers
        </Text>
        <TouchableOpacity onPress={navigateToAdsBoost}>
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
          onPress={navigateToAdsBoost}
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
            onPress={() =>
              router.push({ pathname: '/public-profile', params: { id: ad.seller_id } })
            }
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Text style={[styles.urgentName, { color: colors.text }]}>{ad.seller_name}</Text>
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentBadgeTxt}>URGENT PUSH</Text>
                </View>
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
  outerWrap: {
    width: '100%',
    alignItems: 'center',
    paddingBottom: 4,
  },
  heroCardShell: {
    position: 'relative',
    backgroundColor: '#141416',
    overflow: 'hidden',
    borderWidth: 1,
  },
  heroCardShadowLight: {
    shadowColor: '#09090B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
  },
  skeletonCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  editorialSlideBg: {
    backgroundColor: '#141416',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  glowOrbTopRight: {
    position: 'absolute',
    top: -110,
    right: -70,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(253, 203, 2, 0.14)',
  },
  glowOrbBottomLeft: {
    position: 'absolute',
    bottom: -120,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(253, 203, 2, 0.06)',
  },

  slideInnerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  slideInnerRowWide: {
    paddingHorizontal: 52,
    paddingBottom: 14,
  },
  slideInnerRowMedium: {
    paddingHorizontal: 32,
    paddingBottom: 14,
  },
  slideInnerRowMobile: {
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  slideTextCol: {
    flex: 1,
    minWidth: 0,
  },

  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
    marginBottom: 14,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FDCB02',
  },
  eyebrowTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E4E4E7',
    letterSpacing: 0.7,
  },

  editorialHeading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 29,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  editorialHeadingMedium: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  editorialHeadingWide: {
    fontSize: 40,
    lineHeight: 47,
    letterSpacing: -1,
    marginBottom: 12,
  },
  editorialHeadingAccent: {
    color: '#FDCB02',
    fontStyle: 'italic',
    fontWeight: '700',
  },

  editorialSub: {
    fontSize: 12.5,
    color: '#D4D4D8',
    fontWeight: '400',
    lineHeight: 18,
    marginBottom: 16,
    maxWidth: 490,
  },
  editorialSubWide: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 22,
  },

  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  primaryCtaBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#18181B',
    letterSpacing: -0.1,
  },
  secondaryLinkBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  secondaryLinkTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E4E4E7',
  },

  // Right-side layered UI showcase (Desktop)
  visualStage: {
    width: 318,
    height: 210,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  backGlassPlate: {
    position: 'absolute',
    width: 266,
    height: 158,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  mainShowcaseCard: {
    width: 274,
    borderRadius: 16,
    backgroundColor: 'rgba(30, 30, 35, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  showcaseTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  liveChipTxt: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#86EFAC',
    letterSpacing: 0.4,
  },
  showcaseMetaMuted: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  miniBannerPreview: {
    backgroundColor: '#141416',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(253, 203, 2, 0.45)',
    padding: 11,
    marginBottom: 12,
  },
  miniBannerTag: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#FDCB02',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  miniBannerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 7,
  },
  miniBannerBarTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  miniBannerBarFill: {
    width: '68%',
    height: '100%',
    backgroundColor: '#FDCB02',
    borderRadius: 2,
  },
  showcaseFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  showcasePriceLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#A1A1AA',
    letterSpacing: 0.5,
  },
  showcasePriceVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 1,
  },
  showcasePillStatic: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  showcasePillStaticTxt: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#F4F4F5',
  },

  mockProHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  mockAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mockAvatarTxt: {
    fontSize: 13,
    fontWeight: '900',
    color: '#18181B',
  },
  mockProName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mockProSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  mockProRating: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FDCB02',
  },
  mockProLoc: {
    fontSize: 11,
    color: '#A1A1AA',
  },
  mockVerifiedBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  mockVerifiedTxt: {
    fontSize: 9,
    fontWeight: '800',
    color: '#86EFAC',
  },
  mockTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  mockTag: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  mockTagTxt: {
    fontSize: 10,
    fontWeight: '600',
    color: '#E4E4E7',
  },
  mockFooterDivider: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingTop: 10,
  },
  mockWaPill: {
    backgroundColor: '#25D366',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  mockWaPillTxt: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  mockJobTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  mockJobMeta: {
    fontSize: 11,
    color: '#A1A1AA',
    marginBottom: 12,
  },
  mockQuotesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  mockQuoteDotStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mockMiniDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#1E1E23',
  },
  mockQuotesTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E4E4E7',
  },

  proCrownChip: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  proCrownChipTxt: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#18181B',
    letterSpacing: 0.4,
  },
  proPerkListMini: {
    gap: 5,
    marginBottom: 10,
  },
  proPerkItemMini: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#E4E4E7',
  },

  floatingChip: {
    position: 'absolute',
    backgroundColor: 'rgba(20, 20, 24, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  floatingChipTxt: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#F4F4F5',
  },
  floatingChipTopLeft: {
    top: 4,
    left: 2,
  },
  floatingChipBottomRight: {
    bottom: 2,
    right: 0,
  },
  floatingChipTopRight: {
    top: 4,
    right: 0,
  },
  floatingChipBottomLeft: {
    bottom: 2,
    left: 0,
  },

  // Sponsor auto-generated slide right photo
  sponsorVisualWrap: {
    width: 224,
    height: 210,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  sponsorShowcasePhoto: {
    width: 196,
    height: 196,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(253, 203, 2, 0.55)',
    backgroundColor: '#27272A',
  },
  sponsorPhotoFallback: {
    width: 196,
    height: 196,
    borderRadius: 24,
    backgroundColor: '#222227',
    borderWidth: 1.5,
    borderColor: 'rgba(253, 203, 2, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sponsorPhotoInitial: {
    fontSize: 58,
    fontWeight: '900',
    color: '#FDCB02',
  },
  sponsorFloatingTag: {
    bottom: 6,
    left: 0,
  },

  // Custom uploaded banner overlays
  customBannerBottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 88,
    backgroundColor: 'rgba(16, 16, 18, 0.42)',
  },
  topLeftSponsored: {
    position: 'absolute',
    top: 14,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 20, 24, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  topLeftSponsoredTxt: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#F4F4F5',
    letterSpacing: 0.2,
  },
  bottomRightFloatingCta: {
    position: 'absolute',
    bottom: 14,
    right: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  bottomRightFloatingCtaTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#18181B',
  },

  // Minimal progress-bar pagination pills
  dotsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  dotsPillTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(12, 12, 14, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dotBase: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  dotActiveTrack: {
    width: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  dotActiveFill: {
    height: '100%',
    backgroundColor: '#FDCB02',
    borderRadius: 3,
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },

  // 3. Featured Local Providers (preserved)
  featuredSection: { marginBottom: 20 },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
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
  featAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  featInitial: { fontSize: 16, fontWeight: '900' },
  featName: { fontSize: 13, fontWeight: '900' },
  featState: { fontSize: 11, marginTop: 1 },
  featRating: { fontSize: 11, fontWeight: '800', color: '#D97706', marginTop: 1 },
  featHeadline: { fontSize: 11, lineHeight: 16, height: 32, marginBottom: 10 },
  waBtn: { backgroundColor: '#25D366', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  waBtnTxt: { color: '#FFF', fontSize: 11, fontWeight: '900' },
  profileBtn: { backgroundColor: '#FDCB02', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  profileBtnTxt: { color: '#1E1E1E', fontSize: 11, fontWeight: '900' },

  // 4. Urgent Lead Direct Push (preserved)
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