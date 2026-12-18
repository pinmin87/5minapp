// components/SubscribedProviderCard.tsx (Fiverr-Style Compact Inline Layout: Single-Line Name · Headline & Area + License Verified with Zero Truncation + Device-Adaptive Sizing)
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
  const isMobile = viewportWidth === 0 || viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  // Fiverr-style compact proportions across phone / tablet / desktop
  const avatarSize = isSmallPhone ? 56 : isStandardPhone ? 62 : isMobile ? 68 : isTablet ? 76 : 84;
  const cardPadding = isSmallPhone ? 10 : isStandardPhone ? 11 : isMobile ? 12 : isTablet ? 13 : 14;
  const contentGap = isSmallPhone ? 10 : isStandardPhone ? 11 : isMobile ? 12 : 13;

  const nameFontSize = isSmallPhone ? 13 : isStandardPhone ? 13.5 : isMobile ? 14.5 : isTablet ? 15.5 : 16;
  const headlineFontSize = isSmallPhone ? 12 : isStandardPhone ? 12.5 : isMobile ? 13.5 : isTablet ? 14.5 : 15;
  const metaFontSize = isSmallPhone ? 10.5 : isStandardPhone ? 11 : isMobile ? 11.5 : isTablet ? 12 : 12.5;
  const verifyFontSize = isSmallPhone ? 10 : isStandardPhone ? 10.5 : isMobile ? 11 : 11.5;
  const aboutFontSize = isSmallPhone ? 11.5 : isStandardPhone ? 12 : isMobile ? 12 : 12.5;

  const sellerName = provider.display_name || provider.full_name || 'Service Provider';
  const shortHeadline = (
    provider.title ||
    provider.sub_category ||
    provider.primary_category ||
    ''
  ).trim();

  // Show 1 town + remaining count on compact phones (< 480px) so location & verification fit on 1 row cleanly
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

  // About summary (stays concise at 2 lines for clean list scanning)
  const aboutText = (
    provider.about ||
    provider.services_offered ||
    provider.skills_and_expertise ||
    'Trusted local service specialist on 5minute.'
  ).trim();

  const primaryText = isDark ? colors.text : '#222325';
  const headlineColor = isDark ? '#E4E4E7' : '#3F3F46';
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
      {/* Left: Compact Rounded-Square Logo / Avatar */}
      <View
        style={[
          styles.leftMediaBox,
          {
            width: avatarSize,
            height: avatarSize,
            borderRadius: isMobile ? 9 : 10,
          },
        ]}
      >
        {provider.avatar_url ? (
          <Image
            source={{ uri: provider.avatar_url }}
            style={[
              styles.avatarSquareImg,
              {
                width: avatarSize,
                height: avatarSize,
              },
            ]}
            // @ts-ignore
            onContextMenu={(e: any) => e?.preventDefault?.()}
          />
        ) : (
          <View
            style={[
              styles.avatarSquareFallback,
              {
                width: avatarSize,
                height: avatarSize,
                borderRadius: isMobile ? 9 : 10,
                backgroundColor: colors.brandSoft,
                borderColor: colors.brand,
              },
            ]}
          >
            <Text
              style={[
                styles.avatarInitial,
                {
                  fontSize: isSmallPhone ? 20 : isMobile ? 22 : 28,
                  color: isDark ? colors.brand : '#18181B',
                },
              ]}
            >
              {sellerName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <View
          style={[
            styles.proCornerPill,
            isMobile && styles.proCornerPillCompact,
          ]}
        >
          <Text
            style={[
              styles.proCornerTxt,
              isMobile && styles.proCornerTxtCompact,
            ]}
          >
            PRO
          </Text>
        </View>
      </View>

      {/* Right: 3 Compact Inline Rows (Natural wrap if extra long, zero ellipsis on title/meta) */}
      <View
        style={[
          styles.rightContentBox,
          {
            marginLeft: contentGap,
            minHeight: avatarSize,
            gap: isMobile ? 3.5 : 5,
          },
        ]}
      >
        {/* Row 1: Name · Short Headline (Single inline flowing text, wraps naturally only when needed) */}
        <Text
          style={[
            styles.row1Title,
            {
              fontSize: nameFontSize,
              lineHeight: Math.round(nameFontSize * 1.32),
              color: primaryText,
            },
          ]}
        >
          {sellerName}
          {shortHeadline ? (
            <Text
              style={[
                styles.row1Headline,
                {
                  fontSize: headlineFontSize,
                  lineHeight: Math.round(headlineFontSize * 1.34),
                  color: headlineColor,
                },
              ]}
            >
              {' '}
              · {shortHeadline}
            </Text>
          ) : null}
        </Text>

        {/* Row 2: Service Area + Compact Inline Verification Tag (No forced 2-row stack, no truncation) */}
        <View
          style={[
            styles.row2InlineWrap,
            {
              columnGap: isMobile ? 6 : 8,
              rowGap: 3,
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
                paddingHorizontal: isMobile ? 5 : 7,
                paddingVertical: isMobile ? 1.5 : 2,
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

        {/* Row 3: About */}
        <Text
          style={[
            styles.row3AboutTxt,
            {
              fontSize: aboutFontSize,
              lineHeight: Math.round(aboutFontSize * 1.42),
              color: secondaryText,
            },
          ]}
          numberOfLines={2}
        >
          {aboutText}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 11,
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
  avatarSquareImg: {
    resizeMode: 'cover',
    ...Platform.select({ web: { userSelect: 'none' as any }, default: {} }),
  },
  avatarSquareFallback: {
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontWeight: '800',
  },
  proCornerPill: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    backgroundColor: '#18181B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proCornerPillCompact: {
    bottom: 3,
    left: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3.5,
  },
  proCornerTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },
  proCornerTxtCompact: {
    fontSize: 7,
    letterSpacing: 0.3,
  },

  rightContentBox: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  row1Title: {
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  row1Headline: {
    fontWeight: '600',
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
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
    flexShrink: 0,
  },
  verifyBadgeTxt: {
    fontWeight: '700',
  },

  row3AboutTxt: {
    fontWeight: '400',
  },
});