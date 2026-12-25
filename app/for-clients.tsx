// app/for-clients.tsx (Upwork-Inspired "For Clients" Info Pages: How to hire, Talent Marketplace, Project Catalog)
import { router, useLocalSearchParams } from 'expo-router';
import { createElement, useEffect, useRef, useState } from 'react';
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
import { useTheme } from '../theme';

type ClientTopic = 'how-to-hire' | 'talent-marketplace' | 'project-catalog';

const TOPIC_TABS: { key: ClientTopic; label: string }[] = [
  { key: 'how-to-hire', label: 'How to hire' },
  { key: 'talent-marketplace', label: 'Talent Marketplace' },
  { key: 'project-catalog', label: 'Project Catalog' },
];

const VALID_TOPICS: ClientTopic[] = ['how-to-hire', 'talent-marketplace', 'project-catalog'];

const ALL_CATEGORIES = [
  'Home Services & Cleaning',
  'Construction & Renovation',
  'Automotive Services',
  'Moving & Logistics',
  'Business & Professional Services',
  'IT & Digital Technology',
  'Design, Marketing & Creative',
  'Events & Entertainment',
  'Education & Coaching',
  'Beauty & Personal Wellness',
  'Healthcare & Caregiving',
  'Pet Services',
  'Gardening & Outdoor Services',
  'Laundry & Garment Care',
  'Rental & Equipment Services',
];

const POPULAR_CATALOG_ITEMS = [
  { name: 'Air Conditioning', icon: '❄️', note: 'General wash, chemical clean & gas refill' },
  { name: 'House Cleaning', icon: '🧹', note: 'Routine, move-in & post-renovation' },
  { name: 'Plumbing', icon: '🔧', note: 'Leak repair, pipe clearing & installations' },
  { name: 'House Moving', icon: '🚚', note: 'Lorry rental, packing & local transport' },
  { name: 'House Renovation', icon: '🛠️', note: 'Painting, tiling, wiring & carpentry' },
  { name: 'Logo Design', icon: '🎨', note: 'Brand identity, flyers & social graphics' },
];

const HOW_TO_HIRE_STEPS = [
  {
    num: '01',
    title: 'Share what you need',
    desc: 'Post a free job brief with your location and budget, or browse providers across 15 local categories.',
  },
  {
    num: '02',
    title: 'Check profiles & proof',
    desc: 'Compare service areas, ratings, approved past work photos, and admin-verified license badges.',
  },
  {
    num: '03',
    title: 'Connect directly',
    desc: 'Message any provider inside 5minute, or tap WhatsApp Direct on Pro profiles to confirm faster.',
  },
  {
    num: '04',
    title: 'Book with confidence',
    desc: 'Fixed-price packages include a 7-day payment hold after completion so both sides stay protected.',
  },
];

const TRUST_PILLARS = [
  {
    icon: '✓',
    title: 'Free for buyers',
    desc: 'Browsing profiles, saving favourites, and posting jobs cost nothing on 5minute.',
  },
  {
    icon: '🛡️',
    title: 'Reviewed before going live',
    desc: 'SSM, ACRA, and CIDB license badges plus portfolio photos are checked by our admin team.',
  },
  {
    icon: '♥',
    title: 'Save & compare anytime',
    desc: 'Tap the heart icon on providers or packages to keep a shortlist in your Saved list.',
  },
];

const HOW_TO_HIRE_FAQS = [
  {
    q: 'Is it free to post a job on 5minute?',
    a: 'Yes. Posting a job, browsing local providers, and comparing service packages are completely free for buyers. You only pay when you hire a provider or book a fixed-price package.',
  },
  {
    q: 'How do I know a provider is verified?',
    a: 'Pro providers can submit their official business registration or trade license (such as SSM, ACRA, or CIDB). Only providers whose documents are approved by our admin team display the Verified badge.',
  },
  {
    q: 'Can I contact providers on WhatsApp?',
    a: 'Yes. Providers on the Pro Plan show a WhatsApp Direct button and phone number on their profile. For all other providers, you can message them directly using the in-app chat.',
  },
  {
    q: 'Which areas does 5minute cover?',
    a: '5minute focuses on local skilled workers and service businesses across Malaysia (including Johor Bahru, KL, Selangor, and Penang) and Singapore.',
  },
];

const serifAccentFont = Platform.select({
  web: { fontFamily: 'Georgia, "Times New Roman", serif' } as any,
  ios: { fontFamily: 'Georgia' },
  android: { fontFamily: 'serif' },
  default: {},
});

const normalizeTopic = (raw?: string | string[]): ClientTopic => {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val && VALID_TOPICS.includes(val as ClientTopic)) return val as ClientTopic;
  return 'how-to-hire';
};

export default function ForClientsScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  const scrollRef = useRef<ScrollView>(null);

  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const isDesktop = viewportWidth >= 960;
  const isTablet = viewportWidth >= 680;
  const pagePadH = isDesktop ? 32 : 16;

  const [activeTopic, setActiveTopic] = useState<ClientTopic>(normalizeTopic(topic));
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    setActiveTopic(normalizeTopic(topic));
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [topic]);

  const handleSelectTopic = (next: ClientTopic) => {
    setActiveTopic(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    try {
      router.setParams({ topic: next });
    } catch {}
  };

  const openCategory = (name: string) => {
    router.push({
      pathname: '/service-list',
      params: { categoryName: encodeURIComponent(name) },
    });
  };

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const subtleBg = isDark ? '#18181B' : '#F8FAFC';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#52525B';

  const renderGrid = (
    nodes: React.ReactNode[],
    cols: number,
    gap: number,
    nativeWidthMap?: Record<number, string>
  ) => {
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
      <View
        style={{
          flexDirection: cols > 1 ? 'row' : 'column',
          flexWrap: cols > 1 ? 'wrap' : 'nowrap',
          justifyContent: cols > 1 ? 'space-between' : 'flex-start',
          gap,
        }}
      >
        {cols > 1 && nativeWidthMap?.[cols]
          ? nodes.map((node, i) => (
              <View key={i} style={{ width: nativeWidthMap[cols] as any }}>
                {node}
              </View>
            ))
          : nodes}
      </View>
    );
  };

  const renderHero = (cfg: {
    eyebrow: string;
    titleMain: string;
    titleAccent: string;
    subtitle: string;
    primaryLabel: string;
    primaryAction: () => void;
    secondaryLabel: string;
    secondaryAction: () => void;
  }) => (
    <View style={[styles.heroCard, isDesktop && styles.heroCardDesktop]}>
      <View pointerEvents="none" style={styles.heroGlow} />
      <View style={styles.heroEyebrow}>
        <View style={styles.heroDot} />
        <Text style={styles.heroEyebrowTxt}>{cfg.eyebrow}</Text>
      </View>
      <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}>
        {cfg.titleMain}{' '}
        <Text style={[styles.heroTitleAccent, serifAccentFont]}>{cfg.titleAccent}</Text>
      </Text>
      <Text style={[styles.heroSub, isDesktop && styles.heroSubDesktop]}>{cfg.subtitle}</Text>
      <View style={styles.heroBtnRow}>
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.btnGold}
          onPress={cfg.primaryAction}
        >
          <Text style={styles.btnGoldTxt}>{cfg.primaryLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.82}
          style={styles.btnGhostLight}
          onPress={cfg.secondaryAction}
        >
          <Text style={styles.btnGhostLightTxt}>{cfg.secondaryLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderBottomCta = (cfg: {
    title: string;
    desc: string;
    primaryLabel: string;
    primaryAction: () => void;
    secondaryLabel: string;
    secondaryAction: () => void;
  }) => (
    <View style={[styles.bottomCtaCard, isTablet && styles.bottomCtaRow]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.bottomCtaTitle}>{cfg.title}</Text>
        <Text style={styles.bottomCtaDesc}>{cfg.desc}</Text>
      </View>
      <View style={styles.heroBtnRow}>
        <TouchableOpacity activeOpacity={0.88} style={styles.btnGold} onPress={cfg.primaryAction}>
          <Text style={styles.btnGoldTxt}>{cfg.primaryLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.82}
          style={styles.btnGhostLight}
          onPress={cfg.secondaryAction}
        >
          <Text style={styles.btnGhostLightTxt}>{cfg.secondaryLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBg }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
            paddingHorizontal: pagePadH,
          },
        ]}
      >
        <View style={styles.topBarInner}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.backBtn, { borderColor: colors.borderStrong, backgroundColor: surfaceBg }]}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)');
            }}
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
            style={styles.topPostBtn}
            onPress={() => router.push('/post-brief')}
          >
            <Text style={styles.topPostBtnTxt}>Post a job</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Topic Switcher Tabs */}
      <View
        style={[
          styles.tabsBar,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
            paddingHorizontal: pagePadH,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsInner}
        >
          {TOPIC_TABS.map((tab) => {
            const active = activeTopic === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                style={[
                  styles.topicPill,
                  {
                    backgroundColor: active
                      ? isDark
                        ? '#FDCB02'
                        : '#18181B'
                      : isDark
                      ? '#27272A'
                      : '#F4F4F5',
                  },
                ]}
                onPress={() => handleSelectTopic(tab.key)}
              >
                <Text
                  style={[
                    styles.topicPillTxt,
                    {
                      color: active
                        ? isDark
                          ? '#18181B'
                          : '#FDCB02'
                        : isDark
                        ? '#D4D4D8'
                        : '#52525B',
                    },
                    active && { fontWeight: '800' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: pagePadH }]}
      >
        <View style={styles.contentMax}>
          {/* 1. HOW TO HIRE */}
          {activeTopic === 'how-to-hire' && (
            <>
              {renderHero({
                eyebrow: 'FOR CLIENTS · HOW TO HIRE',
                titleMain: 'Hire trusted local pros',
                titleAccent: 'the simple way.',
                subtitle:
                  'Whether you need a quick home repair or ongoing business support across Malaysia & Singapore, 5minute helps you find, compare, and book without the guesswork.',
                primaryLabel: 'Post a job — free',
                primaryAction: () => router.push('/post-brief'),
                secondaryLabel: 'Browse services',
                secondaryAction: () => router.push('/(tabs)/search'),
              })}

              {/* Two Ways */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Two ways to get started
                </Text>
                {renderGrid(
                  [
                    <View
                      key="way_market"
                      style={[styles.card, { backgroundColor: subtleBg, borderColor: hairline }]}
                    >
                      <Text style={[styles.cardEyebrow, { color: secondaryText }]}>
                        CUSTOM & ONGOING JOBS
                      </Text>
                      <Text style={[styles.cardTitleLg, { color: primaryText }]}>
                        Talent Marketplace
                      </Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>
                        Post your job details once and let nearby providers quote or reach out. Best
                        for renovations, repairs, moving, and tailored projects.
                      </Text>
                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={styles.btnGoldSm}
                          onPress={() => router.push('/post-brief')}
                        >
                          <Text style={styles.btnGoldSmTxt}>Post a job</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleSelectTopic('talent-marketplace')}>
                          <Text style={[styles.textLink, { color: primaryText }]}>Learn more →</Text>
                        </TouchableOpacity>
                      </View>
                    </View>,
                    <View
                      key="way_catalog"
                      style={[styles.card, { backgroundColor: subtleBg, borderColor: hairline }]}
                    >
                      <Text style={[styles.cardEyebrow, { color: secondaryText }]}>
                        FIXED-PRICE SERVICES
                      </Text>
                      <Text style={[styles.cardTitleLg, { color: primaryText }]}>
                        Project Catalog
                      </Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>
                        Pick ready-made service packages with clear upfront MYR pricing and defined
                        scope. Best for aircond wash, cleaning, plumbing, and design.
                      </Text>
                      <View style={styles.cardActionsRow}>
                        <TouchableOpacity
                          style={styles.btnGoldSm}
                          onPress={() => router.push('/service-list')}
                        >
                          <Text style={styles.btnGoldSmTxt}>Browse packages</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleSelectTopic('project-catalog')}>
                          <Text style={[styles.textLink, { color: primaryText }]}>Learn more →</Text>
                        </TouchableOpacity>
                      </View>
                    </View>,
                  ],
                  isTablet ? 2 : 1,
                  16,
                  { 2: '48.6%' }
                )}
              </View>

              {/* 4 Steps */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  How hiring works on 5minute
                </Text>
                {renderGrid(
                  HOW_TO_HIRE_STEPS.map((s) => (
                    <View
                      key={s.num}
                      style={[styles.card, { backgroundColor: surfaceBg, borderColor: hairline }]}
                    >
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeTxt}>{s.num}</Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: primaryText }]}>{s.title}</Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>{s.desc}</Text>
                    </View>
                  )),
                  isDesktop ? 4 : isTablet ? 2 : 1,
                  14,
                  { 2: '48.6%' }
                )}
              </View>

              {/* Trust Pillars */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Built for peace of mind
                </Text>
                {renderGrid(
                  TRUST_PILLARS.map((t) => (
                    <View
                      key={t.title}
                      style={[styles.card, { backgroundColor: subtleBg, borderColor: hairline }]}
                    >
                      <View style={styles.iconCircle}>
                        <Text style={styles.iconCircleTxt}>{t.icon}</Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: primaryText }]}>{t.title}</Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>{t.desc}</Text>
                    </View>
                  )),
                  isTablet ? 3 : 1,
                  14,
                  { 3: '31.5%' }
                )}
              </View>

              {/* FAQ */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Frequently asked questions
                </Text>
                <View style={[styles.faqBox, { borderColor: hairline, backgroundColor: surfaceBg }]}>
                  {HOW_TO_HIRE_FAQS.map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    const isLast = idx === HOW_TO_HIRE_FAQS.length - 1;
                    return (
                      <View
                        key={item.q}
                        style={[!isLast && { borderBottomWidth: 1, borderBottomColor: hairline }]}
                      >
                        <TouchableOpacity
                          activeOpacity={0.75}
                          style={styles.faqRow}
                          onPress={() => setOpenFaqIndex(isOpen ? null : idx)}
                        >
                          <Text style={[styles.faqQ, { color: primaryText }]}>{item.q}</Text>
                          <Text style={[styles.faqChevron, { color: secondaryText }]}>
                            {isOpen ? '−' : '+'}
                          </Text>
                        </TouchableOpacity>
                        {isOpen && (
                          <Text style={[styles.faqA, { color: secondaryText }]}>{item.a}</Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>

              {renderBottomCta({
                title: 'Ready to get your job done?',
                desc: 'Post a free job request or explore verified providers near you today.',
                primaryLabel: 'Post a job',
                primaryAction: () => router.push('/post-brief'),
                secondaryLabel: 'Explore services',
                secondaryAction: () => router.push('/(tabs)/search'),
              })}
            </>
          )}

          {/* 2. TALENT MARKETPLACE */}
          {activeTopic === 'talent-marketplace' && (
            <>
              {renderHero({
                eyebrow: 'FOR CLIENTS · TALENT MARKETPLACE',
                titleMain: 'Post a job and let',
                titleAccent: 'local pros come to you.',
                subtitle:
                  'Reach skilled workers and local specialists across 15 industries in Malaysia & Singapore. Compare profiles, invite providers you like, and pick the best fit.',
                primaryLabel: 'Post a job',
                primaryAction: () => router.push('/post-brief'),
                secondaryLabel: 'Search providers',
                secondaryAction: () => router.push('/(tabs)/search'),
              })}

              {/* 3 Steps */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  How Talent Marketplace works
                </Text>
                {renderGrid(
                  [
                    {
                      num: '01',
                      title: 'Post your job brief',
                      desc: 'Describe the task, pick one-time or ongoing, add your area, timeline, and budget (fixed or hourly).',
                    },
                    {
                      num: '02',
                      title: 'Invite or receive quotes',
                      desc: 'Browse matching providers on 5minute, invite the ones you prefer, and review incoming offers.',
                    },
                    {
                      num: '03',
                      title: 'Chat and confirm',
                      desc: 'Clarify details via in-app chat or WhatsApp Direct on Pro profiles, then get the work started.',
                    },
                  ].map((s) => (
                    <View
                      key={s.num}
                      style={[styles.card, { backgroundColor: surfaceBg, borderColor: hairline }]}
                    >
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeTxt}>{s.num}</Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: primaryText }]}>{s.title}</Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>{s.desc}</Text>
                    </View>
                  )),
                  isTablet ? 3 : 1,
                  14,
                  { 3: '31.5%' }
                )}
              </View>

              {/* All 15 Categories */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Browse all 15 categories
                </Text>
                <Text style={[styles.sectionSub, { color: secondaryText }]}>
                  Tap any category to explore available local providers and services.
                </Text>
                <View style={styles.catPillsWrap}>
                  {ALL_CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      activeOpacity={0.8}
                      style={[
                        styles.catPill,
                        { backgroundColor: subtleBg, borderColor: hairline },
                      ]}
                      onPress={() => openCategory(cat)}
                    >
                      <Text style={[styles.catPillTxt, { color: primaryText }]}>{cat} →</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Standard vs Pro Comparison */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  What you see on provider profiles
                </Text>
                {renderGrid(
                  [
                    <View
                      key="std"
                      style={[styles.card, { backgroundColor: surfaceBg, borderColor: hairline }]}
                    >
                      <Text style={[styles.cardEyebrow, { color: secondaryText }]}>FREE LISTING</Text>
                      <Text style={[styles.cardTitleLg, { color: primaryText }]}>
                        Standard Provider
                      </Text>
                      <View style={styles.bulletList}>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Profile overview, skills & service areas
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Working hours & coverage states
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Published fixed-price service packages
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Direct in-app messaging
                        </Text>
                      </View>
                    </View>,
                    <View
                      key="pro"
                      style={[
                        styles.card,
                        {
                          backgroundColor: subtleBg,
                          borderColor: '#FDCB02',
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      <Text style={[styles.cardEyebrow, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                        👑 PRO SUBSCRIBER
                      </Text>
                      <Text style={[styles.cardTitleLg, { color: primaryText }]}>Pro Provider</Text>
                      <View style={styles.bulletList}>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Everything in Standard, plus WhatsApp Direct & phone button
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Up to 6 admin-approved past work photos
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Up to 5 video links plus Website & social links
                        </Text>
                        <Text style={[styles.bulletTxt, { color: secondaryText }]}>
                          • Eligible for Verified License badge (SSM / ACRA / CIDB)
                        </Text>
                      </View>
                    </View>,
                  ],
                  isTablet ? 2 : 1,
                  16,
                  { 2: '48.6%' }
                )}
              </View>

              {renderBottomCta({
                title: 'Have a specific job in mind?',
                desc: 'Share your requirements in minutes and start hearing from local pros.',
                primaryLabel: 'Post a job for free',
                primaryAction: () => router.push('/post-brief'),
                secondaryLabel: 'View my jobs',
                secondaryAction: () =>
                  router.push({ pathname: '/(tabs)/two', params: { openView: 'all_jobs' } }),
              })}
            </>
          )}

          {/* 3. PROJECT CATALOG */}
          {activeTopic === 'project-catalog' && (
            <>
              {renderHero({
                eyebrow: 'FOR CLIENTS · PROJECT CATALOG',
                titleMain: 'Fixed-price services,',
                titleAccent: 'ready to book.',
                subtitle:
                  'Skip the back-and-forth quoting. Browse ready-made service packages in MYR with clear upfront pricing — from aircond cleaning to logo design.',
                primaryLabel: 'Browse all packages',
                primaryAction: () => router.push('/service-list'),
                secondaryLabel: 'Post a custom job',
                secondaryAction: () => router.push('/post-brief'),
              })}

              {/* Benefits */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  Why book from Project Catalog
                </Text>
                {renderGrid(
                  [
                    {
                      icon: 'MYR',
                      title: 'Upfront pricing',
                      desc: 'See the exact starting price in MYR before sending a single message.',
                    },
                    {
                      icon: '✓',
                      title: 'Clear scope',
                      desc: 'Review what is included in each package and check the provider’s coverage area.',
                    },
                    {
                      icon: '7d',
                      title: 'Payment protection',
                      desc: 'Payments are held for 7 days after order completion for added peace of mind.',
                    },
                    {
                      icon: '♥',
                      title: 'Save to compare',
                      desc: 'Bookmark packages with the heart icon and revisit them anytime in Saved.',
                    },
                  ].map((b) => (
                    <View
                      key={b.title}
                      style={[styles.card, { backgroundColor: subtleBg, borderColor: hairline }]}
                    >
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeTxt}>{b.icon}</Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: primaryText }]}>{b.title}</Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>{b.desc}</Text>
                    </View>
                  )),
                  isDesktop ? 4 : isTablet ? 2 : 1,
                  14,
                  { 2: '48.6%' }
                )}
              </View>

              {/* Popular Categories */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: primaryText, marginBottom: 0 }]}>
                    Popular package categories
                  </Text>
                  <TouchableOpacity onPress={() => router.push('/service-list')}>
                    <Text style={[styles.textLink, { color: primaryText }]}>See all →</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ marginTop: 14 }}>
                  {renderGrid(
                    POPULAR_CATALOG_ITEMS.map((item) => (
                      <TouchableOpacity
                        key={item.name}
                        activeOpacity={0.85}
                        style={[
                          styles.card,
                          styles.catalogCard,
                          { backgroundColor: surfaceBg, borderColor: hairline },
                        ]}
                        onPress={() => openCategory(item.name)}
                      >
                        <Text style={styles.catalogIcon}>{item.icon}</Text>
                        <Text style={[styles.cardTitle, { color: primaryText }]}>{item.name}</Text>
                        <Text style={[styles.cardDesc, { color: secondaryText }]}>{item.note}</Text>
                      </TouchableOpacity>
                    )),
                    isDesktop ? 3 : isTablet ? 2 : 1,
                    14,
                    { 2: '48.6%' }
                  )}
                </View>
              </View>

              {/* 3 Steps */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: primaryText }]}>
                  How booking a package works
                </Text>
                {renderGrid(
                  [
                    {
                      num: '01',
                      title: 'Pick a package',
                      desc: 'Compare ratings, photos, and what is included across local providers.',
                    },
                    {
                      num: '02',
                      title: 'Confirm details',
                      desc: 'Check the provider’s service area and message them if you have any questions.',
                    },
                    {
                      num: '03',
                      title: 'Track your order',
                      desc: 'Follow status updates inside My Orders until the work is completed.',
                    },
                  ].map((s) => (
                    <View
                      key={s.num}
                      style={[styles.card, { backgroundColor: surfaceBg, borderColor: hairline }]}
                    >
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeTxt}>{s.num}</Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: primaryText }]}>{s.title}</Text>
                      <Text style={[styles.cardDesc, { color: secondaryText }]}>{s.desc}</Text>
                    </View>
                  )),
                  isTablet ? 3 : 1,
                  14,
                  { 3: '31.5%' }
                )}
              </View>

              {renderBottomCta({
                title: 'Need something custom instead?',
                desc: 'Post a job brief for free and receive tailored quotes from local providers.',
                primaryLabel: 'Post a job',
                primaryAction: () => router.push('/post-brief'),
                secondaryLabel: 'View saved list',
                secondaryAction: () => router.push('/saved'),
              })}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  topBar: {
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  topBarInner: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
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
  topPostBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  topPostBtnTxt: { fontSize: 12.5, fontWeight: '800', color: '#18181B' },

  tabsBar: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  tabsInner: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topicPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  topicPillTxt: { fontSize: 12.5, fontWeight: '700' },

  scrollBody: { paddingTop: 22, paddingBottom: 72 },
  contentMax: { width: '100%', maxWidth: 1080, alignSelf: 'center' },

  // Hero
  heroCard: {
    backgroundColor: '#141416',
    borderRadius: 20,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  heroCardDesktop: {
    borderRadius: 24,
    paddingHorizontal: 44,
    paddingVertical: 42,
  },
  heroGlow: {
    position: 'absolute',
    top: -100,
    right: -70,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(253, 203, 2, 0.16)',
  },
  heroEyebrow: {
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
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FDCB02' },
  heroEyebrowTxt: { fontSize: 10, fontWeight: '800', color: '#E4E4E7', letterSpacing: 0.6 },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 34,
    letterSpacing: -0.6,
    marginBottom: 10,
    maxWidth: 680,
  },
  heroTitleDesktop: {
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1,
    marginBottom: 14,
  },
  heroTitleAccent: { color: '#FDCB02', fontStyle: 'italic', fontWeight: '700' },
  heroSub: {
    fontSize: 14,
    color: '#D4D4D8',
    lineHeight: 21,
    maxWidth: 600,
    marginBottom: 22,
  },
  heroSubDesktop: { fontSize: 16, lineHeight: 24, marginBottom: 26 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },

  // Buttons
  btnGold: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  btnGoldTxt: { fontSize: 13.5, fontWeight: '800', color: '#18181B' },
  btnGoldSm: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  btnGoldSmTxt: { fontSize: 12.5, fontWeight: '800', color: '#18181B' },
  btnGhostLight: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  btnGhostLightTxt: { fontSize: 13.5, fontWeight: '700', color: '#FFFFFF' },
  textLink: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },

  // Sections & Cards
  section: { marginTop: 34 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 14,
  },
  sectionSub: { fontSize: 13.5, lineHeight: 20, marginTop: -8, marginBottom: 14 },

  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    flex: 1,
  },
  catalogCard: {
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  catalogIcon: { fontSize: 24, marginBottom: 10 },
  cardEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6, marginBottom: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2, marginBottom: 6 },
  cardTitleLg: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3, marginBottom: 8 },
  cardDesc: { fontSize: 13.5, lineHeight: 20 },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 16,
    flexWrap: 'wrap',
  },

  stepBadge: {
    alignSelf: 'flex-start',
    minWidth: 32,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepBadgeTxt: { fontSize: 11, fontWeight: '900', color: '#18181B' },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#18181B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircleTxt: { fontSize: 15, fontWeight: '800', color: '#FDCB02' },

  bulletList: { gap: 8, marginTop: 4 },
  bulletTxt: { fontSize: 13.5, lineHeight: 20 },

  catPillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  catPillTxt: { fontSize: 13, fontWeight: '600' },

  // FAQ
  faqBox: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  faqQ: { flex: 1, fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
  faqChevron: { fontSize: 20, fontWeight: '600', width: 20, textAlign: 'center' },
  faqA: { fontSize: 13.5, lineHeight: 21, paddingHorizontal: 18, paddingBottom: 16 },

  // Bottom CTA
  bottomCtaCard: {
    marginTop: 38,
    backgroundColor: '#18181B',
    borderRadius: 20,
    padding: 26,
    gap: 18,
  },
  bottomCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  bottomCtaTitle: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  bottomCtaDesc: { fontSize: 13.5, color: '#D4D4D8', lineHeight: 20 },
});