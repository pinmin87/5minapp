// app/(for-clients)/how-to-hire.tsx (Upwork Desktop UI/UX — EN/BM Support, Standalone Page)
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
import { AppLanguage, useAppLanguage } from '../../lib/i18n';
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
  name: 'search' | 'check' | 'shield' | 'message' | 'arrowRight' | 'star' | 'clock' | 'plus' | 'minus';
  color: string;
  size?: number;
}) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = {
      search: '○',
      check: '✓',
      shield: '◆',
      message: '□',
      arrowRight: '→',
      star: '★',
      clock: '◷',
      plus: '+',
      minus: '−',
    };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });

  const shapes: Record<string, any[]> = {
    search: [c(11, 11, 7, '1'), p('M20 20l-3.5-3.5', '2')],
    check: [p('M20 6L9 17l-5-5', '1')],
    shield: [
      p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'),
      p('M9.5 12.2l1.7 1.7 3.4-3.6', '2'),
    ],
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
    arrowRight: [p('M5 12h14', '1'), p('M13 6l6 6-6 6', '2')],
    star: [p('M12 3l2.7 5.5 6 .9-4.3 4.2 1 6L12 16.8 6.6 19.6l1-6-4.3-4.2 6-.9L12 3z', '1')],
    clock: [c(12, 12, 9, '1'), p('M12 7v5l3 2', '2')],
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

const COPY: Record<
  AppLanguage,
  {
    back: string;
    browsePros: string;
    postJob: string;
    heroLabel: string;
    heroH1: string;
    heroLead: string;
    getStarted: string;
    browsePackages: string;
    quotesReceived: string;
    twoMinAgo: string;
    sampleTitle: string;
    sampleMeta: string;
    verifiedRating: string;
    paymentHoldPill: string;
    howItWorks: string;
    searchPlaceholder: string;
    bookingConfirmed: string;
    directChatUnlocked: string;
    steps: { id: string; title: string; desc: string; cta: string; route: string }[];
    trustHeading: string;
    trustLead: string;
    trustItems: { icon: 'check' | 'shield' | 'clock'; title: string; sub: string }[];
    faqHeading: string;
    faqs: { q: string; a: string }[];
    ctaTitle: string;
    ctaSub: string;
  }
> = {
  en: {
    back: '← Back',
    browsePros: 'Browse pros',
    postJob: 'Post a job',
    heroLabel: 'How to hire',
    heroH1: 'Choose your way to get work done',
    heroLead:
      'Post a job or pick a fixed package across Malaysia & Singapore. Free for buyers.',
    getStarted: 'Get started',
    browsePackages: 'Browse packages',
    quotesReceived: '3 quotes received',
    twoMinAgo: '2 min ago',
    sampleTitle: 'Aircond Chemical Wash',
    sampleMeta: 'Johor Bahru · 3 units · Fixed budget',
    verifiedRating: '★ 4.9 · Verified',
    paymentHoldPill: '7-day payment hold',
    howItWorks: 'How it works',
    searchPlaceholder: 'Aircond, cleaning, repair...',
    bookingConfirmed: 'Booking confirmed',
    directChatUnlocked: 'Direct chat unlocked',
    steps: [
      {
        id: 'post',
        title: 'Post a job or search',
        desc: 'Share what you need for free, or browse pros across 15 categories.',
        cta: 'Post a job',
        route: '/post-brief',
      },
      {
        id: 'compare',
        title: 'Compare & pick a pro',
        desc: 'Check ratings, work photos, and verified badges side by side.',
        cta: 'Browse pros',
        route: '/(tabs)/search',
      },
      {
        id: 'book',
        title: 'Chat & get it done',
        desc: 'Message in-app or tap WhatsApp Direct on Pro profiles.',
        cta: 'See packages',
        route: '/service-list',
      },
    ],
    trustHeading: 'Simple, transparent, and safe',
    trustLead: 'Everything you need to hire locally with confidence.',
    trustItems: [
      { icon: 'check', title: 'RM 0 buyer fee', sub: 'Post jobs and browse profiles for free.' },
      { icon: 'shield', title: 'Verified licenses', sub: 'SSM, ACRA, and CIDB checked by admin.' },
      { icon: 'clock', title: '7-day payment hold', sub: 'Protected on every fixed-price package.' },
    ],
    faqHeading: 'Frequently asked questions',
    faqs: [
      {
        q: 'Is it free for buyers?',
        a: 'Yes. Posting jobs, browsing profiles, and comparing quotes cost nothing.',
      },
      {
        q: 'How do I check if a pro is verified?',
        a: 'Pro profiles with SSM, ACRA, or CIDB approved by our admin show a Verified badge.',
      },
      {
        q: 'Can I message providers on WhatsApp?',
        a: 'Yes, Pro profiles include a WhatsApp Direct button. All others use in-app chat.',
      },
    ],
    ctaTitle: 'Ready to get started?',
    ctaSub: 'Post your first job in under 2 minutes.',
  },
  ms: {
    back: '← Kembali',
    browsePros: 'Cari penyedia',
    postJob: 'Hantar permintaan',
    heroLabel: 'Cara upah pekerja',
    heroH1: 'Pilih cara mudah untuk siapkan kerja',
    heroLead:
      'Hantar permintaan kerja atau pilih pakej harga tetap di Malaysia & Singapura. Percuma untuk pelanggan.',
    getStarted: 'Mula sekarang',
    browsePackages: 'Lihat pakej',
    quotesReceived: '3 sebut harga diterima',
    twoMinAgo: '2 min lalu',
    sampleTitle: 'Servis Cuci Kimia Aircond',
    sampleMeta: 'Johor Bahru · 3 unit · Bajet tetap',
    verifiedRating: '★ 4.9 · Disahkan',
    paymentHoldPill: 'Bayaran dilindungi 7 hari',
    howItWorks: 'Cara guna',
    searchPlaceholder: 'Aircond, cuci rumah, baiki...',
    bookingConfirmed: 'Tempahan disahkan',
    directChatUnlocked: 'Mesej terus dibuka',
    steps: [
      {
        id: 'post',
        title: 'Hantar permintaan atau cari',
        desc: 'Nyatakan kerja anda secara percuma, atau cari penyedia dalam 15 kategori.',
        cta: 'Hantar permintaan',
        route: '/post-brief',
      },
      {
        id: 'compare',
        title: 'Banding & pilih penyedia',
        desc: 'Semak rating, gambar kerja, dan lencana disahkan dengan mudah.',
        cta: 'Cari penyedia',
        route: '/(tabs)/search',
      },
      {
        id: 'book',
        title: 'Mesej & siapkan kerja',
        desc: 'Mesej dalam aplikasi atau tekan WhatsApp Terus di profil Pro.',
        cta: 'Lihat pakej',
        route: '/service-list',
      },
    ],
    trustHeading: 'Mudah, jelas, dan selamat',
    trustLead: 'Semua yang anda perlu untuk upah pekerja tempatan dengan yakin.',
    trustItems: [
      {
        icon: 'check',
        title: 'Tiada caj pelanggan (RM 0)',
        sub: 'Hantar permintaan dan lihat profil secara percuma.',
      },
      {
        icon: 'shield',
        title: 'Lesen disahkan',
        sub: 'SSM, ACRA, dan CIDB disemak oleh admin.',
      },
      {
        icon: 'clock',
        title: 'Bayaran dilindungi 7 hari',
        sub: 'Dilindungi untuk setiap pakej harga tetap.',
      },
    ],
    faqHeading: 'Soalan lazim',
    faqs: [
      {
        q: 'Adakah ia percuma untuk pelanggan?',
        a: 'Ya. Hantar permintaan kerja, lihat profil, dan banding harga semuanya percuma.',
      },
      {
        q: 'Bagaimana tahu penyedia sudah disahkan?',
        a: 'Profil Pro yang dokumen SSM, ACRA, atau CIDB diluluskan oleh admin akan paparkan lencana Disahkan.',
      },
      {
        q: 'Bolehkah saya mesej penyedia di WhatsApp?',
        a: 'Ya, profil Pro ada butang WhatsApp Terus. Penyedia lain gunakan mesej dalam aplikasi.',
      },
    ],
    ctaTitle: 'Sedia untuk mula?',
    ctaSub: 'Hantar permintaan pertama anda dalam kurang 2 minit.',
  },
};

export default function HowToHireScreen() {
  const { colors, isDark } = useTheme();
  const { lang } = useAppLanguage();
  const t = COPY[lang];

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
      {/* Upwork-style flat desktop top bar */}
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
                onPress={() => router.push('/(tabs)/search')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>{t.browsePros}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.pillPrimarySmTxt}>{t.postJob}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Hero — Bright, airy, 50/50 split on pure white */}
          <View style={[styles.heroWrap, isDesktop && styles.heroWrapDesktop]}>
            <View style={styles.heroLeft}>
              <Text style={[styles.heroLabel, { color: accentText }]}>{t.heroLabel}</Text>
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
              <View style={styles.heroBtnRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                  onPress={() => router.push('/post-brief')}
                >
                  <Text style={styles.pillPrimaryTxt}>{t.getStarted}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[
                    styles.pillOutline,
                    { borderColor: primaryText },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => router.push('/service-list')}
                >
                  <Text style={[styles.pillOutlineTxt, { color: primaryText }]}>
                    {t.browsePackages}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Right Visual Stage */}
            <View
              style={[
                styles.heroVisualBox,
                { backgroundColor: warmBg, borderColor: hairline },
                webStyle({
                  backgroundImage: isDark
                    ? 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.14), transparent 55%)'
                    : 'radial-gradient(circle at 75% 25%, rgba(253,203,2,0.22), transparent 58%), linear-gradient(135deg, #FFFDF2 0%, #F7F7F7 100%)',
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
                      {t.quotesReceived}
                    </Text>
                  </View>
                  <Text style={[styles.metaMuted, { color: secondaryText }]}>{t.twoMinAgo}</Text>
                </View>

                <Text style={[styles.mockTitle, { color: primaryText }]}>{t.sampleTitle}</Text>
                <Text style={[styles.mockSub, { color: secondaryText }]}>{t.sampleMeta}</Text>

                <View style={[styles.hairlineDivider, { backgroundColor: hairline }]} />

                <View style={styles.rowBetween}>
                  <View style={styles.rowGap10}>
                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatarTxt}>MC</Text>
                    </View>
                    <View>
                      <Text style={[styles.mockProName, { color: primaryText }]}>Master Cool</Text>
                      <Text style={[styles.metaMuted, { color: secondaryText }]}>
                        {t.verifiedRating}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.waPill}>
                    <Text style={styles.waPillTxt}>WhatsApp</Text>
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
                <ThinIcon name="shield" color={accentText} size={16} />
                <Text style={[styles.floatingPillTxt, { color: primaryText }]}>
                  {t.paymentHoldPill}
                </Text>
              </View>
            </View>
          </View>

          {/* 2. How it works — Upwork 3-column interactive row */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
              {t.howItWorks}
            </Text>

            {renderGrid(
              t.steps.map((step, idx) => {
                const isActive = idx === activeStep;
                const hoverProps = webStyle({
                  onMouseEnter: () => setActiveStep(idx),
                }) || {};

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
                        <View style={styles.visCenter}>
                          <Text style={[styles.visBrand, { color: primaryText }]}>
                            5minute<Text style={{ color: '#FDCB02' }}>.</Text>
                          </Text>
                          <View
                            style={[
                              styles.visSearchBar,
                              { backgroundColor: surfaceBg, borderColor: hairline },
                            ]}
                          >
                            <ThinIcon name="search" color={secondaryText} size={15} />
                            <Text style={[styles.visSearchTxt, { color: secondaryText }]}>
                              {t.searchPlaceholder}
                            </Text>
                          </View>
                        </View>
                      )}

                      {idx === 1 && (
                        <View style={styles.visStack}>
                          {[
                            { init: 'MC', name: 'Master Cool', price: 'MYR 120', dark: false },
                            { init: 'CP', name: 'CleanPro JB', price: 'MYR 95', dark: true },
                          ].map((p) => (
                            <View
                              key={p.init}
                              style={[
                                styles.visMiniRow,
                                { backgroundColor: surfaceBg, borderColor: hairline },
                              ]}
                            >
                              <View
                                style={[
                                  styles.avatarSm,
                                  { backgroundColor: p.dark ? '#18181B' : '#FDCB02' },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.avatarSmTxt,
                                    { color: p.dark ? '#FDCB02' : '#18181B' },
                                  ]}
                                >
                                  {p.init}
                                </Text>
                              </View>
                              <Text style={[styles.visMiniName, { color: primaryText }]}>
                                {p.name}
                              </Text>
                              <Text style={[styles.visMiniPrice, { color: primaryText }]}>
                                {p.price}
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
                          <View style={styles.visCheckCircle}>
                            <ThinIcon name="check" color="#15803D" size={18} />
                          </View>
                          <Text style={[styles.visConfirmTitle, { color: primaryText }]}>
                            {t.bookingConfirmed}
                          </Text>
                          <Text style={[styles.metaMuted, { color: secondaryText }]}>
                            {t.directChatUnlocked}
                          </Text>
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

          {/* 3. Trust & Protection — 50/50 light gray rounded showcase */}
          <View
            style={[
              styles.splitBanner,
              isDesktop && styles.splitBannerDesktop,
              { backgroundColor: softBg, borderColor: hairline },
            ]}
          >
            <View style={styles.splitCol}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                {t.trustHeading}
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText }]}>{t.trustLead}</Text>
            </View>

            <View style={styles.splitCol}>
              {t.trustItems.map((item, i, arr) => (
                <View
                  key={item.title}
                  style={[
                    styles.trustRow,
                    i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: hairline },
                  ]}
                >
                  <View
                    style={[styles.trustIconBox, { backgroundColor: surfaceBg, borderColor: hairline }]}
                  >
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
                {t.faqHeading}
              </Text>
            </View>

            <View style={styles.faqRight}>
              {t.faqs.map((item, idx) => {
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

          {/* 5. Bottom CTA Banner */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bottomCtaTitle}>{t.ctaTitle}</Text>
              <Text style={styles.bottomCtaSub}>{t.ctaSub}</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.pillPrimaryTxt}>{t.postJob}</Text>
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
  heroH1Desktop: {
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: -2,
    marginBottom: 22,
  },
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
  mockCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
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
  waPill: { backgroundColor: '#25D366', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  waPillTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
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
  visCenter: { width: '100%', alignItems: 'center', gap: 14 },
  visBrand: { fontFamily: FONT_SANS, fontSize: 30, fontWeight: '700', letterSpacing: -1 },
  visSearchBar: {
    width: '100%',
    maxWidth: 260,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  visSearchTxt: { fontFamily: FONT_SANS, fontSize: 12.5 },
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
  avatarSm: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  avatarSmTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '700' },
  visMiniName: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', flex: 1 },
  visMiniPrice: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600' },
  visConfirmCard: {
    alignItems: 'center',
    paddingHorizontal: 26,
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  visCheckCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  visConfirmTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },

  splitBanner: {
    marginTop: 56,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    gap: 28,
  },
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
  bottomCtaTitle: {
    fontFamily: FONT_SANS,
    fontSize: 30,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  bottomCtaSub: { fontFamily: FONT_SANS, fontSize: 15.5, color: '#A1A1AA', marginTop: 6 },
});