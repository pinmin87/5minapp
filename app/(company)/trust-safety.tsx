// app/(company)/trust-safety.tsx (Upwork Desktop UI/UX — Verification Visual Stage, 4 Protection Pillars, Interactive Buyer/Provider Safety Tips, Standalone Page)
import { router } from 'expo-router';
import { createElement, useState } from 'react';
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

type IconName = 'shield' | 'image' | 'clock' | 'lock' | 'check' | 'flag' | 'message';

function ThinIcon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = { check: '✓' };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const shapes: Record<IconName, any[]> = {
    shield: [
      p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'),
      p('M9.5 12.2l1.7 1.7 3.4-3.6', '2'),
    ],
    image: [
      rect(3, 3, 18, 18, 2, '1'),
      c(8.5, 8.5, 1.5, '2'),
      p('M21 15l-5-5L5 21', '3'),
    ],
    clock: [c(12, 12, 9, '1'), p('M12 7v5l3 2', '2')],
    lock: [
      rect(4, 11, 16, 10, 2, '1'),
      p('M8 11V7a4 4 0 0 1 8 0v4', '2'),
    ],
    check: [p('M20 6L9 17l-5-5', '1')],
    flag: [
      p('M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', '1'),
      p('M4 22v-7', '2'),
    ],
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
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

const PILLARS: { icon: IconName; title: string; tag: string; desc: string }[] = [
  {
    icon: 'shield',
    title: 'Manual license checks',
    tag: 'VERIFICATION',
    desc: 'Pro providers submit official SSM, ACRA, or CIDB documents. Only admin-approved accounts receive the Verified badge.',
  },
  {
    icon: 'image',
    title: 'Reviewed photos & banners',
    tag: 'MODERATION',
    desc: 'Every portfolio photo and Home ad banner is checked for clarity and relevance before going live.',
  },
  {
    icon: 'clock',
    title: '7-day payment hold',
    tag: 'PROTECTION',
    desc: 'Fixed-price package payments stay held while active and for 7 days after completion before clearing for payout.',
  },
  {
    icon: 'lock',
    title: 'Account & privacy controls',
    tag: 'SECURITY',
    desc: 'Protected sign-in, role-based admin permissions, and private phone numbers unless enabled by Pro providers.',
  },
];

const SAFETY_TIPS = {
  buyers: [
    { num: '01', title: 'Look for verified badges', desc: 'Check ratings, approved work photos, and the Verified License badge before booking.' },
    { num: '02', title: 'Confirm scope in writing', desc: 'Agree on price, timing, and included work in chat before the job starts.' },
    { num: '03', title: 'Book packages in-platform', desc: 'Keep fixed-price orders inside 5minute to stay covered by the 7-day payment hold.' },
  ],
  providers: [
    { num: '01', title: 'Keep documents accurate', desc: 'Upload clear, up-to-date SSM, ACRA, or CIDB files matching your profile name.' },
    { num: '02', title: 'Share real work photos', desc: 'Use original, sharp photos without watermarks or misleading claims.' },
    { num: '03', title: 'Set clear expectations', desc: 'State service areas, hours, and exact package scope clearly to avoid disputes.' },
  ],
};

export default function TrustSafetyScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [tipRole, setTipRole] = useState<'buyers' | 'providers'>('buyers');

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
              onPress={() => router.push('/contact-us' as any)}
            >
              <Text style={styles.pillPrimarySmTxt}>Contact us</Text>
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
              <Text style={[styles.heroLabel, { color: accentLabel }]}>
                Trust, safety & security
              </Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                Hire and work with confidence
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>
                Admin-reviewed profiles, protected package payments, and clear standards for every
                job on 5minute.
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
                  onPress={() => router.push('/help-and-support' as any)}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                    Help & support
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual: Verification & Protection Status Card */}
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
                  styles.statusShell,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <Text style={[styles.miniLabel, { color: secondaryText }]}>SAFETY CHECKS</Text>
                {[
                  { icon: 'shield' as const, title: 'Business license', sub: 'SSM · ACRA · CIDB', badge: 'Verified' },
                  { icon: 'image' as const, title: 'Work photos & ads', sub: 'Admin reviewed', badge: 'Approved' },
                  { icon: 'clock' as const, title: 'Package payment', sub: '7-day hold window', badge: 'Protected' },
                ].map((row, idx, arr) => (
                  <View
                    key={row.title}
                    style={[
                      styles.statusRow,
                      idx < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                    ]}
                  >
                    <View style={[styles.iconBoxSm, { backgroundColor: softBg, borderColor: hairline }]}>
                      <ThinIcon name={row.icon} color={accentText} size={17} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.statusTitle, { color: primaryText }]}>{row.title}</Text>
                      <Text style={[styles.metaMuted, { color: secondaryText }]}>{row.sub}</Text>
                    </View>
                    <View style={[styles.okPill, { backgroundColor: isDark ? '#14291E' : '#ECFDF5' }]}>
                      <Text style={[styles.okPillTxt, { color: isDark ? '#86EFAC' : '#15803D' }]}>
                        {row.badge}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* 2. 4 Protection Pillars (2x2) */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              How we protect our community
            </Text>
            {renderGrid(
              PILLARS.map((item) => (
                <View
                  key={item.title}
                  style={[
                    styles.pillarCard,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                    !isDark && styles.cardShadow,
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                      <ThinIcon name={item.icon} color={accentText} size={20} />
                    </View>
                    <Text style={[styles.tagTxt, { color: secondaryText }]}>{item.tag}</Text>
                  </View>
                  <Text style={[styles.h3, { color: primaryText, marginTop: 18 }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{item.desc}</Text>
                </View>
              )),
              isTablet ? 2 : 1,
              20
            )}
          </View>

          {/* 3. Interactive Safety Tips (Buyers | Providers) */}
          <View
            style={[
              styles.section,
              isDesktop && styles.sectionDesktop,
              { paddingTop: 44, borderTopWidth: 1, borderTopColor: hairline },
            ]}
          >
            <View style={[styles.sectionHeader, !isTablet && styles.sectionHeaderStack]}>
              <Text
                style={[
                  styles.h2,
                  isDesktop && styles.h2Desktop,
                  { color: primaryText, marginBottom: 0 },
                ]}
              >
                Best practices
              </Text>

              <View style={[styles.toggleTrack, { backgroundColor: softBg, borderColor: hairline }]}>
                {(
                  [
                    { key: 'buyers', label: 'For buyers' },
                    { key: 'providers', label: 'For providers' },
                  ] as const
                ).map((tab) => {
                  const selected = tipRole === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      activeOpacity={0.85}
                      onPress={() => setTipRole(tab.key)}
                      style={[
                        styles.togglePill,
                        selected && {
                          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                          borderColor: isDark ? '#FDCB02' : '#D4D4D8',
                          borderWidth: 1,
                        },
                        webStyle({ cursor: 'pointer' }),
                      ]}
                    >
                      <Text
                        style={[
                          styles.toggleTxt,
                          {
                            color: selected
                              ? isDark
                                ? '#FDCB02'
                                : '#18181B'
                              : secondaryText,
                          },
                          selected && { fontWeight: '600' },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ marginTop: 26 }}>
              {renderGrid(
                SAFETY_TIPS[tipRole].map((tip) => (
                  <View
                    key={tip.num}
                    style={[styles.tipCard, { backgroundColor: softBg, borderColor: hairline }]}
                  >
                    <Text style={[styles.tipNum, { color: accentText }]}>{tip.num}</Text>
                    <Text style={[styles.h3, { color: primaryText }]}>{tip.title}</Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>{tip.desc}</Text>
                  </View>
                )),
                isTablet ? 3 : 1,
                20
              )}
            </View>
          </View>

          {/* 4. Report an Issue Banner */}
          <View
            style={[
              styles.reportBanner,
              isDesktop && styles.reportBannerDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: surfaceBg, borderColor: hairline }]}>
              <ThinIcon name="flag" color={accentText} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.h3, { color: primaryText }]}>Spot something unusual?</Text>
              <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                Report suspicious accounts, misleading listings, or order disputes through your
                Profile support chat.
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.82}
              style={[
                styles.pillOutline,
                { borderColor: primaryText },
                webStyle({ cursor: 'pointer' }),
              ]}
              onPress={() => router.push('/(tabs)/two')}
            >
              <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>Report via Profile</Text>
            </TouchableOpacity>
          </View>

          {/* 5. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Have a safety question?</Text>
              <Text style={styles.bottomCtaSub}>Our support team is here to help.</Text>
            </View>
            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/contact-us' as any)}
              >
                <Text style={styles.pillPrimaryTxt}>Contact us</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.pillOutlineLight, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/help-and-support' as any)}
              >
                <Text style={styles.pillOutlineLightTxt}>Help & support</Text>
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
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 490, marginBottom: 28 },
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
  statusShell: { width: '100%', maxWidth: 370, borderRadius: 16, borderWidth: 1, padding: 20 },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  cardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  miniLabel: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.6, marginBottom: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  iconBoxSm: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusTitle: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '500' },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 12, marginTop: 1 },
  okPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  okPillTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '600' },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 84 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  sectionHeaderStack: { flexDirection: 'column', alignItems: 'flex-start', gap: 14 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 30 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.3 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },

  pillarCard: { borderRadius: 16, borderWidth: 1, padding: 26 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.4 },

  toggleTrack: { flexDirection: 'row', padding: 3, borderRadius: 999, borderWidth: 1 },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  toggleTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '500' },

  tipCard: { borderRadius: 16, borderWidth: 1, padding: 24, gap: 6 },
  tipNum: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', marginBottom: 4 },

  reportBanner: {
    marginTop: 56,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    gap: 18,
    alignItems: 'flex-start',
  },
  reportBannerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingVertical: 30,
    gap: 24,
  },

  bottomCta: {
    marginTop: 64,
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