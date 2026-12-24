// app/(tabs)/index.tsx (Hero Banner -> Featured Local Providers -> Upwork-Style All 15 Categories Grid -> How It Works -> Upwork-Style Subscription Plans -> Filters, Pro Providers & Service Packages)
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  LocalFeaturedProvidersCarousel,
  RegionalHeroBannerCarousel,
} from '../../components/ads/AdPlacements';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import { supabase } from '../../lib/supabase';
import { FiverrServiceCard, TYPO, useResponsiveUI, useTheme } from '../../theme';

type CategoryIconKey =
  | 'home'
  | 'renovation'
  | 'car'
  | 'truck'
  | 'briefcase'
  | 'code'
  | 'palette'
  | 'sparkles'
  | 'book'
  | 'scissors'
  | 'heartPulse'
  | 'paw'
  | 'leaf'
  | 'shirt'
  | 'key';

const ALL_CATEGORIES: { name: string; iconKey: CategoryIconKey; fallbackEmoji: string }[] = [
  { name: 'Home Services & Cleaning', iconKey: 'home', fallbackEmoji: '🏠' },
  { name: 'Construction & Renovation', iconKey: 'renovation', fallbackEmoji: '🛠️' },
  { name: 'Automotive Services', iconKey: 'car', fallbackEmoji: '🚗' },
  { name: 'Moving & Logistics', iconKey: 'truck', fallbackEmoji: '🚚' },
  { name: 'Business & Professional Services', iconKey: 'briefcase', fallbackEmoji: '💼' },
  { name: 'IT & Digital Technology', iconKey: 'code', fallbackEmoji: '💻' },
  { name: 'Design, Marketing & Creative', iconKey: 'palette', fallbackEmoji: '🎨' },
  { name: 'Events & Entertainment', iconKey: 'sparkles', fallbackEmoji: '✨' },
  { name: 'Education & Coaching', iconKey: 'book', fallbackEmoji: '📚' },
  { name: 'Beauty & Personal Wellness', iconKey: 'scissors', fallbackEmoji: '✂️' },
  { name: 'Healthcare & Caregiving', iconKey: 'heartPulse', fallbackEmoji: '🩺' },
  { name: 'Pet Services', iconKey: 'paw', fallbackEmoji: '🐾' },
  { name: 'Gardening & Outdoor Services', iconKey: 'leaf', fallbackEmoji: '🌿' },
  { name: 'Laundry & Garment Care', iconKey: 'shirt', fallbackEmoji: '👔' },
  { name: 'Rental & Equipment Services', iconKey: 'key', fallbackEmoji: '🔑' },
];

type HowItWorksRole = 'buyers' | 'providers';
type HowItWorksStep = {
  id: string;
  visualKey:
    | 'buyer_start'
    | 'buyer_compare'
    | 'buyer_done'
    | 'provider_start'
    | 'provider_leads'
    | 'provider_grow';
  title: string;
  description: string;
  ctaLabel: string;
  route: string;
};

const HOW_IT_WORKS_STEPS: Record<HowItWorksRole, HowItWorksStep[]> = {
  buyers: [
    {
      id: 'buyer_1',
      visualKey: 'buyer_start',
      title: 'Posting jobs is always free',
      description:
        'Describe what you need in a few steps, or browse trusted local services near you at no cost.',
      ctaLabel: 'Post a job',
      route: '/post-brief',
    },
    {
      id: 'buyer_2',
      visualKey: 'buyer_compare',
      title: 'Compare profiles and quotes',
      description:
        'Check verified licenses, past work photos, and upfront package prices side by side.',
      ctaLabel: 'Browse services',
      route: '/(tabs)/search',
    },
    {
      id: 'buyer_3',
      visualKey: 'buyer_done',
      title: 'Book and pay safely',
      description:
        'Chat in-app or message Pro providers straight on WhatsApp, with 7-day payment hold on packages.',
      ctaLabel: 'Explore packages',
      route: '/service-list',
    },
  ],
  providers: [
    {
      id: 'provider_1',
      visualKey: 'provider_start',
      title: 'Create your free profile',
      description:
        'List your skills, service areas, and working hours so nearby customers can find you easily.',
      ctaLabel: 'Create profile',
      route: '/become-seller',
    },
    {
      id: 'provider_2',
      visualKey: 'provider_leads',
      title: 'Get direct job inquiries',
      description:
        'Reply to posted jobs and buyer messages, or upgrade to Pro to unlock your direct WhatsApp button.',
      ctaLabel: 'View Pro plans',
      route: '/upgrade-pro',
    },
    {
      id: 'provider_3',
      visualKey: 'provider_grow',
      title: 'Stand out and grow faster',
      description:
        'Showcase approved work photos, earn a verified badge, or boost your banner on the Home screen.',
      ctaLabel: 'Open Ads Manager',
      route: '/my-ads',
    },
  ],
};

const PLAN_FEATURES = {
  free: [
    { lead: 'Provider profile', detail: 'list your skills, service areas, and working hours' },
    { lead: 'Service packages', detail: 'publish fixed-price offers for local buyers to book' },
    { lead: 'In-app messaging', detail: 'chat with customers and reply to job requests' },
    { lead: 'Job board access', detail: 'browse incoming jobs across Malaysia & Singapore' },
    { lead: 'Optional ad boosts', detail: 'promote your listing anytime in My Ads Manager' },
  ],
  pro: [
    { lead: 'WhatsApp Direct', detail: 'show your WhatsApp button and phone number on your page' },
    { lead: 'Portfolio gallery', detail: 'display up to 6 approved work photos and 5 video links' },
    { lead: 'Social & website links', detail: 'connect your Website, Facebook, Instagram, and TikTok' },
    { lead: 'Verified license badge', detail: 'submit SSM, ACRA, or CIDB documents for review' },
    { lead: 'Pro badge & visibility', detail: 'stand out in search results and featured sections' },
  ],
};

const QUICK_FILTERS = [
  { id: 'all', label: 'All Services' },
  { id: 'pro', label: 'Pro Direct' },
  { id: 'verified', label: 'Verified License' },
  { id: 'Johor', label: 'Johor' },
  { id: 'Kuala Lumpur', label: 'KL & Selangor' },
  { id: 'Singapore', label: 'Singapore' },
];

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_SVCS = '5min_cache_home_services_v2';
const CACHE_KEY_PRO_PROVIDERS = '5min_cache_pro_providers_v1';

// Safely ensure CatDoesStore preserves subscribe/setRole so tab layout never crashes
const ensureCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
    g.CatDoesStore = {};
  }
  if (!g.CatDoesStore.role) g.CatDoesStore.role = 'buyer';
  if (!Array.isArray(g.CatDoesStore.listeners)) g.CatDoesStore.listeners = [];
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(newRole: 'buyer' | 'seller') {
      this.role = newRole;
      (this.listeners || []).forEach((l: any) => {
        try {
          l(newRole);
        } catch {}
      });
    };
  }
  if (typeof g.CatDoesStore.subscribe !== 'function') {
    g.CatDoesStore.subscribe = function subscribe(listener: any) {
      if (!Array.isArray(this.listeners)) this.listeners = [];
      this.listeners.push(listener);
      return () => {
        this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
      };
    };
  }
  return g.CatDoesStore;
};

const readInitialCache = (key: string) => {
  const store = ensureCatDoesStore();
  if (store[key]) return store[key];
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        store[key] = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
};

const writeCache = (key: string, data: any) => {
  const store = ensureCatDoesStore();
  store[key] = data;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
};

function ThinCheckIcon({ color, size = 15 }: { color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 1, fontWeight: '700', lineHeight: size + 3 }}>✓</Text>;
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
      style: { display: 'block', flexShrink: 0, marginTop: 2 },
    },
    createElement('path' as any, { d: 'M20 6L9 17l-5-5' })
  );
}

// Minimal thin-line outline icons (Upwork style) rendered via inline SVG on Web
function CategoryOutlineIcon({
  iconKey,
  fallbackEmoji,
  color,
  size = 24,
}: {
  iconKey: CategoryIconKey;
  fallbackEmoji: string;
  color: string;
  size?: number;
}) {
  if (Platform.OS !== 'web') {
    return <Text style={{ fontSize: size - 2, lineHeight: size + 2 }}>{fallbackEmoji}</Text>;
  }

  const p = (d: string, key: string) => createElement('path' as any, { key, d });
  const c = (cx: number, cy: number, r: number, key: string, fill = 'none') =>
    createElement('circle' as any, { key, cx, cy, r, fill });
  const rect = (x: number, y: number, w: number, h: number, rx: number, key: string) =>
    createElement('rect' as any, { key, x, y, width: w, height: h, rx });

  let children: any[] = [];
  switch (iconKey) {
    case 'home':
      children = [
        p('M3 10.5L12 3l9 7.5', '1'),
        p('M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5', '2'),
        p('M9 21v-6h6v6', '3'),
      ];
      break;
    case 'renovation':
      children = [
        p(
          'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.6 6.6a2 2 0 1 1-2.8-2.8l6.6-6.6a5.5 5.5 0 0 1 7.4-7.4l-3.3 2.9z',
          '1'
        ),
      ];
      break;
    case 'car':
      children = [
        p('M5 12l2-5h10l2 5', '1'),
        p('M3 12h18v5a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z', '2'),
        c(7, 14.5, 0.9, '3', color),
        c(17, 14.5, 0.9, '4', color),
      ];
      break;
    case 'truck':
      children = [
        p('M1 5h14v11H1z', '1'),
        p('M15 9h4l4 4v3h-8V9z', '2'),
        c(5.5, 18.5, 2, '3'),
        c(18.5, 18.5, 2, '4'),
      ];
      break;
    case 'briefcase':
      children = [
        rect(2, 7, 20, 14, 2, '1'),
        p('M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2', '2'),
        p('M2 12h20', '3'),
      ];
      break;
    case 'code':
      children = [
        p('M16 18l6-6-6-6', '1'),
        p('M8 6l-6 6 6 6', '2'),
        p('M14.5 4l-5 16', '3'),
      ];
      break;
    case 'palette':
      children = [
        p(
          'M12 22C6.5 22 2 17.5 2 12S6.5 2 12 2s10 4 10 9c0 2.2-1.8 4-4 4h-1.8c-.9 0-1.6.7-1.6 1.6 0 .4.2.8.4 1.1.3.3.5.7.5 1.2 0 .6-.5 1.1-1.1 1.1H12z',
          '1'
        ),
        c(8.5, 10.5, 0.9, '2', color),
        c(11.5, 7.5, 0.9, '3', color),
        c(15.5, 8.5, 0.9, '4', color),
        c(16.5, 12, 0.9, '5', color),
      ];
      break;
    case 'sparkles':
      children = [
        p('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', '1'),
        p('M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z', '2'),
        p('M5 3l.7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3z', '3'),
      ];
      break;
    case 'book':
      children = [
        p('M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z', '1'),
        p('M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z', '2'),
      ];
      break;
    case 'scissors':
      children = [
        c(6, 6, 3, '1'),
        c(6, 18, 3, '2'),
        p('M20 4L8.1 15.9', '3'),
        p('M14.5 14.5L20 20', '4'),
        p('M8.1 8.1L12 12', '5'),
      ];
      break;
    case 'heartPulse':
      children = [
        p(
          'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
          '1'
        ),
        p('M3.5 12h4l1.8-3 2.7 6 1.8-3H18', '2'),
      ];
      break;
    case 'paw':
      children = [
        c(6.5, 9, 1.6, '1'),
        c(10.2, 5.5, 1.6, '2'),
        c(13.8, 5.5, 1.6, '3'),
        c(17.5, 9, 1.6, '4'),
        p(
          'M12 11.5c-2.8 0-5 2.2-5 4.8 0 1.6 1.2 2.7 2.8 2.7 1 0 1.6-.4 2.2-.4s1.2.4 2.2.4c1.6 0 2.8-1.1 2.8-2.7 0-2.6-2.2-4.8-5-4.8z',
          '5'
        ),
      ];
      break;
    case 'leaf':
      children = [
        p('M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z', '1'),
        p('M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12', '2'),
      ];
      break;
    case 'shirt':
      children = [
        p(
          'M20.4 3.5L16 2a4 4 0 0 1-8 0L3.6 3.5a1 1 0 0 0-.6 1.2l1.3 4.1a1 1 0 0 0 1.2.6L7 9v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9l1.5.4a1 1 0 0 0 1.2-.6L21 4.7a1 1 0 0 0-.6-1.2z',
          '1'
        ),
      ];
      break;
    case 'key':
      children = [
        c(7.5, 15.5, 4.5, '1'),
        p('M10.7 12.3L20 3', '2'),
        p('M16 7l2.5 2.5', '3'),
        p('M18.5 4.5L21 7', '4'),
      ];
      break;
  }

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
    children
  );
}

// Self-contained, brand-consistent visual banners for each "How it works" card (no external image links)
function HowItWorksVisual({ visualKey }: { visualKey: HowItWorksStep['visualKey'] }) {
  if (visualKey === 'buyer_start') {
    return (
      <View
        style={[
          styles.hiwArtBase,
          { backgroundColor: '#FEF08A' },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 26% 32%, #FDE047 0%, transparent 56%), radial-gradient(circle at 78% 72%, #FEF9C3 0%, transparent 58%), linear-gradient(135deg, #FEF08A 0%, #FFFBEB 55%, #FDE68A 100%)',
              } as any)
            : null,
        ]}
      >
        <View style={styles.hiwBrandCenter}>
          <Text style={styles.hiwBrandWord}>
            5minute<Text style={{ color: '#CA8A04' }}>.</Text>
          </Text>
          <Text style={styles.hiwBrandCaption}>Get started</Text>
        </View>
      </View>
    );
  }

  if (visualKey === 'buyer_compare') {
    return (
      <View
        style={[
          styles.hiwArtBase,
          { backgroundColor: '#18181B' },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 80% 18%, rgba(253,203,2,0.22), transparent 50%), linear-gradient(135deg, #111114 0%, #1E1E24 100%)',
              } as any)
            : null,
        ]}
      >
        <View style={styles.hiwMockStack}>
          <View style={styles.hiwMockCardLight}>
            <View style={styles.hiwMockAvatarGold}>
              <Text style={styles.hiwMockAvatarTxtDark}>MC</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hiwMockTitleDark} numberOfLines={1}>
                Master Cool Aircond
              </Text>
              <Text style={styles.hiwMockSubDark} numberOfLines={1}>
                ★ 4.9 · ✓ Verified Pro
              </Text>
            </View>
            <Text style={styles.hiwMockPriceDark}>MYR 120</Text>
          </View>

          <View style={[styles.hiwMockCardLight, { opacity: 0.9, transform: [{ translateX: 8 }] }]}>
            <View style={styles.hiwMockAvatarDark}>
              <Text style={styles.hiwMockAvatarTxtGold}>CP</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hiwMockTitleDark} numberOfLines={1}>
                CleanPro Home JB
              </Text>
              <Text style={styles.hiwMockSubDark} numberOfLines={1}>
                ★ 4.8 · 180+ jobs
              </Text>
            </View>
            <Text style={styles.hiwMockPriceDark}>MYR 95</Text>
          </View>
        </View>
      </View>
    );
  }

  if (visualKey === 'buyer_done') {
    return (
      <View
        style={[
          styles.hiwArtBase,
          { backgroundColor: '#F4F4F5' },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 18% 82%, rgba(34,197,94,0.16), transparent 52%), radial-gradient(circle at 86% 20%, rgba(253,203,2,0.20), transparent 50%), linear-gradient(135deg, #F8FAFC 0%, #EFEFF1 100%)',
              } as any)
            : null,
        ]}
      >
        <View style={styles.hiwStatusCard}>
          <View style={styles.hiwStatusTop}>
            <View style={styles.hiwCheckCircle}>
              <Text style={styles.hiwCheckMark}>✓</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hiwMockTitleDark}>Booking confirmed</Text>
              <Text style={styles.hiwMockSubDark}>7-day payment protection</Text>
            </View>
          </View>
          <View style={styles.hiwStatusBadgesRow}>
            <View style={styles.hiwWaPill}>
              <Text style={styles.hiwWaPillTxt}>WhatsApp Direct</Text>
            </View>
            <View style={styles.hiwNeutralPill}>
              <Text style={styles.hiwNeutralPillTxt}>In-app chat</Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (visualKey === 'provider_start') {
    return (
      <View
        style={[
          styles.hiwArtBase,
          { backgroundColor: '#141417' },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 76% 24%, rgba(253,203,2,0.28), transparent 54%), radial-gradient(circle at 22% 84%, rgba(253,203,2,0.12), transparent 50%), linear-gradient(135deg, #101012 0%, #1C1B17 100%)',
              } as any)
            : null,
        ]}
      >
        <View style={styles.hiwBrandCenter}>
          <View style={styles.hiwProBadgeTop}>
            <Text style={styles.hiwProBadgeTopTxt}>FOR PROVIDERS</Text>
          </View>
          <Text style={[styles.hiwBrandWord, { color: '#FFFFFF' }]}>
            5minute<Text style={{ color: '#FDCB02' }}>.</Text>
          </Text>
          <Text style={[styles.hiwBrandCaption, { color: '#D4D4D8' }]}>Free to list</Text>
        </View>
      </View>
    );
  }

  if (visualKey === 'provider_leads') {
    return (
      <View
        style={[
          styles.hiwArtBase,
          { backgroundColor: '#F4F4F5' },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 82% 24%, rgba(37,211,102,0.18), transparent 52%), linear-gradient(135deg, #F4F4F5 0%, #FEFCE8 100%)',
              } as any)
            : null,
        ]}
      >
        <View style={styles.hiwStatusCard}>
          <View style={styles.hiwLeadTagRow}>
            <View style={styles.hiwLeadPill}>
              <Text style={styles.hiwLeadPillTxt}>NEW JOB LEAD</Text>
            </View>
            <Text style={styles.hiwMockSubDark}>Just now</Text>
          </View>
          <Text style={[styles.hiwMockTitleDark, { marginTop: 6 }]} numberOfLines={1}>
            3-Unit Aircond Chemical Wash
          </Text>
          <Text style={[styles.hiwMockSubDark, { marginTop: 2 }]} numberOfLines={1}>
            📍 Johor Bahru · Fixed budget
          </Text>
          <View style={[styles.hiwWaPill, { alignSelf: 'flex-start', marginTop: 10 }]}>
            <Text style={styles.hiwWaPillTxt}>Reply on WhatsApp</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.hiwArtBase,
        { backgroundColor: '#18181B' },
        Platform.OS === 'web'
          ? ({
              backgroundImage:
                'radial-gradient(circle at 24% 26%, rgba(253,203,2,0.22), transparent 52%), linear-gradient(135deg, #16161A 0%, #221F16 100%)',
            } as any)
          : null,
      ]}
    >
      <View style={styles.hiwGrowCard}>
        <View style={styles.hiwLeadTagRow}>
          <View style={styles.hiwProBadgeTop}>
            <Text style={styles.hiwProBadgeTopTxt}>TOP BANNER</Text>
          </View>
          <Text style={styles.hiwGrowBadgeTxt}>✓ Verified</Text>
        </View>
        <View style={styles.hiwBarsRow}>
          <View style={[styles.hiwBar, { height: 20, opacity: 0.4 }]} />
          <View style={[styles.hiwBar, { height: 30, opacity: 0.55 }]} />
          <View style={[styles.hiwBar, { height: 26, opacity: 0.65 }]} />
          <View style={[styles.hiwBar, { height: 42, opacity: 0.85 }]} />
          <View style={[styles.hiwBar, { height: 52, backgroundColor: '#FDCB02' }]} />
        </View>
        <Text style={styles.hiwGrowCaption}>5 prime Home banner slots</Text>
      </View>
    </View>
  );
}

// Upwork-style "How it works" interactive 3-column section
function HowItWorksSection({
  isDark,
  colors,
  viewportWidth,
}: {
  isDark: boolean;
  colors: any;
  viewportWidth: number;
}) {
  const isThreeCol = viewportWidth >= 860;
  const isNarrow = viewportWidth < 640;

  const [roleTab, setRoleTab] = useState<HowItWorksRole>('buyers');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const steps = HOW_IT_WORKS_STEPS[roleTab];

  useEffect(() => {
    setActiveIndex(0);
  }, [roleTab]);

  useEffect(() => {
    if (!isPlaying || isHovered) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % 3);
    }, 5500);
    return () => clearInterval(timer);
  }, [isPlaying, isHovered]);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#52525B';

  const cardNodes = steps.map((step, idx) => {
    const isActive = idx === activeIndex;
    const hoverProps =
      Platform.OS === 'web'
        ? ({
            onMouseEnter: () => {
              setIsHovered(true);
              setActiveIndex(idx);
            },
            onMouseLeave: () => setIsHovered(false),
          } as any)
        : {};

    return (
      <View
        key={step.id}
        style={[
          styles.hiwCardCol,
          Platform.OS !== 'web' && isThreeCol ? { width: '31.6%' } : null,
        ]}
        {...hoverProps}
      >
        {/* Visual wrapper (pause button sits as a sibling so buttons are never nested) */}
        <View
          style={[
            styles.hiwMediaFrame,
            {
              borderColor: isActive
                ? isDark
                  ? '#FDCB02'
                  : 'rgba(24,24,27,0.18)'
                : isDark
                ? colors.border
                : 'rgba(24,24,27,0.08)',
            },
            !isDark && isActive && styles.hiwMediaShadowActive,
            Platform.OS === 'web'
              ? ({
                  transition: 'transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease',
                  transform: isActive ? [{ translateY: -2 }] : [{ translateY: 0 }],
                } as any)
              : null,
          ]}
        >
          <Pressable
            onPress={() => setActiveIndex(idx)}
            style={styles.hiwMediaPress}
            accessibilityRole="button"
            accessibilityLabel={`Step ${idx + 1}: ${step.title}`}
          >
            <HowItWorksVisual visualKey={step.visualKey} />
          </Pressable>

          {isActive && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.hiwPauseBtn}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause auto preview' : 'Play auto preview'}
              onPress={() => setIsPlaying((prev) => !prev)}
            >
              <Text style={styles.hiwPauseTxt}>{isPlaying ? '❚❚' : '▶'}</Text>
            </TouchableOpacity>
          )}
        </View>

        <Pressable onPress={() => setActiveIndex(idx)} style={styles.hiwTitlePress}>
          <Text
            style={[
              styles.hiwCardTitle,
              isThreeCol && styles.hiwCardTitleDesktop,
              { color: primaryText },
            ]}
          >
            {step.title}
          </Text>
        </Pressable>

        {isActive && (
          <View style={styles.hiwRevealBody}>
            <Text style={[styles.hiwCardDesc, { color: secondaryText }]}>{step.description}</Text>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.hiwCtaBtn}
              onPress={() => router.push(step.route as any)}
            >
              <Text style={styles.hiwCtaTxt}>{step.ctaLabel}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  });

  return (
    <View style={styles.hiwSection}>
      <View style={[styles.hiwHeaderRow, isNarrow && styles.hiwHeaderRowNarrow]}>
        <Text
          style={[
            styles.upworkSectionHeading,
            viewportWidth >= 1024 && styles.upworkSectionHeadingDesktop,
            { color: primaryText, marginBottom: 0 },
          ]}
        >
          How it works
        </Text>

        {/* Segmented pill toggle */}
        <View
          style={[
            styles.hiwToggleTrack,
            {
              backgroundColor: isDark ? '#27272A' : '#F3F4F6',
              borderColor: isDark ? '#3F3F46' : '#E5E7EB',
            },
          ]}
        >
          {(
            [
              { key: 'buyers', label: 'For buyers' },
              { key: 'providers', label: 'For providers' },
            ] as { key: HowItWorksRole; label: string }[]
          ).map((tab) => {
            const selected = roleTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.85}
                style={[
                  styles.hiwTogglePill,
                  selected && {
                    backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                    borderColor: isDark ? '#FDCB02' : '#D4D4D8',
                    borderWidth: 1,
                  },
                  selected && !isDark && styles.hiwTogglePillShadow,
                ]}
                onPress={() => setRoleTab(tab.key)}
              >
                <Text
                  style={[
                    styles.hiwToggleTxt,
                    {
                      color: selected
                        ? isDark
                          ? '#FDCB02'
                          : '#18181B'
                        : isDark
                        ? '#A1A1AA'
                        : '#62646A',
                    },
                    selected && { fontWeight: '700' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {Platform.OS === 'web' && isThreeCol ? (
        createElement(
          'div' as any,
          {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '22px',
              width: '100%',
              boxSizing: 'border-box',
              alignItems: 'start',
            },
          },
          cardNodes
        )
      ) : (
        <View
          style={{
            flexDirection: isThreeCol ? 'row' : 'column',
            justifyContent: isThreeCol ? 'space-between' : 'flex-start',
            gap: 20,
          }}
        >
          {cardNodes}
        </View>
      )}
    </View>
  );
}

// Upwork-style centered 2-column Subscription Plans section (Free vs Pro Plan)
function SubscriptionPlansSection({
  isDark,
  colors,
  viewportWidth,
}: {
  isDark: boolean;
  colors: any;
  viewportWidth: number;
}) {
  const isTwoCol = viewportWidth >= 768;
  const isDesktop = viewportWidth >= 1024;
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#52525B';
  const dividerColor = isDark ? colors.border : '#EFEFEF';
  const checkColor = isDark ? '#FDCB02' : '#18181B';

  const backdropWebStyle =
    Platform.OS === 'web'
      ? isDark
        ? ({
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(253,203,2,0.04) 0px, rgba(253,203,2,0.04) 1px, transparent 1px, transparent 14px), radial-gradient(circle at 68% 36%, rgba(253,203,2,0.12), transparent 58%), linear-gradient(180deg, #17171A 0%, #0F0F12 100%)',
          } as any)
        : ({
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(253,203,2,0.065) 0px, rgba(253,203,2,0.065) 1px, transparent 1px, transparent 14px), radial-gradient(circle at 68% 36%, rgba(253,203,2,0.14), transparent 58%), linear-gradient(180deg, #FFFDF5 0%, #FFFFFF 100%)',
          } as any)
      : null;

  return (
    <View style={styles.subSection}>
      {/* Soft tinted striped backdrop spanning behind heading and upper half of cards */}
      <View
        pointerEvents="none"
        style={[
          styles.subBackdrop,
          {
            height: isTwoCol ? 280 : 210,
            backgroundColor: isDark ? '#17171A' : '#FFFDF5',
            borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(24,24,27,0.05)',
          },
          backdropWebStyle,
        ]}
      />

      <View style={styles.subContentInner}>
        <Text
          style={[
            styles.subHeading,
            isDesktop && styles.subHeadingDesktop,
            { color: primaryText },
          ]}
        >
          Choose your provider plan
        </Text>
        <Text style={[styles.subSubtitle, { color: secondaryText }]}>
          Free for buyers. Flexible plans built for local providers.
        </Text>

        <View style={[styles.subCardsGrid, isTwoCol && styles.subCardsGridTwoCol]}>
          {/* Left Card: Free Plan */}
          <View
            style={[
              styles.subCard,
              !isTwoCol && styles.subCardMobile,
              {
                backgroundColor: isDark ? colors.surface : '#FFFFFF',
                borderColor: isDark ? colors.border : '#E5E7EB',
              },
              !isDark && styles.subCardShadow,
            ]}
          >
            <View>
              <Text style={[styles.subPlanName, { color: primaryText }]}>Free</Text>
              <Text style={[styles.subPlanTagline, { color: secondaryText }]}>
                For getting started and listing your services
              </Text>
              <View style={styles.subPriceRow}>
                <Text style={[styles.subPriceNum, { color: primaryText }]}>MYR 0</Text>
                <Text style={[styles.subPriceUnit, { color: secondaryText }]}>forever</Text>
              </View>
              <Text style={[styles.subPlanDesc, { color: secondaryText }]}>
                Create a clean profile and connect with local customers — no commitment needed.
              </Text>

              <View style={[styles.subDivider, { backgroundColor: dividerColor }]} />

              <Text style={[styles.subListHeading, { color: primaryText }]}>Free includes:</Text>
              <View style={styles.subFeatureList}>
                {PLAN_FEATURES.free.map((item) => (
                  <View key={item.lead} style={styles.subFeatureRow}>
                    <ThinCheckIcon color={isDark ? '#A1A1AA' : '#52525B'} />
                    <Text style={[styles.subFeatureTxt, { color: secondaryText }]}>
                      <Text style={[styles.subFeatureLead, { color: primaryText }]}>
                        {item.lead}
                      </Text>{' '}
                      — {item.detail}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.subBtnOutline,
                {
                  borderColor: isDark ? '#52525B' : '#18181B',
                  backgroundColor: 'transparent',
                },
              ]}
              onPress={() => router.push('/become-seller')}
            >
              <Text style={[styles.subBtnOutlineTxt, { color: primaryText }]}>
                Get started for free
              </Text>
            </TouchableOpacity>
          </View>

          {/* Right Card: Pro Plan (Highlighted) */}
          <View
            style={[
              styles.subCard,
              !isTwoCol && styles.subCardMobile,
              styles.subCardPro,
              {
                backgroundColor: isDark ? colors.surface : '#FFFFFF',
                borderColor: '#FDCB02',
              },
              !isDark && styles.subCardProShadow,
              Platform.OS === 'web'
                ? ({
                    boxShadow: isDark
                      ? '0 10px 28px rgba(0,0,0,0.45)'
                      : '0 8px 26px rgba(253,203,2,0.16), 0 2px 10px rgba(24,24,27,0.05)',
                  } as any)
                : null,
            ]}
          >
            {/* Flush top-right POPULAR corner badge (Upwork style) */}
            <View style={styles.subPopularBadge}>
              <Text style={styles.subPopularBadgeTxt}>POPULAR</Text>
            </View>

            <View>
              <Text style={[styles.subPlanName, { color: primaryText }]}>Pro Plan</Text>
              <Text style={[styles.subPlanTagline, { color: secondaryText }]}>
                For active pros who want direct leads and trust
              </Text>
              <View style={styles.subPriceRow}>
                <Text style={[styles.subPriceNum, { color: primaryText }]}>MYR 49</Text>
                <Text style={[styles.subPriceUnit, { color: secondaryText }]}>/ month</Text>
              </View>
              <Text style={[styles.subYearlyNote, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                Or MYR 468 / year — save 20%
              </Text>

              <View style={[styles.subDivider, { backgroundColor: dividerColor }]} />

              <Text style={[styles.subListHeading, { color: primaryText }]}>
                Everything in Free, plus:
              </Text>
              <View style={styles.subFeatureList}>
                {PLAN_FEATURES.pro.map((item) => (
                  <View key={item.lead} style={styles.subFeatureRow}>
                    <ThinCheckIcon color={checkColor} />
                    <Text style={[styles.subFeatureTxt, { color: secondaryText }]}>
                      <Text style={[styles.subFeatureLead, { color: primaryText }]}>
                        {item.lead}
                      </Text>{' '}
                      — {item.detail}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.subBtnSolid}
              onPress={() => router.push('/upgrade-pro')}
            >
              <Text style={styles.subBtnSolidTxt}>Upgrade to Pro</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();
  const { width: rawWidth } = useWindowDimensions();
  const viewportWidth = rawWidth > 0 ? rawWidth : 390;

  const cachedAds = readInitialCache(CACHE_KEY_ADS);
  const cachedSvcs = readInitialCache(CACHE_KEY_SVCS);
  const cachedPros = readInitialCache(CACHE_KEY_PRO_PROVIDERS);

  const [services, setServices] = useState<any[]>(cachedSvcs || []);
  const [proProviders, setProProviders] = useState<any[]>(cachedPros || []);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [loading, setLoading] = useState(!cachedAds && !cachedSvcs && !cachedPros);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const fetchAllMarketData = async () => {
    try {
      const [servicesRes, adsRes, proProfilesRes] = await Promise.all([
        supabase
          .from('services')
          .select(
            'id, title, category_name, price_lite, image_urls, rating, review_count, status, seller_id, created_at, profiles(full_name, display_name, avatar_url, service_state, country, account_status, is_featured_ad, is_subscribed, license_verified)'
          )
          .order('created_at', { ascending: false })
          .limit(36),
        supabase
          .from('active_ads')
          .select(
            'id, seller_id, seller_name, ad_slot, headline, banner_image_url, has_custom_banner, target_state, target_service_id, whatsapp_number, is_subscribed, expires_at, is_active, created_at'
          )
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('profiles')
          .select(
            'id, display_name, full_name, avatar_url, title, about, services_offered, skills_and_expertise, primary_category, sub_category, service_state, service_areas, country, is_subscribed, license_verified, account_status, created_at'
          )
          .eq('is_subscribed', true)
          .order('created_at', { ascending: false })
          .limit(24),
      ]);

      const validAds = (adsRes.data || []).filter(
        (ad: any) => !ad.expires_at || new Date(ad.expires_at).getTime() >= Date.now()
      );
      setActiveAds(validAds);
      writeCache(CACHE_KEY_ADS, validAds);

      if (!proProfilesRes.error && proProfilesRes.data) {
        const activePros = proProfilesRes.data.filter(
          (p: any) => !!p.is_subscribed && p.account_status !== 'deactivated'
        );
        setProProviders(activePros);
        writeCache(CACHE_KEY_PRO_PROVIDERS, activePros);
      }

      const categorySponsoredSellerIds = new Set(
        validAds.filter((a: any) => a.ad_slot === 'category_top').map((a: any) => a.seller_id)
      );

      if (!servicesRes.error && servicesRes.data) {
        const activeServices = servicesRes.data
          .filter((item: any) => {
            const st = (item.status || 'active').toLowerCase();
            const sellerSuspended = item.profiles?.account_status === 'deactivated';
            return st === 'active' && !sellerSuspended;
          })
          .map((item: any) => ({
            ...item,
            profiles: item.profiles
              ? {
                  ...item.profiles,
                  license_verified:
                    !!item.profiles.is_subscribed && !!item.profiles.license_verified,
                }
              : item.profiles,
            isSponsoredService:
              categorySponsoredSellerIds.has(item.seller_id) || !!item.profiles?.is_featured_ad,
          }))
          .sort((a: any, b: any) => (b.isSponsoredService ? 1 : 0) - (a.isSponsoredService ? 1 : 0));

        setServices(activeServices);
        writeCache(CACHE_KEY_SVCS, activeServices);
      }
    } catch (err) {
      console.error('Home data load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllMarketData();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllMarketData();
  }, []);

  // Filter Pro Providers by active region/verification filter
  const filteredProProviders = proProviders.filter((p) => {
    if (!p.is_subscribed || p.account_status === 'deactivated') return false;
    if (activeFilter === 'verified' && !p.license_verified) return false;
    if (activeFilter === 'Johor') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('johor')) return false;
    }
    if (activeFilter === 'Kuala Lumpur') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('kuala lumpur') && !st.includes('selangor')) return false;
    }
    if (activeFilter === 'Singapore') {
      const st = (p.service_state || p.country || '').toLowerCase();
      if (!st.includes('singapore')) return false;
    }
    return true;
  });

  // Filter Service Packages
  const filteredServices = services.filter((item) => {
    if (activeFilter === 'pro' && !item.profiles?.is_subscribed) return false;
    if (
      activeFilter === 'verified' &&
      (!item.profiles?.is_subscribed || !item.profiles?.license_verified)
    ) {
      return false;
    }
    if (activeFilter === 'Johor') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('johor')) return false;
    }
    if (activeFilter === 'Kuala Lumpur') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('kuala lumpur') && !st.includes('selangor')) return false;
    }
    if (activeFilter === 'Singapore') {
      const st = (item.profiles?.service_state || item.profiles?.country || '').toLowerCase();
      if (!st.includes('singapore')) return false;
    }
    return true;
  });

  const cardWidthPercent = isDesktop ? '23.6%' : isTablet ? '31.8%' : '48%';
  const selectedRegionForAds =
    activeFilter === 'Johor' || activeFilter === 'Kuala Lumpur' || activeFilter === 'Singapore'
      ? activeFilter
      : 'All';

  // Upwork-style category grid: 5x3 on desktop, 3x5 on tablet, 2 cols on mobile
  const catCols = viewportWidth >= 1024 ? 5 : viewportWidth >= 680 ? 3 : 2;
  const catGap = viewportWidth >= 1024 ? 18 : viewportWidth >= 680 ? 14 : 12;
  const catIconColor = isDark ? '#FDCB02' : '#CA8A04';
  const catIconSize = viewportWidth >= 1024 ? 25 : viewportWidth >= 680 ? 23 : 21;

  const categoryNodes = ALL_CATEGORIES.map((cat) => {
    const isHovered = Platform.OS === 'web' && hoveredCat === cat.name;
    const hoverProps =
      Platform.OS === 'web'
        ? ({
            onMouseEnter: () => setHoveredCat(cat.name),
            onMouseLeave: () => setHoveredCat((prev) => (prev === cat.name ? null : prev)),
          } as any)
        : {};

    return (
      <TouchableOpacity
        key={cat.name}
        activeOpacity={0.85}
        style={[
          styles.upworkCatCard,
          viewportWidth >= 1024
            ? styles.upworkCatCardDesktop
            : viewportWidth >= 680
            ? styles.upworkCatCardTablet
            : styles.upworkCatCardMobile,
          Platform.OS !== 'web' && {
            width: catCols === 5 ? '18.4%' : catCols === 3 ? '31.4%' : '48%',
          },
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderColor: isHovered
              ? '#FDCB02'
              : isDark
              ? colors.border
              : '#E5E7EB',
          },
          !isDark && styles.upworkCatShadow,
          Platform.OS === 'web'
            ? ({
                cursor: 'pointer',
                transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
                transform: isHovered ? [{ translateY: -2 }] : [{ translateY: 0 }],
                boxShadow: isHovered
                  ? isDark
                    ? '0 10px 24px rgba(0,0,0,0.45)'
                    : '0 8px 22px rgba(24,24,27,0.09)'
                  : isDark
                  ? 'none'
                  : '0 2px 10px rgba(24,24,27,0.05)',
              } as any)
            : null,
        ]}
        onPress={() =>
          router.push({
            pathname: '/service-list',
            params: { categoryName: encodeURIComponent(cat.name) },
          })
        }
        {...hoverProps}
      >
        <View style={styles.upworkCatIconWrap}>
          <CategoryOutlineIcon
            iconKey={cat.iconKey}
            fallbackEmoji={cat.fallbackEmoji}
            color={catIconColor}
            size={catIconSize}
          />
        </View>
        <Text
          style={[
            styles.upworkCatTitle,
            viewportWidth >= 1024
              ? styles.upworkCatTitleDesktop
              : viewportWidth >= 680
              ? styles.upworkCatTitleTablet
              : styles.upworkCatTitleMobile,
            { color: isDark ? colors.text : '#18181B' },
          ]}
          numberOfLines={3}
        >
          {cat.name}
        </Text>
      </TouchableOpacity>
    );
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
      <View
        style={[
          styles.heroBillboard,
          {
            backgroundColor: isDark ? colors.headerBg : '#FFFFFF',
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerInnerRow}>
          <Text
            style={[
              styles.brandTitle,
              isDesktop && styles.brandTitleDesktop,
              { color: isDark ? colors.brand : '#18181B' },
            ]}
          >
            5minute<Text style={{ color: colors.brand }}>.</Text>
          </Text>
          <Text
            style={[
              styles.heroSlogan,
              isDesktop && styles.heroSloganDesktop,
              { color: isDark ? colors.headerSubtext : '#62646A' },
            ]}
          >
            Find Trusted Local Skilled Workers Near You
          </Text>
        </View>
      </View>

      <InstallPwaBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomSafeSpace }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        {/* 1. Hero Banner Carousel */}
        <RegionalHeroBannerCarousel
          ads={activeAds}
          selectedState={selectedRegionForAds}
          loading={loading}
        />

        <View
          style={[
            styles.innerContent,
            { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' },
          ]}
        >
          {/* 2. Featured Local Providers (right below Hero Banner) */}
          <LocalFeaturedProvidersCarousel ads={activeAds} selectedState={selectedRegionForAds} />

          {/* 3. All 15 Categories (Upwork-style clean rounded card grid) */}
          <View style={styles.allCategoriesSection}>
            <Text
              style={[
                styles.upworkSectionHeading,
                isDesktop && styles.upworkSectionHeadingDesktop,
                { color: isDark ? colors.text : '#18181B' },
              ]}
            >
              Services for every need
            </Text>

            {Platform.OS === 'web' ? (
              createElement(
                'div' as any,
                {
                  style: {
                    display: 'grid',
                    gridTemplateColumns: `repeat(${catCols}, minmax(0, 1fr))`,
                    gap: `${catGap}px`,
                    width: '100%',
                    boxSizing: 'border-box',
                    alignItems: 'stretch',
                  },
                },
                categoryNodes
              )
            ) : (
              <View style={[styles.nativeCatGrid, { gap: catGap }]}>{categoryNodes}</View>
            )}
          </View>

          {/* 4. How It Works (Upwork-style 3-column interactive section) */}
          <HowItWorksSection isDark={isDark} colors={colors} viewportWidth={viewportWidth} />

          {/* 5. Subscription Plans (Upwork-style centered 2-column Free vs Pro section) */}
          <SubscriptionPlansSection isDark={isDark} colors={colors} viewportWidth={viewportWidth} />

          {/* 6. Filter Pills (Applies to both Pro Service Providers & Service Packages) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillsRow}
          >
            {QUICK_FILTERS.map((f) => {
              const isSelected = activeFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  activeOpacity={0.8}
                  onPress={() => setActiveFilter(f.id)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: isSelected ? colors.brand : colors.surfaceMuted,
                      borderColor: isSelected ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillTxt,
                      { color: isSelected ? colors.brandText : colors.textSecondary },
                      isSelected && { fontWeight: '800' },
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* 7. PRO SUBSCRIBER PROVIDERS DIRECT SHOWCASE */}
          {filteredProProviders.length > 0 && (
            <View style={{ marginTop: 6, marginBottom: 18 }}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionMainTitle, { color: colors.text }]}>
                  Pro Service Providers
                </Text>
                <Text style={[styles.proCountHint, { color: colors.textSecondary }]}>
                  Tap card for full profile & WhatsApp
                </Text>
              </View>

              <View>
                {filteredProProviders.map((prov) => (
                  <SubscribedProviderCard key={prov.id} provider={prov} />
                ))}
              </View>
            </View>
          )}

          {/* 8. FIXED-PRICE SERVICE PACKAGES */}
          <View style={[styles.sectionHeaderRow, { marginTop: 8, marginBottom: 12 }]}>
            <Text style={[styles.sectionMainTitle, { color: colors.text }]}>Service Packages</Text>
            <TouchableOpacity onPress={() => router.push('/service-list')}>
              <Text style={[styles.seeAllTxt, { color: colors.text }]}>See All</Text>
            </TouchableOpacity>
          </View>

          {loading && services.length === 0 ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 40 }} />
          ) : filteredServices.length === 0 ? (
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 30, marginBottom: 8 }}>⚡️</Text>
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No services match this filter yet.
              </Text>
              {activeFilter !== 'all' && (
                <TouchableOpacity
                  style={[styles.resetFilterBtn, { backgroundColor: colors.brand }]}
                  onPress={() => setActiveFilter('all')}
                >
                  <Text style={[styles.resetFilterTxt, { color: colors.brandText }]}>
                    Show All Services
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.waterfallGrid}>
              {filteredServices.map((item, idx) => (
                <FiverrServiceCard
                  key={item.id}
                  item={item}
                  index={idx}
                  widthStyle={{ width: cardWidthPercent }}
                  onPress={() =>
                    router.push({ pathname: '/service-detail', params: { id: item.id } })
                  }
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroBillboard: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  headerInnerRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  brandTitleDesktop: {
    fontSize: 28,
  },
  heroSlogan: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 19,
    textAlign: 'center',
  },
  heroSloganDesktop: {
    fontSize: 15,
    lineHeight: 21,
  },

  innerContent: { paddingHorizontal: 16, paddingTop: 22 },

  // Upwork-style All Categories Grid
  allCategoriesSection: {
    marginTop: 12,
    marginBottom: 42,
  },
  upworkSectionHeading: {
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.5,
    marginBottom: 18,
    lineHeight: 28,
  },
  upworkSectionHeadingDesktop: {
    fontSize: 32,
    letterSpacing: -0.8,
    marginBottom: 24,
    lineHeight: 38,
  },
  nativeCatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  upworkCatCard: {
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  upworkCatCardDesktop: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
    minHeight: 160,
  },
  upworkCatCardTablet: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    minHeight: 136,
  },
  upworkCatCardMobile: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
    minHeight: 108,
    borderRadius: 14,
  },
  upworkCatShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  upworkCatIconWrap: {
    marginBottom: 16,
  },
  upworkCatTitle: {
    fontWeight: '500',
    textAlign: 'left',
  },
  upworkCatTitleDesktop: {
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  upworkCatTitleTablet: {
    fontSize: 15,
    lineHeight: 20,
  },
  upworkCatTitleMobile: {
    fontSize: 13.5,
    lineHeight: 18,
  },

  // Upwork-style How It Works Section
  hiwSection: {
    marginBottom: 44,
  },
  hiwHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 22,
  },
  hiwHeaderRowNarrow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 18,
  },
  hiwToggleTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  hiwTogglePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwTogglePillShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  hiwToggleTxt: {
    fontSize: 13.5,
    fontWeight: '500',
  },

  hiwCardCol: {
    minWidth: 0,
  },
  hiwMediaFrame: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  hiwMediaShadowActive: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.09,
    shadowRadius: 18,
    elevation: 4,
  },
  hiwMediaPress: {
    flex: 1,
    width: '100%',
    height: '100%',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwPauseBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 5,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwPauseTxt: {
    fontSize: 10,
    fontWeight: '900',
    color: '#18181B',
    letterSpacing: -0.5,
  },
  hiwTitlePress: {
    marginTop: 14,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwCardTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
    lineHeight: 23,
  },
  hiwCardTitleDesktop: {
    fontSize: 19,
    lineHeight: 25,
  },
  hiwRevealBody: {
    marginTop: 6,
  },
  hiwCardDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 14,
  },
  hiwCtaBtn: {
    backgroundColor: '#FDCB02',
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwCtaTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#18181B',
  },

  // How It Works Custom Visual Cards
  hiwArtBase: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  hiwBrandCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiwBrandWord: {
    fontSize: 34,
    fontWeight: '900',
    color: '#18181B',
    letterSpacing: -1.1,
  },
  hiwBrandCaption: {
    fontSize: 14,
    fontWeight: '600',
    color: '#27272A',
    marginTop: 4,
  },
  hiwProBadgeTop: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 8,
  },
  hiwProBadgeTopTxt: {
    fontSize: 9,
    fontWeight: '900',
    color: '#18181B',
    letterSpacing: 0.5,
  },
  hiwMockStack: {
    width: '100%',
    maxWidth: 270,
    gap: 10,
  },
  hiwMockCardLight: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  hiwMockAvatarGold: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hiwMockAvatarDark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#18181B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hiwMockAvatarTxtDark: { fontSize: 11, fontWeight: '900', color: '#18181B' },
  hiwMockAvatarTxtGold: { fontSize: 11, fontWeight: '900', color: '#FDCB02' },
  hiwMockTitleDark: { fontSize: 12.5, fontWeight: '800', color: '#18181B' },
  hiwMockSubDark: { fontSize: 10.5, fontWeight: '600', color: '#64748B', marginTop: 1 },
  hiwMockPriceDark: { fontSize: 11.5, fontWeight: '900', color: '#15803D' },

  hiwStatusCard: {
    width: '100%',
    maxWidth: 260,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  hiwStatusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hiwCheckCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hiwCheckMark: { fontSize: 16, fontWeight: '900', color: '#15803D' },
  hiwStatusBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  hiwWaPill: {
    backgroundColor: '#25D366',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hiwWaPillTxt: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  hiwNeutralPill: {
    backgroundColor: '#F4F4F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hiwNeutralPillTxt: { fontSize: 10, fontWeight: '700', color: '#3F3F46' },

  hiwLeadTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hiwLeadPill: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#FDCB02',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  hiwLeadPillTxt: { fontSize: 8.5, fontWeight: '900', color: '#854D0E', letterSpacing: 0.3 },

  hiwGrowCard: {
    width: '100%',
    maxWidth: 250,
    backgroundColor: 'rgba(30,30,36,0.92)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 14,
  },
  hiwGrowBadgeTxt: { fontSize: 10.5, fontWeight: '800', color: '#86EFAC' },
  hiwBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    height: 60,
    marginTop: 8,
    marginBottom: 8,
  },
  hiwBar: {
    flex: 1,
    borderRadius: 5,
    backgroundColor: '#F4F4F5',
  },
  hiwGrowCaption: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#A1A1AA',
  },

  // Upwork-style Subscription Plans Section
  subSection: {
    position: 'relative',
    marginBottom: 42,
    paddingTop: 34,
    paddingBottom: 6,
  },
  subBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderRadius: 24,
    borderWidth: 1,
  },
  subContentInner: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 14,
    zIndex: 2,
  },
  subHeading: {
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.6,
    textAlign: 'center',
    lineHeight: 30,
  },
  subHeadingDesktop: {
    fontSize: 34,
    letterSpacing: -0.9,
    lineHeight: 40,
  },
  subSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 28,
    lineHeight: 20,
  },
  subCardsGrid: {
    width: '100%',
    maxWidth: 880,
    flexDirection: 'column',
    gap: 18,
  },
  subCardsGridTwoCol: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 24,
  },
  subCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 26,
    justifyContent: 'space-between',
    position: 'relative',
  },
  subCardMobile: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 22,
  },
  subCardPro: {
    borderWidth: 1.5,
  },
  subCardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  subCardProShadow: {
    shadowColor: '#CA8A04',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 5,
  },
  subPopularBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    backgroundColor: '#18181B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 10,
  },
  subPopularBadgeTxt: {
    color: '#FDCB02',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  subPlanName: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subPlanTagline: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  subPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 14,
  },
  subPriceNum: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  subPriceUnit: {
    fontSize: 13,
    fontWeight: '500',
  },
  subPlanDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  subYearlyNote: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 6,
  },
  subDivider: {
    height: 1,
    width: '100%',
    marginVertical: 20,
  },
  subListHeading: {
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 14,
  },
  subFeatureList: {
    gap: 13,
    marginBottom: 28,
  },
  subFeatureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  subFeatureTxt: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  subFeatureLead: {
    fontWeight: '600',
  },
  subBtnOutline: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  subBtnOutlineTxt: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  subBtnSolid: {
    width: '100%',
    paddingVertical: 12.5,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: '#FDCB02',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  subBtnSolidTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#18181B',
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 14,
  },
  sectionMainTitle: {
    ...TYPO.sectionTitle,
  },
  seeAllTxt: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  proCountHint: {
    fontSize: 12,
    fontWeight: '500',
  },

  filterPillsRow: {
    gap: 8,
    paddingTop: 6,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillTxt: {
    fontSize: 13,
    fontWeight: '600',
  },

  waterfallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  emptyContainer: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 36,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, fontWeight: '600' },
  resetFilterBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  resetFilterTxt: {
    fontSize: 13,
    fontWeight: '800',
  },
});