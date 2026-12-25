// app/(company)/contact-us.tsx (Upwork Desktop UI/UX — Clean Contact Hub, Copyable Email, Topic Routing, Standalone Page)
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import {
    Linking,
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

// Placeholder contact details — update with your live support inbox & hours anytime
const SUPPORT_EMAIL = 'hello@5minute.my';
const SUPPORT_HOURS = 'Mon–Fri, 9:00 AM – 6:00 PM MYT';
const BASE_LOCATION = 'Johor Bahru, Malaysia';

type IconName = 'message' | 'book' | 'mail' | 'clock' | 'mapPin' | 'globe' | 'copy' | 'check' | 'plus' | 'minus';

function ThinIcon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = { check: '✓', plus: '+', minus: '−' };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const shapes: Record<IconName, any[]> = {
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
    book: [
      p('M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z', '1'),
      p('M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z', '2'),
    ],
    mail: [
      rect(2, 4, 20, 16, 2, '1'),
      p('M22 6l-10 7L2 6', '2'),
    ],
    clock: [c(12, 12, 9, '1'), p('M12 7v5l3 2', '2')],
    mapPin: [
      p('M21 10c0 6-9 12-9 12S3 16 3 10a9 9 0 1 1 18 0z', '1'),
      c(12, 10, 2.8, '2'),
    ],
    globe: [
      c(12, 12, 9, '1'),
      p('M3 12h18', '2'),
      p('M12 3a14 14 0 0 1 0 18', '3'),
      p('M12 3a14 14 0 0 0 0 18', '4'),
    ],
    copy: [
      rect(9, 9, 13, 13, 2, '1'),
      p('M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1', '2'),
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
    shapes[name]
  );
}

const FAQS = [
  {
    q: 'How fast does support reply?',
    a: 'We aim to respond to all in-app messages and emails within one business day.',
  },
  {
    q: 'How do I report a listing or order issue?',
    a: 'Sign in, open your Profile, and message our support team with the order ID or provider name.',
  },
  {
    q: 'How do I contact a provider directly?',
    a: 'Open the provider profile to chat in-app, or tap WhatsApp Direct on Pro profiles.',
  },
];

export default function ContactUsScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';
  const accentLabel = isDark ? '#FDCB02' : '#A16207';

  const handleCopyEmail = () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(SUPPORT_EMAIL).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
              onPress={() => router.push('/(tabs)/two')}
            >
              <Text style={styles.pillPrimarySmTxt}>My Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Centered Neutral Hero */}
          <View
            style={[
              styles.heroSurface,
              isDesktop && styles.heroSurfaceDesktop,
              { backgroundColor: softBg, borderColor: hairline },
              webStyle({
                backgroundImage: isDark
                  ? 'radial-gradient(circle at 50% 0%, rgba(253,203,2,0.10), transparent 60%)'
                  : 'radial-gradient(circle at 50% 0%, rgba(253,203,2,0.16), transparent 62%), linear-gradient(180deg, #FFFDF4 0%, #F7F7F7 100%)',
              }),
            ]}
          >
            <Text style={[styles.heroLabel, { color: accentLabel }]}>Contact us</Text>
            <Text
              style={[
                styles.heroH1,
                isDesktop && styles.heroH1Desktop,
                { color: primaryText },
              ]}
            >
              Reach the 5minute team
            </Text>
            <Text style={[styles.heroLead, { color: secondaryText }]}>
              Get help with an order, account, or partnership inquiry.
            </Text>
          </View>

          {/* 2. 3 Contact Channel Cards */}
          <View style={styles.section}>
            {renderGrid(
              [
                // Card 1: In-app support chat
                <View
                  key="chat"
                  style={[
                    styles.channelCard,
                    { backgroundColor: surfaceBg, borderColor: '#FDCB02', borderWidth: 1.5 },
                    !isDark && styles.softShadow,
                  ]}
                >
                  <View>
                    <View style={styles.rowBetween}>
                      <View style={[styles.iconBox, { backgroundColor: '#FDCB02', borderColor: '#FDCB02' }]}>
                        <ThinIcon name="message" color="#18181B" size={20} />
                      </View>
                      <Text style={[styles.tagTxt, { color: accentLabel }]}>FASTEST</Text>
                    </View>
                    <Text style={[styles.h3, { color: primaryText, marginTop: 20 }]}>
                      In-app support chat
                    </Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                      Best for active orders, verification, and account questions.
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.86}
                    style={[styles.pillPrimaryFull, webStyle({ cursor: 'pointer' })]}
                    onPress={() => router.push('/(tabs)/two')}
                  >
                    <Text style={styles.pillPrimarySmTxt}>Open Profile</Text>
                  </TouchableOpacity>
                </View>,

                // Card 2: Help & support
                <View
                  key="help"
                  style={[
                    styles.channelCard,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                    !isDark && styles.cardShadow,
                  ]}
                >
                  <View>
                    <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                      <ThinIcon name="book" color={accentText} size={20} />
                    </View>
                    <Text style={[styles.h3, { color: primaryText, marginTop: 20 }]}>
                      Help & support
                    </Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                      Quick answers on hiring, 7-day holds, Pro Plan, and ads.
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    style={[
                      styles.pillOutlineFull,
                      { borderColor: primaryText },
                      webStyle({ cursor: 'pointer' }),
                    ]}
                    onPress={() => router.push('/help-and-support' as any)}
                  >
                    <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                      Browse articles
                    </Text>
                  </TouchableOpacity>
                </View>,

                // Card 3: Email
                <View
                  key="email"
                  style={[
                    styles.channelCard,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                    !isDark && styles.cardShadow,
                  ]}
                >
                  <View>
                    <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                      <ThinIcon name="mail" color={accentText} size={20} />
                    </View>
                    <Text style={[styles.h3, { color: primaryText, marginTop: 20 }]}>
                      Email us
                    </Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>
                      For general inquiries, feedback, or business partnerships.
                    </Text>
                    <Text style={[styles.emailDisplay, { color: primaryText }]}>
                      {SUPPORT_EMAIL}
                    </Text>
                  </View>
                  <View style={styles.emailBtnRow}>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      style={[
                        styles.pillOutlineSmFlex,
                        { borderColor: hairline, backgroundColor: softBg },
                        webStyle({ cursor: 'pointer' }),
                      ]}
                      onPress={handleCopyEmail}
                    >
                      <ThinIcon
                        name={copied ? 'check' : 'copy'}
                        color={copied ? '#15803D' : primaryText}
                        size={14}
                      />
                      <Text
                        style={[
                          styles.pillOutlineSmTxt,
                          { color: copied ? '#15803D' : primaryText },
                        ]}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      style={[
                        styles.pillOutlineSmFlex,
                        { borderColor: primaryText },
                        webStyle({ cursor: 'pointer' }),
                      ]}
                      onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})}
                    >
                      <Text style={[styles.pillOutlineSmTxt, { color: primaryText }]}>
                        Send email
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>,
              ],
              isTablet ? 3 : 1,
              20
            )}
          </View>

          {/* 3. Where to go first (50/50 soft banner) */}
          <View
            style={[
              styles.splitBanner,
              isDesktop && styles.splitBannerDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.splitCol}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                Where to go first
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText }]}>
                Jump straight to the right screen for faster help.
              </Text>
            </View>

            <View style={styles.splitCol}>
              {[
                {
                  title: 'Order or payment question',
                  sub: 'Check Orders & Invoices or start support chat in Profile.',
                  cta: 'Open Profile →',
                  route: '/(tabs)/two',
                },
                {
                  title: 'License or photo review',
                  sub: 'View approval status or re-upload documents in your profile.',
                  cta: 'Provider Profile →',
                  route: '/become-seller',
                },
                {
                  title: 'Ad banner or slot issue',
                  sub: 'Manage active placements and upload new artwork.',
                  cta: 'Ads Manager →',
                  route: '/my-ads',
                },
              ].map((item, i, arr) => (
                <TouchableOpacity
                  key={item.title}
                  activeOpacity={0.75}
                  onPress={() => router.push(item.route as any)}
                  style={[
                    styles.routeRow,
                    i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: primaryText }]}>{item.title}</Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>{item.sub}</Text>
                  </View>
                  <Text style={[styles.routeCta, { color: primaryText }]}>{item.cta}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 4. Office & Hours Strip */}
          <View
            style={[
              styles.infoStrip,
              isTablet && styles.infoStripRow,
              { borderBottomColor: hairline },
            ]}
          >
            {[
              { icon: 'mapPin' as const, label: 'Base', val: BASE_LOCATION },
              { icon: 'globe' as const, label: 'Coverage', val: 'Malaysia & Singapore' },
              { icon: 'clock' as const, label: 'Support hours', val: SUPPORT_HOURS },
            ].map((info) => (
              <View key={info.label} style={styles.infoItem}>
                <ThinIcon name={info.icon} color={accentText} size={18} />
                <View>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>{info.label}</Text>
                  <Text style={[styles.infoVal, { color: primaryText }]}>{info.val}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* 5. Minimalist 2-column FAQ */}
          <View style={[styles.faqSection, isDesktop && styles.faqSectionDesktop]}>
            <View style={styles.faqLeft}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                Quick answers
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
                      <ThinIcon name={isOpen ? 'minus' : 'plus'} color={primaryText} size={18} />
                    </TouchableOpacity>
                    {isOpen && (
                      <Text style={[styles.faqA, { color: secondaryText }]}>{item.a}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {/* 6. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Looking for a quick answer?</Text>
              <Text style={styles.bottomCtaSub}>Search all topics inside Help & support.</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/help-and-support' as any)}
            >
              <Text style={styles.pillPrimaryTxt}>Help & support</Text>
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
    gap: 16,
  },
  topLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  topRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  brandMark: { fontFamily: FONT_SANS, fontSize: 23, fontWeight: '700', letterSpacing: -0.9 },
  topDivider: { width: 1, height: 18 },
  backLink: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  topTextBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  topTextBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },

  scrollBody: { paddingTop: 28, paddingBottom: 96 },

  heroSurface: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: 'center',
  },
  heroSurfaceDesktop: { paddingHorizontal: 56, paddingVertical: 60 },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 12 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 36,
    fontWeight: '500',
    lineHeight: 40,
    letterSpacing: -1.2,
    textAlign: 'center',
    marginBottom: 14,
  },
  heroH1Desktop: { fontSize: 54, lineHeight: 58, letterSpacing: -1.9, marginBottom: 16 },
  heroLead: { fontFamily: FONT_SANS, fontSize: 16.5, lineHeight: 24, textAlign: 'center', maxWidth: 500 },

  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  cardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },

  section: { marginTop: 32 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 20 },
  h2Desktop: { fontSize: 38, lineHeight: 44, letterSpacing: -1.2, marginBottom: 24 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.3 },
  bodyLead: { fontFamily: FONT_SANS, fontSize: 16, lineHeight: 24, marginTop: -12 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },

  channelCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 26,
    justifyContent: 'space-between',
    minHeight: 236,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.6 },
  emailDisplay: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', marginTop: 12 },
  emailBtnRow: { flexDirection: 'row', gap: 8, marginTop: 20 },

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
    height: 42,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 20,
  },
  pillOutlineFull: {
    height: 42,
    borderRadius: 999,
    borderWidth: 1.25,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 20,
  },
  pillOutlineTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },
  pillOutlineSmFlex: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    borderWidth: 1.25,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  pillOutlineSmTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600' },

  splitBanner: { marginTop: 52, borderRadius: 20, borderWidth: 1, padding: 28, gap: 24 },
  splitBannerDesktop: { marginTop: 72, flexDirection: 'row', alignItems: 'center', padding: 48, gap: 52 },
  splitCol: { flex: 1, minWidth: 0 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18 },
  rowTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '500', letterSpacing: -0.2 },
  routeCta: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600', textDecorationLine: 'underline' },

  infoStrip: { paddingVertical: 32, borderBottomWidth: 1, gap: 20, marginTop: 24 },
  infoStripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoLabel: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },
  infoVal: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500', marginTop: 2 },

  faqSection: { marginTop: 52, gap: 24 },
  faqSectionDesktop: { marginTop: 72, flexDirection: 'row', gap: 56 },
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