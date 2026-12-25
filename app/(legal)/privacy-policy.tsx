// app/(legal)/privacy-policy.tsx (Upwork Desktop UI/UX — Clean Privacy Policy Layout, Left TOC Navigation, Plain-English Summary, MY & SG PDPA Aligned, Standalone Page)
import { router } from 'expo-router';
import { createElement, useRef, useState } from 'react';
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

const LAST_UPDATED = 'December 25, 2026';
const SUPPORT_EMAIL = 'hello@5minute.my';

function ThinCheck({ color, size = 15 }: { color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 1, fontWeight: '600' }}>✓</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0, marginTop: 3 },
    },
    createElement('path' as any, { d: 'M20 6L9 17l-5-5' })
  );
}

const KEY_TAKEAWAYS = [
  'We only collect information needed to run your account, match buyers with local providers, verify licenses, and process orders.',
  'We do not sell your personal data to third-party advertisers.',
  'SSM, ACRA, and CIDB license documents are used only for admin verification and are not publicly displayed.',
  'Phone numbers and WhatsApp Direct buttons remain hidden unless you are a Pro Provider who chooses to add them.',
];

const PRIVACY_SECTIONS: {
  id: string;
  num: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}[] = [
  {
    id: 'overview',
    num: '1',
    title: 'Overview',
    paragraphs: [
      'This Privacy Policy explains how 5minute ("we", "our", "us") collects, uses, stores, and protects your personal data when you use our website and mobile app across Malaysia and Singapore.',
      'We handle personal data in line with applicable data protection principles, including the Malaysian Personal Data Protection Act 2010 (PDPA) and the Singapore Personal Data Protection Act (PDPA).',
    ],
  },
  {
    id: 'data-collected',
    num: '2',
    title: 'Information we collect',
    paragraphs: ['Depending on whether you use 5minute as a buyer or a provider, we may collect:'],
    bullets: [
      'Account details: name, display name, email address, profile photo, and login credentials.',
      'Provider profile details: service categories, skills, bio, service states and districts, working hours, portfolio photos, video links, website/social links, and optional phone/WhatsApp number.',
      'Verification documents: official business registration or trade licenses (such as SSM, ACRA, or CIDB) uploaded by Pro Providers for verification review.',
      'Activity & transaction records: posted job briefs, saved favourites, fixed-price service orders, in-app messages, receipts, Pro Plan subscriptions, and ad submissions.',
      'Basic technical data: device type, browser information, and local cache needed to keep the app fast and responsive.',
    ],
  },
  {
    id: 'how-used',
    num: '3',
    title: 'How we use your information',
    bullets: [
      'Create and manage your account in Buyer and Provider modes.',
      'Display public provider profiles, approved portfolio photos, and service packages to nearby buyers.',
      'Facilitate job briefs, quotes, bookings, in-app chat, and the 7-day payment hold.',
      'Manually review license documents, work photos, and ad banners for safety and quality.',
      'Send order updates, verification notices, receipts, and customer support replies.',
      'Detect fraud, enforce our Terms of Service, and improve platform performance.',
    ],
  },
  {
    id: 'what-is-shared',
    num: '4',
    title: 'What is public vs. private',
    paragraphs: [
      'We do not sell your personal data. Information is only visible or shared in the following cases:',
    ],
    bullets: [
      'Public provider listings: display name, avatar, category, service area, approved work photos, ratings, and published packages.',
      'WhatsApp Direct: shown only on active Pro Provider profiles who choose to enter their WhatsApp/phone number.',
      'Private by default: email addresses, uploaded SSM/ACRA/CIDB license documents, and private in-app messages are not shown to the public.',
      'Infrastructure providers: trusted cloud, database, hosting, and file-storage partners (such as Supabase and Vercel) strictly to operate 5minute.',
      'Legal requirements: when required by law, court order, or to protect the safety and rights of users.',
    ],
  },
  {
    id: 'third-party',
    num: '5',
    title: 'Third-party links and WhatsApp',
    paragraphs: [
      'Provider profiles may include links to external websites, social media pages (Facebook, Instagram, TikTok), videos, or a WhatsApp Direct button. Once you leave 5minute to visit those services, their own privacy policies apply.',
    ],
  },
  {
    id: 'storage-cookies',
    num: '6',
    title: 'Storage, cache, and cookies',
    paragraphs: [
      'We use essential authentication tokens and browser local storage (for example, caching the app icon and marketplace listings) to keep you signed in and speed up page loads.',
      'We do not place third-party cross-site advertising trackers on 5minute.',
    ],
  },
  {
    id: 'retention-security',
    num: '7',
    title: 'Data retention and security',
    paragraphs: [
      'We protect your data using encrypted connections (HTTPS), managed authentication, and role-based admin access controls so only authorized team members can review verification documents, orders, and support messages.',
      'We keep your personal data only for as long as your account is active or as needed to provide services, resolve disputes, maintain financial receipts, and meet legal obligations.',
    ],
  },
  {
    id: 'your-rights',
    num: '8',
    title: 'Your privacy rights',
    paragraphs: ['Subject to applicable law, you have the right to:'],
    bullets: [
      'Access and review the personal information held in your account.',
      'Update or correct inaccurate profile details anytime from your Profile.',
      'Request withdrawal of consent or deletion of your account and personal data (subject to legal and accounting record requirements).',
    ],
  },
  {
    id: 'contact',
    num: '9',
    title: 'Updates and contact us',
    paragraphs: [
      'We may update this Privacy Policy as 5minute grows. Any changes will be reflected by the "Last updated" date at the top of this page.',
      `To request access, correction, or account deletion — or if you have any privacy questions — email us at ${SUPPORT_EMAIL} or message support from your Profile.`,
    ],
  },
];

export default function PrivacyPolicyScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const scrollRef = useRef<ScrollView>(null);
  const [activeId, setActiveId] = useState(PRIVACY_SECTIONS[0].id);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentLabel = isDark ? '#FDCB02' : '#A16207';

  const scrollToSection = (id: string) => {
    setActiveId(id);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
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
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* Header Banner */}
          <View
            style={[
              styles.heroSurface,
              isDesktop && styles.heroSurfaceDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <Text style={[styles.heroLabel, { color: accentLabel }]}>Legal</Text>
            <Text
              style={[
                styles.heroH1,
                isDesktop && styles.heroH1Desktop,
                { color: primaryText },
              ]}
            >
              Privacy Policy
            </Text>
            <Text style={[styles.heroLead, { color: secondaryText }]}>
              How 5minute collects, uses, and protects your personal information.
            </Text>
            <View style={[styles.dateBadge, { backgroundColor: surfaceBg, borderColor: hairline }]}>
              <Text style={[styles.dateBadgeTxt, { color: secondaryText }]}>
                Last updated: <Text style={{ color: primaryText, fontWeight: '600' }}>{LAST_UPDATED}</Text>
              </Text>
            </View>
          </View>

          {/* Two-Column Reading Layout */}
          <View style={[styles.bodyLayout, isDesktop && styles.bodyLayoutDesktop]}>
            {/* Left TOC Sidebar (Desktop) */}
            {isDesktop && (
              <View
                style={[
                  styles.tocCol,
                  webStyle({ position: 'sticky', top: 28, alignSelf: 'flex-start' }),
                ]}
              >
                <Text style={[styles.tocHeading, { color: secondaryText }]}>ON THIS PAGE</Text>
                <View style={styles.tocList}>
                  {PRIVACY_SECTIONS.map((sec) => {
                    const isActive = activeId === sec.id;
                    return (
                      <TouchableOpacity
                        key={sec.id}
                        activeOpacity={0.75}
                        onPress={() => scrollToSection(sec.id)}
                        style={[
                          styles.tocItem,
                          {
                            borderLeftColor: isActive ? '#FDCB02' : hairline,
                          },
                          webStyle({ cursor: 'pointer' }),
                        ]}
                      >
                        <Text
                          style={[
                            styles.tocItemTxt,
                            { color: isActive ? primaryText : secondaryText },
                            isActive && { fontWeight: '600' },
                          ]}
                        >
                          {sec.num}. {sec.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Right Main Content */}
            <View style={styles.contentCol}>
              {/* Plain-English Summary Card */}
              <View
                style={[
                  styles.summaryCard,
                  { backgroundColor: softBg, borderColor: hairline },
                ]}
              >
                <Text style={[styles.summaryTitle, { color: primaryText }]}>Key takeaways</Text>
                <View style={styles.summaryList}>
                  {KEY_TAKEAWAYS.map((line) => (
                    <View key={line} style={styles.summaryRow}>
                      <ThinCheck color={accentLabel} />
                      <Text style={[styles.summaryTxt, { color: secondaryText }]}>{line}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Sections */}
              {PRIVACY_SECTIONS.map((sec, idx) => (
                <View
                  key={sec.id}
                  nativeID={sec.id}
                  style={[
                    styles.legalSection,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: hairline },
                    webStyle({ scrollMarginTop: 24 }),
                  ]}
                >
                  <Text style={[styles.secTitle, { color: primaryText }]}>
                    {sec.num}. {sec.title}
                  </Text>
                  {sec.paragraphs?.map((para, pIdx) => (
                    <Text key={pIdx} style={[styles.para, { color: secondaryText }]}>
                      {para}
                    </Text>
                  ))}
                  {sec.bullets && (
                    <View style={styles.bulletList}>
                      {sec.bullets.map((b, bIdx) => (
                        <View key={bIdx} style={styles.bulletRow}>
                          <Text style={[styles.bulletDot, { color: accentLabel }]}>•</Text>
                          <Text style={[styles.bulletTxt, { color: secondaryText }]}>{b}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))}

              {/* Bottom Help Box */}
              <View style={[styles.footerNote, { backgroundColor: softBg, borderColor: hairline }]}>
                <Text style={[styles.footerNoteTitle, { color: primaryText }]}>
                  Need to update or delete your data?
                </Text>
                <Text style={[styles.footerNoteSub, { color: secondaryText }]}>
                  Email us at {SUPPORT_EMAIL} or contact our team through your Profile.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.pillPrimarySm,
                    { alignSelf: 'flex-start', marginTop: 14 },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/contact-us' as any)}
                >
                  <Text style={styles.pillPrimarySmTxt}>Contact us</Text>
                </TouchableOpacity>
              </View>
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
  maxWrap: { width: '100%', maxWidth: 1120, alignSelf: 'center' },
  maxWrapRow: {
    width: '100%',
    maxWidth: 1120,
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
  pillPrimarySm: {
    backgroundColor: '#FDCB02',
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillPrimarySmTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },

  scrollBody: { paddingTop: 28, paddingBottom: 96 },

  heroSurface: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 34,
    alignItems: 'flex-start',
  },
  heroSurfaceDesktop: {
    paddingHorizontal: 48,
    paddingVertical: 48,
  },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 10 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 34,
    fontWeight: '500',
    lineHeight: 38,
    letterSpacing: -1.1,
    marginBottom: 12,
  },
  heroH1Desktop: { fontSize: 48, lineHeight: 52, letterSpacing: -1.6, marginBottom: 14 },
  heroLead: { fontFamily: FONT_SANS, fontSize: 16.5, lineHeight: 24, maxWidth: 600 },
  dateBadge: {
    marginTop: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  dateBadgeTxt: { fontFamily: FONT_SANS, fontSize: 12.5 },

  bodyLayout: { marginTop: 36, gap: 32 },
  bodyLayoutDesktop: { flexDirection: 'row', alignItems: 'flex-start', gap: 56, marginTop: 48 },

  tocCol: { width: 240, flexShrink: 0 },
  tocHeading: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.7,
    marginBottom: 14,
  },
  tocList: { gap: 2 },
  tocItem: {
    borderLeftWidth: 2,
    paddingLeft: 14,
    paddingVertical: 8,
  },
  tocItemTxt: { fontFamily: FONT_SANS, fontSize: 13.5, lineHeight: 19 },

  contentCol: { flex: 1, minWidth: 0, maxWidth: 740 },
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    marginBottom: 12,
  },
  summaryTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '600', marginBottom: 14 },
  summaryList: { gap: 11 },
  summaryRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  summaryTxt: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, flex: 1 },

  legalSection: { paddingVertical: 28 },
  secTitle: {
    fontFamily: FONT_SANS,
    fontSize: 22,
    fontWeight: '500',
    letterSpacing: -0.4,
    lineHeight: 28,
    marginBottom: 12,
  },
  para: { fontFamily: FONT_SANS, fontSize: 15.5, lineHeight: 25, marginBottom: 12 },
  bulletList: { gap: 9, marginTop: 4 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingLeft: 4 },
  bulletDot: { fontSize: 16, lineHeight: 24, fontWeight: '700' },
  bulletTxt: { fontFamily: FONT_SANS, fontSize: 15, lineHeight: 24, flex: 1 },

  footerNote: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  footerNoteTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '500', marginBottom: 4 },
  footerNoteSub: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21 },
});