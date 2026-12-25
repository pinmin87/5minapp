// app/(company)/about-us.tsx (Upwork Desktop UI/UX — Clean Light Layout, Medium-Weight Neo-Grotesque Typography, Thin-Line SVG Icons, Standalone Page)
import { router } from 'expo-router';
import { createElement } from 'react';
import {
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { useTheme } from '../../theme';

const FONT_SANS = Platform.select({
  web: '"Neue Montreal", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

type IconName = 'zap' | 'tag' | 'shield' | 'mapPin' | 'users' | 'briefcase' | 'check' | 'compass';

function ThinIcon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = { check: '✓', mapPin: '◎' };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const shapes: Record<IconName, any[]> = {
    zap: [p('M13 2L3 14h7l-1 8 10-12h-7l1-8z', '1')],
    tag: [
      p('M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z', '1'),
      c(7, 7, 1.2, '2'),
    ],
    shield: [
      p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'),
      p('M9.5 12.2l1.7 1.7 3.4-3.6', '2'),
    ],
    mapPin: [
      p('M21 10c0 6-9 12-9 12S3 16 3 10a9 9 0 1 1 18 0z', '1'),
      c(12, 10, 2.8, '2'),
    ],
    users: [
      p('M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', '1'),
      c(9.5, 7, 3.5, '2'),
      p('M22 21v-2a4 4 0 0 0-3-3.8', '3'),
      p('M16 3.2a3.5 3.5 0 0 1 0 6.8', '4'),
    ],
    briefcase: [
      rect(2, 7, 20, 14, 2, '1'),
      p('M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2', '2'),
      p('M2 12h20', '3'),
    ],
    check: [p('M20 6L9 17l-5-5', '1')],
    compass: [c(12, 12, 9, '1'), p('M16.2 7.8l-2 6.4-6.4 2 2-6.4 6.4-2z', '2')],
  };

  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    shapes[name]
  );
}

const REGIONS = ['Johor Bahru', 'KL & Selangor', 'Penang', 'Singapore'];

const VALUES: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'zap', title: 'Simple first', desc: 'Find help or list a service without complex steps.' },
  { icon: 'mapPin', title: 'Local focus', desc: 'Built specifically for everyday services in MY & SG.' },
  { icon: 'tag', title: 'Clear pricing', desc: 'Upfront MYR packages and open job quotes.' },
  { icon: 'shield', title: 'Real trust', desc: 'Reviewed profiles, work photos, and payment holds.' },
];

export default function AboutUsScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const warmBg = isDark ? '#1F1D14' : '#FFFDF2';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';
  const accentLabel = isDark ? '#FDCB02' : '#A16207';

  const renderGrid = (nodes: React.ReactNode[], cols: number, gap: number) => {
    if (Platform.OS === 'web' && cols > 1) {
      return createElement(
        'div' as any,
        {
          style: {
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: `${gap}px`,
            width: '100%',
            boxSizing: 'border-box',
            alignItems: 'stretch',
          },
        },
        nodes
      );
    }
    return <View style={{ gap }}>{nodes}</View>;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Flat Desktop Top Bar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: pageBg, borderBottomColor: hairline, paddingHorizontal: padH },
        ]}
      >
        <View style={styles.maxWrapRow}>
          <View style={styles.topLeftGroup}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.replace('/(tabs)')}
              style={webStyle({ cursor: 'pointer' })}
            >
              <Text style={[styles.brandMark, { color: primaryText }]}>
                5minute<Text style={{ color: '#FDCB02' }}>.</Text>
              </Text>
            </TouchableOpacity>
            <View style={[styles.topDivider, { backgroundColor: hairline }]} />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
              style={webStyle({ cursor: 'pointer' })}
            >
              <Text style={[styles.backLink, { color: secondaryText }]}>← Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topRightGroup}>
            {isTablet && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/help-and-support' as any)}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>Help & support</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.pillPrimarySmTxt}>Post a job</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Hero — 50/50 split on pure white */}
          <View style={[styles.heroWrap, isDesktop && styles.heroWrapDesktop]}>
            <View style={styles.heroLeft}>
              <Text style={[styles.heroLabel, { color: accentLabel }]}>About us</Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                Connecting local pros with everyday needs
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>
                5minute makes it easier to find, compare, and hire trusted skilled workers across
                Malaysia & Singapore — from home repairs to business support.
              </Text>
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/(tabs)/search')}
                >
                  <Text style={styles.pillPrimaryTxt}>Browse services</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pillOutline,
                    { borderColor: primaryText },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/become-seller')}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                    Join as a provider
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual Stage */}
            <View
              style={[
                styles.heroVisualBox,
                { backgroundColor: warmBg, borderColor: hairline },
                webStyle({
                  backgroundImage: isDark
                    ? 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.14), transparent 55%)'
                    : 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.22), transparent 58%), linear-gradient(135deg, #FFFDF2 0%, #F7F7F7 100%)',
                }),
              ]}
            >
              <View
                style={[
                  styles.brandCard,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.logoRow}>
                  <View style={styles.logoSquircle}>
                    <Text style={styles.logoFive}>5</Text>
                  </View>
                  <View>
                    <Text style={[styles.cardBrandName, { color: primaryText }]}>
                      5minute<Text style={{ color: '#FDCB02' }}>.</Text>
                    </Text>
                    <Text style={[styles.metaMuted, { color: secondaryText }]}>
                      Local Service Marketplace
                    </Text>
                  </View>
                </View>

                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />

                <Text style={[styles.miniLabel, { color: secondaryText }]}>ACTIVE REGIONS</Text>
                <View style={styles.regionWrap}>
                  {REGIONS.map((r) => (
                    <View
                      key={r}
                      style={[
                        styles.regionPill,
                        { backgroundColor: softBg, borderColor: hairline },
                      ]}
                    >
                      <ThinIcon name="mapPin" color={accentText} size={13} />
                      <Text style={[styles.regionTxt, { color: primaryText }]}>{r}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.bottomChipsRow}>
                  <View style={styles.darkTag}>
                    <Text style={styles.darkTagTxt}>15 categories</Text>
                  </View>
                  <View style={[styles.lightTag, { backgroundColor: isDark ? '#14291E' : '#ECFDF5' }]}>
                    <Text style={[styles.lightTagTxt, { color: isDark ? '#86EFAC' : '#15803D' }]}>
                      RM 0 buyer fee
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* 2. Stat Strip */}
          <View
            style={[
              styles.statsStrip,
              isTablet && styles.statsStripRow,
              { borderTopColor: hairline, borderBottomColor: hairline },
            ]}
          >
            {[
              { num: '15', label: 'Service categories' },
              { num: 'MY & SG', label: 'Cross-border coverage' },
              { num: 'RM 0', label: 'To post jobs or browse' },
              { num: '7 days', label: 'Payment hold on packages' },
            ].map((s) => (
              <View key={s.label} style={styles.statItem}>
                <Text style={[styles.statNum, { color: primaryText }]}>{s.num}</Text>
                <Text style={[styles.statLabel, { color: secondaryText }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* 3. Mission — 50/50 Soft Gray Banner */}
          <View
            style={[
              styles.splitBanner,
              isDesktop && styles.splitBannerDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.splitCol}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                Built for real, everyday local work
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText }]}>
                No bloated directories or guesswork. Just verified local pros and clear next steps.
              </Text>
            </View>

            <View style={styles.splitCol}>
              {[
                {
                  icon: 'zap' as const,
                  title: 'Direct connection',
                  sub: 'Chat inside 5minute or tap WhatsApp Direct on Pro profiles.',
                },
                {
                  icon: 'tag' as const,
                  title: 'Transparent choices',
                  sub: 'Compare fixed-price MYR packages or request custom quotes.',
                },
                {
                  icon: 'shield' as const,
                  title: 'Admin-reviewed trust',
                  sub: 'Business licenses, work photos, and ad banners are checked before going live.',
                },
              ].map((item, i, arr) => (
                <View
                  key={item.title}
                  style={[
                    styles.listRow,
                    i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                  ]}
                >
                  <View
                    style={[styles.iconBox, { backgroundColor: surfaceBg, borderColor: hairline }]}
                  >
                    <ThinIcon name={item.icon} color={accentText} size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: primaryText }]}>{item.title}</Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>{item.sub}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* 4. Who we serve (2-column cards) */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              One platform, two sides
            </Text>
            {renderGrid(
              [
                <View
                  key="clients"
                  style={[styles.roleCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                    <ThinIcon name="users" color={accentText} size={20} />
                  </View>
                  <Text style={[styles.h3, { color: primaryText, marginTop: 18 }]}>
                    For Clients
                  </Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                    Homeowners and businesses looking for reliable help — fast and free to browse.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => router.push('/post-brief')}
                    style={[styles.inlineLinkWrap, webStyle({ cursor: 'pointer' })]}
                  >
                    <Text style={[styles.inlineLink, { color: primaryText }]}>Post a job →</Text>
                  </TouchableOpacity>
                </View>,
                <View
                  key="providers"
                  style={[styles.roleCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                    <ThinIcon name="briefcase" color={accentText} size={20} />
                  </View>
                  <Text style={[styles.h3, { color: primaryText, marginTop: 18 }]}>
                    For Providers
                  </Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                    Independent tradespeople, designers, and service teams growing their local reach.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => router.push('/become-seller')}
                    style={[styles.inlineLinkWrap, webStyle({ cursor: 'pointer' })]}
                  >
                    <Text style={[styles.inlineLink, { color: primaryText }]}>
                      Create free profile →
                    </Text>
                  </TouchableOpacity>
                </View>,
              ],
              isTablet ? 2 : 1,
              20
            )}
          </View>

          {/* 5. Our Values (4 cards) */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              What guides us
            </Text>
            {renderGrid(
              VALUES.map((v) => (
                <View
                  key={v.title}
                  style={[styles.valueCard, { backgroundColor: softBg, borderColor: hairline }]}
                >
                  <ThinIcon name={v.icon} color={accentText} size={20} />
                  <Text style={[styles.valueTitle, { color: primaryText }]}>{v.title}</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{v.desc}</Text>
                </View>
              )),
              isDesktop ? 4 : isTablet ? 2 : 1,
              16
            )}
          </View>

          {/* 6. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Ready to get started?</Text>
              <Text style={styles.bottomCtaSub}>Join 5minute as a buyer or local provider.</Text>
            </View>
            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/post-brief')}
              >
                <Text style={styles.pillPrimaryTxt}>Post a job</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.pillOutlineLight, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/become-seller')}
              >
                <Text style={styles.pillOutlineLightTxt}>Join free</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { height: 64, borderBottomWidth: 1, justifyContent: 'center' },
  maxWrap: { width: '100%', maxWidth: 1200, alignSelf: 'center' },
  maxWrapRow: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  topLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  topRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  brandMark: { fontFamily: FONT_SANS, fontSize: 23, fontWeight: '700', letterSpacing: -0.9 },
  topDivider: { width: 1, height: 18 },
  backLink: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  topTextBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  topTextBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },

  scrollBody: { paddingTop: 40, paddingBottom: 96 },

  heroWrap: { gap: 36 },
  heroWrapDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 56,
    paddingVertical: 16,
  },
  heroLeft: { flex: 1.05, minWidth: 0 },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 14 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 38,
    fontWeight: '500',
    lineHeight: 42,
    letterSpacing: -1.2,
    marginBottom: 18,
  },
  heroH1Desktop: { fontSize: 56, lineHeight: 60, letterSpacing: -2, marginBottom: 22 },
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 500, marginBottom: 28 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  pillPrimary: {
    backgroundColor: '#FDCB02',
    height: 46,
    paddingHorizontal: 26,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillPrimaryTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B' },
  pillPrimarySm: {
    backgroundColor: '#FDCB02',
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillPrimarySmTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  pillOutline: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillOutlineTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },
  pillOutlineLight: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.25,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillOutlineLightTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#FFFFFF' },

  heroVisualBox: {
    flex: 0.95,
    minHeight: 330,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandCard: { width: '100%', maxWidth: 360, borderRadius: 16, borderWidth: 1, padding: 24 },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logoSquircle: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoFive: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '800', color: '#18181B' },
  cardBrandName: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '700', letterSpacing: -0.7 },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 12.5, marginTop: 1 },
  hairlineDivider: { height: 1, width: '100%', marginVertical: 18 },
  miniLabel: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.6, marginBottom: 10 },
  regionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  regionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  regionTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },
  bottomChipsRow: { flexDirection: 'row', gap: 8, marginTop: 18, flexWrap: 'wrap' },
  darkTag: { backgroundColor: '#18181B', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  darkTagTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '600', color: '#FDCB02' },
  lightTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  lightTagTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '600' },

  statsStrip: { marginTop: 48, paddingVertical: 32, borderTopWidth: 1, borderBottomWidth: 1, gap: 20 },
  statsStripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statItem: { flex: 1 },
  statNum: { fontFamily: FONT_SANS, fontSize: 34, fontWeight: '500', letterSpacing: -1 },
  statLabel: { fontFamily: FONT_SANS, fontSize: 14, marginTop: 4 },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 80 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 30 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.3 },
  bodyLead: { fontFamily: FONT_SANS, fontSize: 16, lineHeight: 24, marginTop: -16 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },

  splitBanner: { marginTop: 56, borderRadius: 20, borderWidth: 1, padding: 28, gap: 28 },
  splitBannerDesktop: { marginTop: 80, flexDirection: 'row', alignItems: 'center', padding: 52, gap: 56 },
  splitCol: { flex: 1, minWidth: 0 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '500', letterSpacing: -0.2 },

  roleCard: { borderRadius: 16, borderWidth: 1, padding: 28, flex: 1 },
  inlineLinkWrap: { alignSelf: 'flex-start', marginTop: 18 },
  inlineLink: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },

  valueCard: { borderRadius: 16, borderWidth: 1, padding: 22, gap: 8 },
  valueTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '500', letterSpacing: -0.2, marginTop: 6 },

  bottomCta: {
    marginTop: 72,
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 32,
    gap: 20,
    alignItems: 'flex-start',
  },
  bottomCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 48,
    paddingVertical: 40,
  },
  bottomCtaTitle: { fontFamily: FONT_SANS, fontSize: 30, fontWeight: '500', color: '#FFFFFF', letterSpacing: -0.8 },
  bottomCtaSub: { fontFamily: FONT_SANS, fontSize: 15.5, color: '#A1A1AA', marginTop: 6 },
});