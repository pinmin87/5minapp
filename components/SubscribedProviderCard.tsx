// components/SubscribedProviderCard.tsx (Fiverr iOS-Style Full-Bleed Left Image + AD/PRO Overlay + Star/Comment Slot + Working Saved Heart + Full Short Headline & Non-Truncated Area/Verification)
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
}

export default function SubscribedProviderCard({
  provider,
  isSaved: controlledSaved,
  onToggleSave,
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

  const isSmallPhone = viewportWidth > 0 && viewportWidth < 390;
  const isStandardPhone = viewportWidth === 0 || (viewportWidth >= 390 && viewportWidth < 480);
  const isLargePhone = viewportWidth >= 480 && viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const isMobile = isSmallPhone || isStandardPhone || isLargePhone;

  // Fiverr Mobile iOS full-bleed left media sizing (stretches automatically if headline wraps taller)
  const cardRadius = isMobile ? 12 : 13;
  const mediaWidth = isSmallPhone ? 122 : isStandardPhone ? 142 : isLargePhone ? 158 : isTablet ? 168 : 184;
  const minMediaHeight = isSmallPhone ? 108 : isStandardPhone ? 120 : isLargePhone ? 128 : isTablet ? 132 : 138;

  const rightPadV = isSmallPhone ? 9 : isMobile ? 11 : 12;
  const rightPadLeft = isSmallPhone ? 10 : isMobile ? 12 : 14;
  const rightPadRight = isSmallPhone ? 10 : isMobile ? 12 : 14;

  const ratingFontSize = isSmallPhone ? 11.5 : isStandardPhone ? 12 : isLargePhone ? 12.5 : isTablet ? 12.5 : 13;
  const starSize = isSmallPhone ? 12 : isMobile ? 13 : 13.5;
  const heartSize = isSmallPhone ? 18 : isMobile ? 19 : 20;
  const heartBtnSize = isSmallPhone ? 30 : 32;
  const heartReserveWidth = heartBtnSize - 2;

  const headlineFontSize = isSmallPhone ? 13 : isStandardPhone ? 14 : isLargePhone ? 14.5 : isTablet ? 15 : 15.5;
  const metaFontSize = isSmallPhone ? 10.5 : isStandardPhone ? 11 : isLargePhone ? 11.5 : isTablet ? 12 : 12;
  const verifyFontSize = isSmallPhone ? 10 : isStandardPhone ? 10.5 : isLargePhone ? 11 : isTablet ? 11 : 11.5;
  const fallbackInitialSize = isSmallPhone ? 28 : isStandardPhone ? 32 : isMobile ? 36 : 40;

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

  // Show 1 town + remaining count on compact phones (< 480px) so location & verification stay neat
  const maxAreasShown = isSmallPhone || isStandardPhone ? 1 : 2;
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

  const leftCornerRadius = Math.max(0, cardRadius - 1);

  return (
    <View
      style={[
        styles.cardShadowWrap,
        { borderRadius: cardRadius },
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
        {/* Main Pressable Card Body (Heart button sits outside as sibling so taps never bubble into navigation) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleOpenFullProfile}
          style={styles.cardMainTouch}
        >
          {/* Left: Full-Bleed Showcase Image (Zero top/left/bottom gap, stretches with card height) */}
          <View
            style={[
              styles.leftMediaBox,
              {
                width: mediaWidth,
                minHeight: minMediaHeight,
                borderTopLeftRadius: leftCornerRadius,
                borderBottomLeftRadius: leftCornerRadius,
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
                {
                  top: isSmallPhone ? 6 : 7,
                  left: isSmallPhone ? 6 : 7,
                },
              ]}
            >
              {isSponsored && (
                <View
                  style={[
                    styles.adCornerPill,
                    isSmallPhone ? styles.cornerPillCompact : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.adCornerTxt,
                      isSmallPhone ? styles.cornerTxtCompact : null,
                    ]}
                  >
                    AD
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.proCornerPill,
                  isSmallPhone ? styles.cornerPillCompact : null,
                ]}
              >
                <Text
                  style={[
                    styles.proCornerTxt,
                    isSmallPhone ? styles.cornerTxtCompact : null,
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
                paddingTop: rightPadV,
                paddingBottom: rightPadV,
                paddingLeft: rightPadLeft,
                paddingRight: rightPadRight,
                gap: isMobile ? 6 : 8,
              },
            ]}
          >
            <View style={{ gap: isMobile ? 4 : 5 }}>
              {/* Row 1: Reserved Star Rating & Comment Count (leaves space on right for Saved Heart) */}
              <View style={[styles.ratingRow, { paddingRight: heartReserveWidth }]}>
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
                    lineHeight: Math.round(headlineFontSize * 1.34),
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
                  columnGap: isMobile ? 6 : 8,
                  rowGap: 4,
                },
              ]}
            >
              <Text
                style={[
                  styles.areaTxt,
                  {
                    fontSize: metaFontSize,
                    lineHeight: Math.round(metaFontSize * 1.35),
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
                    paddingHorizontal: isMobile ? 6 : 7,
                    paddingVertical: isMobile ? 2 : 2.5,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.verifyBadgeTxt,
                    {
                      fontSize: verifyFontSize,
                      lineHeight: Math.round(verifyFontSize * 1.25),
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
              top: Math.max(2, rightPadV + 10 - heartBtnSize / 2),
              right: Math.max(2, rightPadRight - 6),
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
    marginBottom: 12,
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
  cardMainTouch: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  leftMediaBox: {
    alignSelf: 'stretch',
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
    minHeight: 20,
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
    borderRadius: 5,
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