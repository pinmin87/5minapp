// components/SubscribedProviderCard.tsx (Pro-Only Horizontal Provider Card: Row 1 Name · Headline | Row 2 Service Area · Verification | Row 3 About)
import { router } from 'expo-router';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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

export default function SubscribedProviderCard({ provider }: { provider: any }) {
  const { colors, isDark } = useTheme();

  // Only Pro Plan subscribers have their provider profile card displayed directly
  if (!provider || !provider.is_subscribed) return null;

  const sellerName = provider.display_name || provider.full_name || 'Service Provider';
  const shortHeadline = (provider.title || provider.sub_category || provider.primary_category || '').trim();

  // Row 2: Service Area + Verification status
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

  // Row 3: About summary
  const aboutText = (
    provider.about ||
    provider.services_offered ||
    provider.skills_and_expertise ||
    'Trusted local service specialist on 5minute.'
  ).trim();

  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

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
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        !isDark && styles.cardShadowLight,
      ]}
    >
      {/* Left: Rounded-Square Logo / Avatar */}
      <View style={styles.leftMediaBox}>
        {provider.avatar_url ? (
          <Image
            source={{ uri: provider.avatar_url }}
            style={styles.avatarSquareImg}
            // @ts-ignore
            onContextMenu={(e: any) => e?.preventDefault?.()}
          />
        ) : (
          <View
            style={[
              styles.avatarSquareFallback,
              { backgroundColor: colors.brandSoft, borderColor: colors.brand },
            ]}
          >
            <Text style={[styles.avatarInitial, { color: isDark ? colors.brand : '#18181B' }]}>
              {sellerName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.proCornerPill}>
          <Text style={styles.proCornerTxt}>PRO</Text>
        </View>
      </View>

      {/* Right: 3 Structured Rows (No Phone / WhatsApp shown until full profile click) */}
      <View style={styles.rightContentBox}>
        {/* Row 1: Name · Short Headline */}
        <Text style={[styles.row1Title, { color: primaryText }]} numberOfLines={1}>
          {sellerName}
          {shortHeadline ? (
            <Text style={[styles.row1Headline, { color: primaryText }]}> · {shortHeadline}</Text>
          ) : null}
        </Text>

        {/* Row 2: Service Area · Verification */}
        <View style={styles.row2MetaLine}>
          <Text style={[styles.row2AreaTxt, { color: secondaryText }]} numberOfLines={1}>
            📍 {areaText}
          </Text>
          <Text style={[styles.row2Dot, { color: colors.textMuted }]}>·</Text>
          <Text
            style={[
              styles.row2VerifyTxt,
              {
                color: isLicenseVerified
                  ? '#15803D'
                  : isDark
                  ? '#FDCB02'
                  : '#854D0E',
              },
            ]}
            numberOfLines={1}
          >
            {verificationText}
          </Text>
        </View>

        {/* Row 3: About */}
        <Text style={[styles.row3AboutTxt, { color: secondaryText }]} numberOfLines={2}>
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
    padding: 14,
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
    width: 84,
    height: 84,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F4F4F5',
  },
  avatarSquareImg: {
    width: 84,
    height: 84,
    resizeMode: 'cover',
    ...Platform.select({ web: { userSelect: 'none' as any }, default: {} }),
  },
  avatarSquareFallback: {
    width: 84,
    height: 84,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 28,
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
  proCornerTxt: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDCB02',
    letterSpacing: 0.5,
  },

  rightContentBox: {
    flex: 1,
    marginLeft: 13,
    justifyContent: 'space-between',
    minHeight: 84,
  },
  row1Title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  row1Headline: {
    fontSize: 15,
    fontWeight: '700',
  },
  row2MetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    marginTop: 4,
    marginBottom: 5,
    gap: 5,
  },
  row2AreaTxt: {
    fontSize: 12.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  row2Dot: {
    fontSize: 12,
    fontWeight: '700',
  },
  row2VerifyTxt: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 0,
  },
  row3AboutTxt: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '400',
  },
});