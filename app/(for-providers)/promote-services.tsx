// app/(for-providers)/promote-services.tsx (Upwork Desktop UI/UX — Interactive 5-Slot Banner Preview, 4 Ad Placements, Thin-Line SVG Icons, Standalone Page)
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

type AdIconKey = 'monitor' | 'star' | 'zap' | 'grid';

function ThinIcon({ name, color, size = 22 }: { name: AdIconKey; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 4 }}>•</Text>;
  }
  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const map: Record<AdIconKey, any[]> = {
    monitor: [rect(2, 4, 20, 12, 2, '1'), p('M8 20h8', '2'), p('M12 16v4', '3')],
    star: [p('M12 3l2.7 5.5 6 .9-4.3 4.2 1 6L12 16.8 6.6 19.6l1-6-4.3-4.2 6-.9L12 3z', '1')],
    zap: [p('M13 2L3 14h7l-1 8 10-12h-7l1-8z', '1')],
    grid: [
      rect(3, 3, 7, 7, 1.5, '1'),
      rect(14, 3, 7, 7, 1.5, '2'),
      rect(3, 14, 7, 7, 1.5, '3'),
      rect(14, 14, 7, 7, 1.5, '4'),
    ],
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

const AD_SLOTS: {
  key: string;
  title: string;
  tag: string;
  desc: string;
  icon: AdIconKey;
}[] = [
  {
    key: 'hero_banner',
    title: 'Top Banner',
    tag: 'HOME TOP · 5 SLOTS',
    desc: 'Prime 1440 × 540 rotating banner right at the top of the Home screen.',
    icon: 'monitor',
  },
  {
    key: 'featured_strip',
    title: 'Featured',
    tag: 'HOME ROW',
    desc: 'Spotlight card inside the Featured Local Providers strip below the banner.',
    icon: 'star',
  },
  {
    key: 'urgent_lead',
    title: 'Urgent',
    tag: 'JOB BOARD',
    desc: 'Priority strip placed above incoming jobs for fast turnaround.',
    icon: 'zap',
  },
  {
    key: 'category_top',
    title: 'Category',
    tag: 'TARGETED AREA',
    desc: 'Sponsored placement inside your selected service category and state.',
    icon: 'grid',
  },
];

export default function PromoteServicesScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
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
                onPress={() => router.push('/upgrade-pro')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>Pro Plan</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/my-ads')}
            >
              <Text style={styles.pillPrimarySmTxt}>Open Ads Manager</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Hero — Soft neutral rounded canvas */}
          <View
            style={[
              styles.heroSurface,
              isDesktop && styles.heroSurfaceDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.heroLeft}>
              <Text style={[styles.heroLabel, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                Promote your services
              </Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                Get seen first by local buyers
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>
                Book limited Home screen and category ad spots directly in My Ads Manager.
              </Text>
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/my-ads')}
                >
                  <Text style={styles.pillPrimaryTxt}>Open Ads Manager</Text>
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
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>See Pro Plan</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual: Interactive 5-Slot Top Banner Preview */}
            <View style={styles.heroRight}>
              <View
                style={[
                  styles.previewShell,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.metaMuted, { color: secondaryText }]}>
                    HOME TOP BANNER · 8:3
                  </Text>
                  <Text style={[styles.metaMuted, { color: primaryText, fontWeight: '600' }]}>
                    Slot {activeSlotIdx + 1} of 5
                  </Text>
                </View>

                <View
                  style={[
                    styles.bannerMock,
                    webStyle({
                      backgroundImage:
                        'radial-gradient(circle at 80% 25%, rgba(253,203,2,0.28), transparent 55%), linear-gradient(135deg, #18181B 0%, #27272A 100%)',
                    }),
                  ]}
                >
                  <View style={styles.sponsoredTag}>
                    <Text style={styles.sponsoredTagTxt}>FEATURED AD</Text>
                  </View>
                  <Text style={styles.bannerMockTitle}>
                    {activeSlotIdx === 0 ? 'Your Banner Here' : `Partner Slot #${activeSlotIdx + 1}`}
                  </Text>
                  <Text style={styles.bannerMockSub}>1440 × 540 px · Custom artwork</Text>
                </View>

                {/* 5 interactive slot selector bars */}
                <View style={styles.slotBarsRow}>
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.8}
                      onPress={() => setActiveSlotIdx(idx)}
                      style={[
                        styles.slotBarTouch,
                        webStyle({ cursor: 'pointer' }),
                      ]}
                      accessibilityLabel={`Preview banner slot ${idx + 1}`}
                    >
                      <View
                        style={[
                          styles.slotBar,
                          {
                            backgroundColor:
                              idx === activeSlotIdx
                                ? '#FDCB02'
                                : isDark
                                ? '#3F3F46'
                                : '#E5E7EB',
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* 2. Stat Strip */}
          <View
            style={[
              styles.statsStrip,
              isTablet && styles.statsStripRow,
              { borderBottomColor: hairline },
            ]}
          >
            {[
              { num: '5 slots', label: 'Capped Top Banner spots' },
              { num: '4 types', label: 'Home, job board & category ads' },
              { num: 'Reviewed', label: 'Every image checked before live' },
            ].map((s) => (
              <View key={s.num} style={styles.statItem}>
                <Text style={[styles.statNum, { color: primaryText }]}>{s.num}</Text>
                <Text style={[styles.statLabel, { color: secondaryText }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* 3. 4 Ad Placements Grid (2x2 on desktop) */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText, marginBottom: 0 }]}>
                Four ad placements
              </Text>
              <Text style={[styles.metaMuted, { color: secondaryText }]}>
                Check live rates in My Ads Manager
              </Text>
            </View>

            <View style={{ marginTop: 28 }}>
              {renderGrid(
                AD_SLOTS.map((slot) => {
                  const isHovered = Platform.OS === 'web' && hoveredCard === slot.key;
                  return (
                    <TouchableOpacity
                      key={slot.key}
                      activeOpacity={0.85}
                      onPress={() => router.push('/my-ads')}
                      style={[
                        styles.slotCard,
                        {
                          backgroundColor: surfaceBg,
                          borderColor: isHovered ? '#FDCB02' : hairline,
                        },
                        !isDark && styles.cardShadow,
                        webStyle({
                          cursor: 'pointer',
                          transition: 'transform 160ms ease, border-color 160ms ease',
                          transform: isHovered ? [{ translateY: -2 }] : [{ translateY: 0 }],
                        }),
                      ]}
                      {...webStyle({
                        onMouseEnter: () => setHoveredCard(slot.key),
                        onMouseLeave: () =>
                          setHoveredCard((prev) => (prev === slot.key ? null : prev)),
                      })}
                    >
                      <View style={styles.rowBetween}>
                        <View style={[styles.iconBox, { backgroundColor: softBg, borderColor: hairline }]}>
                          <ThinIcon name={slot.icon} color={accentText} size={22} />
                        </View>
                        <Text style={[styles.slotTag, { color: secondaryText }]}>{slot.tag}</Text>
                      </View>
                      <Text style={[styles.h3, { color: primaryText, marginTop: 18 }]}>
                        {slot.title}
                      </Text>
                      <Text style={[styles.bodyMuted, { color: secondaryText }]}>{slot.desc}</Text>
                    </TouchableOpacity>
                  );
                }),
                isTablet ? 2 : 1,
                20
              )}
            </View>
          </View>

          {/* 4. 3 Simple Steps */}
          <View
            style={[
              styles.howStrip,
              isDesktop && styles.sectionDesktop,
              { borderTopColor: hairline },
            ]}
          >
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              How it works
            </Text>
            {renderGrid(
              [
                { num: '01', title: 'Pick a placement', desc: 'Choose where you want buyers to see you.' },
                { num: '02', title: 'Upload your banner', desc: 'Our team reviews your image and headline.' },
                { num: '03', title: 'Go live', desc: 'Track remaining days anytime in My Ads Manager.' },
              ].map((s) => (
                <View key={s.num} style={styles.howItem}>
                  <Text style={[styles.howNum, { color: accentText }]}>{s.num}</Text>
                  <Text style={[styles.h3, { color: primaryText }]}>{s.title}</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{s.desc}</Text>
                </View>
              )),
              isTablet ? 3 : 1,
              24
            )}
          </View>

          {/* 5. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>Ready to stand out?</Text>
              <Text style={styles.bottomCtaSub}>View current ad prices and open slots.</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/my-ads')}
            >
              <Text style={styles.pillPrimaryTxt}>Open Ads Manager</Text>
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

  scrollBody: { paddingTop: 28, paddingBottom: 96 },

  heroSurface: { borderRadius: 20, borderWidth: 1, padding: 28, gap: 32 },
  heroSurfaceDesktop: { flexDirection: 'row', alignItems: 'center', padding: 52, gap: 52 },
  heroLeft: { flex: 1, minWidth: 0 },
  heroRight: { flex: 1, minWidth: 0 },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 14 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 38,
    fontWeight: '500',
    lineHeight: 42,
    letterSpacing: -1.2,
    marginBottom: 18,
  },
  heroH1Desktop: { fontSize: 54, lineHeight: 58, letterSpacing: -1.9, marginBottom: 20 },
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 460, marginBottom: 28 },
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

  previewShell: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 12 },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: '500', letterSpacing: 0.2 },
  bannerMock: {
    width: '100%',
    aspectRatio: 8 / 3,
    borderRadius: 12,
    backgroundColor: '#18181B',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 6,
  },
  sponsoredTag: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    marginBottom: 2,
  },
  sponsoredTagTxt: { fontFamily: FONT_SANS, fontSize: 9, fontWeight: '800', color: '#18181B', letterSpacing: 0.5 },
  bannerMockTitle: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '600', color: '#FFFFFF', letterSpacing: -0.4 },
  bannerMockSub: { fontFamily: FONT_SANS, fontSize: 12.5, color: '#D4D4D8' },
  slotBarsRow: { flexDirection: 'row', gap: 6 },
  slotBarTouch: { flex: 1, paddingVertical: 4 },
  slotBar: { height: 5, borderRadius: 3 },

  statsStrip: { paddingVertical: 32, borderBottomWidth: 1, gap: 20 },
  statsStripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statItem: { flex: 1 },
  statNum: { fontFamily: FONT_SANS, fontSize: 34, fontWeight: '500', letterSpacing: -1 },
  statLabel: { fontFamily: FONT_SANS, fontSize: 14.5, marginTop: 4 },

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 80 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 30 },
  h3: { fontFamily: FONT_SANS, fontSize: 20, fontWeight: '500', letterSpacing: -0.3 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 6 },

  slotCard: { borderRadius: 16, borderWidth: 1, padding: 26 },
  cardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotTag: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.4 },

  howStrip: { marginTop: 56, paddingTop: 44, borderTopWidth: 1 },
  howItem: { gap: 4 },
  howNum: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', marginBottom: 4 },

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