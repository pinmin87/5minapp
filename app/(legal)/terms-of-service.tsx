// app/(legal)/terms-of-service.tsx (Upwork Desktop UI/UX — Clean Legal Reading Layout, Left TOC Navigation, Plain-English Summary, Standalone Page)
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
  '5minute is a marketplace connecting buyers and independent local providers — we do not employ providers or perform the services directly.',
  'Browsing profiles and posting job briefs are free for buyers. Fixed-price packages are displayed in MYR.',
  'Payments for fixed-price packages booked on 5minute include a 7-day payment hold after completion before clearing for payout.',
  'Pro Plans, license verification, work photos, and ad banners must follow our accuracy and content rules.',
];

const TERMS_SECTIONS: {
  id: string;
  num: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}[] = [
  {
    id: 'acceptance',
    num: '1',
    title: 'Acceptance of these terms',
    paragraphs: [
      'By accessing or using the 5minute website or mobile app ("5minute", "we", "our"), you agree to follow these Terms of Service and all applicable laws in Malaysia and Singapore. If you do not agree, please stop using the platform.',
      'You must be at least 18 years old and legally able to enter into a binding agreement to create an account, book services, or list your business on 5minute.',
    ],
  },
  {
    id: 'our-role',
    num: '2',
    title: 'Our role as a marketplace',
    paragraphs: [
      '5minute provides an online marketplace across 15 categories where buyers can discover local skilled workers and service businesses ("Providers"), post job briefs, and book fixed-price service packages.',
      'Providers are independent contractors or independent businesses — not employees, agents, or partners of 5minute. Each service agreement is directly between the buyer and the Provider. We do not control the day-to-day performance, tools, or quality of off-platform work.',
    ],
  },
  {
    id: 'accounts',
    num: '3',
    title: 'Accounts and accurate information',
    paragraphs: [
      'One account can be used in both Buyer and Provider mode. You are responsible for keeping your login details secure and for all activity under your account.',
    ],
    bullets: [
      'Provide truthful, accurate, and up-to-date name, contact, and service area details.',
      'Do not impersonate another person, company, or licensed trade business.',
      'Notify us promptly if you suspect unauthorized access to your account.',
    ],
  },
  {
    id: 'buyers-jobs',
    num: '4',
    title: 'Posting jobs and booking packages',
    paragraphs: [
      'Buyers can browse providers, save favourites, and post job briefs for free. When posting a job or booking a fixed-price package, you agree to provide accurate location, scope, and scheduling details.',
      'If you choose to contact a Pro Provider through WhatsApp Direct or phone, that conversation takes place on a third-party service outside 5minute.',
    ],
  },
  {
    id: 'payments',
    num: '5',
    title: 'Payments, fees, and 7-day hold',
    paragraphs: [
      'Service package prices are shown upfront in Malaysian Ringgit (MYR). Any applicable buyer protection fee or provider commission is displayed at checkout or governed by current platform pricing.',
    ],
    bullets: [
      'For fixed-price packages booked on 5minute, buyer payment is held while the order is active and for 7 days after completion before clearing for payout to the Provider.',
      'Custom jobs or arrangements agreed and paid outside 5minute are not covered by the 7-day payment hold.',
      'Orders, receipts, and invoices are accessible inside your account for record-keeping.',
    ],
  },
  {
    id: 'pro-ads',
    num: '6',
    title: 'Pro Plan subscriptions and ad boosts',
    paragraphs: [
      'Providers may use a Standard profile for free or upgrade to the Pro Plan (currently MYR 49/month or MYR 468/year, subject to updates shown in-app) to unlock WhatsApp Direct, up to 6 approved work photos, 5 video links, website and social links, and Verified License eligibility.',
      'Providers may also purchase optional ad placements (Top Banner, Featured, Urgent, and Category) through My Ads Manager.',
    ],
    bullets: [
      'Top Banner placements are capped at 5 rotating live slots and require a clear 1440 × 540 px image.',
      'All ad banners and headlines must be reviewed and approved by our admin team before going live. Rejected creatives must be revised and re-submitted; existing live ads remain unchanged until the new creative is approved.',
      'Unless required by law or approved by us due to a technical error, activated subscription periods and running ad slots are non-refundable once the period begins.',
    ],
  },
  {
    id: 'verification',
    num: '7',
    title: 'Verification and content review',
    paragraphs: [
      'Our admin team manually reviews submitted SSM, ACRA, and CIDB business licenses (available for Pro Providers) as well as portfolio photos before publishing.',
      'A "Verified" badge confirms that a registration document passed our visual check at the time of review. It is not a blanket guarantee of workmanship, insurance coverage, or future compliance. Buyers should still confirm licensing and scope before work begins.',
    ],
  },
  {
    id: 'conduct',
    num: '8',
    title: 'Prohibited conduct',
    paragraphs: ['To keep 5minute safe and useful for everyone, you must not:'],
    bullets: [
      'Upload fake, expired, or altered license documents, or stock/watermarked photos claimed as your own work.',
      'Post misleading pricing, spam, illegal services, harassment, or offensive content.',
      'Attempt to bypass platform security, scrape user data, or disrupt our services.',
      'Use another user’s phone number or WhatsApp contact for unsolicited marketing or spam.',
    ],
  },
  {
    id: 'disputes-liability',
    num: '9',
    title: 'Disputes, suspension, and liability',
    paragraphs: [
      'If an issue arises on an order, please first try to resolve it directly with the other party in chat. If needed, contact our support team through your Profile with the order ID and supporting details before the 7-day hold clears.',
      'We may remove content, pause ads, revoke verification badges, or suspend/deactivate accounts that violate these terms or pose a safety risk.',
      'To the maximum extent permitted by law, 5minute is provided "as is" and is not liable for indirect, incidental, or consequential damages arising from services performed between buyers and Providers, or from temporary service interruptions.',
    ],
  },
  {
    id: 'changes-contact',
    num: '10',
    title: 'Changes and governing law',
    paragraphs: [
      'We may update these Terms of Service from time to time. When we make material updates, we will revise the "Last updated" date at the top of this page. Continuing to use 5minute after changes take effect means you accept the updated terms.',
      `These terms are governed by the laws of Malaysia, without limiting mandatory consumer protections applicable in Singapore. Questions about these terms can be sent to ${SUPPORT_EMAIL}.`,
    ],
  },
];

export default function TermsOfServiceScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const scrollRef = useRef<ScrollView>(null);
  const [activeId, setActiveId] = useState(TERMS_SECTIONS[0].id);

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
              Terms of Service
            </Text>
            <Text style={[styles.heroLead, { color: secondaryText }]}>
              Clear rules for using 5minute as a buyer or local service provider.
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
                  {TERMS_SECTIONS.map((sec) => {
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
              {TERMS_SECTIONS.map((sec, idx) => (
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
                  Questions about these terms?
                </Text>
                <Text style={[styles.footerNoteSub, { color: secondaryText }]}>
                  Reach out to our team at {SUPPORT_EMAIL} or via your Profile support chat.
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