// components/SubscribedProviderCard.tsx (Fiverr iOS-Style Enlarged Landscape Thumbnail + Short Headline Only + Non-Truncated Area & License Verified, Name & About Removed)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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

export default function SubscribedProviderCard({ provider }: { provider: any }) {
  const { colors, isDark } = useTheme();
  const viewportWidth = useViewportWidth();

  // Only Pro Plan subscribers have their provider profile card displayed directly
  if (!provider || !provider.is_subscribed) return null;

  const isSmallPhone = viewportWidth > 0 && viewportWidth < 390;
  const isStandardPhone = viewportWidth === 0 || (viewportWidth >= 390 && viewportWidth < 480);
  const isLargePhone = viewportWidth >= 480 && viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const isMobile = isSmallPhone || isStandardPhone || isLargePhone;

  // Fiverr Mobile iOS-style enlarged landscape thumbnail (~1.38:1 to 1.45:1) across devices
  const mediaWidth = isSmallPhone ? 116 : isStandardPhone ? 134 : isLargePhone ? 150 : isTablet ? 158 : 168;
  const mediaHeight = isSmallPhone ? 84 : isStandardPhone ? 94 : isLargePhone ? 104 : isTablet ? 110 : 116;
  const mediaRadius = isMobile ? 9 : 10;

  const cardPadding = isSmallPhone ? 10 : isStandardPhone ? 11 : isMobile ? 11 : isTablet ? 12 : 12;
  const contentGap = isSmallPhone ? 10 : isStandardPhone ? 11 : isLargePhone ? 12 : isTablet ? 13 : 14;

  const headlineFontSize = isSmallPhone ? 13 : isStandardPhone ? 14 : isLargePhone ? 15 : isTablet ? 15.5 : 16;
  const metaFontSize = isSmallPhone ? 10.5 : isStandardPhone ? 11 : isLargePhone ? 11.5 : isTablet ? 12 : 12.5;
  const verifyFontSize = isSmallPhone ? 10 : isStandardPhone ? 10.5 : isLargePhone ? 11 : isTablet ? 11 : 11.5;
  const fallbackInitialSize = isSmallPhone ? 24 : isStandardPhone ? 28 : isMobile ? 30 : 34;

  // Used only for fallback letter thumbnail when avatar_url is empty (name text is removed from card)
  const fallbackName = provider.display_name || provider.full_name || 'Service Provider';
  const shortHeadline = (
    provider.title ||
    provider.sub_category ||
    provider.primary_category ||
    'Local Service Specialist'
  ).trim();

  // Show 1 town + remaining count on compact phones (< 480px) so location & verification fit cleanly
  const maxAreasShown = isSmallPhone || isStandardPhone ? 1 : 2;
  const areas = parseAreas(provider.service_areas);
  const stateLabel = (provider.service_state || '').trim();
  let areaText = stateLabel || 'Malaysia';
  if (areas.length > 0) {
    const topAreas = areas.slice(0, maxAreasShown).join(', ');
    const extraCount = areas.length > maxAreasShown ? ` +${areas.length - maxAreasShown}` : '';
    areaText = stateLabel ? `${stateLabel} · ${topAreas}${extraCount}` : `${topAreas}${extraCount}`;
  }

  const isLicenseVerified = !!provider.is_subscribed && !!provider.license_verified;
  const verificationText = isLicenseVerified ? '✓ License Verified' : '👑 Pro Verified';

  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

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

  const handleOpenFullProfile = () => {
    router.push({ pathname: '/public-profile', params: { id: provider.id } });
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={handleOpenFullProfile}
      style={[
        styles.card,
        {
          padding: cardPadding,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        !isDark && styles.cardShadowLight,
      ]}
    >
      {/* Left: Fiverr iOS-Style Enlarged Landscape Showcase Image */}
      <View
        style={[
          styles.leftMediaBox,
          {
            width: mediaWidth,
            height: mediaHeight,
            borderRadius: mediaRadius,
          },
        ]}
      >
        {provider.avatar_url ? (
          <Image
            source={{ uri: provider.avatar_url }}
            style={[
              styles.mediaImg,
              {
                width: mediaWidth,
                height: mediaHeight,
              },
            ]}
            // @ts-ignore
            onContextMenu={(e: any) => e?.preventDefault?.()}
          />
        ) : (
          <View
            style={[
              styles.mediaFallback,
              {
                width: mediaWidth,
                height: mediaHeight,
                borderRadius: mediaRadius,
                backgroundColor: colors.brandSoft,
                borderColor: colors.brand,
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

        <View
          style={[
            styles.proCornerPill,
            isSmallPhone ? styles.proCornerPillCompact : null,
          ]}
        >
          <Text
            style={[
              styles.proCornerTxt,
              isSmallPhone ? styles.proCornerTxtCompact : null,
            ]}
          >
            PRO
          </Text>
        </View>
      </View>

      {/* Right: Short Headline + Location & Verification Badge (Centered beside showcase image; no Name, no About) */}
      <View
        style={[
          styles.rightContentBox,
          {
            marginLeft: contentGap,
            minHeight: mediaHeight,
            gap: isMobile ? 6 : 8,
          },
        ]}
      >
        {/* Row 1: Full Short Headline (zero truncation) */}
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

        {/* Row 2: Service Area + Verification Tag (inline wrapping, zero truncation) */}
        <View
          style={[
            styles.row2InlineWrap,
            {
              columnGap: isMobile ? 6 : 8,
              rowGap: 4,
            },
          ]}
        >
          <Text
            style={[
              styles.row2AreaTxt,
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
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  leftMediaBox: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F4F4F5',
    flexShrink: 0,
  },
  mediaImg: {
    resizeMode: 'cover',
    ...Platform.select({ web: { userSelect: 'none' as any }, default: {} }),
  },
  mediaFallback: {
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackInitial: {
    fontWeight: '800',
  },
  proCornerPill: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proCornerPillCompact: {
    bottom: 4,
    left: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3.5,
  },
  proCornerTxt: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },
  proCornerTxtCompact: {
    fontSize: 7.5,
    letterSpacing: 0.3,
  },

  rightContentBox: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  headlineTxt: {
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },

  row2InlineWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  row2AreaTxt: {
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
});