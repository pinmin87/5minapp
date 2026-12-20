// components/SubscribedProviderCard.tsx (Fiverr Web Pure White 4:3 Vertical Card with 2-Area Smart Fit + 16px Rating/Area Gap on Web Only + Fiverr Mobile iOS Locked 4:3 Horizontal Card + Zero Truncation)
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

// Zero-dependency crisp Heart icon (supports Fiverr-style translucent inner fill + white stroke on Web)
function HeartIcon({
  saved,
  size,
  color,
  fillColor,
  strokeWidth = 1.9,
  dropShadow = false,
}: {
  saved: boolean;
  size: number;
  color: string;
  fillColor?: string;
  strokeWidth?: number;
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
        strokeWidth,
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
        { fontSize: size + 1, color, lineHeight: size + 2, textAlign: 'center' },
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

interface SubscribedProviderCardProps {
  provider: any;
  isSaved?: boolean;
  onToggleSave?: (providerId: string, nextSaved: boolean) => void;
  cardWidth?: number;
  fillHeight?: boolean;
  noBottomMargin?: boolean;
  layout?: 'auto' | 'vertical' | 'horizontal';
}

export default function SubscribedProviderCard({
  provider,
  isSaved: controlledSaved,
  onToggleSave,
  cardWidth,
  fillHeight = false,
  noBottomMargin = false,
  layout = 'auto',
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

  // Desktop 4-col / Tablet 2-col grids use Fiverr Web style (4:3 image on top, airy borderless info below);
  // Mobile single-column stays Fiverr Mobile iOS horizontal style (locked 4:3 left image)
  const isVertical =
    layout === 'vertical' || (layout === 'auto' && hasExplicitGridWidth);
  const isWebVertical = isVertical && Platform.OS === 'web';

  const isTinyPhone = viewportWidth > 0 && viewportWidth < 365;
  const isSmallPhone = viewportWidth >= 365 && viewportWidth < 390;
  const isStandardPhone = viewportWidth === 0 || (viewportWidth >= 390 && viewportWidth < 430);
  const isPlusPhone = viewportWidth >= 430 && viewportWidth < 480;
  const isLargePhone = viewportWidth >= 480 && viewportWidth < 680;
  const isCompactMobile = isTinyPhone || isSmallPhone || isStandardPhone || isPlusPhone;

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
  const safeCount =
    Number.isFinite(rawReviewCount) && rawReviewCount >= 0 ? Math.floor(rawReviewCount) : 0;
  const ratingText = hasRating ? rawRating.toFixed(1) : 'New';
  const commentCountText = `(${safeCount})`;

  // On Web desktop vertical cards, show up to 2 areas (+N) when width permits,
  // with a character-length guard so unusually long names drop cleanly to 1 area instead of wrapping
  const maxAreasShown = isWebVertical
    ? gridWidth === 0 || gridWidth >= 250
      ? 2
      : 1
    : isVertical
    ? gridWidth === 0 || gridWidth >= 265
      ? 2
      : 1
    : isCompactMobile
    ? 1
    : 2;

  const areas = parseAreas(provider.service_areas);
  const stateLabel = (provider.service_state || '').trim();
  let areaText = stateLabel || 'Malaysia';
  if (areas.length > 0) {
    let countToShow = maxAreasShown;
    if (isWebVertical && countToShow > 1 && areas.length > 1) {
      const twoAreas = areas.slice(0, 2).join(', ');
      const twoExtra = areas.length > 2 ? ` +${areas.length - 2}` : '';
      const candidateTwo = stateLabel
        ? `${stateLabel} · ${twoAreas}${twoExtra}`
        : `${twoAreas}${twoExtra}`;
      const maxLen = gridWidth === 0 || gridWidth >= 275 ? 42 : 34;
      if (candidateTwo.length > maxLen) {
        countToShow = 1;
      }
    }
    const topAreas = areas.slice(0, countToShow).join(', ');
    const extraCount = areas.length > countToShow ? ` +${areas.length - countToShow}` : '';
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

  const verifyBg = isLicenseVerified
    ? isDark
      ? 'rgba(34, 197, 94, 0.14)'
      : '#F0FDF4'
    : isDark
    ? 'rgba(253, 203, 2, 0.12)'
    : '#FEFCE8';

  const verifyBorder = isLicenseVerified
    ? isDark
      ? 'rgba(34, 197, 94, 0.30)'
      : '#D1FAE5'
    : isDark
    ? 'rgba(253, 203, 2, 0.32)'
    : '#FEF08A';

  const verifyTextColor = isLicenseVerified
    ? isDark
      ? '#4ADE80'
      : '#15803D'
    : isDark
    ? '#FDCB02'
    : '#854D0E';

  // ==================== FIVERR WEB STYLE (4:3 Image on Top, Light Airy Info Below) ====================
  if (isVertical) {
    const isTight = gridWidth > 0 && gridWidth < 235;
    const isMedium = gridWidth >= 235 && gridWidth < 270;

    const vMediaRadius = isTight ? 7 : 8;
    const vBadgeInset = isTight ? 7 : 9;
    const vHeadlineFont = isTight ? 12 : isMedium ? 13.5 : 14.5;
    const vHeadlineLH = isTight ? 16.5 : isMedium ? 19 : 20.5;
    const vRatingFont = isWebVertical
      ? isTight
        ? 10
        : 10.5
      : isTight
      ? 11
      : isMedium
      ? 11.5
      : 12;
    const vStarSize = isWebVertical
      ? isTight
        ? 10.5
        : 11.5
      : isTight
      ? 11
      : isMedium
      ? 12
      : 13;
    const vHeartBtnSize = isTight ? 26 : 30;
    const vHeartSize = isTight ? 17 : isMedium ? 19 : 21;
    const vMetaFont = isWebVertical
      ? isTight
        ? 9.5
        : 10
      : isTight
      ? 10
      : isMedium
      ? 11
      : 11.5;
    const vMetaLH = isWebVertical
      ? isTight
        ? 13
        : 14
      : isTight
      ? 13.5
      : isMedium
      ? 15
      : 16;
    const vVerifyFont = isTight ? 9 : isMedium ? 9.5 : 10;
    const vVerifyLH = isTight ? 11.5 : isMedium ? 12 : 13;
    const vFallbackInitial = isTight ? 32 : isMedium ? 38 : 42;
    const vInfoPadTop = isTight ? 8 : 10;
    // Clear breathing gap between Star/Comment and 2-area Service Area on Web only
    const vMetaRowColGap = isWebVertical
      ? isTight
        ? 10
        : isMedium
        ? 12
        : 16
      : 8;

    // Fiverr-like calm charcoal body copy for comfortable scanning
    const headlineColor = isDark ? colors.text : '#404145';
    const imageHairlineColor = isDark
      ? 'rgba(255, 255, 255, 0.09)'
      : 'rgba(24, 24, 27, 0.07)';
    const fallbackBg = isDark ? '#202026' : '#F4F5F7';
    const fallbackInitialColor = isDark ? '#E4E4E7' : '#27272A';

    // Fiverr bare translucent heart (no chunky dark circle pill)
    const heartStrokeColor = isSaved ? '#EF4444' : '#FFFFFF';
    const heartFillColor = isSaved
      ? '#EF4444'
      : provider.avatar_url
      ? 'rgba(24, 24, 27, 0.36)'
      : 'rgba(24, 24, 27, 0.28)';

    return (
      <View
        style={[
          styles.verticalCardRoot,
          fillHeight && styles.verticalFillHeight,
          {
            marginBottom: noBottomMargin ? 0 : 28,
          },
        ]}
      >
        {/* Top: Full-Width 4:3 (1200x900) Crisp Rounded Showcase Image */}
        <View style={styles.verticalMediaWrap}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleOpenFullProfile}
            style={[
              styles.verticalMediaTouch,
              {
                borderRadius: vMediaRadius,
                backgroundColor: fallbackBg,
                borderWidth: 1,
                borderColor: imageHairlineColor,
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
                  { backgroundColor: fallbackBg },
                ]}
              >
                <Text
                  style={[
                    styles.fallbackInitial,
                    {
                      fontSize: vFallbackInitial,
                      fontWeight: '700',
                      color: fallbackInitialColor,
                    },
                  ]}
                >
                  {fallbackName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            {/* Top-Left Overlay Badges (AD + PRO) */}
            <View
              style={[
                styles.badgeRowTopLeft,
                { top: vBadgeInset, left: vBadgeInset, gap: 4 },
              ]}
            >
              {isSponsored && (
                <View
                  style={[
                    styles.adCornerPill,
                    isTight && styles.cornerPillCompact,
                  ]}
                >
                  <Text
                    style={[
                      styles.adCornerTxt,
                      isTight && styles.cornerTxtCompact,
                    ]}
                  >
                    AD
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.proCornerPill,
                  isTight && styles.cornerPillCompact,
                ]}
              >
                <Text
                  style={[
                    styles.proCornerTxt,
                    isTight && styles.cornerTxtCompact,
                  ]}
                >
                  PRO
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Top-Right Bare Fiverr-Style Saved Heart Button (Sibling so taps never trigger navigation) */}
          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove from saved providers' : 'Save provider'}
            accessibilityState={{ selected: isSaved }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={handleToggleSave}
            style={[
              styles.verticalHeartOverlayBtn,
              {
                width: vHeartBtnSize,
                height: vHeartBtnSize,
                top: Math.max(4, vBadgeInset - 2),
                right: Math.max(4, vBadgeInset - 2),
              },
            ]}
          >
            <HeartIcon
              saved={isSaved}
              size={vHeartSize}
              color={heartStrokeColor}
              fillColor={heartFillColor}
              strokeWidth={1.85}
              dropShadow
            />
          </TouchableOpacity>
        </View>

        {/* Bottom: Clean Airy Borderless Info Area (No Name, No About, Zero Truncation) */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleOpenFullProfile}
          style={[styles.verticalInfoTouch, { paddingTop: vInfoPadTop }]}
        >
          {/* Row 1: Full Short Headline (lighter Fiverr weight & color) */}
          <Text
            style={[
              styles.verticalHeadlineTxt,
              {
                fontSize: vHeadlineFont,
                lineHeight: vHeadlineLH,
                color: headlineColor,
              },
            ]}
          >
            {shortHeadline}
          </Text>

          {/* Row 2: Star Rating & Comment Count + Service Area (up to 2 areas on Web) on the SAME Row */}
          <View
            style={[
              styles.verticalInlineMetaRow,
              {
                marginTop: isTight ? 5 : 6,
                columnGap: vMetaRowColGap,
                rowGap: 3,
              },
            ]}
          >
            <View
              style={[
                styles.verticalRatingGroup,
                isWebVertical && { gap: 3 },
              ]}
            >
              <StarIcon
                filled={hasRating}
                size={vStarSize}
                color={hasRating ? starActiveColor : starMutedColor}
              />
              <Text
                style={[
                  styles.ratingScoreTxt,
                  {
                    fontSize: vRatingFont,
                    color: hasRating ? primaryText : mutedText,
                    fontWeight: hasRating ? '700' : '600',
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
                    fontSize: vRatingFont,
                    color: isDark ? colors.textSecondary : '#74767E',
                  },
                ]}
                numberOfLines={1}
              >
                {commentCountText}
              </Text>
            </View>

            <Text
              style={[
                styles.areaTxt,
                {
                  fontSize: vMetaFont,
                  lineHeight: vMetaLH,
                  color: secondaryText,
                },
              ]}
            >
              📍 {areaText}
            </Text>
          </View>

          {/* Row 3: Subtle Verification Badge */}
          <View
            style={[
              styles.verticalVerifyRow,
              { marginTop: isTight ? 5 : 6 },
            ]}
          >
            <View
              style={[
                styles.verifyInlineTag,
                {
                  backgroundColor: verifyBg,
                  borderColor: verifyBorder,
                  borderRadius: 4,
                  paddingHorizontal: isTight ? 4.5 : 5.5,
                  paddingVertical: 1.5,
                },
              ]}
            >
              <Text
                style={[
                  styles.verifyBadgeTxt,
                  {
                    fontSize: vVerifyFont,
                    lineHeight: vVerifyLH,
                    color: verifyTextColor,
                  },
                ]}
              >
                {verificationText}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  // ==================== FIVERR MOBILE iOS STYLE (Single-Column Horizontal Card, Locked 4:3) ====================
  const heartColor = isSaved ? '#EF4444' : isDark ? '#71717A' : '#C5C6C9';
  const mediaWidth = isTinyPhone
    ? 144
    : isSmallPhone
    ? 152
    : isStandardPhone
    ? 164
    : isPlusPhone
    ? 176
    : 184;
  const mediaHeight = Math.round((mediaWidth * 3) / 4); // Exact 4:3
  const cardRadius = 12;
  const innerCornerRadius = Math.max(0, cardRadius - 1);

  const rightPadV = isTinyPhone
    ? 5
    : isSmallPhone || isStandardPhone
    ? 6
    : isPlusPhone
    ? 8
    : isLargePhone
    ? 10
    : 11;
  const rightPadLeft = isTinyPhone || isSmallPhone ? 8 : isStandardPhone ? 9 : isPlusPhone ? 10 : 14;
  const rightPadRight = isTinyPhone || isSmallPhone ? 8 : isStandardPhone ? 8 : isPlusPhone ? 10 : 14;
  const rightSectionGap = isTinyPhone ? 2.5 : isStandardPhone || isSmallPhone ? 3 : isPlusPhone ? 4 : 6;
  const rightTopGroupGap = isTinyPhone ? 1.5 : isStandardPhone || isSmallPhone ? 2 : isPlusPhone ? 3 : 4;

  const ratingRowMinH = isTinyPhone || isSmallPhone ? 15 : isCompactMobile ? 16 : 20;
  const ratingFontSize = isTinyPhone
    ? 10
    : isSmallPhone
    ? 10
    : isStandardPhone
    ? 10.5
    : isPlusPhone
    ? 11.5
    : 12.5;
  const starSize = isTinyPhone ? 10 : isCompactMobile ? 11 : 13;
  const heartSize = isTinyPhone ? 15 : isCompactMobile ? 16.5 : 19;
  const heartBtnSize = isTinyPhone ? 24 : isCompactMobile ? 26 : 30;
  const heartReserveWidth = isCompactMobile ? 20 : heartBtnSize - 2;

  const headlineFontSize = isTinyPhone
    ? 10.5
    : isSmallPhone
    ? 11
    : isStandardPhone
    ? 11.5
    : isPlusPhone
    ? 12.5
    : 14;
  const headlineLineHeight = isTinyPhone
    ? 13
    : isSmallPhone
    ? 13.5
    : isStandardPhone
    ? 14.5
    : isPlusPhone
    ? 16
    : 18.5;

  const metaFontSize = isTinyPhone ? 9 : isSmallPhone || isStandardPhone ? 9.5 : isPlusPhone ? 10.5 : 11.5;
  const metaLineHeight = isTinyPhone ? 11 : isSmallPhone || isStandardPhone ? 12 : isPlusPhone ? 13.5 : 16;
  const verifyFontSize = isTinyPhone ? 8.5 : isSmallPhone || isStandardPhone ? 9 : isPlusPhone ? 9.5 : 11;
  const verifyLineHeight = isTinyPhone ? 10.5 : isSmallPhone || isStandardPhone ? 11 : isPlusPhone ? 12 : 14;
  const verifyPadH = isCompactMobile ? 4.5 : 7;
  const verifyPadV = isCompactMobile ? 1.5 : 2.5;
  const fallbackInitialSize = isTinyPhone ? 26 : isSmallPhone ? 28 : isStandardPhone ? 30 : isPlusPhone ? 34 : 40;
  const badgeInset = isCompactMobile ? 5 : 7;

  return (
    <View
      style={[
        styles.cardShadowWrap,
        {
          borderRadius: cardRadius,
          marginBottom: noBottomMargin ? 0 : 12,
        },
        !isDark && styles.cardShadowLight,
      ]}
    >
      <View
        style={[
          styles.cardInner,
          {
            borderRadius: cardRadius,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleOpenFullProfile}
          style={[styles.cardMainTouch, { minHeight: mediaHeight }]}
        >
          {/* Left: Strictly Locked 4:3 (1200x900) Showcase Image */}
          <View
            style={[
              styles.leftMediaBox,
              {
                width: mediaWidth,
                height: mediaHeight,
                minHeight: mediaHeight,
                maxHeight: mediaHeight,
                aspectRatio: 4 / 3,
                borderTopLeftRadius: innerCornerRadius,
                borderBottomLeftRadius: innerCornerRadius,
                backgroundColor: isDark ? '#202026' : '#F4F5F7',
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
                    backgroundColor: isDark ? '#202026' : '#F4F5F7',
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
                      color: isDark ? '#E4E4E7' : '#27272A',
                    },
                  ]}
                >
                  {fallbackName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.badgeRowTopLeft,
                { top: badgeInset, left: badgeInset, gap: 4 },
              ]}
            >
              {isSponsored && (
                <View
                  style={[
                    styles.adCornerPill,
                    isCompactMobile && styles.cornerPillCompact,
                  ]}
                >
                  <Text
                    style={[
                      styles.adCornerTxt,
                      isCompactMobile && styles.cornerTxtCompact,
                    ]}
                  >
                    AD
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.proCornerPill,
                  isCompactMobile && styles.cornerPillCompact,
                ]}
              >
                <Text
                  style={[
                    styles.proCornerTxt,
                    isCompactMobile && styles.cornerTxtCompact,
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
              <View
                style={[
                  styles.ratingRow,
                  { minHeight: ratingRowMinH, paddingRight: heartReserveWidth, gap: 4 },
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

              <Text
                style={[
                  styles.headlineTxt,
                  {
                    fontSize: headlineFontSize,
                    lineHeight: headlineLineHeight,
                    color: isDark ? colors.text : '#404145',
                  },
                ]}
              >
                {shortHeadline}
              </Text>
            </View>

            <View
              style={[
                styles.bottomMetaWrap,
                {
                  columnGap: isCompactMobile ? 4 : 6,
                  rowGap: isCompactMobile ? 2 : 3,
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
                    borderRadius: isCompactMobile ? 4 : 4.5,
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
              right: Math.max(1, rightPadRight - (isCompactMobile ? 4 : 6)),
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
  // ===== Fiverr Web Vertical Borderless Styles =====
  verticalCardRoot: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'column',
    backgroundColor: 'transparent',
  },
  verticalFillHeight: {
    flex: 1,
  },
  verticalMediaWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    position: 'relative',
    flexShrink: 0,
  },
  verticalMediaTouch: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  verticalHeartOverlayBtn: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  verticalInfoTouch: {
    width: '100%',
    minWidth: 0,
    justifyContent: 'flex-start',
  },
  verticalHeadlineTxt: {
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  verticalInlineMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minWidth: 0,
  },
  verticalRatingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    flexShrink: 0,
  },
  verticalVerifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },

  // ===== Fiverr Mobile iOS Horizontal Card Styles =====
  cardShadowWrap: {
    width: '100%',
    minWidth: 0,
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
    alignItems: 'center',
    width: '100%',
    minWidth: 0,
  },
  leftMediaBox: {
    alignSelf: 'center',
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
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
    fontWeight: '700',
  },
  badgeRowTopLeft: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  adCornerPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(24, 24, 27, 0.12)',
  },
  adCornerTxt: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#18181B',
    letterSpacing: 0.4,
  },
  proCornerPill: {
    backgroundColor: '#18181B',
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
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
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  ratingCountTxt: {
    fontWeight: '400',
  },
  headlineTxt: {
    fontWeight: '500',
    letterSpacing: -0.1,
    flexShrink: 1,
  },

  bottomMetaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    minWidth: 0,
  },
  areaTxt: {
    fontWeight: '400',
    flexShrink: 1,
    minWidth: 0,
  },
  verifyInlineTag: {
    borderWidth: 1,
    maxWidth: '100%',
    flexShrink: 1,
  },
  verifyBadgeTxt: {
    fontWeight: '600',
  },

  saveHeartBtn: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
});