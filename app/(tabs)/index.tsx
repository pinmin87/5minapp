// app/(tabs)/index.tsx (Web Logged-Out Landing Page Only: Role-Aware Redirect on / for Logged-In Users (Provider Onboarding Fallback -> /become-seller?onboarding=1, Others -> /(tabs)/search) + Sign up -> Role Picker + Dynamic Home Hero Video via platform_settings + Pure Auto-Loop Muted Background Video + Local Cache)
import { router, useFocusEffect, usePathname } from 'expo-router';
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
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
import { LocalFeaturedProvidersCarousel } from '../../components/ads/AdPlacements';
import InstallPwaBanner from '../../components/InstallPwaBanner';
import SubscribedProviderCard from '../../components/SubscribedProviderCard';
import {
  HOME_TRANSLATIONS,
  HomeTranslation,
  LANGUAGE_OPTIONS,
  LANGUAGE_SWITCHER_ENABLED,
  useAppLanguage,
} from '../../lib/i18n';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, useResponsiveUI, useTheme } from '../../theme';

// Optional default fallback before any video is saved in Control Panel -> Settings -> Home Video.
const HOME_HERO_VIDEO = {
  videoUrl: '',
  posterUrl: '',
};

type HeroVideoMode = 'hire' | 'work';

const HERO_VIDEO_COPY: Record<
  HeroVideoMode,
  {
    headlineLine1: string;
    headlineLine2: string;
    subtitle: string;
    ctaLabel: string;
    route: string;
  }
> = {
  hire: {
    headlineLine1: 'Get local work done',
    headlineLine2: 'at the speed of 5minute',
    subtitle:
      'Hire trusted local pros with transparent upfront packages, or connect directly with verified specialists across Malaysia & Singapore.',
    ctaLabel: 'Get started',
    route: '/(tabs)/search',
  },
  work: {
    headlineLine1: 'Grow your service',
    headlineLine2: 'business on your terms',
    subtitle:
      'List your services for free, reach ready-to-book local customers, and turn profile views into direct WhatsApp inquiries.',
    ctaLabel: 'Get started',
    route: '/become-seller',
  },
};

// Log in opens the login screen; Sign up opens the 2-step Buyer/Provider role picker in `app/auth.tsx`
const AUTH_ROUTES = {
  login: '/auth',
  signup: '/auth?mode=signup',
};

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

// Keep `name` in English so `/service-list?categoryName=...` filtering stays exact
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
type HowItWorksVisualKey =
  | 'buyer_start'
  | 'buyer_compare'
  | 'buyer_done'
  | 'provider_start'
  | 'provider_leads'
  | 'provider_grow';

type HowItWorksStepMeta = {
  id: 'buyer_1' | 'buyer_2' | 'buyer_3' | 'provider_1' | 'provider_2' | 'provider_3';
  visualKey: HowItWorksVisualKey;
  route: string;
};

const HOW_IT_WORKS_META: Record<HowItWorksRole, HowItWorksStepMeta[]> = {
  buyers: [
    { id: 'buyer_1', visualKey: 'buyer_start', route: '/post-brief' },
    { id: 'buyer_2', visualKey: 'buyer_compare', route: '/(tabs)/search' },
    { id: 'buyer_3', visualKey: 'buyer_done', route: '/service-list' },
  ],
  providers: [
    { id: 'provider_1', visualKey: 'provider_start', route: '/become-seller' },
    { id: 'provider_2', visualKey: 'provider_leads', route: '/upgrade-pro' },
    { id: 'provider_3', visualKey: 'provider_grow', route: '/my-ads' },
  ],
};

const CACHE_KEY_ADS = '5min_cache_active_ads_v1';
const CACHE_KEY_PRO_PROVIDERS = '5min_cache_pro_providers_v1';
const HERO_VIDEO_CACHE_KEY = '5min_home_hero_video_v1';
const HERO_POSTER_CACHE_KEY = '5min_home_hero_poster_v1';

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

// Plain-string cache helpers matching app/admin.tsx (stores raw URL strings, not JSON)
const readStringCache = (key: string): string => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      return window.localStorage.getItem(key) || '';
    } catch {}
  }
  const store = ensureCatDoesStore();
  return typeof store[key] === 'string' ? store[key] : '';
};

const writeStringCache = (key: string, value: string) => {
  const clean = (value || '').trim();
  const store = ensureCatDoesStore();
  store[key] = clean;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      if (clean) window.localStorage.setItem(key, clean);
      else window.localStorage.removeItem(key);
    } catch {}
  }
};

function ArrowRightIcon({ color = '#18181B', size = 16 }: { color?: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size, fontWeight: '600', lineHeight: size + 2 }}>→</Text>;
  }
  return createElement(
    'svg' as any,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: 1.9,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    [
      createElement('path' as any, { key: '1', d: 'M5 12h14' }),
      createElement('path' as any, { key: '2', d: 'M13 6l6 6-6 6' }),
    ]
  );
}

// Upwork-style Home Video Hero Banner (frosted Hire | Work toggle + headline + subtitle + glowing pill CTA, pure auto-looping muted video)
function HomeVideoHeroBanner({
  isDark,
  containerMaxWidth,
  videoUrl,
  posterUrl,
}: {
  isDark: boolean;
  containerMaxWidth: number;
  videoUrl: string;
  posterUrl: string;
}) {
  const { width: rawWidth } = useWindowDimensions();
  const [measuredOuterWidth, setMeasuredOuterWidth] = useState(0);
  const [mode, setMode] = useState<HeroVideoMode>('hire');
  const [videoFailed, setVideoFailed] = useState(false);
  const [ctaHovered, setCtaHovered] = useState(false);
  const videoRef = useRef<any>(null);

  const cleanVideoUrl = (videoUrl || '').trim();
  const cleanPosterUrl = (posterUrl || '').trim();
  const hasWebVideo = Platform.OS === 'web' && cleanVideoUrl.length > 0 && !videoFailed;

  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const availableWidth = measuredOuterWidth > 0 ? measuredOuterWidth : viewportWidth;
  const maxOuter = containerMaxWidth || 1200;
  const sidePad = 16;
  const cardWidth = Math.max(280, Math.min(availableWidth, maxOuter) - sidePad * 2);

  const isWide = cardWidth >= 860;
  const isMedium = cardWidth >= 600 && cardWidth < 860;
  const bannerHeight = isWide ? 480 : isMedium ? 380 : 320;
  const copy = HERO_VIDEO_COPY[mode];

  useEffect(() => {
    setVideoFailed(false);
  }, [cleanVideoUrl]);

  // Enforce silent autoplay loop and resume automatically when returning to the browser tab
  useEffect(() => {
    if (!hasWebVideo || !videoRef.current) return;
    const el = videoRef.current;

    const startPlayback = () => {
      try {
        el.muted = true;
        el.defaultMuted = true;
        el.loop = true;
        el.playsInline = true;
        if (typeof el.play === 'function') {
          el.play().catch(() => {});
        }
      } catch {}
    };

    startPlayback();

    if (typeof document !== 'undefined') {
      const handleVisibilityChange = () => {
        if (!document.hidden && el.paused) {
          startPlayback();
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [hasWebVideo, cleanVideoUrl]);

  const handleOuterLayout = (e: any) => {
    const w = Math.round(e?.nativeEvent?.layout?.width || 0);
    if (w > 0 && Math.abs(w - measuredOuterWidth) > 1) {
      setMeasuredOuterWidth(w);
    }
  };

  return (
    <View
      onLayout={handleOuterLayout}
      style={[
        styles.heroVidOuter,
        {
          paddingHorizontal: sidePad,
          paddingTop: isWide ? 22 : 14,
        },
      ]}
    >
      <View
        style={[
          styles.heroVidCard,
          {
            width: cardWidth,
            height: bannerHeight,
            borderRadius: isWide ? 24 : 18,
            borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(24,24,27,0.08)',
          },
          !isDark && styles.heroVidShadowLight,
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 78% 36%, rgba(253, 203, 2, 0.18) 0%, transparent 48%), radial-gradient(circle at 20% 82%, rgba(253, 203, 2, 0.08) 0%, transparent 45%), linear-gradient(125deg, #0D0D10 0%, #17171C 52%, #231F16 100%)',
              } as any)
            : null,
        ]}
      >
        {/* Background Media Layer: HTML5 Video on Web -> Poster Image -> Sleek Editorial Dark Gradient */}
        {hasWebVideo ? (
          createElement('video' as any, {
            key: cleanVideoUrl,
            ref: videoRef,
            src: cleanVideoUrl,
            poster: cleanPosterUrl || undefined,
            autoPlay: true,
            muted: true,
            loop: true,
            playsInline: true,
            controls: false,
            disablePictureInPicture: true,
            controlsList: 'nodownload noplaybackrate noremoteplayback',
            preload: 'auto',
            onEnded: (e: any) => {
              const target = e?.currentTarget;
              if (target) {
                target.currentTime = 0;
                target.play?.().catch(() => {});
              }
            },
            onError: () => setVideoFailed(true),
            style: {
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
              pointerEvents: 'none',
            },
          })
        ) : cleanPosterUrl ? (
          <Image source={{ uri: cleanPosterUrl }} style={styles.heroVidPosterImg} resizeMode="cover" />
        ) : (
          <>
            <View pointerEvents="none" style={styles.heroVidGlowTopRight} />
            <View pointerEvents="none" style={styles.heroVidGlowBottomLeft} />
            {Platform.OS === 'web' ? (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFillObject,
                  {
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                    zIndex: 0,
                  } as any,
                ]}
              />
            ) : null}
          </>
        )}

        {/* Readability Scrim (keeps left-aligned typography crisp over bright footage) */}
        <View
          pointerEvents="none"
          style={[
            styles.heroVidScrim,
            Platform.OS === 'web'
              ? ({
                  backgroundColor: 'transparent',
                  backgroundImage:
                    'linear-gradient(90deg, rgba(10, 10, 12, 0.78) 0%, rgba(10, 10, 12, 0.56) 46%, rgba(10, 10, 12, 0.22) 100%), linear-gradient(180deg, rgba(10, 10, 12, 0.36) 0%, transparent 32%, rgba(10, 10, 12, 0.42) 100%)',
                } as any)
              : null,
          ]}
        />

        {/* Foreground Editorial Copy */}
        <View
          style={[
            styles.heroVidContent,
            isWide
              ? styles.heroVidContentWide
              : isMedium
              ? styles.heroVidContentMedium
              : styles.heroVidContentMobile,
          ]}
        >
          {/* Frosted Pill Toggle: Hire | Work */}
          <View
            style={[
              styles.heroVidToggleTrack,
              isWide && styles.heroVidToggleTrackWide,
              Platform.OS === 'web'
                ? ({
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                  } as any)
                : null,
            ]}
          >
            {(
              [
                { key: 'hire', label: 'Hire' },
                { key: 'work', label: 'Work' },
              ] as { key: HeroVideoMode; label: string }[]
            ).map((opt) => {
              const selected = mode === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setMode(opt.key)}
                  style={[
                    styles.heroVidTogglePill,
                    selected && styles.heroVidTogglePillActive,
                    Platform.OS === 'web'
                      ? ({
                          cursor: 'pointer',
                          transition: 'background-color 160ms ease, color 160ms ease',
                        } as any)
                      : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.heroVidToggleTxt,
                      selected && styles.heroVidToggleTxtActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text
            style={[
              styles.heroVidHeading,
              isWide
                ? styles.heroVidHeadingWide
                : isMedium
                ? styles.heroVidHeadingMedium
                : null,
            ]}
          >
            {copy.headlineLine1}
            {'\n'}
            {copy.headlineLine2}
          </Text>

          <Text
            style={[
              styles.heroVidSub,
              isWide && styles.heroVidSubWide,
            ]}
            numberOfLines={3}
          >
            {copy.subtitle}
          </Text>

          <TouchableOpacity
            activeOpacity={0.9}
            accessibilityRole="button"
            onPress={() => router.push(copy.route as any)}
            style={[
              styles.heroVidCta,
              Platform.OS === 'web'
                ? ({
                    cursor: 'pointer',
                    boxShadow: ctaHovered
                      ? '0 10px 34px rgba(253, 203, 2, 0.56)'
                      : '0 8px 26px rgba(253, 203, 2, 0.38)',
                    transform: ctaHovered ? [{ translateY: -1 }] : [{ translateY: 0 }],
                    transition: 'box-shadow 160ms ease, transform 160ms ease, background-color 160ms ease',
                    backgroundColor: ctaHovered ? '#FFD426' : '#FDCB02',
                  } as any)
                : null,
            ]}
            {...(Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => setCtaHovered(true),
                  onMouseLeave: () => setCtaHovered(false),
                } as any)
              : {})}
          >
            <Text style={styles.heroVidCtaTxt}>{copy.ctaLabel}</Text>
            <ArrowRightIcon color="#18181B" size={16} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function ThinCheckIcon({ color, size = 15 }: { color: string; size?: number }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: size - 1, fontWeight: '600', lineHeight: size + 3 }}>✓</Text>;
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
      style: { display: 'block', flexShrink: 0, marginTop: 3 },
    },
    createElement('path' as any, { d: 'M20 6L9 17l-5-5' })
  );
}

function ChevronDownIcon({ color, size = 14, rotated = false }: { color: string; size?: number; rotated?: boolean }) {
  if (Platform.OS !== 'web') {
    return <Text style={{ color, fontSize: 10 }}>{rotated ? '▲' : '▼'}</Text>;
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
      style: {
        display: 'block',
        flexShrink: 0,
        transform: rotated ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'transform 150ms ease',
      },
    },
    createElement('path' as any, { d: 'M6 9l6 6 6-6' })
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
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block', flexShrink: 0 },
    },
    children
  );
}

// Self-contained, brand-consistent visual banners for each "How it works" card (no external image links)
function HowItWorksVisual({
  visualKey,
  v,
}: {
  visualKey: HowItWorksVisualKey;
  v: HomeTranslation['visuals'];
}) {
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
          <Text style={styles.hiwBrandCaption}>{v.getStarted}</Text>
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
                {v.verifiedPro}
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
                ★ 4.8 · 180+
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
              <Text style={styles.hiwMockTitleDark}>{v.bookingConfirmed}</Text>
              <Text style={styles.hiwMockSubDark}>{v.paymentProtection}</Text>
            </View>
          </View>
          <View style={styles.hiwStatusBadgesRow}>
            <View style={styles.hiwWaPill}>
              <Text style={styles.hiwWaPillTxt}>{v.whatsappDirect}</Text>
            </View>
            <View style={styles.hiwNeutralPill}>
              <Text style={styles.hiwNeutralPillTxt}>{v.inAppChat}</Text>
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
            <Text style={styles.hiwProBadgeTopTxt}>{v.forProvidersBadge}</Text>
          </View>
          <Text style={[styles.hiwBrandWord, { color: '#FFFFFF' }]}>
            5minute<Text style={{ color: '#FDCB02' }}>.</Text>
          </Text>
          <Text style={[styles.hiwBrandCaption, { color: '#D4D4D8' }]}>{v.freeToList}</Text>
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
              <Text style={styles.hiwLeadPillTxt}>{v.newJobLead}</Text>
            </View>
            <Text style={styles.hiwMockSubDark}>{v.justNow}</Text>
          </View>
          <Text style={[styles.hiwMockTitleDark, { marginTop: 6 }]} numberOfLines={1}>
            3-Unit Aircond Chemical Wash
          </Text>
          <Text style={[styles.hiwMockSubDark, { marginTop: 2 }]} numberOfLines={1}>
            {v.sampleJobMeta}
          </Text>
          <View style={[styles.hiwWaPill, { alignSelf: 'flex-start', marginTop: 10 }]}>
            <Text style={styles.hiwWaPillTxt}>{v.replyWhatsApp}</Text>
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
            <Text style={styles.hiwProBadgeTopTxt}>{v.topBanner}</Text>
          </View>
          <Text style={styles.hiwGrowBadgeTxt}>{v.verified}</Text>
        </View>
        <View style={styles.hiwBarsRow}>
          <View style={[styles.hiwBar, { height: 20, opacity: 0.4 }]} />
          <View style={[styles.hiwBar, { height: 30, opacity: 0.55 }]} />
          <View style={[styles.hiwBar, { height: 26, opacity: 0.65 }]} />
          <View style={[styles.hiwBar, { height: 42, opacity: 0.85 }]} />
          <View style={[styles.hiwBar, { height: 52, backgroundColor: '#FDCB02' }]} />
        </View>
        <Text style={styles.hiwGrowCaption}>{v.fiveBannerSlots}</Text>
      </View>
    </View>
  );
}

// Upwork-style "How it works" interactive 3-column section
function HowItWorksSection({
  isDark,
  colors,
  viewportWidth,
  t,
}: {
  isDark: boolean;
  colors: any;
  viewportWidth: number;
  t: HomeTranslation;
}) {
  const isThreeCol = viewportWidth >= 860;
  const isNarrow = viewportWidth < 640;

  const [roleTab, setRoleTab] = useState<HowItWorksRole>('buyers');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const stepsMeta = HOW_IT_WORKS_META[roleTab];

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
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';

  const cardNodes = stepsMeta.map((step, idx) => {
    const isActive = idx === activeIndex;
    const copy =
      roleTab === 'buyers'
        ? t.steps.buyers[step.id as 'buyer_1' | 'buyer_2' | 'buyer_3']
        : t.steps.providers[step.id as 'provider_1' | 'provider_2' | 'provider_3'];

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
            accessibilityLabel={`Step ${idx + 1}: ${copy.title}`}
          >
            <HowItWorksVisual visualKey={step.visualKey} v={t.visuals} />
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
            {copy.title}
          </Text>
        </Pressable>

        {isActive && (
          <View style={styles.hiwRevealBody}>
            <Text style={[styles.hiwCardDesc, { color: secondaryText }]}>{copy.description}</Text>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.hiwCtaBtn}
              onPress={() => router.push(step.route as any)}
            >
              <Text style={styles.hiwCtaTxt}>{copy.ctaLabel}</Text>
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
            styles.sectionHeading,
            viewportWidth >= 1024 && styles.sectionHeadingDesktop,
            { color: primaryText, marginBottom: 0 },
          ]}
        >
          {t.howItWorksHeading}
        </Text>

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
              { key: 'buyers', label: t.forBuyers },
              { key: 'providers', label: t.forProviders },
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
                    selected && { fontWeight: '600' },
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
  t,
}: {
  isDark: boolean;
  colors: any;
  viewportWidth: number;
  t: HomeTranslation;
}) {
  const isTwoCol = viewportWidth >= 768;
  const isDesktop = viewportWidth >= 1024;
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const dividerColor = isDark ? colors.border : '#EFEFEF';
  const checkColor = isDark ? '#FDCB02' : '#18181B';
  const p = t.plans;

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
            styles.sectionHeading,
            isDesktop && styles.sectionHeadingDesktop,
            styles.subHeadingAlign,
            { color: primaryText },
          ]}
        >
          {p.heading}
        </Text>
        <Text style={[styles.subSubtitle, { color: secondaryText }]}>{p.subtitle}</Text>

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
              <Text style={[styles.subPlanName, { color: primaryText }]}>{p.freeName}</Text>
              <Text style={[styles.subPlanTagline, { color: secondaryText }]}>
                {p.freeTagline}
              </Text>
              <View style={styles.subPriceRow}>
                <Text style={[styles.subPriceNum, { color: primaryText }]}>MYR 0</Text>
                <Text style={[styles.subPriceUnit, { color: secondaryText }]}>{p.forever}</Text>
              </View>
              <Text style={[styles.subPlanDesc, { color: secondaryText }]}>{p.freeDesc}</Text>

              <View style={[styles.subDivider, { backgroundColor: dividerColor }]} />

              <Text style={[styles.subListHeading, { color: primaryText }]}>{p.freeIncludes}</Text>
              <View style={styles.subFeatureList}>
                {p.freeFeatures.map((item) => (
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
              <Text style={[styles.subBtnOutlineTxt, { color: primaryText }]}>{p.freeCta}</Text>
            </TouchableOpacity>
          </View>

          {/* Right Card: Pro Plan */}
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
            <View style={styles.subPopularBadge}>
              <Text style={styles.subPopularBadgeTxt}>{p.popular}</Text>
            </View>

            <View>
              <Text style={[styles.subPlanName, { color: primaryText }]}>{p.proName}</Text>
              <Text style={[styles.subPlanTagline, { color: secondaryText }]}>{p.proTagline}</Text>
              <View style={styles.subPriceRow}>
                <Text style={[styles.subPriceNum, { color: primaryText }]}>MYR 49</Text>
                <Text style={[styles.subPriceUnit, { color: secondaryText }]}>{p.perMonth}</Text>
              </View>
              <Text style={[styles.subYearlyNote, { color: isDark ? '#FDCB02' : '#A16207' }]}>
                {p.yearlyNote}
              </Text>

              <View style={[styles.subDivider, { backgroundColor: dividerColor }]} />

              <Text style={[styles.subListHeading, { color: primaryText }]}>{p.proIncludes}</Text>
              <View style={styles.subFeatureList}>
                {p.proFeatures.map((item) => (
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
              <Text style={styles.subBtnSolidTxt}>{p.proCta}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

// Upwork-style minimal 4-column footer (Web desktop/tablet only)
function WebFooterSection({
  isDark,
  colors,
  t,
}: {
  isDark: boolean;
  colors: any;
  t: HomeTranslation;
}) {
  if (Platform.OS !== 'web') return null;
  const dividerColor = isDark ? colors.border : '#E5E7EB';
  const headingColor = isDark ? colors.text : '#18181B';
  const linkColor = isDark ? colors.textSecondary : '#5E5E5E';
  const mutedColor = isDark ? colors.textMuted : '#74767E';

  const columns = [
    {
      title: t.footer.forClients,
      items: [
        { label: t.footer.links.howToHire, route: '/how-to-hire' },
        { label: t.footer.links.talentMarketplace, route: '/talent-marketplace' },
        { label: t.footer.links.projectCatalog, route: '/project-catalog' },
      ],
    },
    {
      title: t.footer.forProviders,
      items: [
        { label: t.footer.links.howToFindWork, route: '/how-to-find-work' },
        { label: t.footer.links.promoteServices, route: '/promote-services' },
        { label: t.footer.links.proBenefits, route: '/pro-benefits' },
      ],
    },
    {
      title: t.footer.resources,
      items: [{ label: t.footer.links.helpAndSupport, route: '/help-and-support' }],
    },
    {
      title: t.footer.company,
      items: [
        { label: t.footer.links.aboutUs, route: '/about-us' },
        { label: t.footer.links.contactUs, route: '/contact-us' },
        { label: t.footer.links.trustSafety, route: '/trust-safety' },
      ],
    },
  ];

  const legalLinks = [
    { label: t.footer.links.termsOfService, route: '/terms-of-service' },
    { label: t.footer.links.privacyPolicy, route: '/privacy-policy' },
  ];

  return (
    <View style={[styles.webFooter, { borderTopColor: dividerColor }]}>
      {createElement(
        'div' as any,
        {
          style: {
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            columnGap: '24px',
            width: '100%',
            boxSizing: 'border-box',
            alignItems: 'start',
          },
        },
        columns.map((col) => (
          <View key={col.title} style={styles.webFooterCol}>
            <Text style={[styles.webFooterHeading, { color: headingColor }]}>{col.title}</Text>
            {col.items.length > 0 && (
              <View style={styles.webFooterList}>
                {col.items.map((item) => (
                  <TouchableOpacity
                    key={item.route}
                    activeOpacity={0.7}
                    style={styles.webFooterLinkBtn}
                    onPress={() => router.push(item.route as any)}
                  >
                    <Text style={[styles.webFooterLinkTxt, { color: linkColor }]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))
      )}

      <View style={[styles.webFooterBottom, { borderTopColor: dividerColor }]}>
        <Text style={[styles.webFooterCopy, { color: mutedColor }]}>
          © {new Date().getFullYear()} 5minute.
        </Text>
        <View style={styles.webFooterLegalRow}>
          {legalLinks.map((item) => (
            <TouchableOpacity
              key={item.route}
              activeOpacity={0.7}
              style={styles.webFooterLinkBtn}
              onPress={() => router.push(item.route as any)}
            >
              <Text style={[styles.webFooterLegalTxt, { color: mutedColor }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { isDesktop, containerMaxWidth, bottomSafeSpace } = useResponsiveUI();
  const { width: rawWidth } = useWindowDimensions();
  const pathname = usePathname();
  const viewportWidth = rawWidth > 0 ? rawWidth : 390;
  const { lang, setLang } = useAppLanguage();
  const t = HOME_TRANSLATIONS[lang];

  const cachedAds = readInitialCache(CACHE_KEY_ADS);
  const cachedPros = readInitialCache(CACHE_KEY_PRO_PROVIDERS);

  const [heroVideoUrl, setHeroVideoUrl] = useState<string>(
    () => readStringCache(HERO_VIDEO_CACHE_KEY) || HOME_HERO_VIDEO.videoUrl
  );
  const [heroPosterUrl, setHeroPosterUrl] = useState<string>(
    () => readStringCache(HERO_POSTER_CACHE_KEY) || HOME_HERO_VIDEO.posterUrl
  );
  const [proProviders, setProProviders] = useState<any[]>(cachedPros || []);
  const [activeAds, setActiveAds] = useState<any[]>(cachedAds || []);
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(Platform.OS !== 'web');
  const [isFocused, setIsFocused] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const hasRedirectedRef = useRef(false);

  const isLandingPath = pathname === '/' || pathname === '/index';
  const shouldHideWebLanding = Platform.OS === 'web' && (!authChecked || isLoggedIn);
  const showWebTopControls = Platform.OS === 'web' && viewportWidth >= 768;
  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.key === lang) || LANGUAGE_OPTIONS[0];

  // Track active tab focus separately so background token refreshes never yank users off other tabs
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
        hasRedirectedRef.current = false;
      };
    }, [])
  );

  useEffect(() => {
    let mounted = true;
    const syncAuth = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setIsLoggedIn(!!data?.session?.user);
        setAuthChecked(true);
      } catch {
        if (mounted) setAuthChecked(true);
      }
    };
    syncAuth();

    let subscription: { unsubscribe?: () => void } | undefined;
    try {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        setIsLoggedIn(!!session?.user);
        setAuthChecked(true);
      });
      subscription = data?.subscription;
    } catch {}

    return () => {
      mounted = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  // On Web, logged-in users landing on / are routed by role:
  // new Providers with incomplete onboarding -> /become-seller?onboarding=1; everyone else -> /(tabs)/search
  useEffect(() => {
    if (Platform.OS !== 'web' || !authChecked || !isLoggedIn || !isFocused || !isLandingPath) {
      hasRedirectedRef.current = false;
      return;
    }
    if (hasRedirectedRef.current) return;
    hasRedirectedRef.current = true;

    let cancelled = false;
    let navigated = false;

    const redirectLoggedInUser = async () => {
      try {
        let activeUser: any = null;
        try {
          const { data: freshRes } = await supabase.auth.getUser();
          activeUser = freshRes?.user || null;
        } catch {}

        if (!activeUser) {
          const { data: sessionRes } = await supabase.auth.getSession();
          activeUser = sessionRes?.session?.user || null;
        }

        if (cancelled) return;

        if (activeUser?.id) {
          const meta = activeUser.user_metadata || {};
          const rawRole = String(meta.signup_role || '').toLowerCase();
          const isProvider = rawRole === 'seller' || rawRole === 'provider';

          if (isProvider) {
            const hasExplicitDone = meta.provider_onboarding_done === true;
            const hasExplicitPending = meta.provider_onboarding_done === false;
            let hasFilledLegacyProfile = false;

            if (!hasExplicitDone && !hasExplicitPending) {
              try {
                const { data: prof } = await supabase
                  .from('profiles')
                  .select('title, primary_category')
                  .eq('id', activeUser.id)
                  .maybeSingle();
                hasFilledLegacyProfile = Boolean(
                  String(prof?.title || '').trim() &&
                    String(prof?.primary_category || '').trim()
                );
              } catch {}
            }

            if (cancelled) return;

            if (!hasExplicitDone && (hasExplicitPending || !hasFilledLegacyProfile)) {
              ensureCatDoesStore().setRole('seller');
              navigated = true;
              router.replace('/become-seller?onboarding=1' as any);
              return;
            }
          }
        }

        if (!cancelled) {
          navigated = true;
          router.replace('/(tabs)/search');
        }
      } catch {
        if (!cancelled) {
          navigated = true;
          router.replace('/(tabs)/search');
        }
      }
    };

    redirectLoggedInUser();

    return () => {
      cancelled = true;
      if (!navigated) {
        hasRedirectedRef.current = false;
      }
    };
  }, [authChecked, isLoggedIn, isFocused, isLandingPath]);

  // Load dynamic Home Hero Video & Poster saved via Control Panel -> Settings -> Home Video
  const fetchHomeHeroMedia = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('key, value')
        .in('key', ['home_hero_video_url', 'home_hero_poster_url']);

      if (error || !Array.isArray(data)) return;

      const sMap: Record<string, string> = {};
      data.forEach((row: any) => {
        if (row?.key) sMap[row.key] = typeof row.value === 'string' ? row.value.trim() : '';
      });

      if (Object.prototype.hasOwnProperty.call(sMap, 'home_hero_video_url')) {
        setHeroVideoUrl(sMap.home_hero_video_url);
        writeStringCache(HERO_VIDEO_CACHE_KEY, sMap.home_hero_video_url);
      }
      if (Object.prototype.hasOwnProperty.call(sMap, 'home_hero_poster_url')) {
        setHeroPosterUrl(sMap.home_hero_poster_url);
        writeStringCache(HERO_POSTER_CACHE_KEY, sMap.home_hero_poster_url);
      }
    } catch (err) {
      console.error('Home hero media load error:', err);
    }
  }, []);

  // Keep active_ads query intact for LocalFeaturedProvidersCarousel below
  const fetchAllMarketData = useCallback(async () => {
    try {
      const [adsRes, proProfilesRes] = await Promise.all([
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
        fetchHomeHeroMedia(),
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
    } catch (err) {
      console.error('Home data load error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [fetchHomeHeroMedia]);

  useEffect(() => {
    if (shouldHideWebLanding) return;
    fetchAllMarketData();
  }, [shouldHideWebLanding, fetchAllMarketData]);

  // Immediately reflect hero video changes when returning to the landing page
  useFocusEffect(
    useCallback(() => {
      if (shouldHideWebLanding) return;
      const cachedVid = readStringCache(HERO_VIDEO_CACHE_KEY);
      const cachedPoster = readStringCache(HERO_POSTER_CACHE_KEY);
      if (cachedVid !== heroVideoUrl) setHeroVideoUrl(cachedVid);
      if (cachedPoster !== heroPosterUrl) setHeroPosterUrl(cachedPoster);
      fetchHomeHeroMedia();
    }, [shouldHideWebLanding, fetchHomeHeroMedia, heroVideoUrl, heroPosterUrl])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllMarketData();
  }, [fetchAllMarketData]);

  // Hold clean canvas on Web while checking session or redirecting logged-in users
  if (shouldHideWebLanding) {
    return <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]} />;
  }

  const activeProProviders = proProviders.filter(
    (p) => !!p.is_subscribed && p.account_status !== 'deactivated'
  );

  // Upwork-style category grid: 5x3 on desktop, 3x5 on tablet, 2 cols on mobile
  const isWideDesktop = viewportWidth >= 1024;
  const catCols = isWideDesktop ? 5 : viewportWidth >= 680 ? 3 : 2;
  const catGap = isWideDesktop ? 18 : viewportWidth >= 680 ? 14 : 12;
  const catIconColor = isDark ? '#FDCB02' : '#CA8A04';
  const catIconSize = isWideDesktop ? 25 : viewportWidth >= 680 ? 23 : 21;

  const headerTextColor = isDark ? colors.text : '#18181B';
  const isCompactWebHeader = viewportWidth < 980;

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
          isWideDesktop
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
            isWideDesktop
              ? styles.upworkCatTitleDesktop
              : viewportWidth >= 680
              ? styles.upworkCatTitleTablet
              : styles.upworkCatTitleMobile,
            { color: isDark ? colors.text : '#18181B' },
          ]}
          numberOfLines={3}
        >
          {t.categories[cat.name] || cat.name}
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
          Platform.OS === 'web' ? ({ overflow: 'visible' } as any) : null,
        ]}
      >
        <View style={styles.headerInnerRow}>
          <View
            style={[
              styles.headerBrandBlock,
              showWebTopControls && isCompactWebHeader && styles.headerBrandBlockCompact,
            ]}
          >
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
                { color: isDark ? colors.headerSubtext : '#5E5E5E' },
              ]}
              numberOfLines={1}
            >
              {t.slogan}
            </Text>
          </View>

          {/* Web-Only Top-Right Controls: Log in / Sign up (Language switcher hidden while LANGUAGE_SWITCHER_ENABLED is false) */}
          {showWebTopControls && (
            <View
              style={[
                styles.webHeaderActions,
                isCompactWebHeader && styles.webHeaderActionsCompact,
              ]}
            >
              {LANGUAGE_SWITCHER_ENABLED && (
                <View style={styles.langDropdownWrap}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={[
                      styles.langTriggerBtn,
                      langMenuOpen && {
                        backgroundColor: isDark ? '#27272A' : '#F4F4F5',
                      },
                    ]}
                    onPress={() => setLangMenuOpen((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityLabel="Change language"
                  >
                    <Text style={[styles.langTriggerTxt, { color: headerTextColor }]}>
                      {currentLangOption.code}
                    </Text>
                    <ChevronDownIcon color={headerTextColor} size={14} rotated={langMenuOpen} />
                  </TouchableOpacity>

                  {langMenuOpen && (
                    <>
                      <Pressable
                        onPress={() => setLangMenuOpen(false)}
                        style={
                          {
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: 90,
                          } as any
                        }
                      />
                      <View
                        style={[
                          styles.langMenu,
                          {
                            backgroundColor: isDark ? colors.surface : '#FFFFFF',
                            borderColor: isDark ? colors.border : '#E5E7EB',
                          },
                          !isDark && styles.langMenuShadow,
                        ]}
                      >
                        {LANGUAGE_OPTIONS.map((opt) => {
                          const selected = opt.key === lang;
                          return (
                            <TouchableOpacity
                              key={opt.key}
                              activeOpacity={0.75}
                              style={[
                                styles.langMenuItem,
                                selected && {
                                  backgroundColor: isDark ? '#27272A' : '#FFFDF2',
                                },
                              ]}
                              onPress={() => {
                                setLang(opt.key);
                                setLangMenuOpen(false);
                              }}
                            >
                              <Text
                                style={[
                                  styles.langMenuItemTxt,
                                  { color: isDark ? colors.text : '#18181B' },
                                  selected && { fontWeight: '600' },
                                ]}
                              >
                                {opt.label}
                              </Text>
                              {selected && (
                                <ThinCheckIcon color={isDark ? '#FDCB02' : '#18181B'} size={14} />
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </>
                  )}
                </View>
              )}

              {isLoggedIn ? (
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={styles.headerSignUpBtn}
                  onPress={() => router.push('/(tabs)/two')}
                >
                  <Text style={styles.headerSignUpTxt}>{t.myAccount}</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.headerLoginBtn}
                    onPress={() => router.push(AUTH_ROUTES.login as any)}
                  >
                    <Text style={[styles.headerLoginTxt, { color: headerTextColor }]}>
                      {t.login}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={[
                      styles.headerSignUpBtn,
                      isCompactWebHeader && styles.headerSignUpBtnCompact,
                    ]}
                    onPress={() => router.push(AUTH_ROUTES.signup as any)}
                  >
                    <Text style={styles.headerSignUpTxt}>{t.signup}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>
      </View>

      <InstallPwaBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={Platform.OS === 'web' ? ({ zIndex: 1 } as any) : null}
        contentContainerStyle={{ paddingBottom: bottomSafeSpace }}
        onScrollBeginDrag={() => {
          if (langMenuOpen) setLangMenuOpen(false);
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        {/* 1. Upwork-Style Video Hero Banner (Managed in Control Panel -> Settings -> Home Video) */}
        <HomeVideoHeroBanner
          isDark={isDark}
          containerMaxWidth={containerMaxWidth}
          videoUrl={heroVideoUrl}
          posterUrl={heroPosterUrl}
        />

        <View
          style={[
            styles.innerContent,
            { maxWidth: containerMaxWidth, alignSelf: 'center', width: '100%' },
          ]}
        >
          {/* 2. Featured Local Providers (heading lives inside components/ads/AdPlacements.tsx) */}
          <LocalFeaturedProvidersCarousel ads={activeAds} selectedState="All" />

          {/* 3. All 15 Categories (Upwork-style clean rounded card grid) */}
          <View style={styles.allCategoriesSection}>
            <Text
              style={[
                styles.sectionHeading,
                isWideDesktop && styles.sectionHeadingDesktop,
                { color: isDark ? colors.text : '#18181B' },
              ]}
            >
              {t.categoriesHeading}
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
          <HowItWorksSection isDark={isDark} colors={colors} viewportWidth={viewportWidth} t={t} />

          {/* 5. Subscription Plans (Upwork-style centered 2-column Free vs Pro section) */}
          <SubscriptionPlansSection
            isDark={isDark}
            colors={colors}
            viewportWidth={viewportWidth}
            t={t}
          />

          {/* 6. PRO SUBSCRIBER PROVIDERS DIRECT SHOWCASE */}
          {activeProProviders.length > 0 && (
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <View style={styles.sectionHeaderRow}>
                <Text
                  style={[
                    styles.sectionHeading,
                    isWideDesktop && styles.sectionHeadingDesktop,
                    { color: isDark ? colors.text : '#18181B', marginBottom: 0 },
                  ]}
                >
                  {t.proSectionTitle}
                </Text>
                <Text style={[styles.proCountHint, { color: isDark ? colors.textSecondary : '#5E5E5E' }]}>
                  {t.proSectionHint}
                </Text>
              </View>

              <View>
                {activeProProviders.map((prov) => (
                  <SubscribedProviderCard key={prov.id} provider={prov} />
                ))}
              </View>
            </View>
          )}

          {/* 7. Web-Only Footer (For Clients, For Providers, Resources, Company + Legal Row) */}
          {Platform.OS === 'web' && viewportWidth >= 768 && (
            <WebFooterSection isDark={isDark} colors={colors} t={t} />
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
    position: 'relative',
    zIndex: 100,
  },
  headerInnerRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 44,
  },
  headerBrandBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBrandBlockCompact: {
    maxWidth: 340,
  },
  brandTitle: {
    fontFamily: FONT_SANS,
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: -0.9,
    textAlign: 'center',
  },
  brandTitleDesktop: {
    fontSize: 28,
  },
  heroSlogan: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    marginTop: 4,
    lineHeight: 20,
    textAlign: 'center',
  },
  heroSloganDesktop: {
    fontSize: 16,
    lineHeight: 24,
  },

  // Upwork-Style Home Video Hero Banner
  heroVidOuter: {
    width: '100%',
    alignItems: 'center',
    paddingBottom: 8,
  },
  heroVidCard: {
    position: 'relative',
    backgroundColor: '#121215',
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'center',
  },
  heroVidShadowLight: {
    shadowColor: '#09090B',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 30,
    elevation: 8,
  },
  heroVidPosterImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 0,
  },
  heroVidGlowTopRight: {
    position: 'absolute',
    top: -120,
    right: -60,
    width: 380,
    height: 380,
    borderRadius: 190,
    backgroundColor: 'rgba(253, 203, 2, 0.14)',
  },
  heroVidGlowBottomLeft: {
    position: 'absolute',
    bottom: -140,
    left: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(253, 203, 2, 0.06)',
  },
  heroVidScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 10, 12, 0.52)',
    zIndex: 1,
  },
  heroVidContent: {
    zIndex: 2,
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
  },
  heroVidContentWide: {
    paddingHorizontal: 64,
    maxWidth: 720,
  },
  heroVidContentMedium: {
    paddingHorizontal: 40,
    maxWidth: 600,
  },
  heroVidContentMobile: {
    paddingHorizontal: 24,
  },
  heroVidToggleTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.30)',
    marginBottom: 20,
  },
  heroVidToggleTrackWide: {
    marginBottom: 28,
  },
  heroVidTogglePill: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroVidTogglePillActive: {
    backgroundColor: '#141416',
  },
  heroVidToggleTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.92)',
    lineHeight: 18,
  },
  heroVidToggleTxtActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  heroVidHeading: {
    fontFamily: FONT_SANS,
    fontSize: 32,
    fontWeight: '500',
    color: '#FFFFFF',
    lineHeight: 38,
    letterSpacing: -1.0,
    marginBottom: 14,
  },
  heroVidHeadingMedium: {
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.3,
    marginBottom: 16,
  },
  heroVidHeadingWide: {
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.6,
    marginBottom: 18,
  },
  heroVidSub: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: 22,
    maxWidth: 480,
    marginBottom: 26,
  },
  heroVidSubWide: {
    fontSize: 17,
    lineHeight: 26,
    maxWidth: 520,
    marginBottom: 32,
  },
  heroVidCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FDCB02',
    height: 48,
    paddingHorizontal: 28,
    borderRadius: 999,
    shadowColor: '#FDCB02',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 5,
  },
  heroVidCtaTxt: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '600',
    color: '#18181B',
    letterSpacing: -0.1,
  },

  // Web-Only Top-Right Controls (Upwork style)
  webHeaderActions: {
    position: 'absolute',
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    zIndex: 110,
  },
  webHeaderActionsCompact: {
    right: 0,
    gap: 12,
  },
  langDropdownWrap: {
    position: 'relative',
    zIndex: 120,
  },
  langTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  langTriggerTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  langMenu: {
    position: 'absolute',
    top: 40,
    right: 0,
    minWidth: 158,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 6,
    zIndex: 130,
  },
  langMenuShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 8,
  },
  langMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  langMenuItemTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
  },
  headerLoginBtn: {
    paddingHorizontal: 6,
    paddingVertical: 8,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  headerLoginTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
  },
  headerSignUpBtn: {
    backgroundColor: '#FDCB02',
    height: 40,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  headerSignUpBtnCompact: {
    height: 36,
    paddingHorizontal: 16,
  },
  headerSignUpTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    color: '#18181B',
  },

  innerContent: { paddingHorizontal: 16, paddingTop: 22 },

  // Unified H2 Section Heading (Upwork Web weight 500 + tight tracking, 24px mobile / 32px desktop)
  sectionHeading: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '500',
    letterSpacing: -0.6,
    lineHeight: 30,
    marginBottom: 18,
  },
  sectionHeadingDesktop: {
    fontSize: 32,
    letterSpacing: -0.9,
    lineHeight: 38,
    marginBottom: 24,
  },

  // Upwork-style All Categories Grid
  allCategoriesSection: {
    marginTop: 16,
    marginBottom: 48,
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
    fontFamily: FONT_SANS,
    fontWeight: '500',
    textAlign: 'left',
  },
  upworkCatTitleDesktop: {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  upworkCatTitleTablet: {
    fontSize: 15,
    lineHeight: 21,
  },
  upworkCatTitleMobile: {
    fontSize: 14,
    lineHeight: 20,
  },

  // Upwork-style How It Works Section
  hiwSection: {
    marginBottom: 48,
  },
  hiwHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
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
    fontFamily: FONT_SANS,
    fontSize: 14,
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
    fontFamily: FONT_SANS,
    fontSize: 10,
    fontWeight: '700',
    color: '#18181B',
    letterSpacing: -0.5,
  },
  hiwTitlePress: {
    marginTop: 14,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  hiwCardTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  hiwCardTitleDesktop: {
    fontSize: 20,
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  hiwRevealBody: {
    marginTop: 6,
  },
  hiwCardDesc: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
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
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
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
    fontFamily: FONT_SANS,
    fontSize: 34,
    fontWeight: '700',
    color: '#18181B',
    letterSpacing: -1.1,
  },
  hiwBrandCaption: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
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
    fontFamily: FONT_SANS,
    fontSize: 9,
    fontWeight: '700',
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
  hiwMockAvatarTxtDark: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '700', color: '#18181B' },
  hiwMockAvatarTxtGold: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '700', color: '#FDCB02' },
  hiwMockTitleDark: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '600', color: '#18181B' },
  hiwMockSubDark: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '400', color: '#64748B', marginTop: 1 },
  hiwMockPriceDark: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#15803D' },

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
  hiwCheckMark: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '700', color: '#15803D' },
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
  hiwWaPillTxt: { fontFamily: FONT_SANS, fontSize: 10, fontWeight: '600', color: '#FFFFFF' },
  hiwNeutralPill: {
    backgroundColor: '#F4F4F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hiwNeutralPillTxt: { fontFamily: FONT_SANS, fontSize: 10, fontWeight: '500', color: '#3F3F46' },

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
  hiwLeadPillTxt: { fontFamily: FONT_SANS, fontSize: 8.5, fontWeight: '700', color: '#854D0E', letterSpacing: 0.3 },

  hiwGrowCard: {
    width: '100%',
    maxWidth: 250,
    backgroundColor: 'rgba(30,30,36,0.92)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 14,
  },
  hiwGrowBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600', color: '#86EFAC' },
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
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '400',
    color: '#A1A1AA',
  },

  // Upwork-style Subscription Plans Section
  subSection: {
    position: 'relative',
    marginBottom: 48,
    paddingTop: 36,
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
  subHeadingAlign: {
    textAlign: 'center',
    marginBottom: 0,
  },
  subSubtitle: {
    fontFamily: FONT_SANS,
    fontSize: 16,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 28,
    lineHeight: 24,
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
    fontFamily: FONT_SANS,
    color: '#FDCB02',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  subPlanName: {
    fontFamily: FONT_SANS,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  subPlanTagline: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    marginTop: 4,
    lineHeight: 20,
  },
  subPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 14,
  },
  subPriceNum: {
    fontFamily: FONT_SANS,
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.8,
    lineHeight: 38,
    fontVariant: ['tabular-nums'],
  },
  subPriceUnit: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
  },
  subPlanDesc: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
    marginTop: 8,
  },
  subYearlyNote: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '500',
    marginTop: 6,
  },
  subDivider: {
    height: 1,
    width: '100%',
    marginVertical: 20,
  },
  subListHeading: {
    fontFamily: FONT_SANS,
    fontSize: 14,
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
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
  },
  subFeatureLead: {
    fontFamily: FONT_SANS,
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
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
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
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    color: '#18181B',
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  proCountHint: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
  },

  // Upwork-style Web-Only Footer
  webFooter: {
    marginTop: 28,
    paddingTop: 42,
    paddingBottom: 12,
    borderTopWidth: 1,
    width: '100%',
  },
  webFooterCol: {
    minHeight: 72,
    alignItems: 'flex-start',
  },
  webFooterHeading: {
    fontFamily: FONT_SANS,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  webFooterList: {
    marginTop: 16,
    gap: 12,
    alignItems: 'flex-start',
  },
  webFooterLinkBtn: {
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  webFooterLinkTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 21,
  },
  webFooterBottom: {
    marginTop: 28,
    paddingTop: 20,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    gap: 28,
  },
  webFooterCopy: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '500',
  },
  webFooterLegalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 20,
  },
  webFooterLegalTxt: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '400',
  },
});