// app/(for-clients)/project-catalog.tsx (Upwork Desktop UI/UX — EN/BM Support, Bilingual Search Filter, Standalone Page)
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppLanguage, useAppLanguage } from '../../lib/i18n';
import { useTheme } from '../../theme';

const FONT_SANS = Platform.select({
  web: '"Neue Montreal", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

type PkgIconKey = 'wind' | 'sparkles' | 'wrench' | 'truck' | 'hammer' | 'palette' | 'search' | 'heart' | 'shield' | 'check' | 'tag';

function ThinIcon({ name, color, size = 24 }: { name: PkgIconKey; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 4 }}>•</Text>;
  }
  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });

  const map: Record<PkgIconKey, any[]> = {
    wind: [
      p('M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2', '1'),
      p('M9.6 4.6A2 2 0 1 1 11 8H2', '2'),
      p('M12.6 19.4A2 2 0 1 0 14 16H2', '3'),
    ],
    sparkles: [
      p('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', '1'),
      p('M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z', '2'),
    ],
    wrench: [
      p('M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.6 6.6a2 2 0 1 1-2.8-2.8l6.6-6.6a5.5 5.5 0 0 1 7.4-7.4l-3.3 2.9z', '1'),
    ],
    truck: [p('M1 5h14v11H1z', '1'), p('M15 9h4l4 4v3h-8V9z', '2'), c(5.5, 18.5, 2, '3'), c(18.5, 18.5, 2, '4')],
    hammer: [p('M15 12l-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9', '1'), p('M17.6 15L22 10.6l-4.6-4.6-1.4 1.4-2.5-2.5-3 3 2.5 2.5L15 12.4l2.6 2.6z', '2')],
    palette: [
      p('M12 22C6.5 22 2 17.5 2 12S6.5 2 12 2s10 4 10 9c0 2.2-1.8 4-4 4h-1.8c-.9 0-1.6.7-1.6 1.6 0 .4.2.8.4 1.1.3.3.5.7.5 1.2 0 .6-.5 1.1-1.1 1.1H12z', '1'),
      c(8.5, 10.5, 0.8, '2'),
      c(12, 7.5, 0.8, '3'),
      c(15.5, 9.5, 0.8, '4'),
    ],
    search: [c(11, 11, 7, '1'), p('M20 20l-3.5-3.5', '2')],
    heart: [p('M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z', '1')],
    shield: [p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'), p('M9.5 12.2l1.7 1.7 3.4-3.6', '2')],
    check: [p('M20 6L9 17l-5-5', '1')],
    tag: [p('M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z', '1'), c(7, 7, 1.2, '2')],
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

// Keep `name` in English so `/service-list?categoryName=...` stays exact
const POPULAR_PACKAGES: {
  name: string;
  labelMs: string;
  tagEn: string;
  tagMs: string;
  icon: PkgIconKey;
  tintLight: string;
  tintDark: string;
}[] = [
  {
    name: 'Air Conditioning',
    labelMs: 'Servis Aircond',
    tagEn: 'Wash & chemical clean',
    tagMs: 'Cuci biasa & cuci kimia',
    icon: 'wind',
    tintLight: '#F3F7FB',
    tintDark: '#171E26',
  },
  {
    name: 'House Cleaning',
    labelMs: 'Cuci Rumah',
    tagEn: 'Routine & move-in',
    tagMs: 'Rutin & masuk rumah',
    icon: 'sparkles',
    tintLight: '#FFFDF0',
    tintDark: '#221F14',
  },
  {
    name: 'Plumbing',
    labelMs: 'Kerja Paip',
    tagEn: 'Leaks & pipe repair',
    tagMs: 'Bocor & baiki paip',
    icon: 'wrench',
    tintLight: '#F4F8F5',
    tintDark: '#16211A',
  },
  {
    name: 'House Moving',
    labelMs: 'Pindah Rumah',
    tagEn: 'Lorry & packing',
    tagMs: 'Lori & bungkus barang',
    icon: 'truck',
    tintLight: '#F6F5FA',
    tintDark: '#1D1B26',
  },
  {
    name: 'House Renovation',
    labelMs: 'Ubah Suai Rumah',
    tagEn: 'Painting & tiling',
    tagMs: 'Cat & pasang jubin',
    icon: 'hammer',
    tintLight: '#FAF6F2',
    tintDark: '#231C16',
  },
  {
    name: 'Logo Design',
    labelMs: 'Reka Bentuk Logo',
    tagEn: 'Brand & flyers',
    tagMs: 'Jenama & risalah',
    icon: 'palette',
    tintLight: '#F2F8F8',
    tintDark: '#152121',
  },
];

const QUICK_TAGS = ['Air Conditioning', 'House Cleaning', 'Plumbing', 'Logo Design'];

const COPY: Record<
  AppLanguage,
  {
    back: string;
    saved: string;
    browseAll: string;
    heroLabel: string;
    heroH1: string;
    heroLead: string;
    searchPlaceholder: string;
    clear: string;
    all: string;
    popularLabel: string;
    sampleSeller: string;
    sampleTitle: string;
    samplePrice: string;
    popularHeading: string;
    browseAllArrow: string;
    emptyText: string;
    viewAllPackages: string;
    howHeading: string;
    steps: { num: string; title: string; desc: string }[];
    perks: { icon: PkgIconKey; title: string; sub: string }[];
    ctaTitle: string;
    ctaSub: string;
    postJob: string;
  }
> = {
  en: {
    back: '← Back',
    saved: 'Saved',
    browseAll: 'Browse all',
    heroLabel: 'Project Catalog',
    heroH1: 'Clear scope. Upfront price. Ready to book.',
    heroLead: 'Pick ready-made local packages in MYR with no waiting for quotes.',
    searchPlaceholder: 'Filter packages (e.g. aircond, cleaning...)',
    clear: 'Clear',
    all: 'All',
    popularLabel: 'Popular:',
    sampleSeller: 'Master Cool · Verified',
    sampleTitle: 'Aircond Chemical Cleaning',
    samplePrice: 'From MYR 120',
    popularHeading: 'Popular packages',
    browseAllArrow: 'Browse all →',
    emptyText: 'No matching package category.',
    viewAllPackages: 'View all packages',
    howHeading: 'How it works',
    steps: [
      { num: '1', title: 'Browse', desc: 'Compare fixed-price local packages.' },
      { num: '2', title: 'Book', desc: 'Confirm details with the provider.' },
      { num: '3', title: 'Done', desc: 'Track status until work is complete.' },
    ],
    perks: [
      { icon: 'tag', title: 'Upfront MYR', sub: 'See the price before booking.' },
      { icon: 'check', title: 'Fixed scope', sub: 'Clear deliverables included.' },
      { icon: 'shield', title: '7-day hold', sub: 'Payment held until done.' },
      { icon: 'heart', title: 'Saved list', sub: 'Compare favourites anytime.' },
    ],
    ctaTitle: 'Need something custom?',
    ctaSub: 'Post a job for free instead.',
    postJob: 'Post a job',
  },
  ms: {
    back: '← Kembali',
    saved: 'Disimpan',
    browseAll: 'Lihat semua',
    heroLabel: 'Katalog Pakej',
    heroH1: 'Skop jelas. Harga tetap. Sedia ditempah.',
    heroLead: 'Pilih pakej servis sedia ada dalam MYR tanpa perlu tunggu sebut harga.',
    searchPlaceholder: 'Tapis pakej (cth. aircond, cuci rumah...)',
    clear: 'Padam',
    all: 'Semua',
    popularLabel: 'Popular:',
    sampleSeller: 'Master Cool · Disahkan',
    sampleTitle: 'Servis Cuci Kimia Aircond',
    samplePrice: 'Dari MYR 120',
    popularHeading: 'Pakej popular',
    browseAllArrow: 'Lihat semua →',
    emptyText: 'Tiada kategori pakej yang sepadan.',
    viewAllPackages: 'Lihat semua pakej',
    howHeading: 'Cara guna',
    steps: [
      { num: '1', title: 'Cari', desc: 'Banding pakej servis harga tetap.' },
      { num: '2', title: 'Tempah', desc: 'Sahkan butiran dengan penyedia.' },
      { num: '3', title: 'Siap', desc: 'Pantau status sehingga kerja selesai.' },
    ],
    perks: [
      { icon: 'tag', title: 'Harga MYR jelas', sub: 'Lihat harga sebelum tempah.' },
      { icon: 'check', title: 'Skop tetap', sub: 'Apa yang termasuk dinyatakan jelas.' },
      { icon: 'shield', title: 'Tahanan 7 hari', sub: 'Bayaran dilindungi hingga siap.' },
      { icon: 'heart', title: 'Senarai simpanan', sub: 'Banding pilihan anda bila-bila masa.' },
    ],
    ctaTitle: 'Perlukan kerja khas?',
    ctaSub: 'Hantar permintaan kerja secara percuma.',
    postJob: 'Hantar permintaan',
  },
};

export default function ProjectCatalogScreen() {
  const { colors, isDark } = useTheme();
  const { lang } = useAppLanguage();
  const t = COPY[lang];

  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [query, setQuery] = useState('');
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';

  const cleanQuery = query.trim().toLowerCase();
  const filteredPackages = POPULAR_PACKAGES.filter(
    (item) =>
      !cleanQuery ||
      item.name.toLowerCase().includes(cleanQuery) ||
      item.labelMs.toLowerCase().includes(cleanQuery) ||
      item.tagEn.toLowerCase().includes(cleanQuery) ||
      item.tagMs.toLowerCase().includes(cleanQuery)
  );

  const getTagDisplay = (enName: string) => {
    const found = POPULAR_PACKAGES.find((p) => p.name === enName);
    if (!found) return enName;
    return lang === 'ms' ? found.labelMs : found.name;
  };

  const openCategory = (name: string) => {
    router.push({
      pathname: '/service-list',
      params: { categoryName: encodeURIComponent(name) },
    });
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
              <Text style={[styles.backLink, { color: secondaryText }]}>{t.back}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topRightGroup}>
            {isTablet && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/saved')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>{t.saved}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/service-list')}
            >
              <Text style={styles.pillPrimarySmTxt}>{t.browseAll}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Hero with inline search */}
          <View style={[styles.heroWrap, isDesktop && styles.heroWrapDesktop]}>
            <View style={styles.heroLeft}>
              <Text style={[styles.heroLabel, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                {t.heroLabel}
              </Text>
              <Text
                style={[
                  styles.heroH1,
                  isDesktop && styles.heroH1Desktop,
                  { color: primaryText },
                ]}
              >
                {t.heroH1}
              </Text>
              <Text style={[styles.heroLead, { color: secondaryText }]}>{t.heroLead}</Text>

              {/* Inline live filter search bar */}
              <View
                style={[
                  styles.searchBar,
                  { backgroundColor: surfaceBg, borderColor: isDark ? '#3F3F46' : '#CBD5E1' },
                ]}
              >
                <ThinIcon name="search" color={secondaryText} size={18} />
                <TextInput
                  style={[styles.searchInput, { color: primaryText }, webStyle({ outlineStyle: 'none' })]}
                  placeholder={t.searchPlaceholder}
                  placeholderTextColor={secondaryText}
                  value={query}
                  onChangeText={setQuery}
                />
                {query ? (
                  <TouchableOpacity onPress={() => setQuery('')} style={webStyle({ cursor: 'pointer' })}>
                    <Text style={[styles.clearTxt, { color: secondaryText }]}>{t.clear}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.searchBtn, webStyle({ cursor: 'pointer' })]}
                    onPress={() => router.push('/service-list')}
                  >
                    <Text style={styles.searchBtnTxt}>{t.all}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.quickTagsRow}>
                <Text style={[styles.quickLabel, { color: secondaryText }]}>{t.popularLabel}</Text>
                {QUICK_TAGS.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    activeOpacity={0.75}
                    style={[
                      styles.quickChip,
                      { backgroundColor: softBg, borderColor: hairline },
                      webStyle({ cursor: 'pointer' }),
                    ]}
                    onPress={() => openCategory(tag)}
                  >
                    <Text style={[styles.quickChipTxt, { color: primaryText }]}>
                      {getTagDisplay(tag)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Right Sample Package Card */}
            <View
              style={[
                styles.heroVisualBox,
                { backgroundColor: softBg, borderColor: hairline },
              ]}
            >
              <View
                style={[
                  styles.sampleCard,
                  { backgroundColor: surfaceBg, borderColor: hairline },
                  !isDark && styles.softShadow,
                ]}
              >
                <View
                  style={[
                    styles.sampleThumb,
                    { backgroundColor: isDark ? '#171E26' : '#F3F7FB' },
                    webStyle({
                      backgroundImage: isDark
                        ? 'linear-gradient(135deg, #171E26 0%, #221F14 100%)'
                        : 'linear-gradient(135deg, #F3F7FB 0%, #FFFDF0 100%)',
                    }),
                  ]}
                >
                  <View style={styles.proCorner}>
                    <Text style={styles.proCornerTxt}>PRO</Text>
                  </View>
                  <View style={[styles.heartCircle, { backgroundColor: surfaceBg, borderColor: hairline }]}>
                    <ThinIcon name="heart" color={primaryText} size={14} />
                  </View>
                  <ThinIcon name="wind" color={accentText} size={46} />
                </View>

                <View style={styles.sampleBody}>
                  <Text style={[styles.metaMuted, { color: secondaryText }]}>{t.sampleSeller}</Text>
                  <Text style={[styles.sampleTitle, { color: primaryText }]}>{t.sampleTitle}</Text>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.metaMuted, { color: primaryText, fontWeight: '600' }]}>
                      ★ 4.9
                    </Text>
                    <Text style={[styles.samplePrice, { color: primaryText }]}>{t.samplePrice}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* 2. Popular Packages Grid */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <View style={styles.sectionHeader}>
              <Text
                style={[
                  styles.h2,
                  isDesktop && styles.h2Desktop,
                  { color: primaryText, marginBottom: 0 },
                ]}
              >
                {t.popularHeading}
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/service-list')}
                style={webStyle({ cursor: 'pointer' })}
              >
                <Text style={[styles.seeAllTxt, { color: primaryText }]}>{t.browseAllArrow}</Text>
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 26 }}>
              {filteredPackages.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: softBg, borderColor: hairline }]}>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{t.emptyText}</Text>
                  <TouchableOpacity
                    style={[styles.pillPrimarySm, { marginTop: 12 }, webStyle({ cursor: 'pointer' })]}
                    onPress={() => router.push('/service-list')}
                  >
                    <Text style={styles.pillPrimarySmTxt}>{t.viewAllPackages}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                renderGrid(
                  filteredPackages.map((item) => {
                    const isHovered = Platform.OS === 'web' && hoveredName === item.name;
                    return (
                      <TouchableOpacity
                        key={item.name}
                        activeOpacity={0.85}
                        onPress={() => openCategory(item.name)}
                        style={[
                          styles.pkgCard,
                          Platform.OS !== 'web' && { width: isDesktop ? '31.5%' : '48%' },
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
                        {...(webStyle({
                          onMouseEnter: () => setHoveredName(item.name),
                          onMouseLeave: () =>
                            setHoveredName((prev) => (prev === item.name ? null : prev)),
                        }) || {})}
                      >
                        <View
                          style={[
                            styles.pkgArt,
                            { backgroundColor: isDark ? item.tintDark : item.tintLight },
                          ]}
                        >
                          <ThinIcon name={item.icon} color={accentText} size={38} />
                        </View>
                        <View style={styles.pkgBody}>
                          <Text style={[styles.h3, { color: primaryText }]} numberOfLines={1}>
                            {lang === 'ms' ? item.labelMs : item.name}
                          </Text>
                          <View style={[styles.rowBetween, { marginTop: 6 }]}>
                            <Text style={[styles.bodyMuted, { color: secondaryText, marginTop: 0 }]}>
                              {lang === 'ms' ? item.tagMs : item.tagEn}
                            </Text>
                            <Text style={[styles.arrowTxt, { color: primaryText }]}>→</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  }),
                  isDesktop ? 3 : isTablet ? 2 : 1,
                  20
                )
              )}
            </View>
          </View>

          {/* 3. How booking works — 3 clean horizontal steps */}
          <View
            style={[
              styles.howStrip,
              isDesktop && styles.sectionDesktop,
              { borderTopColor: hairline },
            ]}
          >
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              {t.howHeading}
            </Text>
            {renderGrid(
              t.steps.map((s) => (
                <View key={s.num} style={styles.howItem}>
                  <Text style={[styles.howNum, { color: accentText }]}>0{s.num}</Text>
                  <Text style={[styles.h3, { color: primaryText }]}>{s.title}</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{s.desc}</Text>
                </View>
              )),
              isTablet ? 3 : 1,
              24
            )}
          </View>

          {/* 4. 4 Compact Perks */}
          <View style={styles.section}>
            {renderGrid(
              t.perks.map((p) => (
                <View
                  key={p.title}
                  style={[
                    styles.perkCard,
                    Platform.OS !== 'web' && { width: isDesktop ? '23.4%' : '48%' },
                    { backgroundColor: softBg, borderColor: hairline },
                  ]}
                >
                  <ThinIcon name={p.icon} color={accentText} size={20} />
                  <Text style={[styles.perkTitle, { color: primaryText }]}>{p.title}</Text>
                  <Text style={[styles.perkSub, { color: secondaryText }]}>{p.sub}</Text>
                </View>
              )),
              isDesktop ? 4 : 2,
              16
            )}
          </View>

          {/* 5. Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>{t.ctaTitle}</Text>
              <Text style={styles.bottomCtaSub}>{t.ctaSub}</Text>
            </View>
            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/service-list')}
              >
                <Text style={styles.pillPrimaryTxt}>{t.browseAll}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.pillOutlineLight, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/post-brief')}
              >
                <Text style={styles.pillOutlineLightTxt}>{t.postJob}</Text>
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
    paddingVertical: 12,
  },
  heroLeft: { flex: 1.1, minWidth: 0 },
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
  heroLead: { fontFamily: FONT_SANS, fontSize: 17, lineHeight: 25, maxWidth: 480, marginBottom: 24 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  searchBar: {
    width: '100%',
    maxWidth: 480,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.25,
    paddingLeft: 16,
    paddingRight: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: { fontFamily: FONT_SANS, flex: 1, fontSize: 14.5, paddingVertical: 0 },
  clearTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', paddingHorizontal: 10 },
  searchBtn: {
    backgroundColor: '#18181B',
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBtnTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#FDCB02' },

  quickTagsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14 },
  quickLabel: { fontFamily: FONT_SANS, fontSize: 13, marginRight: 2 },
  quickChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  quickChipTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },

  heroVisualBox: {
    flex: 0.9,
    minHeight: 330,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sampleCard: { width: '100%', maxWidth: 320, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  sampleThumb: {
    height: 156,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  proCorner: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#18181B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proCornerTxt: { fontFamily: FONT_SANS, fontSize: 9.5, fontWeight: '800', color: '#FDCB02', letterSpacing: 0.5 },
  heartCircle: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sampleBody: { padding: 16, gap: 6 },
  sampleTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '500', letterSpacing: -0.2 },
  samplePrice: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },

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

  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 84 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  h2: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', lineHeight: 34, letterSpacing: -0.8, marginBottom: 24 },
  h2Desktop: { fontSize: 40, lineHeight: 46, letterSpacing: -1.3, marginBottom: 30 },
  h3: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '500', letterSpacing: -0.3 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14.5, lineHeight: 21, marginTop: 4 },
  metaMuted: { fontFamily: FONT_SANS, fontSize: 12.5 },
  seeAllTxt: { fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: '500', textDecorationLine: 'underline' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },

  emptyBox: { borderRadius: 16, borderWidth: 1, paddingVertical: 40, alignItems: 'center' },

  pkgCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  cardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  pkgArt: { width: '100%', aspectRatio: 16 / 9, justifyContent: 'center', alignItems: 'center' },
  pkgBody: { padding: 18 },
  arrowTxt: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '500' },

  howStrip: { marginTop: 56, paddingTop: 44, borderTopWidth: 1 },
  howItem: { gap: 6 },
  howNum: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', marginBottom: 4 },

  perkCard: { borderRadius: 16, borderWidth: 1, padding: 22, gap: 10 },
  perkTitle: { fontFamily: FONT_SANS, fontSize: 16.5, fontWeight: '500', letterSpacing: -0.2, marginTop: 4 },
  perkSub: { fontFamily: FONT_SANS, fontSize: 13.5, lineHeight: 19 },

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