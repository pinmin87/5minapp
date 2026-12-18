// components/SubscribedProviderCard.tsx (Device-Adaptive Pro Provider Card: Full Short Headline + Non-Truncated Area & License Verified + Mobile/Tablet/Desktop Scaling)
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
  const isMobile = viewportWidth === 0 || viewportWidth < 768;

  // Device-adaptive dimensions so text gets maximum breathing room on phones while preserving desktop look
  const avatarSize = isSmallPhone ? 68 : isMobile ? 76 : 84;
  const cardPadding = isSmallPhone ? 12 : isMobile ? 13 : 14;
  const contentGap = isSmallPhone ? 11 : isMobile ? 12 : 13;
  const nameFontSize = isSmallPhone ? 14.5 : isMobile ? 15.5 : 16;
  const headlineFontSize = isSmallPhone ? 13.5 : isMobile ? 14 : 15;
  const metaFontSize = isMobile ? 12 : 12.5;

  const sellerName = provider.display_name || provider.full_name || 'Service Provider';
  const shortHeadline = (
    provider.title ||
    provider.sub_category ||
    provider.primary_category ||
    ''
  ).trim();

  // Service Area summary (kept non-truncated across all viewports)
  const areas = parseAreas(provider.service_areas);
  const stateLabel = (provider.service_state || '').trim();
  let areaText = stateLabel || 'Malaysia';
  if (areas.length > 0) {
    const topAreas = areas.slice(0, 2).join(', ');
    const extraCount = areas.length > 2 ? ` +${areas.length - 2}` : '';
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
  const headlineColor = isDark ? '#F4F4F5' : '#3F3F46';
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
      {/* Left: Rounded-Square Logo / Avatar */}
      <View
        style={[
          styles.leftMediaBox,
          {
            width: avatarSize,
            height: avatarSize,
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
                backgroundColor: colors.brandSoft,
                borderColor: colors.brand,
              },
            ]}
          >
            <Text
              style={[
                styles.avatarInitial,
                {
                  fontSize: isSmallPhone ? 24 : 28,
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
            isSmallPhone && styles.proCornerPillSmall,
          ]}
        >
          <Text style={styles.proCornerTxt}>PRO</Text>
        </View>
      </View>

      {/* Right: Structured Details (No Phone / WhatsApp shown until full profile click) */}
      <View
        style={[
          styles.rightContentBox,
          {
            marginLeft: contentGap,
            minHeight: avatarSize,
          },
        ]}
      >
        {/* Row 1: Name + Full Short Headline (Stacked on mobile, inline-wrapping on tablet/desktop) */}
        {isMobile ? (
          <View style={styles.mobileHeaderStack}>
            <Text
              style={[
                styles.row1Title,
                {
                  fontSize: nameFontSize,
                  lineHeight: Math.round(nameFontSize * 1.3),
                  color: primaryText,
                },
              ]}
            >
              {sellerName}
            </Text>
            {shortHeadline ? (
              <Text
                style={[
                  styles.mobileHeadlineTxt,
                  {
                    fontSize: headlineFontSize,
                    lineHeight: Math.round(headlineFontSize * 1.35),
                    color: headlineColor,
                  },
                ]}
              >
                {shortHeadline}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text
            style={[
              styles.row1Title,
              {
                fontSize: nameFontSize,
                lineHeight: 22,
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
                    color: headlineColor,
                  },
                ]}
              >
                {' '}
                · {shortHeadline}
              </Text>
            ) : null}
          </Text>
        )}

        {/* Row 2: Service Area & Verification (Non-truncated across all devices) */}
        <View
          style={[
            isMobile ? styles.row2MobileStack : styles.row2DesktopWrap,
          ]}
        >
          <Text
            style={[
              styles.row2AreaTxt,
              {
                fontSize: metaFontSize,
                lineHeight: 17,
                color: secondaryText,
              },
            ]}
          >
            📍 {areaText}
          </Text>

          <View
            style={[
              styles.verifyBadgePill,
              {
                backgroundColor: verifyBg,
                borderColor: verifyBorder,
              },
            ]}
          >
            <Text
              style={[
                styles.verifyBadgeTxt,
                {
                  fontSize: isMobile ? 11 : 11.5,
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
              fontSize: metaFontSize,
              lineHeight: 18,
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
    borderRadius: 10,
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
    borderRadius: 10,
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
  proCornerPillSmall: {
    bottom: 4,
    left: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  proCornerTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },

  rightContentBox: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'flex-start',
    gap: 5,
  },
  mobileHeaderStack: {
    gap: 2,
  },
  row1Title: {
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  mobileHeadlineTxt: {
    fontWeight: '700',
    flexShrink: 1,
  },
  row1Headline: {
    fontWeight: '700',
  },

  row2MobileStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 5,
  },
  row2DesktopWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 5,
  },
  row2AreaTxt: {
    fontWeight: '500',
    flexShrink: 1,
    minWidth: 0,
  },
  verifyBadgePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
  },
  verifyBadgeTxt: {
    fontWeight: '700',
    lineHeight: 14,
  },

  row3AboutTxt: {
    fontWeight: '400',
    marginTop: 1,
  },
});