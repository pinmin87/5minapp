// app/(for-providers)/pro-benefits.tsx (Upwork Desktop UI/UX — Pro Profile Preview, 3x2 Perks Grid, Monthly/Yearly Free vs Pro Comparison, Standalone Page)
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

type PerkIconKey = 'message' | 'shield' | 'image' | 'video' | 'link' | 'award' | 'check' | 'plus' | 'minus';

function ThinIcon({ name, color, size = 22 }: { name: PerkIconKey; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = { check: '✓', plus: '+', minus: '−' };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }
  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const map: Record<PerkIconKey, any[]> = {
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
    shield: [
      p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'),
      p('M9.5 12.2l1.7 1.7 3.4-3.6', '2'),
    ],
    image: [
      rect(3, 3, 18, 18, 2, '1'),
      c(8.5, 8.5, 1.5, '2'),
      p('M21 15l-5-5L5 21', '3'),
    ],
    video: [
      rect(2, 6, 14, 12, 2, '1'),
      p('M16 10l6-3v10l-6-3v-4z', '2'),
    ],
    link: [
      p('M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1L11.2 4.7', '1'),
      p('M14 11a5 5 0 0 0-7.1 0L4.1 13.8a5 5 0 0 0 7.1 7.1l1.6-1.6', '2'),
    ],
    award: [
      c(12, 9, 6, '1'),
      p('M8.5 14l-1.5 7 5-3 5 3-1.5-7', '2'),
    ],
    check: [p('M20 6L9 17l-5-5', '1')],
    plus: [p('M12 5v14', '1'), p('M5 12h14', '2')],
    minus: [p('M5 12h14', '1')],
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
    map[name]
  );
}

const PRO_PERKS: { icon: PerkIconKey; title: string; desc: string }[] = [
  { icon: 'message', title: 'WhatsApp Direct', desc: 'Show your WhatsApp button and phone number on your profile.' },
  { icon: 'shield', title: 'Verified License', desc: 'Submit SSM, ACRA, or CIDB documents for our verified badge.' },
  { icon: 'image', title: '6 Work Photos', desc: 'Display up to 6 admin-approved photos of past jobs.' },
  { icon: 'video', title: '5 Video Links', desc: 'Share short video clips of your work in action.' },
  { icon: 'link', title: 'Social & Website', desc: 'Connect your Website, Facebook, Instagram, and TikTok.' },
  { icon: 'award', title: 'Pro Visibility', desc: 'Stand out with a PRO badge across search and featured rows.' },
];

const FAQS = [
  {
    q: 'Can I start on the Free plan first?',
    a: 'Yes. Create your profile for free and upgrade to Pro whenever you are ready.',
  },
  {
    q: 'How do I get the Verified License badge?',
    a: 'Upgrade to Pro, then upload your SSM, ACRA, or CIDB document in your profile for review.',
  },
  {
    q: 'How much do I save on Yearly?',
    a: 'Yearly is MYR 468 per year — 20% less than paying MYR 49 every month.',
  },
];

export default function ProBenefitsScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const warmBg = isDark ? '#1F1D14' : '#FFFDF2';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';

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
      {/* Top Bar */}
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
                onPress={() => router.push('/become-seller')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>Start free</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/upgrade-pro')}
            >
              <Text style={styles.pillPrimarySmTxt}>Upgrade to Pro</Text>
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
              <Text style={[styles.heroLabel, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                Pro Plan benefits
              </Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                Stand out and win customers faster
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>
                Unlock WhatsApp Direct, verified license badges, and your full portfolio. From MYR 39/mo billed yearly.
              </Text>
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={styles.pillPrimaryTxt}>Upgrade to Pro</Text>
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
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>Start free</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual: Pro Profile Card Mockup */}
            <View
              style={[
                styles.heroVisualBox,
                { backgroundColor: warmBg, borderColor: hairline },
                webStyle({
                  backgroundImage: isDark
                    ? 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.16), transparent 55%)'
                    : 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.24), transparent 58%), linear-gradient(135deg, #FFFDF2 0%, #F7F7F7 100%)',
                }),
              ]}
            >
              <View
                style={[
                  styles.profileMock,
                  { backgroundColor: surfaceBg, borderColor: '#FDCB02', borderWidth: 1.5 },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.cornerBadge}>
                  <Text style={styles.cornerBadgeTxt}>PRO</Text>
                </View>

                <View style={styles.rowGap12}>
                  <View style={styles.avatarLg}>
                    <Text style={styles.avatarLgTxt}>MC</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.mockName, { color: primaryText }]}>Master Cool Aircond</Text>
                    <View style={styles.verifiedRow}>
                      <ThinIcon name="shield" color="#15803D" size={14} />
                      <Text style={styles.verifiedTxt}>Verified License · SSM</Text>
                    </View>
                  </View>
                </View>

                {/* Mini 3-tile portfolio strip */}
                <View style={styles.miniGallery}>
                  {[0, 1, 2].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.miniPhotoTile,
                        { backgroundColor: isDark ? '#27272A' : '#F3F4F6', borderColor: hairline },
                      ]}
                    >
                      <ThinIcon name={i === 2 ? 'video' : 'image'} color={accentText} size={18} />
                    </View>
                  ))}
                </View>

                <View style={styles.waBtnFull}>
                  <Text style={styles.waBtnFullTxt}>WhatsApp Direct</Text>
                </View>
              </View>
            </View>
          </View>

          {/* 2. 3x2 Perks Grid */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              What you unlock with Pro
            </Text>
            {renderGrid(
              PRO_PERKS.map((perk) => (
                <View
                  key={perk.title}
                  style={[styles.perkCard, { backgroundColor: softBg, borderColor: hairline }]}
                >
                  <View style={[styles.iconBox, { backgroundColor: surfaceBg, borderColor: hairline }]}>
                    <ThinIcon name={perk.icon} color={accentText} size={20} />
                  </View>
                  <Text style={[styles.h3, { color: primaryText, marginTop: 14 }]}>
                    {perk.title}
                  </Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{perk.desc}</Text>
                </View>
              )),
              isDesktop ? 3 : isTablet ? 2 : 1,
              20
            )}
          </View>

          {/* 3. Free vs Pro Comparison with Monthly/Yearly toggle */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <View style={styles.centerHead}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText, textAlign: 'center', marginBottom: 16 }]}>
                Compare plans
              </Text>

              <View
                style={[
                  styles.toggleTrack,
                  { backgroundColor: softBg, borderColor: hairline },
                ]}
              >
                {(
                  [
                    { key: 'monthly', label: 'Monthly' },
                    { key: 'yearly', label: 'Yearly · Save 20%' },
                  ] as const
                ).map((opt) => {
                  const selected = billing === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      activeOpacity={0.85}
                      onPress={() => setBilling(opt.key)}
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
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={[styles.compareGrid, isTablet && styles.compareGridRow]}>
              {/* Free */}
              <View
                style={[
                  styles.compareCard,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View>
                  <Text style={[styles.compareTitle, { color: primaryText }]}>Free</Text>
                  <View style={styles.priceRow}>
                    <Text style={[styles.priceNum, { color: primaryText }]}>MYR 0</Text>
                    <Text style={[styles.priceUnit, { color: secondaryText }]}>forever</Text>
                  </View>
                  <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />
                  <View style={styles.checkList}>
                    {[
                      'Provider profile & skills',
                      'Fixed-price service packages',
                      'In-app buyer chat',
                      'Job board access',
                      'Optional ad boosts',
                    ].map((t) => (
                      <View key={t} style={styles.checkRow}>
                        <ThinIcon name="check" color={secondaryText} size={15} />
                        <Text style={[styles.checkTxt, { color: secondaryText }]}>{t}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.pillOutlineFull,
                    { borderColor: primaryText },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/become-seller')}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                    Get started for free
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Pro */}
              <View
                style={[
                  styles.compareCard,
                  { backgroundColor: surfaceBg, borderColor: '#FDCB02', borderWidth: 1.5 },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.cornerBadge}>
                  <Text style={styles.cornerBadgeTxt}>POPULAR</Text>
                </View>

                <View>
                  <Text style={[styles.compareTitle, { color: primaryText }]}>Pro Plan</Text>
                  <View style={styles.priceRow}>
                    <Text style={[styles.priceNum, { color: primaryText }]}>
                      {billing === 'yearly' ? 'MYR 468' : 'MYR 49'}
                    </Text>
                    <Text style={[styles.priceUnit, { color: secondaryText }]}>
                      {billing === 'yearly' ? '/ year (MYR 39/mo)' : '/ month'}
                    </Text>
                  </View>
                  <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />
                  <View style={styles.checkList}>
                    {[
                      'Everything in Free, plus:',
                      'WhatsApp Direct & phone button',
                      'Verified license badge (SSM / ACRA / CIDB)',
                      'Up to 6 photos & 5 video links',
                      'Website & social links',
                    ].map((t, i) => (
                      <View key={t} style={styles.checkRow}>
                        <ThinIcon name="check" color={primaryText} size={15} />
                        <Text
                          style={[
                            styles.checkTxt,
                            { color: primaryText },
                            i === 0 && { fontWeight: '600' },
                          ]}
                        >
                          {t}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimaryFull, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={styles.pillPrimaryTxt}>Upgrade to Pro</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* 4. Minimalist 2-column FAQ */}
          <View
            style={[
              styles.faqSection,
              isDesktop && styles.faqSectionDesktop,
              { borderTopColor: hairline },
            ]}
          >
            <View style={styles.faqLeft}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                Frequently asked questions
              </Text>
            </View>

            <View style={styles.faqRight}>
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <View
                    key={item.q}
                    style={[
                      styles.faqItem,
                      { borderBottomColor: hairline },
                      idx === 0 && { borderTopWidth: 1, borderTopColor: hairline },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.75}
                      style={[styles.faqTrigger, webStyle({ cursor: 'pointer' })]}
                      onPress={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <Text style={[styles.faqQ, { color: primaryText }]}>{item.q}</Text>
                      <ThinIcon
                        name={isOpen ? 'minus' : 'plus'}
                        color={primaryText}
                        size={18}
                      />
                    </TouchableOpacity>
                    {isOpen && (
                      <Text style={[styles.faqA, { color: secondaryText }]}>{item.a}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* 5. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Ready to go Pro?</Text>
              <Text style={styles.bottomCtaSub}>Upgrade anytime and unlock WhatsApp Direct.</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/upgrade-pro')}
            >
              <Text style={styles.pillPrimaryTxt}>Upgrade to Pro</Text>
            </TouchableOpacity>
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
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 480, marginBottom: 28 },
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
  pillPrimaryFull: {
    backgroundColor: '#FDCB02',
    height: 44,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 26,
  },
  pillOutline: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillOutlineFull: {
    height: 44,
    borderRadius: 999,
    borderWidth: 1.25,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 26,
  },
  pillOutlineTxt: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '600' },

  heroVisualBox: {
    flex: 0.95,
    minHeight: 330,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileMock: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    padding: 22,
    gap: 16,
    position: 'relative',
  },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  cornerBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    backgroundColor: '#18181B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 10,
  },
  cornerBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.6 },
  rowGap12: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarLg: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLgTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '700', color: '#18181B' },
  mockName: { fontFamily: FONT_SANS, fontSize: 16.5, fontWeight: '600', letterSpacing: -0.2 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  verifiedTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#15803D' },
  miniGallery: { flexDirection: 'row', gap: 8 },
  miniPhotoTile: {
    flex: 1,
    height: 68,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waBtnFull: {
    backgroundColor: '#25D366',
    height: 40,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waBtnFullTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', color: '#FFFFFF' },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 84 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 32 },
  h3: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '500', letterSpacing: -0.3 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },

  perkCard: { borderRadius: 16, borderWidth: 1, padding: 24 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  centerHead: { alignItems: 'center', marginBottom: 28 },
  toggleTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  toggleTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '500' },

  compareGrid: { width: '100%', maxWidth: 880, alignSelf: 'center', gap: 20 },
  compareGridRow: { flexDirection: 'row', alignItems: 'stretch', gap: 24 },
  compareCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    justifyContent: 'space-between',
    position: 'relative',
  },
  compareTitle: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '500', letterSpacing: -0.3 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 10 },
  priceNum: { fontFamily: FONT_SANS, fontSize: 32, fontWeight: '600', letterSpacing: -0.8 },
  priceUnit: { fontFamily: FONT_SANS, fontSize: 13.5 },
  hairlineDivider: { height: 1, width: '100%', marginVertical: 18 },
  checkList: { gap: 13 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkTxt: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 20, flex: 1 },

  faqSection: { marginTop: 56, paddingTop: 40, borderTopWidth: 1, gap: 24 },
  faqSectionDesktop: { marginTop: 84, paddingTop: 56, flexDirection: 'row', gap: 56 },
  faqLeft: { flex: 0.75, minWidth: 0 },
  faqRight: { flex: 1.25, minWidth: 0 },
  faqItem: { borderBottomWidth: 1 },
  faqTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    gap: 16,
  },
  faqQ: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '500', letterSpacing: -0.3, flex: 1 },
  faqA: { fontFamily: FONT_SANS, fontSize: 15, lineHeight: 22, paddingBottom: 20 },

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