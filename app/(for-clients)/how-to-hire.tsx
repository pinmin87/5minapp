// app/(for-clients)/how-to-hire.tsx (Standalone Page: How to hire — Short Copy & Visual-First Layout)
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

export default function HowToHireScreen() {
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
      {/* Top Bar (No tab switcher — standalone page) */}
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
                'radial-gradient(circle at 82% 24%, rgba(253,203,2,0.22), transparent 48%), linear-gradient(130deg, #0F0F12 0%, #18181B 58%, #211D12 100%)'
              ),
            ]}
          >
            <View pointerEvents="none" style={styles.heroGlow} />
            <View style={[styles.heroSplit, isDesktop && styles.heroSplitDesktop]}>
              <View style={styles.heroLeft}>
                <View style={styles.eyebrow}>
                  <View style={styles.eyebrowDot} />
                  <Text style={styles.eyebrowTxt}>HOW TO HIRE</Text>
                </View>
                <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
                  Hire local pros,{' '}
                  <Text style={[styles.heroAccent, serifAccent]}>the easy way.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  Post a job or pick a package. Free for all buyers.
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
                    <Text style={styles.btnGhostLightTxt}>Browse pros</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Hero Visual Mockup */}
              <View style={styles.heroVisualStage}>
                <View style={styles.heroBackPlate} />
                <View style={styles.heroMockCard}>
                  <View style={styles.mockRowBetween}>
                    <View style={styles.greenPill}>
                      <Text style={styles.greenPillTxt}>● 3 QUOTES READY</Text>
                    </View>
                    <Text style={styles.mockMuted}>2m ago</Text>
                  </View>
                  <Text style={styles.mockCardTitle}>Aircond Chemical Wash</Text>
                  <Text style={styles.mockCardMeta}>📍 Johor Bahru · 3 Units</Text>
                  <View style={styles.mockDivider} />
                  <View style={styles.mockRowBetween}>
                    <View style={styles.mockProMini}>
                      <View style={styles.avatarGold}>
                        <Text style={styles.avatarGoldTxt}>MC</Text>
                      </View>
                      <View>
                        <Text style={styles.mockProName}>Master Cool</Text>
                        <Text style={styles.mockProRating}>★ 4.9 · ✓ Verified</Text>
                      </View>
                    </View>
                    <View style={styles.waPill}>
                      <Text style={styles.waPillTxt}>WhatsApp</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.floatBadge}>
                  <Text style={styles.floatBadgeTxt}>🛡️ 7-day payment hold</Text>
                </View>
              </View>
            </View>
          </View>

          {/* 3 Visual Steps */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryText }]}>3 simple steps</Text>
            {renderGrid(
              [
                // Step 1
                <View
                  key="s1"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#FEF08A' },
                      webBg(
                        'radial-gradient(circle at 24% 28%, #FDE047, transparent 58%), linear-gradient(135deg, #FEF08A 0%, #FFFBEB 100%)'
                      ),
                    ]}
                  >
                    <View style={styles.artSearchBar}>
                      <Text style={styles.artSearchIcon}>🔍</Text>
                      <Text style={styles.artSearchTxt}>Aircond, plumber...</Text>
                      <View style={styles.artSearchDot}>
                        <Text style={styles.artSearchDotTxt}>→</Text>
                      </View>
                    </View>
                    <View style={styles.artMiniChips}>
                      <View style={styles.artChipWhite}>
                        <Text style={styles.artChipTxt}>RM 0 · Free</Text>
                      </View>
                      <View style={styles.artChipWhite}>
                        <Text style={styles.artChipTxt}>15 categories</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.visualCardBody}>
                    <Text style={styles.stepNum}>01</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Post or search</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Share your job for free or browse nearby pros.
                    </Text>
                  </View>
                </View>,

                // Step 2
                <View
                  key="s2"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#18181B' },
                      webBg(
                        'radial-gradient(circle at 80% 20%, rgba(253,203,2,0.22), transparent 52%), linear-gradient(135deg, #141417 0%, #1F1F26 100%)'
                      ),
                    ]}
                  >
                    <View style={styles.artCompareStack}>
                      <View style={styles.artCompareRow}>
                        <View style={styles.avatarGoldSm}>
                          <Text style={styles.avatarGoldTxtSm}>MC</Text>
                        </View>
                        <Text style={styles.artCompareName}>★ 4.9 · ✓ Pro</Text>
                        <Text style={styles.artComparePrice}>RM 120</Text>
                      </View>
                      <View style={[styles.artCompareRow, { opacity: 0.85, transform: [{ translateX: 8 }] }]}>
                        <View style={styles.avatarDarkSm}>
                          <Text style={styles.avatarDarkTxtSm}>KP</Text>
                        </View>
                        <Text style={styles.artCompareName}>★ 4.8 · Verified</Text>
                        <Text style={styles.artComparePrice}>RM 110</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.visualCardBody}>
                    <Text style={styles.stepNum}>02</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Compare & pick</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Check ratings, photos, and verified badges.
                    </Text>
                  </View>
                </View>,

                // Step 3
                <View
                  key="s3"
                  style={[styles.visualCard, { backgroundColor: surfaceBg, borderColor: hairline }]}
                >
                  <View
                    style={[
                      styles.artBox,
                      { backgroundColor: '#ECFDF5' },
                      webBg(
                        'radial-gradient(circle at 20% 80%, rgba(34,197,94,0.20), transparent 55%), linear-gradient(135deg, #F0FDF4 0%, #FEFCE8 100%)'
                      ),
                    ]}
                  >
                    <View style={styles.artDoneCard}>
                      <View style={styles.doneCircle}>
                        <Text style={styles.doneCheck}>✓</Text>
                      </View>
                      <Text style={styles.doneTitle}>Booked!</Text>
                      <View style={styles.waPill}>
                        <Text style={styles.waPillTxt}>Chat on WhatsApp</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.visualCardBody}>
                    <Text style={styles.stepNum}>03</Text>
                    <Text style={[styles.cardTitle, { color: primaryText }]}>Chat & get it done</Text>
                    <Text style={[styles.cardSub, { color: secondaryText }]}>
                      Message in-app or WhatsApp directly.
                    </Text>
                  </View>
                </View>,
              ],
              isTablet ? 3 : 1,
              18
            )}
          </View>

          {/* 3 Visual Trust Highlights */}
          <View style={styles.section}>
            {renderGrid(
              [
                { big: 'RM 0', title: 'Free for buyers', sub: 'No fee to post or browse.' },
                { big: '✓ PRO', title: 'Checked pros', sub: 'SSM, ACRA & CIDB reviewed.' },
                { big: '7 Days', title: 'Safe payment hold', sub: 'Protected on fixed packages.' },
              ].map((t) => (
                <View
                  key={t.title}
                  style={[styles.trustTile, { backgroundColor: subtleBg, borderColor: hairline }]}
                >
                  <Text style={styles.trustBig}>{t.big}</Text>
                  <Text style={[styles.cardTitle, { color: primaryText }]}>{t.title}</Text>
                  <Text style={[styles.cardSub, { color: secondaryText }]}>{t.sub}</Text>
                </View>
              )),
              isTablet ? 3 : 1,
              16
            )}
          </View>

          {/* Compact Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Ready to hire?</Text>
              <Text style={styles.bottomCtaSub}>Start in less than 2 minutes.</Text>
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
                onPress={() => router.push('/service-list')}
              >
                <Text style={styles.btnGhostLightTxt}>See packages</Text>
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
    backgroundColor: '#141416',
    borderRadius: 22,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  heroCardDesktop: { paddingHorizontal: 44, paddingVertical: 40, borderRadius: 24 },
  heroGlow: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(253,203,2,0.14)',
  },
  heroSplit: { gap: 28, zIndex: 2 },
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

  heroVisualStage: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
    position: 'relative',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  heroBackPlate: {
    position: 'absolute',
    top: 22,
    left: 16,
    right: 4,
    bottom: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(253,203,2,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253,203,2,0.35)',
    transform: [{ rotate: '3deg' }],
  },
  heroMockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 6,
  },
  mockRowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  greenPill: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  greenPillTxt: { fontSize: 9.5, fontWeight: '900', color: '#15803D', letterSpacing: 0.3 },
  mockMuted: { fontSize: 11, color: '#71717A', fontWeight: '600' },
  mockCardTitle: { fontSize: 16, fontWeight: '800', color: '#18181B', marginTop: 10 },
  mockCardMeta: { fontSize: 12, color: '#52525B', marginTop: 2 },
  mockDivider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 12 },
  mockProMini: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatarGold: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarGoldTxt: { fontSize: 12, fontWeight: '900', color: '#18181B' },
  mockProName: { fontSize: 13, fontWeight: '800', color: '#18181B' },
  mockProRating: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  waPill: { backgroundColor: '#25D366', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  waPillTxt: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  floatBadge: {
    position: 'absolute',
    top: 2,
    right: 0,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#FDCB02',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  floatBadgeTxt: { fontSize: 10.5, fontWeight: '800', color: '#FDCB02' },

  section: { marginTop: 34 },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginBottom: 16 },

  visualCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  artBox: {
    width: '100%',
    aspectRatio: 16 / 10,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    gap: 10,
  },
  visualCardBody: { padding: 18, gap: 4 },
  stepNum: { fontSize: 12, fontWeight: '900', color: '#CA8A04', letterSpacing: 0.4 },
  cardTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  cardSub: { fontSize: 13.5, lineHeight: 19 },

  artSearchBar: {
    width: '100%',
    maxWidth: 230,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  artSearchIcon: { fontSize: 13 },
  artSearchTxt: { flex: 1, fontSize: 12, color: '#71717A', fontWeight: '600' },
  artSearchDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#18181B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  artSearchDotTxt: { color: '#FDCB02', fontSize: 12, fontWeight: '900' },
  artMiniChips: { flexDirection: 'row', gap: 6 },
  artChipWhite: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  artChipTxt: { fontSize: 10.5, fontWeight: '700', color: '#18181B' },

  artCompareStack: { width: '100%', maxWidth: 230, gap: 8 },
  artCompareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },
  avatarGoldSm: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarGoldTxtSm: { fontSize: 10, fontWeight: '900', color: '#18181B' },
  avatarDarkSm: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#18181B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarDarkTxtSm: { fontSize: 10, fontWeight: '900', color: '#FDCB02' },
  artCompareName: { flex: 1, fontSize: 11.5, fontWeight: '700', color: '#18181B' },
  artComparePrice: { fontSize: 11.5, fontWeight: '900', color: '#15803D' },

  artDoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  doneCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneCheck: { fontSize: 18, fontWeight: '900', color: '#15803D' },
  doneTitle: { fontSize: 14, fontWeight: '800', color: '#18181B' },

  trustTile: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 4 },
  trustBig: { fontSize: 26, fontWeight: '900', color: '#FDCB02', letterSpacing: -0.6, marginBottom: 4 },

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