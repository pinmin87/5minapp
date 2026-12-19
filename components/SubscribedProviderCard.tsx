// components/SubscribedProviderCard.tsx (Desktop/Tablet 4:3 Full-Bleed Vertical Card + Mobile Locked 4:3 Horizontal Card + AD/PRO Overlay + Star/Comment Slot + Saved Heart + Zero Truncation)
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
  layout?: 'auto' | 'horizontal' | 'vertical';
  fillHeight?: boolean;
  noBottomMargin?: boolean;
}

export default function SubscribedProviderCard({
  provider,
  isSaved: controlledSaved,
  onToggleSave,
  layout = 'auto',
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

  const isTinyPhone = viewportWidth > 0 && viewportWidth < 365;
  const isSmallPhone = viewportWidth >= 365 && viewportWidth < 390;
  const isStandardPhone = viewportWidth === 0 || (viewportWidth >= 390 && viewportWidth < 430);
  const isPlusPhone = viewportWidth >= 430 && viewportWidth < 480;
  const isLargePhone = viewportWidth >= 480 && viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const isNarrowDesktop = viewportWidth >= 1024 && viewportWidth < 1200;
  const isCompactMobile = isTinyPhone || isSmallPhone || isStandardPhone || isPlusPhone;
  const isMobile = isCompactMobile || isLargePhone;

  // Desktop / Tablet default to vertical 4:3 cards (fits 4-col / 3-col grids cleanly); Phone stays horizontal 4:3
  const isVertical =
    layout === 'vertical' || (layout === 'auto' && viewportWidth >= 768);

  const cardRadius = isVertical ? 12 : isMobile ? 12 : 13;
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

  // Show 1 town + remaining count on compact phones (< 480px); 2 towns on vertical multi-col & larger screens
  const maxAreasShown = !isVertical && isCompactMobile ? 1 : 2;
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

  const cardShadowMarginStyle = {
    borderRadius: cardRadius,
    marginBottom: noBottomMargin ? 0 : 12,
  };

  // ==================== VERTICAL CARD (Desktop 4-col & Tablet 3-col) ====================
  if (isVertical) {
    const vPadH = isNarrowDesktop ? 10 : 12;
    const vPadV = isNarrowDesktop ? 10 : 11;
    const vRatingFont = isNarrowDesktop ? 11.5 : 12;
    const vStarSize = isNarrowDesktop ? 12 : 12.5;
    const vHeartSize = isNarrowDesktop ? 17 : 18.5;
    const vHeadlineFont = isNarrowDesktop ? 13 : isTablet ? 13.5 : 14;
    const vHeadlineLH = isNarrowDesktop ? 18 : isTablet ? 18.5 : 19.5;
    const vMetaFont = isNarrowDesktop ? 11 : 11.5;
    const vMetaLH = isNarrowDesktop ? 14.5 : 15.5;
    const vVerifyFont = isNarrowDesktop ? 10 : 10.5;
    const vVerifyLH = isNarrowDesktop ? 12.5 : 13.5;
    const vFallbackInitial = isNarrowDesktop ? 38 : 44;

    return (
      <View
        style={[
          cardShadowMarginStyle,
          fillHeight && styles.cardFillHeight,
          !isDark && styles.cardShadowLight,
        ]}
      >
        <View
          style={[
            styles.cardInner,
            fillHeight && styles.cardFillHeight,
            {
              borderRadius: cardRadius,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Top: Full-Bleed Locked 4:3 (1200x900) Showcase Image */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleOpenFullProfile}
            style={[
              styles.verticalMediaBox,
              {
                borderTopLeftRadius: innerCornerRadius,
                borderTopRightRadius: innerCornerRadius,
                backgroundColor: isDark ? '#18181B' : '#F4F4F5',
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
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.fallbackInitial,
                    {
                      fontSize: vFallbackInitial,
                      color: isDark ? colors.brand : '#18181B',
                    },
                  ]}
                >
                  {fallbackName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            {/* Top-Left Overlay Badges (Matches Fiverr AD + PRO placement) */}
            <View style={[styles.badgeRowTopLeft, { top: 8, left: 8 }]}>
              {isSponsored && (
                <View style={styles.adCornerPill}>
                  <Text style={styles.adCornerTxt}>AD</Text>
                </View>
              )}

              <View style={styles.proCornerPill}>
                <Text style={styles.proCornerTxt}>PRO</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Bottom Content Area */}
          <View
            style={[
              styles.verticalContentBox,
              {
                paddingHorizontal: vPadH,
                paddingTop: vPadV - 2,
                paddingBottom: vPadV,
              },
            ]}
          >
            {/* Row 1: Star/Comment Slot + Independent Saved Heart Button */}
            <View style={styles.verticalTopMetaRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleOpenFullProfile}
                style={styles.verticalRatingTouch}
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
                      color: secondaryText,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {commentCountText}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? 'Remove from saved providers' : 'Save provider'}
                accessibilityState={{ selected: isSaved }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={handleToggleSave}
                style={styles.verticalHeartBtn}
              >
                <HeartIcon saved={isSaved} size={vHeartSize} color={heartColor} />
              </TouchableOpacity>
            </View>

            {/* Row 2 & 3: Full Short Headline (Top) + Location & Verification Badge (Pinned to Bottom) */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleOpenFullProfile}
              style={styles.verticalMainTouch}
            >
              <Text
                style={[
                  styles.headlineTxt,
                  {
                    fontSize: vHeadlineFont,
                    lineHeight: vHeadlineLH,
                    color: primaryText,
                  },
                ]}
              >
                {shortHeadline}
              </Text>

              <View
                style={[
                  styles.bottomMetaWrap,
                  {
                    marginTop: 8,
                    columnGap: 6,
                    rowGap: 4,
                  },
                ]}
              >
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

                <View
                  style={[
                    styles.verifyInlineTag,
                    {
                      backgroundColor: verifyBg,
                      borderColor: verifyBorder,
                      borderRadius: 5,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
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
        </View>
      </View>
    );
  }

  // ==================== HORIZONTAL CARD (Mobile Single-Column Locked 4:3) ====================
  const mediaWidth = isTinyPhone
    ? 144
    : isSmallPhone
    ? 152
    : isStandardPhone
    ? 164
    : isPlusPhone
    ? 176
    : 184;
  const mediaHeight = Math.round((mediaWidth * 3) / 4); // Exact 4:3 -> 108, 114, 123, 132, 138

  const rightPadV = isTinyPhone
    ? 5
    : isSmallPhone
    ? 6
    : isStandardPhone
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
  const ratingFontSize = isTinyPhone ? 10 : isSmallPhone ? 10 : isStandardPhone ? 10.5 : isPlusPhone ? 11.5 : 12.5;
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

  const metaFontSize = isTinyPhone
    ? 9
    : isSmallPhone
    ? 9.5
    : isStandardPhone
    ? 9.5
    : isPlusPhone
    ? 10.5
    : 11.5;
  const metaLineHeight = isTinyPhone ? 11 : isSmallPhone || isStandardPhone ? 12 : isPlusPhone ? 13.5 : 16;

  const verifyFontSize = isTinyPhone
    ? 8.5
    : isSmallPhone
    ? 9
    : isStandardPhone
    ? 9
    : isPlusPhone
    ? 9.5
    : 11;
  const verifyLineHeight = isTinyPhone ? 10.5 : isSmallPhone || isStandardPhone ? 11 : isPlusPhone ? 12 : 14;
  const verifyPadH = isCompactMobile ? 4.5 : 7;
  const verifyPadV = isCompactMobile ? 1.5 : 2.5;

  const fallbackInitialSize = isTinyPhone
    ? 26
    : isSmallPhone
    ? 28
    : isStandardPhone
    ? 30
    : isPlusPhone
    ? 34
    : 40;
  const badgeInset = isCompactMobile ? 5 : 7;

  return (
    <View style={[cardShadowMarginStyle, !isDark && styles.cardShadowLight]}>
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
        {/* Main Pressable Card Body (Heart button sits outside as sibling so taps never bubble into navigation) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleOpenFullProfile}
          style={[styles.cardMainTouch, { minHeight: mediaHeight }]}
        >
          {/* Left: Strictly Locked 4:3 (1200x900) Full-Bleed Showcase Image */}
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
                backgroundColor: isDark ? '#18181B' : '#F4F4F5',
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

            {/* Top-Left Overlay Badges (Matches Fiverr iOS AD + Pro placement) */}
            <View
              style={[
                styles.badgeRowTopLeft,
                { top: badgeInset, left: badgeInset },
              ]}
            >
              {isSponsored && (
                <View
                  style={[
                    styles.adCornerPill,
                    isCompactMobile ? styles.cornerPillCompact : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.adCornerTxt,
                      isCompactMobile ? styles.cornerTxtCompact : null,
                    ]}
                  >
                    AD
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.proCornerPill,
                  isCompactMobile ? styles.cornerPillCompact : null,
                ]}
              >
                <Text
                  style={[
                    styles.proCornerTxt,
                    isCompactMobile ? styles.cornerTxtCompact : null,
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
                paddingTop: rightPadV,
                paddingBottom: rightPadV,
                paddingLeft: rightPadLeft,
                paddingRight: rightPadRight,
                gap: rightSectionGap,
              },
            ]}
          >
            <View style={{ gap: rightTopGroupGap }}>
              {/* Row 1: Reserved Star Rating & Comment Count (leaves space on right for Saved Heart) */}
              <View
                style={[
                  styles.ratingRow,
                  { minHeight: ratingRowMinH, paddingRight: heartReserveWidth },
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
                  columnGap: isCompactMobile ? 4 : 8,
                  rowGap: isCompactMobile ? 2 : 4,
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
                    borderRadius: isCompactMobile ? 4 : 5,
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
              right: Math.max(2, rightPadRight - (isCompactMobile ? 6 : 8)),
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
  cardFillHeight: {
    flex: 1,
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
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },

  // Vertical layout (Desktop 4-col / Tablet 3-col)
  verticalMediaBox: {
    width: '100%',
    aspectRatio: 4 / 3,
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  verticalContentBox: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  verticalTopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    minHeight: 26,
  },
  verticalRatingTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 6,
  },
  verticalHeartBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  verticalMainTouch: {
    flex: 1,
    justifyContent: 'space-between',
  },

  // Horizontal layout (Mobile single-column)
  cardMainTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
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
    fontWeight: '800',
  },
  badgeRowTopLeft: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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

  rightContentBox: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'space-between',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  },
  areaTxt: {
    fontWeight: '500',
    flexShrink: 1,
    minWidth: 0,
  },
  verifyInlineTag: {
    borderWidth: 1,
    flexShrink: 0,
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