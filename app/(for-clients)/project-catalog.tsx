// app/(for-clients)/project-catalog.tsx (Standalone Page: Project Catalog — Short Copy & Visual-First Layout)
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

const POPULAR_PACKAGES = [
  { name: 'Air Conditioning', icon: '❄️', tag: 'Wash & repair', bg: '#E0F2FE', darkBg: '#172333' },
  { name: 'House Cleaning', icon: '🧹', tag: 'Home & move-in', bg: '#FEF9C3', darkBg: '#272318' },
  { name: 'Plumbing', icon: '🔧', tag: 'Leaks & pipes', bg: '#DCFCE7', darkBg: '#15291E' },
  { name: 'House Moving', icon: '🚚', tag: 'Lorry & packing', bg: '#EDE9FE', darkBg: '#221C33' },
  { name: 'House Renovation', icon: '🛠️', tag: 'Paint & tiling', bg: '#FFEDD5', darkBg: '#2B1D14' },
  { name: 'Logo Design', icon: '🎨', tag: 'Brand & flyers', bg: '#CCFBF1', darkBg: '#142927' },
];

export default function ProjectCatalogScreen() {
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
            onPress={() => router.push('/service-list')}
          >
            <Text style={styles.topCtaTxt}>Browse all</Text>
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
                'radial-gradient(circle at 82% 24%, rgba(16,185,129,0.18), transparent 46%), radial-gradient(circle at 16% 88%, rgba(253,203,2,0.16), transparent 46%), linear-gradient(130deg, #101214 0%, #171A1D 58%, #1E1C14 100%)'
              ),
            ]}
          >
            <View style={[styles.heroSplit, isDesktop && styles.heroSplitDesktop]}>
              <View style={styles.heroLeft}>
                <View style={styles.eyebrow}>
                  <View style={styles.eyebrowDot} />
                  <Text style={styles.eyebrowTxt}>PROJECT CATALOG</Text>
                </View>
                <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
                  Fixed prices.{' '}
                  <Text style={[styles.heroAccent, serifAccent]}>Ready to book.</Text>
                </Text>
                <Text style={styles.heroSub}>
                  Clear MYR packages. No waiting for quotes.
                </Text>
                <View style={styles.btnRow}>
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.btnGold}
                    onPress={() => router.push('/service-list')}
                  >
                    <Text style={styles.btnGoldTxt}>Browse packages</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    style={styles.btnGhostLight}
                    onPress={() => router.push('/saved')}
                  >
                    <Text style={styles.btnGhostLightTxt}>Saved</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Hero Visual: Package Card Mockup */}
              <View style={styles.heroVisualStage}>
                <View style={styles.pkgMockCard}>
                  <View
                    style={[
                      styles.pkgMockThumb,
                      webBg('linear-gradient(135deg, #BAE6FD 0%, #FEF9C3 100%)'),
                    ]}
                  >
                    <View style={styles.pkgProTag}>
                      <Text style={styles.pkgProTagTxt}>PRO</Text>
                    </View>
                    <View style={styles.pkgHeart}>
                      <Text style={styles.pkgHeartTxt}>♥</Text>
                    </View>
                    <Text style={styles.pkgThumbEmoji}>❄️</Text>
                  </View>
                  <View style={styles.pkgMockBody}>
                    <Text style={styles.pkgMockSeller}>Master Cool · ✓ Verified</Text>
                    <Text style={styles.pkgMockTitle}>Aircond Chemical Cleaning</Text>
                    <View style={styles.rowBetween}>
                      <Text style={styles.pkgMockRating}>★ 4.9</Text>
                      <Text style={styles.pkgMockPrice}>From MYR 120</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Popular Visual Package Cards */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
                Popular packages
              </Text>
              <TouchableOpacity onPress={() => router.push('/service-list')}>
                <Text style={[styles.seeAllLink, { color: primaryText }]}>See all →</Text>
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 16 }}>
              {renderGrid(
                POPULAR_PACKAGES.map((item) => (
                  <TouchableOpacity
                    key={item.name}
                    activeOpacity={0.86}
                    style={[
                      styles.pkgCatCard,
                      Platform.OS !== 'web' && { width: isTablet ? '31.5%' : '47.5%' },
                      { backgroundColor: surfaceBg, borderColor: hairline },
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: '/service-list',
                        params: { categoryName: encodeURIComponent(item.name) },
                      })
                    }
                  >
                    <View
                      style={[
                        styles.pkgCatArt,
                        { backgroundColor: isDark ? item.darkBg : item.bg },
                      ]}
                    >
                      <Text style={styles.pkgCatEmoji}>{item.icon}</Text>
                    </View>
                    <View style={styles.pkgCatInfo}>
                      <Text style={[styles.pkgCatName, { color: primaryText }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.pkgCatTag, { color: secondaryText }]}>{item.tag}</Text>
                        <Text style={[styles.pkgCatArrow, { color: primaryText }]}>→</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )),
                isDesktop ? 3 : 2,
                16
              )}
            </View>
          </View>

          {/* 4 Compact Visual Perks */}
          <View style={styles.section}>
            {renderGrid(
              [
                { badge: 'MYR', title: 'Clear price', sub: 'See cost upfront.' },
                { badge: '✓', title: 'Fixed scope', sub: 'No surprises.' },
                { badge: '7d', title: 'Payment hold', sub: 'Held until done.' },
                { badge: '♥', title: 'Save list', sub: 'Compare anytime.' },
              ].map((p) => (
                <View
                  key={p.title}
                  style={[
                    styles.perkTile,
                    Platform.OS !== 'web' && { width: isDesktop ? '23.5%' : '47.5%' },
                    { backgroundColor: subtleBg, borderColor: hairline },
                  ]}
                >
                  <View style={styles.perkBadge}>
                    <Text style={styles.perkBadgeTxt}>{p.badge}</Text>
                  </View>
                  <Text style={[styles.perkTitle, { color: primaryText }]}>{p.title}</Text>
                  <Text style={[styles.perkSub, { color: secondaryText }]}>{p.sub}</Text>
                </View>
              )),
              isDesktop ? 4 : 2,
              14
            )}
          </View>

          {/* Compact Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Need something custom?</Text>
              <Text style={styles.bottomCtaSub}>Post a job for free instead.</Text>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={styles.btnGold}
                onPress={() => router.push('/service-list')}
              >
                <Text style={styles.btnGoldTxt}>See all packages</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={styles.btnGhostLight}
                onPress={() => router.push('/post-brief')}
              >
                <Text style={styles.btnGhostLightTxt}>Post a job</Text>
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
    backgroundColor: '#121518',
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

  heroVisualStage: { width: '100%', maxWidth: 300, alignSelf: 'center' },
  pkgMockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 22,
    elevation: 6,
  },
  pkgMockThumb: {
    height: 136,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  pkgProTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#FDCB02',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  pkgProTagTxt: { fontSize: 9, fontWeight: '900', color: '#FDCB02' },
  pkgHeart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pkgHeartTxt: { fontSize: 14, color: '#EF4444' },
  pkgThumbEmoji: { fontSize: 48 },
  pkgMockBody: { padding: 14, gap: 4 },
  pkgMockSeller: { fontSize: 11.5, fontWeight: '700', color: '#15803D' },
  pkgMockTitle: { fontSize: 15, fontWeight: '800', color: '#18181B' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  pkgMockRating: { fontSize: 12, fontWeight: '800', color: '#18181B' },
  pkgMockPrice: { fontSize: 14, fontWeight: '900', color: '#18181B' },

  section: { marginTop: 34 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginBottom: 16 },
  seeAllLink: {
    fontSize: 13.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },

  pkgCatCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  pkgCatArt: {
    width: '100%',
    aspectRatio: 16 / 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pkgCatEmoji: { fontSize: 44 },
  pkgCatInfo: { padding: 15, gap: 2 },
  pkgCatName: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  pkgCatTag: { fontSize: 12.5 },
  pkgCatArrow: { fontSize: 15, fontWeight: '800' },

  perkTile: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 6 },
  perkBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FDCB02',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },
  perkBadgeTxt: { fontSize: 11, fontWeight: '900', color: '#18181B' },
  perkTitle: { fontSize: 15.5, fontWeight: '700' },
  perkSub: { fontSize: 12.5 },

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