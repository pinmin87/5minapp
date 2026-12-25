// app/(for-clients)/talent-marketplace.tsx (Standalone Page: Talent Marketplace — Short Copy & Visual-First Layout)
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

const serifAccent = Platform.select({
  web: { fontFamily: 'Georgia, "Times New Roman", serif' } as any,
  ios: { fontFamily: 'Georgia' },
  android: { fontFamily: 'serif' },
  default: {},
});

const webBg = (css: string) =>
  Platform.OS === 'web' ? ({ backgroundImage: css } as any) : null;

const CATEGORIES = [
  { name: 'Home Services & Cleaning', icon: '🏠' },
  { name: 'Construction & Renovation', icon: '🛠️' },
  { name: 'Automotive Services', icon: '🚗' },
  { name: 'Moving & Logistics', icon: '🚚' },
  { name: 'Business & Professional Services', icon: '💼' },
  { name: 'IT & Digital Technology', icon: '💻' },
  { name: 'Design, Marketing & Creative', icon: '🎨' },
  { name: 'Events & Entertainment', icon: '✨' },
  { name: 'Education & Coaching', icon: '📚' },
  { name: 'Beauty & Personal Wellness', icon: '✂️' },
  { name: 'Healthcare & Caregiving', icon: '🩺' },
  { name: 'Pet Services', icon: '🐾' },
  { name: 'Gardening & Outdoor Services', icon: '🌿' },
  { name: 'Laundry & Garment Care', icon: '👔' },
  { name: 'Rental & Equipment Services', icon: '🔑' },
];

export default function TalentMarketplaceScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 390;
  const isDesktop = width >= 920;
  const isTablet = width >= 640;
  const padH = isDesktop ? 32 : 16;

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBg = isDark ? '#18181B' : '#F8FAFC';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#52525B';

  const catCols = isDesktop ? 5 : isTablet ? 3 : 2;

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
    return (
      <View style={{ flexDirection: cols > 1 ? 'row' : 'column', flexWrap: 'wrap', gap }}>
        {nodes}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
            paddingHorizontal: padH,
          },
        ]}
      >
        <View style={styles.maxWrapRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.backBtn, { borderColor: colors.borderStrong, backgroundColor: surfaceBg }]}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          >
            <Text style={[styles.backBtnTxt, { color: primaryText }]}>‹ Back</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.8} onPress={() => router.replace('/(tabs)')}>
            <Text style={[styles.brandMark, { color: primaryText }]}>
              5minute<Text style={{ color: '#FDCB02' }}>.</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.topCtaBtn}
            onPress={() => router.push('/post-brief')}
          >
            <Text style={styles.topCtaTxt}>Post a job</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* Hero: Split Visual */}
          <View
            style={[
              styles.heroCard,
              isDesktop && styles.heroCardDesktop,
              webBg(
                'radial-gradient(circle at 80% 22%, rgba(56,189,248,0.18), transparent 46%), radial-gradient(circle at 18% 88%, rgba(253,203,2,0.16), transparent 46%), linear-gradient(130deg, #0F1115 0%, #171920 58%, #1E1C14 100%)'
              ),
            ]}
          >
            <View style={[styles.heroSplit, isDesktop && styles.heroSplitDesktop]}>
              <View style={styles.heroLeft}>
                <View style={styles.eyebrow}>
                  <View style={styles.eyebrowDot} />
                  <Text style={styles.eyebrowTxt}>TALENT MARKETPLACE</Text>
                </View>
                <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
                  Post once.{' '}
                  <Text style={[styles.heroAccent, serifAccent]}>Get local quotes.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  Skilled pros across Malaysia & Singapore.
                </Text>
                <View style={styles.btnRow}>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.btnGold}
                    onPress={() => router.push('/post-brief')}
                  >
                    <Text style={styles.btnGoldTxt}>Post a job</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    style={styles.btnGhostLight}
                    onPress={() => router.push('/(tabs)/search')}
                  >
                    <Text style={styles.btnGhostLightTxt}>Find pros</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Hero Visual: Incoming Quotes Mockup */}
              <View style={styles.heroVisualStage}>
                <View style={styles.jobPostMock}>
                  <View style={styles.rowBetween}>
                    <View style={styles.openPill}>
                      <Text style={styles.openPillTxt}>● OPEN JOB</Text>
                    </View>
                    <Text style={styles.mockMeta}>MYR 600</Text>
                  </View>
                  <Text style={styles.jobMockTitle}>3-Ton Lorry House Moving</Text>
                  <Text style={styles.jobMockSub}>📍 Skudai, JB · One-time</Text>

                  <View style={styles.quotesRow}>
                    {['RM 580', 'RM 620', 'RM 650'].map((price, i) => (
                      <View
                        key={price}
                        style={[styles.quoteBubble, i === 0 && styles.quoteBubbleHighlight]}
                      >
                        <Text style={[styles.quoteAvatar, i === 0 && { backgroundColor: '#FDCB02', color: '#18181B' }]}>
                          {['A', 'B', 'C'][i]}
                        </Text>
                        <Text style={styles.quotePrice}>{price}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* 3 Visual Steps */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryText }]}>How it works</Text>
            {renderGrid(
              [
                <View
                  key="m1"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#FEF9C3' },
                      webBg('linear-gradient(135deg, #FEF08A 0%, #FFFDF5 100%)'),
                    ]}
                  >
                    <View style={styles.formMiniCard}>
                      <View style={styles.miniBarDark} />
                      <View style={styles.miniBarLight} />
                      <View style={styles.miniChipRow}>
                        <View style={styles.chipYellow}>
                          <Text style={styles.chipYellowTxt}>One-time</Text>
                        </View>
                        <View style={styles.chipGray}>
                          <Text style={styles.chipGrayTxt}>Fixed</Text>
                        </View>
                        <View style={styles.chipGray}>
                          <Text style={styles.chipGrayTxt}>MYR</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.stepNum}>01</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Post your job</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Pick area, date, and budget.
                    </Text>
                  </View>
                </View>,

                <View
                  key="m2"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#18181B' },
                      webBg('linear-gradient(135deg, #111114 0%, #23232B 100%)'),
                    ]}
                  >
                    <View style={styles.inviteMiniStack}>
                      <View style={styles.inviteRow}>
                        <Text style={styles.inviteTxt}>★ 4.9 · Fast quote</Text>
                        <View style={styles.inviteBtn}>
                          <Text style={styles.inviteBtnTxt}>Invite</Text>
                        </View>
                      </View>
                      <View style={styles.inviteRow}>
                        <Text style={styles.inviteTxt}>★ 4.8 · Verified</Text>
                        <View style={styles.invitedBtn}>
                          <Text style={styles.invitedBtnTxt}>Sent ✓</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.stepNum}>02</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Invite & compare</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Review offers from nearby pros.
                    </Text>
                  </View>
                </View>,

                <View
                  key="m3"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#F0FDF4' },
                      webBg('linear-gradient(135deg, #DCFCE7 0%, #F8FAFC 100%)'),
                    ]}
                  >
                    <View style={styles.chatMiniStack}>
                      <View style={styles.chatBubbleLeft}>
                        <Text style={styles.chatTxt}>Hi, can come tomorrow 2pm?</Text>
                      </View>
                      <View style={styles.chatBubbleRight}>
                        <Text style={styles.chatTxtRight}>Yes! Confirmed ✓</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.stepNum}>03</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Chat & hire</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Confirm via chat or WhatsApp.
                    </Text>
                  </View>
                </View>,
              ],
              isTablet ? 3 : 1,
              18
            )}
          </View>

          {/* 15 Visual Category Tiles */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryText }]}>15 local categories</Text>
            {renderGrid(
              CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  activeOpacity={0.82}
                  style={[
                    styles.catTile,
                    Platform.OS !== 'web' && {
                      width: catCols === 5 ? '18.5%' : catCols === 3 ? '31.5%' : '47.5%',
                    },
                    { backgroundColor: subtleBg, borderColor: hairline },
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: '/service-list',
                      params: { categoryName: encodeURIComponent(cat.name) },
                    })
                  }
                >
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                  <Text style={[styles.catName, { color: primaryText }]} numberOfLines={2}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              )),
              catCols,
              12
            )}
          </View>

          {/* Visual Free vs Pro Profile Preview */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryText }]}>Two profile badges</Text>
            {renderGrid(
              [
                <View
                  key="free"
                  style={[styles.badgeCompareCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Standard</Text>
                    <View style={styles.chipGray}>
                      <Text style={styles.chipGrayTxt}>FREE</Text>
                    </View>
                  </View>
                  <View style={styles.pillGroup}>
                    {['Profile & skills', 'Service area', 'Packages', 'In-app chat'].map((t) => (
                      <View
                        key={t}
                        style={[styles.featurePill, { backgroundColor: subtleBg, borderColor: hairline }]}
                      >
                        <Text style={[styles.featurePillTxt, { color: secondaryText }]}>{t}</Text>
                      </View>
                    ))}
                  </View>
                </View>,

                <View
                  key="pro"
                  style={[
                    styles.badgeCompareCard,
                    { backgroundColor: subtleBg, borderColor: '#FDCB02', borderWidth: 1.5 },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Pro Provider</Text>
                    <View style={styles.proBadge}>
                      <Text style={styles.proBadgeTxt}>👑 PRO</Text>
                    </View>
                  </View>
                  <View style={styles.pillGroup}>
                    {[
                      '💬 WhatsApp Direct',
                      '✓ Verified License',
                      '📷 6 Work Photos',
                      '▶ 5 Videos',
                      '🔗 Social Links',
                    ].map((t) => (
                      <View
                        key={t}
                        style={[styles.featurePill, { backgroundColor: surfaceBg, borderColor: '#FDCB02' }]}
                      >
                        <Text style={[styles.featurePillTxt, { color: primaryText, fontWeight: '700' }]}>
                          {t}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>,
              ],
              isTablet ? 2 : 1,
              16
            )}
          </View>

          {/* Compact Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Have a job in mind?</Text>
              <Text style={styles.bottomCtaSub}>Post for free and get replies fast.</Text>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.btnGold}
                onPress={() => router.push('/post-brief')}
              >
                <Text style={styles.btnGoldTxt}>Post a job</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={styles.btnGhostLight}
                onPress={() =>
                  router.push({ pathname: '/(tabs)/two', params: { openView: 'all_jobs' } })
                }
              >
                <Text style={styles.btnGhostLightTxt}>My jobs</Text>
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
  topBar: { borderBottomWidth: 1, paddingVertical: 12 },
  maxWrapRow: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  maxWrap: { width: '100%', maxWidth: 1080, alignSelf: 'center' },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 68,
    alignItems: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  backBtnTxt: { fontSize: 13, fontWeight: '700' },
  brandMark: { fontSize: 22, fontWeight: '900', letterSpacing: -0.6 },
  topCtaBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  topCtaTxt: { fontSize: 12.5, fontWeight: '800', color: '#18181B' },

  scrollBody: { paddingTop: 22, paddingBottom: 72 },

  heroCard: {
    backgroundColor: '#14161B',
    borderRadius: 22,
    padding: 24,
    overflow: 'hidden',
  },
  heroCardDesktop: { paddingHorizontal: 44, paddingVertical: 40, borderRadius: 24 },
  heroSplit: { gap: 28 },
  heroSplitDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLeft: { flex: 1, minWidth: 0 },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
    marginBottom: 14,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FDCB02' },
  eyebrowTxt: { fontSize: 10, fontWeight: '800', color: '#E4E4E7', letterSpacing: 0.7 },
  heroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 36,
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  heroTitleDesktop: { fontSize: 44, lineHeight: 50, letterSpacing: -1.1 },
  heroAccent: { color: '#FDCB02', fontStyle: 'italic', fontWeight: '700' },
  heroSub: { fontSize: 15.5, color: '#D4D4D8', lineHeight: 22, marginBottom: 22 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  btnGold: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  btnGoldTxt: { fontSize: 13.5, fontWeight: '800', color: '#18181B' },
  btnGhostLight: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  btnGhostLightTxt: { fontSize: 13.5, fontWeight: '700', color: '#FFFFFF' },

  heroVisualStage: { width: '100%', maxWidth: 340, alignSelf: 'center' },
  jobPostMock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  openPill: { backgroundColor: '#FEF9C3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  openPillTxt: { fontSize: 9.5, fontWeight: '900', color: '#854D0E' },
  mockMeta: { fontSize: 12, fontWeight: '800', color: '#18181B' },
  jobMockTitle: { fontSize: 16, fontWeight: '800', color: '#18181B', marginTop: 10 },
  jobMockSub: { fontSize: 12, color: '#52525B', marginTop: 2, marginBottom: 14 },
  quotesRow: { flexDirection: 'row', gap: 8 },
  quoteBubble: {
    flex: 1,
    backgroundColor: '#F4F4F5',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#E4E4E7',
  },
  quoteBubbleHighlight: { backgroundColor: '#FFFBEB', borderColor: '#FDCB02' },
  quoteAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#18181B',
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 24,
    overflow: 'hidden',
  },
  quotePrice: { fontSize: 11.5, fontWeight: '800', color: '#18181B' },

  section: { marginTop: 34 },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginBottom: 16 },

  visualCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  artBox: {
    width: '100%',
    aspectRatio: 16 / 10,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  cardBody: { padding: 18, gap: 4 },
  stepNum: { fontSize: 12, fontWeight: '900', color: '#CA8A04' },
  cardTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  cardSub: { fontSize: 13.5, lineHeight: 19 },

  formMiniCard: {
    width: '100%',
    maxWidth: 210,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  miniBarDark: { width: '78%', height: 10, borderRadius: 5, backgroundColor: '#18181B' },
  miniBarLight: { width: '52%', height: 8, borderRadius: 4, backgroundColor: '#E4E4E7' },
  miniChipRow: { flexDirection: 'row', gap: 5, marginTop: 4 },
  chipYellow: { backgroundColor: '#FDCB02', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  chipYellowTxt: { fontSize: 9.5, fontWeight: '800', color: '#18181B' },
  chipGray: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  chipGrayTxt: { fontSize: 9.5, fontWeight: '800', color: '#475569' },

  inviteMiniStack: { width: '100%', maxWidth: 225, gap: 8 },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  inviteTxt: { fontSize: 11.5, fontWeight: '700', color: '#18181B' },
  inviteBtn: { backgroundColor: '#FDCB02', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  inviteBtnTxt: { fontSize: 10, fontWeight: '900', color: '#18181B' },
  invitedBtn: { backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  invitedBtnTxt: { fontSize: 10, fontWeight: '800', color: '#15803D' },

  chatMiniStack: { width: '100%', maxWidth: 225, gap: 8 },
  chatBubbleLeft: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E4E4E7',
  },
  chatBubbleRight: {
    alignSelf: 'flex-end',
    backgroundColor: '#25D366',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chatTxt: { fontSize: 11, fontWeight: '600', color: '#18181B' },
  chatTxtRight: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },

  catTile: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
    alignItems: 'flex-start',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  catIcon: { fontSize: 22 },
  catName: { fontSize: 13, fontWeight: '700', lineHeight: 17 },

  badgeCompareCard: { borderRadius: 18, borderWidth: 1, padding: 20, gap: 14 },
  proBadge: { backgroundColor: '#18181B', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  proBadgeTxt: { fontSize: 10, fontWeight: '900', color: '#FDCB02' },
  pillGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  featurePill: { borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999 },
  featurePillTxt: { fontSize: 12, fontWeight: '600' },

  bottomCta: {
    marginTop: 34,
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 26,
    gap: 16,
  },
  bottomCtaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 32 },
  bottomCtaTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  bottomCtaSub: { fontSize: 13.5, color: '#A1A1AA', marginTop: 2 },
});