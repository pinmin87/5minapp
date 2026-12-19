// components/SubscribedProviderCard.tsx (Horizontal-Only Card + Full-Bleed Stretched Media on Multi-Col Desktop/Tablet Rows with Zero Top/Bottom White Gaps + Strictly Locked 4:3 on Mobile + AD/PRO Overlay + Star/Comment Slot + Saved Heart + Zero Truncation)
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTheme } from '../theme';

const SAVED_PROVIDERS_STORAGE_KEY = '5min_saved_providers_v1';

const g = global as any;

const readSavedMap = (): Record<string, boolean> => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SAVED_PROVIDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
  }
  if (g.CatDoesStore?.savedProviders && typeof g.CatDoesStore.savedProviders === 'object') {
    return g.CatDoesStore.savedProviders;
  }
  return {};
};

const readSavedProviderFlag = (providerId: string): boolean => {
  if (!providerId) return false;
  return Boolean(readSavedMap()[providerId]);
};

const writeSavedProviderFlag = (providerId: string, nextSaved: boolean) => {
  if (!providerId) return;
  const current = { ...readSavedMap() };
  if (nextSaved) {
    current[providerId] = true;
  } else {
    delete current[providerId];
  }
  if (g.CatDoesStore) {
    g.CatDoesStore.savedProviders = current;
  } else {
    g.CatDoesStore = { savedProviders: current };
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_PROVIDERS_STORAGE_KEY, JSON.stringify(current));
    } catch {}
  }
};

const parseAreas = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
};

// Hydration-safe viewport width so Expo Web SSR starts cleanly and adapts on resize/rotation
function useViewportWidth(): number {
  const nativeDim = useWindowDimensions();
  const [webWidth, setWebWidth] = useState<number>(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const readWidth = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      if (w > 0) setWebWidth(w);
    };
    readWidth();
    window.addEventListener('resize', readWidth);
    window.addEventListener('orientationchange', readWidth);
    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === 'function') {
      vv.addEventListener('resize', readWidth);
    }
    return () => {
      window.removeEventListener('resize', readWidth);
      window.removeEventListener('orientationchange', readWidth);
      if (vv && typeof vv.removeEventListener === 'function') {
        vv.removeEventListener('resize', readWidth);
      }
    };
  }, []);

  return Platform.OS === 'web' ? webWidth : nativeDim.width;
}

// Zero-dependency crisp Star icon (SVG on Web, text glyph on Native)
function StarIcon({ filled, size, color }: { filled: boolean; size: number; color: string }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: filled ? color : 'none',
        stroke: color,
        strokeWidth: 2,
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

// Zero-dependency crisp Heart icon (SVG on Web, text glyph on Native)
function HeartIcon({ saved, size, color }: { saved: boolean; size: number; color: string }) {
  if (Platform.OS === 'web') {
    return createElement(
      'svg' as any,
      {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: saved ? color : 'none',
        stroke: color,
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        style: { display: 'block', flexShrink: 0 },
      },
      createElement('path' as any, {
        d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
      })
    );
  }
  return (
    <Text style={{ fontSize: size + 1, color, lineHeight: size + 2, textAlign: 'center' }}>
      {saved ? '♥\uFE0E' : '♡'}
    </Text>
  );
}

interface SubscribedProviderCardProps {
  provider: any;
  isSaved?: boolean;
  onToggleSave?: (providerId: string, nextSaved: boolean) => void;
  cardWidth?: number;
  fillHeight?: boolean;
  noBottomMargin?: boolean;
}

export default function SubscribedProviderCard({
  provider,
  isSaved: controlledSaved,
  onToggleSave,
  cardWidth,
  fillHeight = false,
  noBottomMargin = false,
}: SubscribedProviderCardProps) {
  const { colors, isDark } = useTheme();
  const viewportWidth = useViewportWidth();
  const providerId = String(provider?.id || '');

  const [localSaved, setLocalSaved] = useState(false);

  // Sync saved state after client mount to avoid Web SSR hydration mismatches
  useEffect(() => {
    if (controlledSaved !== undefined || !providerId) return;
    setLocalSaved(readSavedProviderFlag(providerId));
  }, [controlledSaved, providerId]);

  const isSaved = controlledSaved !== undefined ? controlledSaved : localSaved;

  const handleToggleSave = useCallback(() => {
    if (!providerId) return;
    const next = !isSaved;
    if (controlledSaved === undefined) {
      setLocalSaved(next);
      writeSavedProviderFlag(providerId, next);
    }
    onToggleSave?.(providerId, next);
  }, [isSaved, controlledSaved, providerId, onToggleSave]);

  const handleOpenFullProfile = useCallback(() => {
    if (!providerId) return;
    router.push({ pathname: '/public-profile', params: { id: providerId } });
  }, [providerId]);

  // Only Pro Plan subscribers have their provider profile card displayed directly
  if (!provider || !provider.is_subscribed) return null;

  const gridWidth = typeof cardWidth === 'number' && cardWidth > 0 ? cardWidth : 0;
  const hasExplicitGridWidth = gridWidth > 0;
  const isTinyPhone = viewportWidth > 0 && viewportWidth < 365;
  const isSmallPhone = viewportWidth >= 365 && viewportWidth < 390;
  const isStandardPhone = viewportWidth === 0 || (viewportWidth >= 390 && viewportWidth < 430);
  const isPlusPhone = viewportWidth >= 430 && viewportWidth < 480;
  const isLargePhone = viewportWidth >= 480 && viewportWidth < 680;

  let mediaWidth = 164;
  let cardRadius = 12;
  let rightPadV = 6;
  let rightPadLeft = 9;
  let rightPadRight = 8;
  let rightSectionGap = 3;
  let rightTopGroupGap = 2;
  let ratingRowMinH = 16;
  let ratingFontSize = 10.5;
  let starSize = 11;
  let heartSize = 16.5;
  let heartBtnSize = 26;
  let heartReserveWidth = 20;
  let headlineFontSize = 11.5;
  let headlineLineHeight = 14.5;
  let metaFontSize = 9.5;
  let metaLineHeight = 12;
  let verifyFontSize = 9;
  let verifyLineHeight = 11;
  let verifyPadH = 4.5;
  let verifyPadV = 1.5;
  let fallbackInitialSize = 30;
  let badgeInset = 5;
  let isUltraCompactBadges = true;
  let maxAreasShown = 1;

  if (hasExplicitGridWidth) {
    // Multi-column horizontal cards (Laptop/Desktop 4-col & Tablet 2-col)
    if (gridWidth < 220) {
      // Split-screen or zoomed laptop 4-col (~600px–900px viewport)
      mediaWidth = 72;
      cardRadius = 9;
      rightPadV = 4;
      rightPadLeft = 5;
      rightPadRight = 5;
      rightSectionGap = 2;
      rightTopGroupGap = 1;
      ratingRowMinH = 12;
      ratingFontSize = 8;
      starSize = 8.5;
      heartSize = 12.5;
      heartBtnSize = 18;
      heartReserveWidth = 15;
      headlineFontSize = 8.5;
      headlineLineHeight = 10.5;
      metaFontSize = 7.5;
      metaLineHeight = 9.5;
      verifyFontSize = 7;
      verifyLineHeight = 9;
      verifyPadH = 3;
      verifyPadV = 1;
      fallbackInitialSize = 20;
      badgeInset = 3;
      isUltraCompactBadges = true;
      maxAreasShown = 1;
    } else if (gridWidth < 250) {
      // Narrow laptop 4-col (~900px–1050px container)
      mediaWidth = 88;
      cardRadius = 10;
      rightPadV = 5;
      rightPadLeft = 6.5;
      rightPadRight = 6;
      rightSectionGap = 2.5;
      rightTopGroupGap = 1.5;
      ratingRowMinH = 14;
      ratingFontSize = 9;
      starSize = 9.5;
      heartSize = 14;
      heartBtnSize = 22;
      heartReserveWidth = 18;
      headlineFontSize = 9.5;
      headlineLineHeight = 12;
      metaFontSize = 8;
      metaLineHeight = 10.5;
      verifyFontSize = 7.5;
      verifyLineHeight = 9.5;
      verifyPadH = 3.5;
      verifyPadV = 1;
      fallbackInitialSize = 24;
      badgeInset = 4;
      isUltraCompactBadges = true;
      maxAreasShown = 1;
    } else if (gridWidth < 280) {
      // Medium laptop 4-col (~1050px–1180px container)
      mediaWidth = 100;
      cardRadius = 10;
      rightPadV = 5.5;
      rightPadLeft = 7.5;
      rightPadRight = 6.5;
      rightSectionGap = 3;
      rightTopGroupGap = 1.5;
      ratingRowMinH = 15;
      ratingFontSize = 9.5;
      starSize = 10;
      heartSize = 14.5;
      heartBtnSize = 22;
      heartReserveWidth = 18;
      headlineFontSize = 10;
      headlineLineHeight = 12.5;
      metaFontSize = 8.5;
      metaLineHeight = 11;
      verifyFontSize = 8;
      verifyLineHeight = 10;
      verifyPadH = 4;
      verifyPadV = 1;
      fallbackInitialSize = 26;
      badgeInset = 4;
      isUltraCompactBadges = true;
      maxAreasShown = 1;
    } else if (gridWidth < 320) {
      // Standard MacBook Air 1280px 4-col (~303px per card)
      mediaWidth = 112;
      cardRadius = 11;
      rightPadV = 5.5;
      rightPadLeft = 8;
      rightPadRight = 7;
      rightSectionGap = 3;
      rightTopGroupGap = 1.5;
      ratingRowMinH = 14;
      ratingFontSize = 10;
      starSize = 10.5;
      heartSize = 15.5;
      heartBtnSize = 24;
      heartReserveWidth = 20;
      headlineFontSize = 10;
      headlineLineHeight = 13;
      metaFontSize = 8.5;
      metaLineHeight = 11;
      verifyFontSize = 8;
      verifyLineHeight = 10;
      verifyPadH = 4.5;
      verifyPadV = 1;
      fallbackInitialSize = 28;
      badgeInset = 4.5;
      isUltraCompactBadges = true;
      maxAreasShown = 1;
    } else if (gridWidth < 400) {
      // Spacious MacBook Air 1440/1470px 4-col (~330px–355px per card) or portrait tablet 2-col
      mediaWidth = 132;
      cardRadius = 11;
      rightPadV = 6;
      rightPadLeft = 9;
      rightPadRight = 8;
      rightSectionGap = 3;
      rightTopGroupGap = 2;
      ratingRowMinH = 15;
      ratingFontSize = 10.5;
      starSize = 11;
      heartSize = 16.5;
      heartBtnSize = 25;
      heartReserveWidth = 21;
      headlineFontSize = 11;
      headlineLineHeight = 14;
      metaFontSize = 9;
      metaLineHeight = 11.5;
      verifyFontSize = 8.5;
      verifyLineHeight = 10.5;
      verifyPadH = 4.5;
      verifyPadV = 1.5;
      fallbackInitialSize = 32;
      badgeInset = 5;
      isUltraCompactBadges = false;
      maxAreasShown = 1;
    } else {
      // Roomy landscape tablet 2-col or ultra-wide desktop 4-col (400px+)
      mediaWidth = 156;
      cardRadius = 12;
      rightPadV = 10;
      rightPadLeft = 12;
      rightPadRight = 12;
      rightSectionGap = 6;
      rightTopGroupGap = 3.5;
      ratingRowMinH = 19;
      ratingFontSize = 12;
      starSize = 12.5;
      heartSize = 18.5;
      heartBtnSize = 28;
      heartReserveWidth = 24;
      headlineFontSize = 13.5;
      headlineLineHeight = 18;
      metaFontSize = 11;
      metaLineHeight = 14.5;
      verifyFontSize = 10;
      verifyLineHeight = 12.5;
      verifyPadH = 6;
      verifyPadV = 2;
      fallbackInitialSize = 36;
      badgeInset = 6;
      isUltraCompactBadges = false;
      maxAreasShown = 2;
    }
  } else {
    // Mobile single-column horizontal card (strictly locked 4:3)
    const isCompactMobile = isTinyPhone || isSmallPhone || isStandardPhone || isPlusPhone;
    mediaWidth = isTinyPhone
      ? 144
      : isSmallPhone
      ? 152
      : isStandardPhone
      ? 164
      : isPlusPhone
      ? 176
      : 184;
    cardRadius = 12;
    rightPadV = isTinyPhone
      ? 5
      : isSmallPhone || isStandardPhone
      ? 6
      : isPlusPhone
      ? 8
      : isLargePhone
      ? 10
      : 11;
    rightPadLeft = isTinyPhone || isSmallPhone ? 8 : isStandardPhone ? 9 : isPlusPhone ? 10 : 14;
    rightPadRight = isTinyPhone || isSmallPhone ? 8 : isStandardPhone ? 8 : isPlusPhone ? 10 : 14;
    rightSectionGap = isTinyPhone ? 2.5 : isStandardPhone || isSmallPhone ? 3 : isPlusPhone ? 4 : 6;
    rightTopGroupGap = isTinyPhone ? 1.5 : isStandardPhone || isSmallPhone ? 2 : isPlusPhone ? 3 : 4;
    ratingRowMinH = isTinyPhone || isSmallPhone ? 15 : isCompactMobile ? 16 : 20;
    ratingFontSize = isTinyPhone
      ? 10
      : isSmallPhone
      ? 10
      : isStandardPhone
      ? 10.5
      : isPlusPhone
      ? 11.5
      : 12.5;
    starSize = isTinyPhone ? 10 : isCompactMobile ? 11 : 13;
    heartSize = isTinyPhone ? 15 : isCompactMobile ? 16.5 : 19;
    heartBtnSize = isTinyPhone ? 24 : isCompactMobile ? 26 : 30;
    heartReserveWidth = isCompactMobile ? 20 : heartBtnSize - 2;
    headlineFontSize = isTinyPhone
      ? 10.5
      : isSmallPhone
      ? 11
      : isStandardPhone
      ? 11.5
      : isPlusPhone
      ? 12.5
      : 14;
    headlineLineHeight = isTinyPhone
      ? 13
      : isSmallPhone
      ? 13.5
      : isStandardPhone
      ? 14.5
      : isPlusPhone
      ? 16
      : 18.5;
    metaFontSize = isTinyPhone ? 9 : isSmallPhone || isStandardPhone ? 9.5 : isPlusPhone ? 10.5 : 11.5;
    metaLineHeight = isTinyPhone ? 11 : isSmallPhone || isStandardPhone ? 12 : isPlusPhone ? 13.5 : 16;
    verifyFontSize = isTinyPhone ? 8.5 : isSmallPhone || isStandardPhone ? 9 : isPlusPhone ? 9.5 : 11;
    verifyLineHeight = isTinyPhone ? 10.5 : isSmallPhone || isStandardPhone ? 11 : isPlusPhone ? 12 : 14;
    verifyPadH = isCompactMobile ? 4.5 : 7;
    verifyPadV = isCompactMobile ? 1.5 : 2.5;
    fallbackInitialSize = isTinyPhone ? 26 : isSmallPhone ? 28 : isStandardPhone ? 30 : isPlusPhone ? 34 : 40;
    badgeInset = isCompactMobile ? 5 : 7;
    isUltraCompactBadges = isCompactMobile;
    maxAreasShown = isCompactMobile ? 1 : 2;
  }

  // Baseline 4:3 (1200x900) height; multi-col grid stretches seamlessly with taller rows to prevent white strips
  const mediaHeight = Math.round((mediaWidth * 3) / 4);
  const innerCornerRadius = Math.max(0, cardRadius - 1);

  // Used only for fallback letter tile when avatar_url is empty (name text is removed from card)
  const fallbackName = provider.display_name || provider.full_name || 'Service Provider';
  const shortHeadline = (
    provider.title ||
    provider.sub_category ||
    provider.primary_category ||
    'Local Service Specialist'
  ).trim();

  // Reserved Star Rating & Comment Count slot (auto-populates once rating/review_count columns are connected)
  const rawRating = Number(provider.rating ?? provider.avg_rating ?? 0);
  const rawReviewCount = Number(
    provider.review_count ?? provider.reviews_count ?? provider.comments_count ?? 0
  );
  const hasRating = Number.isFinite(rawRating) && rawRating > 0;
  const safeCount = Number.isFinite(rawReviewCount) && rawReviewCount >= 0 ? Math.floor(rawReviewCount) : 0;
  const ratingText = hasRating ? rawRating.toFixed(1) : 'New';
  const commentCountText = `(${safeCount})`;

  const areas = parseAreas(provider.service_areas);
  const stateLabel = (provider.service_state || '').trim();
  let areaText = stateLabel || 'Malaysia';
  if (areas.length > 0) {
    const topAreas = areas.slice(0, maxAreasShown).join(', ');
    const extraCount = areas.length > maxAreasShown ? ` +${areas.length - maxAreasShown}` : '';
    areaText = stateLabel ? `${stateLabel} · ${topAreas}${extraCount}` : `${topAreas}${extraCount}`;
  }

  const isSponsored = !!provider.is_featured_ad || !!provider.isSponsored;
  const isLicenseVerified = !!provider.is_subscribed && !!provider.license_verified;
  const verificationText = isLicenseVerified ? '✓ License Verified' : '👑 Pro Verified';

  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';
  const mutedText = isDark ? '#71717A' : '#95979D';
  const starActiveColor = isDark ? '#FDCB02' : '#222325';
  const starMutedColor = isDark ? '#52525B' : '#CBD5E1';
  const heartColor = isSaved ? '#EF4444' : isDark ? '#71717A' : '#C5C6C9';

  const verifyBg = isLicenseVerified
    ? isDark
      ? 'rgba(34, 197, 94, 0.16)'
      : '#ECFDF5'
    : isDark
    ? 'rgba(253, 203, 2, 0.14)'
    : '#FEFCE8';

  const verifyBorder = isLicenseVerified
    ? isDark
      ? 'rgba(34, 197, 94, 0.36)'
      : '#BBF7D0'
    : isDark
    ? 'rgba(253, 203, 2, 0.38)'
    : '#FDE047';

  const verifyTextColor = isLicenseVerified
    ? isDark
      ? '#4ADE80'
      : '#15803D'
    : isDark
    ? '#FDCB02'
    : '#854D0E';

  const isGridCompactBadges = hasExplicitGridWidth && gridWidth < 320;

  return (
    <View
      style={[
        styles.cardShadowWrap,
        {
          borderRadius: cardRadius,
          marginBottom: noBottomMargin ? 0 : 12,
        },
        fillHeight && styles.fillFlex,
        !isDark && styles.cardShadowLight,
      ]}
    >
      <View
        style={[
          styles.cardInner,
          fillHeight && styles.fillFlex,
          {
            borderRadius: cardRadius,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Main Pressable Horizontal Card Body (Heart sits outside as sibling so taps never bubble into navigation) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleOpenFullProfile}
          style={[
            styles.cardMainTouch,
            fillHeight && styles.fillFlex,
            {
              minHeight: mediaHeight,
              alignItems: hasExplicitGridWidth ? 'stretch' : 'center',
            },
          ]}
        >
          {/* Left: Full-Bleed Image (stretches with row height on desktop/tablet grids; locked 4:3 on mobile) */}
          <View
            style={[
              styles.leftMediaBox,
              {
                width: mediaWidth,
                minHeight: mediaHeight,
                borderTopLeftRadius: innerCornerRadius,
                borderBottomLeftRadius: innerCornerRadius,
                backgroundColor: isDark ? '#18181B' : '#F4F4F5',
              },
              hasExplicitGridWidth
                ? styles.leftMediaStretch
                : {
                    height: mediaHeight,
                    maxHeight: mediaHeight,
                    aspectRatio: 4 / 3,
                    alignSelf: 'center',
                  },
            ]}
          >
            {provider.avatar_url ? (
              <Image
                source={{ uri: provider.avatar_url }}
                resizeMode="cover"
                style={styles.mediaImgFill}
                // @ts-ignore
                onContextMenu={(e: any) => e?.preventDefault?.()}
              />
            ) : (
              <View
                style={[
                  styles.mediaFallbackFill,
                  {
                    backgroundColor: colors.brandSoft,
                    borderRightWidth: 1,
                    borderRightColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.fallbackInitial,
                    {
                      fontSize: fallbackInitialSize,
                      color: isDark ? colors.brand : '#18181B',
                    },
                  ]}
                >
                  {fallbackName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            {/* Top-Left Overlay Badges (Matches Fiverr iOS AD + PRO placement) */}
            <View
              style={[
                styles.badgeRowTopLeft,
                {
                  top: badgeInset,
                  left: badgeInset,
                  gap: isGridCompactBadges ? 2.5 : 4,
                },
              ]}
            >
              {isSponsored && (
                <View
                  style={[
                    styles.adCornerPill,
                    isUltraCompactBadges && styles.cornerPillCompact,
                    isGridCompactBadges && styles.cornerPillMini,
                  ]}
                >
                  <Text
                    style={[
                      styles.adCornerTxt,
                      isUltraCompactBadges && styles.cornerTxtCompact,
                      isGridCompactBadges && styles.cornerTxtMini,
                    ]}
                  >
                    AD
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.proCornerPill,
                  isUltraCompactBadges && styles.cornerPillCompact,
                  isGridCompactBadges && styles.cornerPillMini,
                ]}
              >
                <Text
                  style={[
                    styles.proCornerTxt,
                    isUltraCompactBadges && styles.cornerTxtCompact,
                    isGridCompactBadges && styles.cornerTxtMini,
                  ]}
                >
                  PRO
                </Text>
              </View>
            </View>
          </View>

          {/* Right: Top (Star + Comment slot) | Middle (Full Short Headline) | Bottom (Area + Verification) */}
          <View
            style={[
              styles.rightContentBox,
              {
                minHeight: mediaHeight,
                alignSelf: 'stretch',
                paddingTop: rightPadV,
                paddingBottom: rightPadV,
                paddingLeft: rightPadLeft,
                paddingRight: rightPadRight,
                gap: rightSectionGap,
              },
            ]}
          >
            <View style={{ gap: rightTopGroupGap, minWidth: 0 }}>
              {/* Row 1: Reserved Star Rating & Comment Count (leaves space on right for Saved Heart) */}
              <View
                style={[
                  styles.ratingRow,
                  {
                    minHeight: ratingRowMinH,
                    paddingRight: heartReserveWidth,
                    gap: isGridCompactBadges ? 2.5 : 4,
                  },
                ]}
              >
                <StarIcon
                  filled={hasRating}
                  size={starSize}
                  color={hasRating ? starActiveColor : starMutedColor}
                />
                <Text
                  style={[
                    styles.ratingScoreTxt,
                    {
                      fontSize: ratingFontSize,
                      color: hasRating ? primaryText : mutedText,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {ratingText}
                </Text>
                <Text
                  style={[
                    styles.ratingCountTxt,
                    {
                      fontSize: ratingFontSize,
                      color: secondaryText,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {commentCountText}
                </Text>
              </View>

              {/* Row 2: Full Short Headline (zero truncation, no Name, no About) */}
              <Text
                style={[
                  styles.headlineTxt,
                  {
                    fontSize: headlineFontSize,
                    lineHeight: headlineLineHeight,
                    color: primaryText,
                  },
                ]}
              >
                {shortHeadline}
              </Text>
            </View>

            {/* Row 3: Service Area + Verification Tag (inline wrap, zero truncation) */}
            <View
              style={[
                styles.bottomMetaWrap,
                {
                  columnGap: isUltraCompactBadges ? 4 : 6,
                  rowGap: isUltraCompactBadges ? 2 : 3,
                },
              ]}
            >
              <Text
                style={[
                  styles.areaTxt,
                  {
                    fontSize: metaFontSize,
                    lineHeight: metaLineHeight,
                    color: secondaryText,
                  },
                ]}
              >
                📍 {areaText}
              </Text>

              <View
                style={[
                  styles.verifyInlineTag,
                  {
                    backgroundColor: verifyBg,
                    borderColor: verifyBorder,
                    borderRadius: isUltraCompactBadges ? 4 : 5,
                    paddingHorizontal: verifyPadH,
                    paddingVertical: verifyPadV,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.verifyBadgeTxt,
                    {
                      fontSize: verifyFontSize,
                      lineHeight: verifyLineHeight,
                      color: verifyTextColor,
                    },
                  ]}
                >
                  {verificationText}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Top-Right Independent Saved Heart Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remove from saved providers' : 'Save provider'}
          accessibilityState={{ selected: isSaved }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={handleToggleSave}
          style={[
            styles.saveHeartBtn,
            {
              width: heartBtnSize,
              height: heartBtnSize,
              borderRadius: heartBtnSize / 2,
              top: Math.max(1, rightPadV + ratingRowMinH / 2 - heartBtnSize / 2),
              right: Math.max(1, rightPadRight - (isUltraCompactBadges ? 4 : 6)),
            },
          ]}
        >
          <HeartIcon saved={isSaved} size={heartSize} color={heartColor} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardShadowWrap: {
    width: '100%',
    minWidth: 0,
  },
  fillFlex: {
    flex: 1,
    minWidth: 0,
    ...Platform.select({
      web: { height: '100%' } as any,
      default: {},
    }),
  },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardInner: {
    width: '100%',
    minWidth: 0,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  cardMainTouch: {
    flexDirection: 'row',
    width: '100%',
    minWidth: 0,
  },
  leftMediaBox: {
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  leftMediaStretch: {
    alignSelf: 'stretch',
  },
  mediaImgFill: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    ...Platform.select({ web: { userSelect: 'none' as any }, default: {} }),
  },
  mediaFallbackFill: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackInitial: {
    fontWeight: '800',
  },
  badgeRowTopLeft: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  adCornerPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(24, 24, 27, 0.14)',
  },
  adCornerTxt: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#18181B',
    letterSpacing: 0.4,
  },
  proCornerPill: {
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proCornerTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },
  cornerPillCompact: {
    paddingHorizontal: 4.5,
    paddingVertical: 1.5,
    borderRadius: 3.5,
  },
  cornerTxtCompact: {
    fontSize: 7.5,
    letterSpacing: 0.3,
  },
  cornerPillMini: {
    paddingHorizontal: 3.5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  cornerTxtMini: {
    fontSize: 6.5,
    letterSpacing: 0.2,
  },

  rightContentBox: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  ratingScoreTxt: {
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  ratingCountTxt: {
    fontWeight: '500',
  },
  headlineTxt: {
    fontWeight: '600',
    letterSpacing: -0.15,
    flexShrink: 1,
  },

  bottomMetaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minWidth: 0,
  },
  areaTxt: {
    fontWeight: '500',
    flexShrink: 1,
    minWidth: 0,
  },
  verifyInlineTag: {
    borderWidth: 1,
    maxWidth: '100%',
    flexShrink: 1,
  },
  verifyBadgeTxt: {
    fontWeight: '700',
  },

  saveHeartBtn: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
});