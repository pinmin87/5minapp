// app/(resources)/help-and-support.tsx (Upwork Help Center Desktop UI/UX — Live Search, Role Switcher, 6-Topic Filter Grid, Expandable FAQ Accordion, Standalone Page)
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
import { useTheme } from '../../theme';

const FONT_SANS = Platform.select({
  web: '"Neue Montreal", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const webStyle = (obj: Record<string, any>) => (Platform.OS === 'web' ? (obj as any) : null);

type RoleFilter = 'all' | 'buyers' | 'providers';
type TopicKey =
  | 'getting-started'
  | 'hiring-jobs'
  | 'payments-holds'
  | 'pro-billing'
  | 'verification'
  | 'ads-promotions';

type IconName =
  | 'search'
  | 'compass'
  | 'briefcase'
  | 'creditCard'
  | 'award'
  | 'shield'
  | 'megaphone'
  | 'plus'
  | 'minus'
  | 'message'
  | 'arrowRight';

function ThinIcon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    const map: Record<string, string> = {
      search: '○',
      plus: '+',
      minus: '−',
      arrowRight: '→',
    };
    return <Text style={{ color, fontSize: size - 2, fontWeight: '500' }}>{map[name] || '•'}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string) =>
    createElement('circle' as any, { key, cx, cy, r });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  const shapes: Record<IconName, any[]> = {
    search: [c(11, 11, 7, '1'), p('M20 20l-3.5-3.5', '2')],
    compass: [c(12, 12, 9, '1'), p('M16.2 7.8l-2 6.4-6.4 2 2-6.4 6.4-2z', '2')],
    briefcase: [
      rect(2, 7, 20, 14, 2, '1'),
      p('M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2', '2'),
      p('M2 12h20', '3'),
    ],
    creditCard: [rect(2, 5, 20, 14, 2, '1'), p('M2 10h20', '2')],
    award: [c(12, 9, 6, '1'), p('M8.5 14l-1.5 7 5-3 5 3-1.5-7', '2')],
    shield: [
      p('M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z', '1'),
      p('M9.5 12.2l1.7 1.7 3.4-3.6', '2'),
    ],
    megaphone: [
      p('M3 11v2a1 1 0 0 0 1 1h2l4 5V5L6 10H4a1 1 0 0 0-1 1z', '1'),
      p('M10 9.5l9-4v13l-9-4', '2'),
      p('M19 10a2 2 0 0 1 0 4', '3'),
    ],
    plus: [p('M12 5v14', '1'), p('M5 12h14', '2')],
    minus: [p('M5 12h14', '1')],
    message: [p('M21 12a8.5 8.5 0 0 1-12.5 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z', '1')],
    arrowRight: [p('M5 12h14', '1'), p('M13 6l6 6-6 6', '2')],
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
    shapes[name]
  );
}

const HELP_TOPICS: {
  key: TopicKey;
  title: string;
  desc: string;
  icon: IconName;
  roles: RoleFilter[];
}[] = [
  {
    key: 'getting-started',
    title: 'Getting Started',
    desc: 'Account setup, switching modes, and coverage areas.',
    icon: 'compass',
    roles: ['all', 'buyers', 'providers'],
  },
  {
    key: 'hiring-jobs',
    title: 'Hiring & Jobs',
    desc: 'Posting job briefs, comparing quotes, and packages.',
    icon: 'briefcase',
    roles: ['all', 'buyers'],
  },
  {
    key: 'payments-holds',
    title: 'Payments & Holds',
    desc: 'MYR pricing, 7-day payment hold, and receipts.',
    icon: 'creditCard',
    roles: ['all', 'buyers', 'providers'],
  },
  {
    key: 'pro-billing',
    title: 'Pro Plan & Billing',
    desc: 'Monthly vs yearly plans and WhatsApp Direct.',
    icon: 'award',
    roles: ['all', 'buyers', 'providers'],
  },
  {
    key: 'verification',
    title: 'Verification & Photos',
    desc: 'License badges, work photos, and review rules.',
    icon: 'shield',
    roles: ['all', 'providers'],
  },
  {
    key: 'ads-promotions',
    title: 'Ads & Promotions',
    desc: 'Top Banner slots, placements, and image sizes.',
    icon: 'megaphone',
    roles: ['all', 'providers'],
  },
];

const TOPIC_LABELS: Record<TopicKey, string> = {
  'getting-started': 'Getting Started',
  'hiring-jobs': 'Hiring & Jobs',
  'payments-holds': 'Payments & Holds',
  'pro-billing': 'Pro Plan & Billing',
  verification: 'Verification & Photos',
  'ads-promotions': 'Ads & Promotions',
};

const HELP_ARTICLES: {
  id: string;
  topic: TopicKey;
  role: RoleFilter;
  q: string;
  a: string;
  action?: { label: string; route: string };
}[] = [
  {
    id: 'areas',
    topic: 'getting-started',
    role: 'all',
    q: 'Which areas does 5minute cover?',
    a: '5minute connects buyers with local skilled workers and service businesses across Malaysia (including Johor Bahru, KL, Selangor, and Penang) and Singapore across 15 service categories.',
  },
  {
    id: 'switch-mode',
    topic: 'getting-started',
    role: 'all',
    q: 'How do I switch between Buyer and Provider mode?',
    a: 'Open the Profile tab at the bottom navigation bar and toggle between Buyer and Provider mode anytime using the same account.',
    action: { label: 'Open Profile', route: '/(tabs)/two' },
  },
  {
    id: 'start-provider',
    topic: 'getting-started',
    role: 'providers',
    q: 'How do I start listing my services as a provider?',
    a: 'Create your free provider profile by choosing your category, service states, working hours, and a short description. You can also publish fixed-price packages right away.',
    action: { label: 'Create free profile', route: '/become-seller' },
  },
  {
    id: 'free-post',
    topic: 'hiring-jobs',
    role: 'buyers',
    q: 'Is it free to post a job on 5minute?',
    a: 'Yes. Browsing profiles, saving favourites, and posting job briefs are completely free for buyers. You only pay when you hire a provider or book a package.',
    action: { label: 'Post a job', route: '/post-brief' },
  },
  {
    id: 'job-vs-package',
    topic: 'hiring-jobs',
    role: 'buyers',
    q: 'What is the difference between posting a job and booking a package?',
    a: 'Posting a job lets nearby providers send you quotes for custom work like renovations or moving. Service packages have fixed upfront MYR pricing and clear scope so you can book faster.',
    action: { label: 'Browse packages', route: '/service-list' },
  },
  {
    id: 'save-list',
    topic: 'hiring-jobs',
    role: 'buyers',
    q: 'How do I save providers or packages to compare later?',
    a: 'Tap the heart icon on any service package or provider card to bookmark it. You can revisit and compare your shortlist anytime in Saved.',
    action: { label: 'View Saved list', route: '/saved' },
  },
  {
    id: 'hold-7d',
    topic: 'payments-holds',
    role: 'all',
    q: 'How does the 7-day payment hold work?',
    a: 'For fixed-price service packages, buyer payment is held safely while the job is active and for 7 days after completion before clearing for payout.',
  },
  {
    id: 'receipts',
    topic: 'payments-holds',
    role: 'all',
    q: 'Where can I view my orders and receipts?',
    a: 'All your active and completed orders — along with Pro Plan and ad purchase receipts — are available inside your Profile under Orders & Invoices.',
    action: { label: 'Go to Profile', route: '/(tabs)/two' },
  },
  {
    id: 'pro-included',
    topic: 'pro-billing',
    role: 'providers',
    q: 'What is included in the Pro Plan?',
    a: 'Pro unlocks your WhatsApp Direct and phone button, up to 6 approved work photos, 5 video links, Website and social links (Facebook, Instagram, TikTok), a PRO badge, and Verified License eligibility.',
    action: { label: 'View Pro Plan', route: '/upgrade-pro' },
  },
  {
    id: 'pro-price',
    topic: 'pro-billing',
    role: 'providers',
    q: 'How much does the Pro Plan cost?',
    a: 'Pro Plan is MYR 49 per month, or MYR 468 per year (MYR 39/month — save 20%). Creating a Standard profile remains free forever.',
    action: { label: 'Upgrade to Pro', route: '/upgrade-pro' },
  },
  {
    id: 'whatsapp-direct',
    topic: 'pro-billing',
    role: 'all',
    q: 'How does WhatsApp Direct work?',
    a: 'Providers on the Pro Plan display a WhatsApp Direct button and phone number so buyers can message them right away. For Standard profiles, buyers and providers communicate through in-app chat.',
  },
  {
    id: 'verified-badge',
    topic: 'verification',
    role: 'providers',
    q: 'How do I get the Verified License badge?',
    a: 'Upgrade to the Pro Plan, then upload your official SSM, ACRA, or CIDB document in your Service Provider Profile. Once reviewed and approved by our admin team, the Verified badge appears on your page.',
    action: { label: 'Open Provider Profile', route: '/become-seller' },
  },
  {
    id: 'rejected-photo',
    topic: 'verification',
    role: 'providers',
    q: 'Why was my work photo or license rejected?',
    a: 'Common reasons include blurry images, watermarks, cropped text, expired documents, or mismatched business names. Check the rejection note in your inbox or profile, then upload a clearer version.',
  },
  {
    id: 'ad-placements',
    topic: 'ads-promotions',
    role: 'providers',
    q: 'What ad placements are available on 5minute?',
    a: 'There are 4 placements: Top Banner (capped at 5 rotating slots at the top of Home), Featured Row, Urgent Lead (job board top), and Category Top (targeted by category and state).',
    action: { label: 'Open Ads Manager', route: '/my-ads' },
  },
  {
    id: 'banner-size',
    topic: 'ads-promotions',
    role: 'providers',
    q: 'What image size should I upload for the Top Banner?',
    a: 'Upload a sharp 1440 × 540 px image (8:3 ratio) and keep key text or logos away from the outer edges. Every banner is reviewed by our admin team before going live.',
    action: { label: 'Manage my ads', route: '/my-ads' },
  },
];

const POPULAR_SEARCHES = ['WhatsApp Direct', '7-day hold', 'Verified badge', 'Top Banner'];

export default function HelpAndSupportScreen() {
  const { colors, isDark } = useTheme();
  const { width: rawWidth } = useWindowDimensions();
  const width = rawWidth > 0 ? rawWidth : 1200;
  const isDesktop = width >= 960;
  const isTablet = width >= 680;
  const padH = isDesktop ? 40 : 20;

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [selectedTopic, setSelectedTopic] = useState<TopicKey | null>(null);
  const [hoveredTopic, setHoveredTopic] = useState<TopicKey | null>(null);
  const [openArticleId, setOpenArticleId] = useState<string | null>(HELP_ARTICLES[0].id);

  const pageBg = isDark ? colors.bg : '#FFFFFF';
  const surfaceBg = isDark ? colors.surface : '#FFFFFF';
  const softBg = isDark ? '#18181B' : '#F7F7F7';
  const hairline = isDark ? colors.border : '#E5E7EB';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const accentText = isDark ? '#FDCB02' : '#CA8A04';
  const accentLabel = isDark ? '#FDCB02' : '#A16207';

  const cleanQuery = query.trim().toLowerCase();

  const visibleTopics = HELP_TOPICS.filter(
    (t) => roleFilter === 'all' || t.roles.includes(roleFilter)
  );

  const filteredArticles = HELP_ARTICLES.filter((item) => {
    if (roleFilter !== 'all' && item.role !== 'all' && item.role !== roleFilter) return false;
    if (selectedTopic && item.topic !== selectedTopic) return false;
    if (!cleanQuery) return true;
    return (
      item.q.toLowerCase().includes(cleanQuery) ||
      item.a.toLowerCase().includes(cleanQuery) ||
      TOPIC_LABELS[item.topic].toLowerCase().includes(cleanQuery)
    );
  });

  const handleSelectRole = (next: RoleFilter) => {
    setRoleFilter(next);
    if (selectedTopic) {
      const topicObj = HELP_TOPICS.find((t) => t.key === selectedTopic);
      if (topicObj && next !== 'all' && !topicObj.roles.includes(next)) {
        setSelectedTopic(null);
      }
    }
  };

  const handleToggleTopic = (key: TopicKey) => {
    setSelectedTopic((prev) => (prev === key ? null : key));
  };

  const handleResetFilters = () => {
    setQuery('');
    setRoleFilter('all');
    setSelectedTopic(null);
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
                onPress={() => router.push('/(tabs)')}
                style={[styles.topTextBtn, webStyle({ cursor: 'pointer' })]}
              >
                <Text style={[styles.topTextBtnTxt, { color: primaryText }]}>Home</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.pillPrimarySm, webStyle({ cursor: 'pointer' })]}
              onPress={() => router.push('/(tabs)/two')}
            >
              <Text style={styles.pillPrimarySmTxt}>My Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingHorizontal: padH }]}
      >
        <View style={styles.maxWrap}>
          {/* 1. Upwork-style Centered Search Hero */}
          <View
            style={[
              styles.heroSurface,
              isDesktop && styles.heroSurfaceDesktop,
              { backgroundColor: softBg, borderColor: hairline },
              webStyle({
                backgroundImage: isDark
                  ? 'radial-gradient(circle at 50% 0%, rgba(253,203,2,0.10), transparent 60%)'
                  : 'radial-gradient(circle at 50% 0%, rgba(253,203,2,0.16), transparent 62%), linear-gradient(180deg, #FFFDF4 0%, #F7F7F7 100%)',
              }),
            ]}
          >
            <Text style={[styles.heroLabel, { color: accentLabel }]}>Help & support</Text>
            <Text
              style={[
                styles.heroH1,
                isDesktop && styles.heroH1Desktop,
                { color: primaryText },
              ]}
            >
              How can we help you?
            </Text>
            <Text style={[styles.heroLead, { color: secondaryText }]}>
              Quick answers for hiring, selling, payments, and accounts.
            </Text>

            {/* Search Bar */}
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: surfaceBg,
                  borderColor: isDark ? '#3F3F46' : '#CBD5E1',
                },
                !isDark && styles.softShadow,
              ]}
            >
              <ThinIcon name="search" color={secondaryText} size={19} />
              <TextInput
                style={[
                  styles.searchInput,
                  { color: primaryText },
                  webStyle({ outlineStyle: 'none' }),
                ]}
                placeholder="Search help articles (e.g. WhatsApp, 7-day hold, Pro)..."
                placeholderTextColor={secondaryText}
                value={query}
                onChangeText={setQuery}
              />
              {query.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setQuery('')}
                  style={[styles.clearBtn, webStyle({ cursor: 'pointer' })]}
                >
                  <Text style={[styles.clearBtnTxt, { color: secondaryText }]}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Popular Search Chips */}
            <View style={styles.popularRow}>
              <Text style={[styles.popularLabel, { color: secondaryText }]}>Popular:</Text>
              {POPULAR_SEARCHES.map((term) => (
                <TouchableOpacity
                  key={term}
                  activeOpacity={0.8}
                  style={[
                    styles.popularChip,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                  onPress={() => {
                    setSelectedTopic(null);
                    setQuery(term);
                  }}
                >
                  <Text style={[styles.popularChipTxt, { color: primaryText }]}>{term}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 2. Role Switcher + Topic Cards Grid */}
          <View style={[styles.section, isDesktop && styles.sectionDesktop]}>
            <View style={[styles.sectionHeader, !isTablet && styles.sectionHeaderStack]}>
              <Text
                style={[
                  styles.h2,
                  isDesktop && styles.h2Desktop,
                  { color: primaryText, marginBottom: 0 },
                ]}
              >
                Browse by topic
              </Text>

              {/* Upwork-style Segmented Role Switcher */}
              <View style={[styles.toggleTrack, { backgroundColor: softBg, borderColor: hairline }]}>
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'buyers', label: 'Buyers' },
                    { key: 'providers', label: 'Providers' },
                  ] as { key: RoleFilter; label: string }[]
                ).map((tab) => {
                  const active = roleFilter === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      activeOpacity={0.85}
                      onPress={() => handleSelectRole(tab.key)}
                      style={[
                        styles.togglePill,
                        active && {
                          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                          borderColor: isDark ? '#FDCB02' : '#D4D4D8',
                          borderWidth: 1,
                        },
                        webStyle({ cursor: 'pointer' }),
                      ]}
                    >
                      <Text
                        style={[
                          styles.toggleTxt,
                          {
                            color: active
                              ? isDark
                                ? '#FDCB02'
                                : '#18181B'
                              : secondaryText,
                          },
                          active && { fontWeight: '600' },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ marginTop: 26 }}>
              {renderGrid(
                visibleTopics.map((topic) => {
                  const isSelected = selectedTopic === topic.key;
                  const isHovered = Platform.OS === 'web' && hoveredTopic === topic.key;
                  const count = HELP_ARTICLES.filter(
                    (a) =>
                      a.topic === topic.key &&
                      (roleFilter === 'all' || a.role === 'all' || a.role === roleFilter)
                  ).length;

                  return (
                    <TouchableOpacity
                      key={topic.key}
                      activeOpacity={0.85}
                      onPress={() => handleToggleTopic(topic.key)}
                      style={[
                        styles.topicCard,
                        {
                          backgroundColor: isSelected
                            ? isDark
                              ? '#221F14'
                              : '#FFFDF2'
                            : surfaceBg,
                          borderColor: isSelected || isHovered ? '#FDCB02' : hairline,
                          borderWidth: isSelected ? 1.5 : 1,
                        },
                        !isDark && styles.cardShadow,
                        webStyle({
                          cursor: 'pointer',
                          transition: 'transform 160ms ease, border-color 160ms ease',
                          transform: isHovered ? [{ translateY: -2 }] : [{ translateY: 0 }],
                        }),
                      ]}
                      {...(webStyle({
                        onMouseEnter: () => setHoveredTopic(topic.key),
                        onMouseLeave: () =>
                          setHoveredTopic((prev) => (prev === topic.key ? null : prev)),
                      }) || {})}
                    >
                      <View style={styles.rowBetween}>
                        <View
                          style={[
                            styles.iconBox,
                            {
                              backgroundColor: isSelected ? '#FDCB02' : softBg,
                              borderColor: isSelected ? '#FDCB02' : hairline,
                            },
                          ]}
                        >
                          <ThinIcon
                            name={topic.icon}
                            color={isSelected ? '#18181B' : accentText}
                            size={20}
                          />
                        </View>
                        <Text style={[styles.countTxt, { color: secondaryText }]}>
                          {count} {count === 1 ? 'article' : 'articles'}
                        </Text>
                      </View>
                      <Text style={[styles.h3, { color: primaryText, marginTop: 18 }]}>
                        {topic.title}
                      </Text>
                      <Text style={[styles.bodyMuted, { color: secondaryText }]}>{topic.desc}</Text>
                    </TouchableOpacity>
                  );
                }),
                isDesktop ? 3 : isTablet ? 2 : 1,
                18
              )}
            </View>
          </View>

          {/* 3. Expandable Articles / FAQ (Upwork 2-column hairline layout) */}
          <View
            style={[
              styles.faqSection,
              isDesktop && styles.faqSectionDesktop,
              { borderTopColor: hairline },
            ]}
          >
            <View style={styles.faqLeft}>
              <Text style={[styles.h2, isDesktop && styles.h2Desktop, { color: primaryText }]}>
                {selectedTopic ? TOPIC_LABELS[selectedTopic] : 'Popular questions'}
              </Text>
              <Text style={[styles.bodyLead, { color: secondaryText }]}>
                Showing {filteredArticles.length}{' '}
                {filteredArticles.length === 1 ? 'answer' : 'answers'}
                {cleanQuery ? ` for "${query.trim()}"` : ''}.
              </Text>

              {(selectedTopic || cleanQuery || roleFilter !== 'all') && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleResetFilters}
                  style={[styles.resetLinkBtn, webStyle({ cursor: 'pointer' })]}
                >
                  <Text style={[styles.resetLinkTxt, { color: primaryText }]}>
                    Show all topics
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.faqRight}>
              {filteredArticles.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: softBg, borderColor: hairline }]}>
                  <Text style={[styles.h3, { color: primaryText }]}>No matching answers</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText, textAlign: 'center' }]}>
                    Try another keyword or clear your filters to browse all topics.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.pillPrimarySm,
                      { marginTop: 16 },
                      webStyle({ cursor: 'pointer' }),
                    ]}
                    onPress={handleResetFilters}
                  >
                    <Text style={styles.pillPrimarySmTxt}>Clear filters</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                filteredArticles.map((item, idx) => {
                  const isOpen = openArticleId === item.id;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.faqItem,
                        { borderBottomColor: hairline },
                        idx === 0 && { borderTopWidth: 1, borderTopColor: hairline },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.75}
                        style={[styles.faqTrigger, webStyle({ cursor: 'pointer' })]}
                        onPress={() => setOpenArticleId(isOpen ? null : item.id)}
                      >
                        <View style={{ flex: 1, paddingRight: 12 }}>
                          {!selectedTopic && (
                            <Text style={[styles.faqTopicTag, { color: accentLabel }]}>
                              {TOPIC_LABELS[item.topic]}
                            </Text>
                          )}
                          <Text style={[styles.faqQ, { color: primaryText }]}>{item.q}</Text>
                        </View>
                        <ThinIcon name={isOpen ? 'minus' : 'plus'} color={primaryText} size={18} />
                      </TouchableOpacity>

                      {isOpen && (
                        <View style={styles.faqBody}>
                          <Text style={[styles.faqA, { color: secondaryText }]}>{item.a}</Text>
                          {item.action && (
                            <TouchableOpacity
                              activeOpacity={0.75}
                              onPress={() => router.push(item.action!.route as any)}
                              style={[styles.articleActionBtn, webStyle({ cursor: 'pointer' })]}
                            >
                              <Text style={[styles.articleActionTxt, { color: primaryText }]}>
                                {item.action.label}
                              </Text>
                              <ThinIcon name="arrowRight" color={primaryText} size={14} />
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          </View>

          {/* 4. Quick Action Shortcuts */}
          <View style={styles.section}>
            {renderGrid(
              [
                {
                  title: 'Post a job',
                  sub: 'Free for buyers. Get quotes from local pros.',
                  cta: 'Create job brief →',
                  route: '/post-brief',
                },
                {
                  title: 'Become a provider',
                  sub: 'List your skills, areas, and fixed packages.',
                  cta: 'Set up profile →',
                  route: '/become-seller',
                },
                {
                  title: 'Promote your services',
                  sub: 'Manage banners, featured spots, and open slots.',
                  cta: 'Open Ads Manager →',
                  route: '/my-ads',
                },
              ].map((card) => (
                <TouchableOpacity
                  key={card.title}
                  activeOpacity={0.85}
                  onPress={() => router.push(card.route as any)}
                  style={[
                    styles.quickLinkCard,
                    { backgroundColor: softBg, borderColor: hairline },
                    webStyle({ cursor: 'pointer' }),
                  ]}
                >
                  <Text style={[styles.h3, { color: primaryText }]}>{card.title}</Text>
                  <Text style={[styles.bodyMuted, { color: secondaryText }]}>{card.sub}</Text>
                  <Text style={[styles.quickCtaTxt, { color: primaryText }]}>{card.cta}</Text>
                </TouchableOpacity>
              )),
              isTablet ? 3 : 1,
              18
            )}
          </View>

          {/* 5. Still Need Help Bottom CTA */}
          <View style={[styles.bottomCta, isTablet && styles.bottomCtaRow]}>
            <View style={{ flex: 1 }}>
              <View style={styles.ctaIconRow}>
                <ThinIcon name="message" color="#FDCB02" size={20} />
                <Text style={styles.ctaEyebrow}>SUPPORT</Text>
              </View>
              <Text style={styles.bottomCtaTitle}>Still need help?</Text>
              <Text style={styles.bottomCtaSub}>
                Sign in and message our support team from your Profile.
              </Text>
            </View>
            <View style={styles.ctaBtnRow}>
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.pillPrimary, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/(tabs)/two')}
              >
                <Text style={styles.pillPrimaryTxt}>Open Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.pillOutlineLight, webStyle({ cursor: 'pointer' })]}
                onPress={() => router.push('/(tabs)/search')}
              >
                <Text style={styles.pillOutlineLightTxt}>Browse services</Text>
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
    gap: 16,
  },
  topLeftGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  topRightGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  brandMark: { fontFamily: FONT_SANS, fontSize: 23, fontWeight: '700', letterSpacing: -0.9 },
  topDivider: { width: 1, height: 18 },
  backLink: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },
  topTextBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  topTextBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500' },

  scrollBody: { paddingTop: 28, paddingBottom: 96 },

  // Hero
  heroSurface: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: 'center',
  },
  heroSurfaceDesktop: {
    paddingHorizontal: 56,
    paddingVertical: 64,
  },
  heroLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', marginBottom: 12 },
  heroH1: {
    fontFamily: FONT_SANS,
    fontSize: 36,
    fontWeight: '500',
    lineHeight: 40,
    letterSpacing: -1.2,
    textAlign: 'center',
    marginBottom: 14,
  },
  heroH1Desktop: { fontSize: 54, lineHeight: 58, letterSpacing: -1.9, marginBottom: 16 },
  heroLead: {
    fontFamily: FONT_SANS,
    fontSize: 16.5,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 520,
    marginBottom: 28,
  },

  searchBar: {
    width: '100%',
    maxWidth: 620,
    height: 54,
    borderRadius: 999,
    borderWidth: 1.25,
    paddingLeft: 20,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchInput: { fontFamily: FONT_SANS, flex: 1, fontSize: 15, paddingVertical: 0 },
  clearBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  clearBtnTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500' },

  popularRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
  },
  popularLabel: { fontFamily: FONT_SANS, fontSize: 13, marginRight: 2 },
  popularChip: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  popularChipTxt: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '500' },

  softShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  cardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },

  // Buttons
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

  // Sections & Typography
  section: { marginTop: 56 },
  sectionDesktop: { marginTop: 76 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  sectionHeaderStack: { flexDirection: 'column', alignItems: 'flex-start', gap: 14 },
  h2: {
    fontFamily: FONT_SANS,
    fontSize: 28,
    fontWeight: '500',
    lineHeight: 34,
    letterSpacing: -0.8,
    marginBottom: 16,
  },
  h2Desktop: { fontSize: 38, lineHeight: 44, letterSpacing: -1.2, marginBottom: 20 },
  h3: { fontFamily: FONT_SANS, fontSize: 19, fontWeight: '500', letterSpacing: -0.3 },
  bodyLead: { fontFamily: FONT_SANS, fontSize: 15.5, lineHeight: 23, marginTop: -6 },
  bodyMuted: { fontFamily: FONT_SANS, fontSize: 14, lineHeight: 21, marginTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },

  // Role toggle
  toggleTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  togglePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  toggleTxt: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '500' },

  // Topic Cards
  topicCard: { borderRadius: 16, padding: 24 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },

  // FAQ
  faqSection: { marginTop: 56, paddingTop: 40, borderTopWidth: 1, gap: 24 },
  faqSectionDesktop: { marginTop: 76, paddingTop: 52, flexDirection: 'row', gap: 56 },
  faqLeft: { flex: 0.72, minWidth: 0 },
  faqRight: { flex: 1.28, minWidth: 0 },
  resetLinkBtn: { alignSelf: 'flex-start', marginTop: 14 },
  resetLinkTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  faqItem: { borderBottomWidth: 1 },
  faqTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    gap: 12,
  },
  faqTopicTag: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.1,
  },
  faqQ: { fontFamily: FONT_SANS, fontSize: 17.5, fontWeight: '500', letterSpacing: -0.3, lineHeight: 24 },
  faqBody: { paddingBottom: 20, gap: 12 },
  faqA: { fontFamily: FONT_SANS, fontSize: 15, lineHeight: 23 },
  articleActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  articleActionTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  // Quick links
  quickLinkCard: { borderRadius: 16, borderWidth: 1, padding: 24, gap: 4 },
  quickCtaTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 14,
    textDecorationLine: 'underline',
  },

  // Bottom CTA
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
  ctaIconRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  ctaEyebrow: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '700',
    color: '#FDCB02',
    letterSpacing: 0.8,
  },
  bottomCtaTitle: {
    fontFamily: FONT_SANS,
    fontSize: 30,
    fontWeight: '500',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  bottomCtaSub: { fontFamily: FONT_SANS, fontSize: 15.5, color: '#A1A1AA', marginTop: 6 },
  ctaBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});