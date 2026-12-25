// app/(for-providers)/how-to-find-work.tsx (Upwork Desktop UI/UX — Clean Light Layout, Medium-Weight Neo-Grotesque Typography, Thin-Line SVG Icons, Standalone Page)
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import {
    Platform,
    Pressable,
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

function ThinIcon({
  name,
  color,
  size = 20,
}: {
  name: 'user' | 'briefcase' | 'message' | 'package' | 'compass' | 'check' | 'plus' | 'minus';
  color: string;
  size?: number;
}) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = {
      user: '○',
      briefcase: '□',
      message: '◇',
      package: '▣',
      compass: '◎',
      check: '✓',
      plus: '+',
      minus: '−',
    };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const shapes: Record<string, any[]> = {
    user: [c(12, 8, 4, '1'), p('M4 20a8 8 0 0 1 16 0', '2')],
    briefcase: [
      rect(2, 7, 20, 14, 2, '1'),
      p('M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2', '2'),
      p('M2 12h20', '3'),
    ],
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
    package: [
      p('M16.5 9.4L7.5 4.2', '1'),
      p('M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z', '2'),
      p('M3.3 7L12 12l8.7-5', '3'),
      p('M12 22V12', '4'),
    ],
    compass: [
      c(12, 12, 9, '1'),
      p('M16.2 7.8l-2 6.4-6.4 2 2-6.4 6.4-2z', '2'),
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
      strokeWidth: 1.6,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    shapes[name]
  );
}

const STEPS = [
  {
    id: 'profile',
    title: 'Create your free profile',
    desc: 'Add your skills, service areas, and working hours in minutes.',
    cta: 'Create profile',
    route: '/become-seller',
  },
  {
    id: 'packages',
    title: 'List your services',
    desc: 'Publish fixed-price MYR packages so buyers can book clearly.',
    cta: 'Set up profile',
    route: '/become-seller',
  },
  {
    id: 'leads',
    title: 'Get direct inquiries',
    desc: 'Reply via in-app chat, or unlock WhatsApp Direct with Pro.',
    cta: 'View Pro Plan',
    route: '/upgrade-pro',
  },
];

const FAQS = [
  {
    q: 'Is it free to join as a provider?',
    a: 'Yes. Creating your profile, listing packages, and chatting in-app are free.',
  },
  {
    q: 'Which areas can I cover?',
    a: 'You can pick the states and districts you serve across Malaysia and Singapore.',
  },
  {
    q: 'How do I get more leads faster?',
    a: 'Add clear packages and verified details, or boost visibility in My Ads Manager.',
  },
];

export default function HowToFindWorkScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const warmBg = isDark ? '#1F1D14' : '#FFFDF2';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#A16207';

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
            alignItems: 'start',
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
                onPress={() => router.push('/upgrade-pro')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>Pro Plan</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/become-seller')}
            >
              <Text style={styles.pillPrimarySmTxt}>Join for free</Text>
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
              <Text style={[styles.heroLabel, { color: accentText }]}>How to find work</Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                Work with local buyers who need your skills
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>
                List your services across Malaysia & Singapore. Connect directly with real customers.
              </Text>
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/become-seller')}
                >
                  <Text style={styles.pillPrimaryTxt}>Create free profile</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pillOutline,
                    { borderColor: primaryText },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/upgrade-pro')}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                    Explore Pro Plan
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual Stage: Provider Lead Preview */}
            <View
              style={[
                styles.heroVisualBox,
                { backgroundColor: warmBg, borderColor: hairline },
                webStyle({
                  backgroundImage: isDark
                    ? 'radial-gradient(circle at 76% 24%, rgba(253,203,2,0.14), transparent 55%)'
                    : 'radial-gradient(circle at 76% 24%, rgba(253,203,2,0.22), transparent 58%), linear-gradient(135deg, #FFFDF2 0%, #F7F7F7 100%)',
                }),
              ]}
            >
              <View
                style={[
                  styles.mockCard,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={[styles.softTag, { backgroundColor: isDark ? '#14291E' : '#ECFDF5' }]}>
                    <Text style={[styles.softTagTxt, { color: isDark ? '#86EFAC' : '#15803D' }]}>
                      New job lead
                    </Text>
                  </View>
                  <Text style={[styles.metaMuted, { color: secondaryText }]}>Just now</Text>
                </View>

                <Text style={[styles.mockTitle, { color: primaryText }]}>
                  Full-House Deep Cleaning
                </Text>
                <Text style={[styles.mockSub, { color: secondaryText }]}>
                  Mount Austin, JB · Fixed budget MYR 320
                </Text>

                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />

                <View style={styles.rowBetween}>
                  <View style={styles.rowGap10}>
                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatarTxt}>WL</Text>
                    </View>
                    <View>
                      <Text style={[styles.mockProName, { color: primaryText }]}>Wei Lin</Text>
                      <Text style={[styles.metaMuted, { color: secondaryText }]}>
                        Needs this weekend
                      </Text>
                    </View>
                  </View>
                  <View style={styles.darkPill}>
                    <Text style={styles.darkPillTxt}>Reply</Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.floatingPill,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <ThinIcon name="check" color="#15803D" size={16} />
                <Text style={[styles.floatingPillTxt, { color: primaryText }]}>
                  Free to create profile
                </Text>
              </View>
            </View>
          </View>

          {/* 2. 3-column interactive How it works */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              Start in 3 steps
            </Text>

            {renderGrid(
              STEPS.map((step, idx) => {
                const isActive = idx === activeStep;
                const hoverProps = webStyle({
                  onMouseEnter: () => setActiveStep(idx),
                });

                return (
                  <View key={step.id} style={styles.stepCol} {...hoverProps}>
                    <Pressable
                      onPress={() => setActiveStep(idx)}
                      style={[
                        styles.stepVisual,
                        {
                          backgroundColor:
                            idx === 0 ? warmBg : idx === 1 ? (isDark ? '#1E1E22' : '#F3F4F6') : softBg,
                          borderColor: isActive ? '#FDCB02' : hairline,
                          borderWidth: isActive ? 1.5 : 1,
                        },
                        webStyle({
                          cursor: 'pointer',
                          transition: 'border-color 160ms ease, transform 160ms ease',
                          transform: isActive ? [{ translateY: -2 }] : [{ translateY: 0 }],
                        }),
                      ]}
                    >
                      {idx === 0 && (
                        <View
                          style={[
                            styles.visMiniCard,
                            { backgroundColor: surfaceBg, borderColor: hairline },
                          ]}
                        >
                          <View style={styles.rowGap10}>
                            <View style={styles.avatarSmGold}>
                              <ThinIcon name="user" color="#18181B" size={15} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.visMiniName, { color: primaryText }]}>
                                Your Business Name
                              </Text>
                              <Text style={[styles.metaMuted, { color: secondaryText }]}>
                                Johor · KL · Mon–Sat
                              </Text>
                            </View>
                          </View>
                          <View style={styles.chipRow}>
                            <View style={[styles.miniChip, { backgroundColor: softBg }]}>
                              <Text style={[styles.miniChipTxt, { color: primaryText }]}>15 categories</Text>
                            </View>
                            <View style={[styles.miniChip, { backgroundColor: '#FDCB02' }]}>
                              <Text style={[styles.miniChipTxt, { color: '#18181B', fontWeight: '600' }]}>Free</Text>
                            </View>
                          </View>
                        </View>
                      )}

                      {idx === 1 && (
                        <View style={styles.visStack}>
                          {[
                            { name: 'Standard Wash', price: 'MYR 80' },
                            { name: 'Chemical Overhaul', price: 'MYR 150' },
                          ].map((pkg) => (
                            <View
                              key={pkg.name}
                              style={[
                                styles.visMiniRow,
                                { backgroundColor: surfaceBg, borderColor: hairline },
                              ]}
                            >
                              <ThinIcon name="package" color={accentText} size={16} />
                              <Text style={[styles.visMiniName, { color: primaryText, flex: 1 }]}>
                                {pkg.name}
                              </Text>
                              <Text style={[styles.visMiniPrice, { color: primaryText }]}>
                                {pkg.price}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                      {idx === 2 && (
                        <View
                          style={[
                            styles.visConfirmCard,
                            { backgroundColor: surfaceBg, borderColor: hairline },
                          ]}
                        >
                          <View style={styles.visIconCircle}>
                            <ThinIcon name="message" color={accentText} size={18} />
                          </View>
                          <Text style={[styles.visConfirmTitle, { color: primaryText }]}>
                            Direct buyer chat
                          </Text>
                          <View style={styles.waPill}>
                            <Text style={styles.waPillTxt}>WhatsApp Direct</Text>
                          </View>
                        </View>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => setActiveStep(idx)}
                      style={[styles.stepTitleWrap, webStyle({ cursor: 'pointer' })]}
                    >
                      <Text style={[styles.h3, { color: primaryText }]}>{step.title}</Text>
                    </Pressable>

                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>{step.desc}</Text>

                    {isActive && (
                      <TouchableOpacity
                        activeOpacity={0.86}
                        style={[styles.pillPrimaryFull, webStyle({ cursor: 'pointer' })]}
                        onPress={() => router.push(step.route as any)}
                      >
                        <Text style={styles.pillPrimarySmTxt}>{step.cta}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              }),
              isTablet ? 3 : 1,
              24
            )}
          </View>

          {/* 3. Ways to get hired — 50/50 light gray banner */}
          <View
            style={[
              styles.splitBanner,
              isDesktop && styles.splitBannerDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.splitCol}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                Three ways buyers find you
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText }]}>
                Pick the mix that fits your business.
              </Text>
            </View>

            <View style={styles.splitCol}>
              {[
                {
                  icon: 'briefcase' as const,
                  title: 'Job requests',
                  sub: 'Send quotes to posted jobs in your area.',
                },
                {
                  icon: 'package' as const,
                  title: 'Fixed-price packages',
                  sub: 'Let buyers pick clear MYR offers without back-and-forth.',
                },
                {
                  icon: 'compass' as const,
                  title: 'Local discovery',
                  sub: 'Show up when customers browse categories or search nearby.',
                },
              ].map((item, i, arr) => (
                <View
                  key={item.title}
                  style={[
                    styles.trustRow,
                    i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                  ]}
                >
                  <View style={[styles.trustIconBox, { backgroundColor: surfaceBg, borderColor: hairline }]}>
                    <ThinIcon name={item.icon} color={accentText} size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.trustTitle, { color: primaryText }]}>{item.title}</Text>
                    <Text style={[styles.bodyMuted, { color: secondaryText }]}>{item.sub}</Text>
                  </View>
                </View>
              ))}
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
              <Text style={styles.bottomCtaTitle}>Ready to get more jobs?</Text>
              <Text style={styles.bottomCtaSub}>Set up your free provider profile today.</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/become-seller')}
            >
              <Text style={styles.pillPrimaryTxt}>Create free profile</Text>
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

  scrollBody: { paddingTop: 40, paddingBottom: 96 },

  heroWrap: { gap: 36, alignItems: 'stretch' },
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
  heroLead: {
    fontFamily: FONT_SANS,
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 25,
    maxWidth: 480,
    marginBottom: 28,
  },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },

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
    paddingHorizontal: 20,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },
  pillOutline: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillOutlineTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },

  heroVisualBox: {
    flex: 0.95,
    minHeight: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mockCard: { width: '100%', maxWidth: 360, borderRadius: 16, borderWidth: 1, padding: 20 },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowGap10: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  softTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  softTagTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '600' },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '400' },
  mockTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '500', letterSpacing: -0.3, marginTop: 14 },
  mockSub: { fontFamily: FONT_SANS, fontSize: 13.5, marginTop: 4 },
  hairlineDivider: { height: 1, width: '100%', marginVertical: 16 },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '700', color: '#18181B' },
  mockProName: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },
  darkPill: { backgroundColor: '#18181B', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  darkPillTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#FDCB02' },
  waPill: { backgroundColor: '#25D366', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, marginTop: 4 },
  waPillTxt: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '600', color: '#FFFFFF' },
  floatingPill: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  floatingPillTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 84 },
  h2: {
    fontFamily: FONT_SANS,
    fontSize: 28,
    fontWeight: '500',
    lineHeight: 34,
    letterSpacing: -0.8,
    marginBottom: 24,
  },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 32 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.4, lineHeight: 26 },
  bodyLead: { fontFamily: FONT_SANS, fontSize: 16, lineHeight: 24, marginTop: -16 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },

  stepCol: { minWidth: 0 },
  stepVisual: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    overflow: 'hidden',
  },
  stepTitleWrap: { marginTop: 16 },
  visMiniCard: {
    width: '100%',
    maxWidth: 260,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  avatarSmGold: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipRow: { flexDirection: 'row', gap: 6 },
  miniChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  miniChipTxt: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '500' },
  visStack: { width: '100%', maxWidth: 260, gap: 10 },
  visMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  visMiniName: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500' },
  visMiniPrice: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600' },
  visConfirmCard: {
    alignItems: 'center',
    paddingHorizontal: 26,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  visIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEF9C3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  visConfirmTitle: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '600' },

  splitBanner: { marginTop: 56, borderRadius: 20, borderWidth: 1, padding: 28, gap: 28 },
  splitBannerDesktop: {
    marginTop: 84,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 52,
    gap: 56,
  },
  splitCol: { flex: 1, minWidth: 0 },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18 },
  trustIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trustTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '500', letterSpacing: -0.2 },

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