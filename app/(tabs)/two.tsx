// app/(tabs)/two.tsx (Shared AccountHubScreen: Hide Desktop Workspace Header on All Jobs + Removed Duplicate My Orders + Upwork-Style All Jobs & Invite Providers + Buyer Avatar Upload + Unified /auth?mode=signup Redirect + Web Sign-Out to / + Anti-Autofill & Role-Based Sign-In Routing + Desktop >= 1024px non-touch Buyer/Provider Split)
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import SellerJobBoard from '../../components/seller/SellerJobBoard';
import {
  fetchSavedPackageIds,
  fetchSavedProviderIds,
  subscribeSavedChanges,
} from '../../lib/savedAndReviews';
import { supabase } from '../../lib/supabase';
import { FONT_SANS, ThemeToggleButton, useTheme } from '../../theme';

export type AccountHubRouteMode = 'profile' | 'workspace';

const BUYER_WORKSPACE_VIEWS = new Set(['all_jobs', 'invite_sellers']);
const SELLER_WORKSPACE_VIEWS = new Set([
  'seller_job_board',
  'seller_services',
  'seller_earnings',
]);

const WORKSPACE_VIEWS = new Set([
  'all_jobs',
  'invite_sellers',
  'seller_job_board',
  'seller_services',
  'seller_earnings',
]);

const PROFILE_VIEWS = new Set([
  'buyer_profile',
  'billing_payments',
  'account_settings',
  'personal_info',
  'account_security',
  'notifications',
]);

const isViewAllowedForDesktop = (
  routeMode: AccountHubRouteMode,
  role: 'buyer' | 'seller',
  view: string
): boolean => {
  if (!view || view === 'menu') return true;
  if (routeMode === 'workspace') {
    if (role === 'buyer') return BUYER_WORKSPACE_VIEWS.has(view);
    return SELLER_WORKSPACE_VIEWS.has(view);
  }
  if (!PROFILE_VIEWS.has(view)) return false;
  if (role === 'seller' && view === 'buyer_profile') return false;
  return true;
};

const SERVICE_STATUS_TABS = ['ACTIVE', 'PENDING APPROVAL', 'REQUIRES MODIFICATION', 'DRAFT', 'DENIED', 'PAUSED'];
const BILLING_TABS = ['Billing history', 'Billing info', 'Balances', 'Payment methods', 'Ongoing payments'];
const STANDARD_COUNTRIES = ['Malaysia', 'Singapore'];
const STANDARD_LANGUAGES = ['English', 'Mandarin', 'Malay', 'Tamil', 'Hindi', 'Indonesian', 'Japanese', 'Korean', 'Thai', 'Vietnamese'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

const MOCK_INVOICES = [
  { id: 'FI23216392526', date: '13/03/2026', type: 'Invoice', service: 'Air Conditioning - Chemical Cleaning', order: 'FO21282E4F786', currency: 'MYR', total: '280.00' },
  { id: 'FI20716225006', date: '10/03/2026', type: 'Invoice', service: 'Logo & Brand Identity Design', order: 'FO5DDE230FC1', currency: 'MYR', total: '450.00' },
];

const MOCK_ALL_JOBS_TESTING = [
  {
    id: 'job-001',
    title: 'Home Aircond Chemical Cleaning (3 Units)',
    category: 'Home Services & Cleaning',
    location: 'Johor Bahru, Johor',
    status: 'open',
    offersCount: 2,
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '360', date: '18 Dec 2026' },
    created_at: '2026-12-01T12:00:00Z',
  },
  {
    id: 'job-002',
    title: '3-Ton Lorry House Moving Service',
    category: 'Moving & Logistics',
    location: 'Skudai, Johor',
    status: 'open',
    offersCount: 0,
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '650', date: '25 Dec 2026' },
    created_at: '2026-12-02T12:00:00Z',
  },
  {
    id: 'job-003',
    title: 'Ongoing Social Media Management (TikTok & IG)',
    category: 'Design, Marketing & Creative',
    location: 'Remote / Malaysia',
    status: 'open',
    offersCount: 1,
    jobType: 'Ongoing',
    budgetPrefs: { type: 'Hourly rate', hourlyFrom: '25', hourlyTo: '50', date: 'Flexible' },
    created_at: '2026-12-03T12:00:00Z',
  },
];

const MOCK_SELLERS = [
  { id: '1', logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=100&q=80', name: 'MASTER COOL AIRCOND', level: 'Level 2', rating: '4.9', reviews: '325', type: 'Pro Team', est: '2019', location: 'Johor Bahru, Malaysia', team: [{ name: 'Tan K.W.', role: 'Lead Technician', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=50&q=80' }], tags: ['Chemical Cleaning', 'Aircond Repair', 'Gas Refill', '+5'], portfolio: ['https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=300&q=80'], price: 'From MYR 120/unit', responsive: true },
  { id: '2', logo: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=100&q=80', name: 'JDI DIGITAL STUDIO', vetted: true, rating: '4.8', reviews: '187', type: 'Agency', est: '2017', location: 'Kuala Lumpur, Malaysia', team: [{ name: 'Jigar', role: 'Founder', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80' }], tags: ['Offers hourly rates', 'Website Development', 'Logo Design', '+12'], portfolio: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=300&q=80'], price: 'From MYR 680/project', responsive: true },
];

const validatePassword = (pw: string) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);

const formatDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
};

const formatShortDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  if (Number.isNaN(d.getTime())) return ds;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatJobBudget = (job: any) => {
  if (job?.budgetPrefs?.type === 'Fixed price') {
    return `Up to MYR ${job?.budgetPrefs?.fixed || 0}`;
  }
  return `MYR ${job?.budgetPrefs?.hourlyFrom || 0} – ${job?.budgetPrefs?.hourlyTo || 0}/hr`;
};

const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

// Center-crop & compress avatar to 480x480 JPEG on Web to keep uploads fast and crisp
const optimizeAvatarAsset = async (asset: ImagePicker.ImagePickerAsset, size = 480): Promise<Blob> => {
  if (Platform.OS === 'web') {
    const webFile = (asset as any).file as File | undefined;
    let objectUrl: string | null = null;
    try {
      const srcUri = webFile ? (objectUrl = URL.createObjectURL(webFile)) : asset.uri;
      const jpegBlob: Blob | null = await new Promise((resolve) => {
        const img = new (window as any).Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            const minSide = Math.min(img.width || size, img.height || size);
            const sx = Math.max(0, Math.floor(((img.width || size) - minSide) / 2));
            const sy = Math.max(0, Math.floor(((img.height || size) - minSide) / 2));
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = srcUri;
      });
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (jpegBlob && jpegBlob.size > 0) return jpegBlob;
      if (webFile && webFile.size > 0) return webFile;
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (webFile && webFile.size > 0) return webFile;
    }
  }
  const fallbackRes = await fetch(asset.uri);
  return await fallbackRes.blob();
};

const generateCalendarGrid = (calDate: Date) => {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  const daysInM = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const startOff = firstDay === 0 ? 6 : firstDay - 1;
  const days = [];
  for (let i = 0; i < startOff; i++) days.push({ day: '', current: false });
  for (let i = 1; i <= daysInM; i++) {
    days.push({
      day: i,
      current: true,
      dateStr: `${i.toString().padStart(2, '0')}/${(m + 1).toString().padStart(2, '0')}/${y}`,
    });
  }
  return days;
};

const triggerPDFDownload = (filename: string, invoice: any, userName: string) => {
  if (Platform.OS === 'web') {
    try {
      const esc = (s: string) => (s || '').toString().replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      let stream = 'BT\n';
      const write = (x: number, y: number, text: string, size: number) => {
        stream += `/F1 ${size} Tf\n1 0 0 1 ${x} ${y} Tm\n(${esc(text)}) Tj\n`;
      };
      const totalNum = parseFloat(invoice.total) || 0;
      let fee = 15.0;
      const base = totalNum > fee ? (totalNum - fee).toFixed(2) : totalNum.toFixed(2);
      if (totalNum <= fee) fee = 0;
      write(50, 740, `Invoice ${invoice.id}`, 18);
      write(450, 740, `5minute.`, 22);
      write(50, 665, userName || `Customer`, 10);
      let y = 600;
      write(50, y, `Service`, 10);
      write(300, y, `Quantity`, 10);
      write(400, y, `Unit price (${invoice.currency})`, 10);
      write(500, y, `Total (${invoice.currency})`, 10);
      y -= 25;
      write(50, y, `${invoice.service}`, 10);
      write(300, y, `1`, 10);
      write(400, y, `${base}`, 10);
      write(500, y, `${base}`, 10);
      stream += 'ET\n';
      const length = new Blob([stream]).size;
      const pdfData = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length ${length} >>\nstream\n${stream}endstream\nendobj\ntrailer\n<< /Root 1 0 R /Size 5 >>\n%%EOF`;
      const blob = new Blob([pdfData], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {}
  }
};

const g = global as any;
if (!g.CatDoesStore) {
  g.CatDoesStore = {
    role: 'buyer',
    activeView: 'menu',
    workspaceActiveView: 'menu',
    serviceStatusTab: 'ACTIVE',
    listeners: [],
    viewListeners: [],
    setRole(r: any) {
      this.role = r;
      this.listeners.forEach((l: any) => l(r));
    },
    subscribe(l: any) {
      this.listeners.push(l);
      return () => {
        this.listeners = this.listeners.filter((x: any) => x !== l);
      };
    },
  };
}
if (!g.CatDoesStore.workspaceActiveView) {
  g.CatDoesStore.workspaceActiveView = 'menu';
}
if (!Array.isArray(g.CatDoesStore.listeners)) {
  g.CatDoesStore.listeners = [];
}
if (!Array.isArray(g.CatDoesStore.viewListeners)) {
  g.CatDoesStore.viewListeners = [];
}
if (typeof g.CatDoesStore.setRole !== 'function') {
  g.CatDoesStore.setRole = function setRole(r: 'buyer' | 'seller') {
    this.role = r;
    (this.listeners || []).forEach((l: any) => {
      try {
        l(r);
      } catch {}
    });
  };
}
if (typeof g.CatDoesStore.subscribe !== 'function') {
  g.CatDoesStore.subscribe = function subscribe(l: any) {
    if (!Array.isArray(this.listeners)) this.listeners = [];
    this.listeners.push(l);
    return () => {
      this.listeners = (this.listeners || []).filter((x: any) => x !== l);
    };
  };
}

// Match `_layout.tsx` hydration-safe web desktop (>= 1024px non-touch) detection
function useIsDesktopWebSplit(): boolean {
  const { width: nativeWidth } = useWindowDimensions();
  const [state, setState] = useState({ ready: false, width: 0, isTouch: false });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const update = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      let isTouch = false;
      try {
        const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
        const noHover = window.matchMedia?.('(hover: none)')?.matches;
        isTouch = Boolean(coarse || (noHover && (navigator.maxTouchPoints || 0) > 0));
      } catch {}
      setState({ ready: w > 0, width: w, isTouch });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq = window.matchMedia?.('(pointer: coarse)');
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
    }
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', update);
      }
    };
  }, [nativeWidth]);

  return Platform.OS === 'web' && state.ready && !state.isTouch && state.width >= 1024;
}

// Left-Right Segmented Pill Toggle for Buyer / Provider (CSS transition on Web, native spring on iOS/Android)
function RoleSegmentedToggle({
  role,
  onSelectRole,
  isDark,
  isCompactPhone,
  isWide,
}: {
  role: 'buyer' | 'seller';
  onSelectRole: (next: 'buyer' | 'seller') => void;
  isDark: boolean;
  isCompactPhone: boolean;
  isWide: boolean;
}) {
  const segWidth = isCompactPhone ? 58 : isWide ? 72 : 64;
  const thumbHeight = isCompactPhone ? 24 : isWide ? 28 : 26;
  const innerPad = 2;
  const borderW = 1;
  const trackWidth = segWidth * 2 + innerPad * 2 + borderW * 2;
  const trackHeight = thumbHeight + innerPad * 2 + borderW * 2;
  const fontSize = isCompactPhone ? 10 : isWide ? 11.5 : 11;
  const isSeller = role === 'seller';

  const slideAnim = useRef(new Animated.Value(isSeller ? segWidth : 0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Animated.spring(slideAnim, {
      toValue: isSeller ? segWidth : 0,
      bounciness: 3,
      speed: 20,
      useNativeDriver: true,
    }).start();
  }, [isSeller, segWidth, slideAnim]);

  const trackBg = isDark ? '#1E1E22' : '#ECECEF';
  const trackBorder = isDark ? '#3A3A40' : '#D4D4D8';
  const inactiveText = isDark ? '#A1A1AA' : '#62646A';
  const thumbBg = '#FDCB02';
  const activeText = '#18181B';

  const thumbBaseStyle = {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: segWidth,
    height: thumbHeight,
    borderRadius: thumbHeight / 2,
    backgroundColor: thumbBg,
    zIndex: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: isDark ? 0.35 : 0.14,
    shadowRadius: 3,
    elevation: 2,
  };

  return (
    <View
      style={[
        styles.roleToggleTrack,
        {
          width: trackWidth,
          height: trackHeight,
          borderRadius: trackHeight / 2,
          borderWidth: borderW,
          backgroundColor: trackBg,
          borderColor: trackBorder,
        },
        Platform.OS === 'web'
          ? ({
              boxShadow: isDark
                ? 'inset 0 1px 3px rgba(0,0,0,0.45)'
                : 'inset 0 1px 2px rgba(0,0,0,0.08)',
            } as any)
          : null,
      ]}
    >
      <View style={[styles.roleToggleInner, { margin: innerPad }]}>
        {Platform.OS === 'web' ? (
          <View
            style={[
              thumbBaseStyle,
              {
                transform: [{ translateX: isSeller ? segWidth : 0 }],
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                pointerEvents: 'none',
              } as any,
            ]}
          />
        ) : (
          <Animated.View
            pointerEvents="none"
            style={[
              thumbBaseStyle,
              {
                transform: [{ translateX: slideAnim }],
              },
            ]}
          />
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Switch to Buyer"
          accessibilityState={{ selected: !isSeller }}
          onPress={() => onSelectRole('buyer')}
          style={[
            styles.roleToggleOption,
            { width: segWidth, height: thumbHeight },
            Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
          ]}
        >
          <Text
            style={[
              styles.roleToggleTxt,
              { fontSize, color: !isSeller ? activeText : inactiveText },
              !isSeller && styles.roleToggleTxtActive,
            ]}
            numberOfLines={1}
          >
            Buyer
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Switch to Provider"
          accessibilityState={{ selected: isSeller }}
          onPress={() => onSelectRole('seller')}
          style={[
            styles.roleToggleOption,
            { width: segWidth, height: thumbHeight },
            Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
          ]}
        >
          <Text
            style={[
              styles.roleToggleTxt,
              { fontSize, color: isSeller ? activeText : inactiveText },
              isSeller && styles.roleToggleTxtActive,
            ]}
            numberOfLines={1}
          >
            Provider
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const MenuItem = ({ icon, title, onPress, isLast = false, badgeText = '', colors }: any) => {
  const isDarkMode = colors?.mode === 'dark';
  const titleColor = isDarkMode ? colors.text : '#18181B';
  const dividerColor = isDarkMode ? colors.border : '#EFEFEF';

  return (
    <TouchableOpacity
      activeOpacity={0.65}
      style={[
        styles.menuItem,
        !isLast && { borderBottomWidth: 1, borderBottomColor: dividerColor },
        Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
      ]}
      onPress={onPress}
    >
      {icon ? <Text style={styles.menuIcon}>{icon}</Text> : null}
      <Text style={[styles.menuTitle, { color: titleColor }]}>{title}</Text>
      {badgeText ? (
        <View
          style={[
            styles.menuBadge,
            {
              backgroundColor: isDarkMode ? colors.brandSoft : '#F4F4F5',
              borderColor: isDarkMode ? colors.brandBorder : '#E4E4E7',
            },
          ]}
        >
          <Text style={[styles.menuBadgeTxt, { color: isDarkMode ? colors.brand : '#18181B' }]}>
            {badgeText}
          </Text>
        </View>
      ) : null}
      <Text style={[styles.menuChevron, { color: colors?.textMuted || '#95979D' }]}>›</Text>
    </TouchableOpacity>
  );
};

const CustomCheckbox = ({ value, onValueChange }: any) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={() => onValueChange(!value)}
    style={[styles.customCheckbox, value && styles.customCheckboxChecked]}
  >
    {value && <Text style={styles.customCheckmark}>✓</Text>}
  </TouchableOpacity>
);

// Upwork-style responsive Invite Providers view with full dark/light theme support
const InviteSellersLocal = ({ jobData, setActiveView, showCustomAlert, colors, isDark }: any) => {
  const { width } = useWindowDimensions();
  const isSplit = width >= 860;
  const [activeTab, setActiveTab] = useState<'invite' | 'offers'>('invite');
  const [invitedSellers, setInvitedSellers] = useState<string[]>([]);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const cardBorder = isDark ? colors.border : '#E5E7EB';
  const subtleBg = isDark ? colors.surfaceMuted : '#F7F7F8';
  const activeUnderline = isDark ? '#FDCB02' : '#18181B';

  const handleSendInviteLocal = (seller: any) => {
    if (invitedSellers.includes(seller.id)) return;
    setInvitedSellers((prev) => [...prev, seller.id]);
    showCustomAlert('Invitation Sent', `You have invited ${seller.name} to quote for this job.`, true);
  };

  const budgetDisplay = formatJobBudget(jobData);
  const offersCount = Number(jobData?.offersCount) || 0;

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.innerBackBtn, { borderBottomColor: hairline }, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
        onPress={() => setActiveView('all_jobs')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to All Jobs</Text>
      </TouchableOpacity>

      <View style={[styles.inviteLayout, isSplit && styles.inviteLayoutSplit]}>
        {/* Left Job Summary Panel */}
        <View
          style={[
            styles.inviteSummaryCard,
            isSplit && styles.inviteSummaryCardSplit,
            { backgroundColor: subtleBg, borderColor: cardBorder },
          ]}
        >
          <View
            style={[
              styles.jobStatusPill,
              {
                backgroundColor: isDark ? 'rgba(34, 197, 94, 0.14)' : '#ECFDF5',
                borderColor: isDark ? 'rgba(34, 197, 94, 0.32)' : '#BBF7D0',
                alignSelf: 'flex-start',
                marginBottom: 12,
              },
            ]}
          >
            <Text style={[styles.jobStatusPillTxt, { color: isDark ? '#4ADE80' : '#15803D' }]}>
              OPEN FOR QUOTES
            </Text>
          </View>

          <Text style={[styles.inviteSummaryTitle, { color: primaryText }]}>
            {jobData?.title || 'Home Aircond Chemical Cleaning'}
          </Text>

          {jobData?.category ? (
            <Text style={[styles.inviteSummaryCat, { color: secondaryText }]}>
              {jobData.category}
            </Text>
          ) : null}

          <View style={[styles.inviteSummaryDivider, { backgroundColor: hairline }]} />

          <View style={styles.inviteMetaList}>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Work type</Text>
              <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                {jobData?.jobType || 'One-time'} task
              </Text>
            </View>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Budget</Text>
              <Text style={[styles.inviteMetaVal, { color: primaryText, fontVariant: ['tabular-nums'] }]}>
                {budgetDisplay}
              </Text>
            </View>
            <View style={styles.inviteMetaItem}>
              <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Delivery timeline</Text>
              <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                {jobData?.budgetPrefs?.date || 'Flexible'}
              </Text>
            </View>
            {jobData?.location ? (
              <View style={styles.inviteMetaItem}>
                <Text style={[styles.inviteMetaLabel, { color: secondaryText }]}>Location</Text>
                <Text style={[styles.inviteMetaVal, { color: primaryText }]}>
                  {jobData.location}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Right Providers & Offers Area */}
        <View style={styles.inviteMainCol}>
          <View style={[styles.jobsTabsBar, { borderBottomColor: hairline }]}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={[
                styles.jobsTabBtn,
                activeTab === 'invite' && { borderBottomColor: activeUnderline },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
              onPress={() => setActiveTab('invite')}
            >
              <Text
                style={[
                  styles.jobsTabTxt,
                  { color: activeTab === 'invite' ? primaryText : secondaryText },
                  activeTab === 'invite' && styles.jobsTabTxtActive,
                ]}
              >
                Invite providers ({MOCK_SELLERS.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={[
                styles.jobsTabBtn,
                activeTab === 'offers' && { borderBottomColor: activeUnderline },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
              onPress={() => setActiveTab('offers')}
            >
              <Text
                style={[
                  styles.jobsTabTxt,
                  { color: activeTab === 'offers' ? primaryText : secondaryText },
                  activeTab === 'offers' && styles.jobsTabTxtActive,
                ]}
              >
                Offers ({offersCount})
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'invite' ? (
            <View style={{ marginTop: 18 }}>
              <Text style={[styles.inviteCountHint, { color: secondaryText }]}>
                {MOCK_SELLERS.length} verified local providers match this job
              </Text>

              <View style={styles.inviteCardsStack}>
                {MOCK_SELLERS.map((sl: any) => {
                  const isInvited = invitedSellers.includes(sl.id);
                  return (
                    <View
                      key={sl.id}
                      style={[
                        styles.flCard,
                        { backgroundColor: cardBg, borderColor: cardBorder },
                        !isDark && styles.softCardShadow,
                      ]}
                    >
                      <View style={styles.flHeader}>
                        <View style={styles.flIdentity}>
                          <Image source={{ uri: sl.logo }} style={[styles.flLogo, { backgroundColor: subtleBg }]} />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={styles.flNameRow}>
                              <Text style={[styles.flName, { color: primaryText }]} numberOfLines={1}>
                                {sl.name}
                              </Text>
                              {sl.vetted ? (
                                <View style={[styles.flMiniBadge, { backgroundColor: isDark ? colors.brandSoft : '#FEF9C3' }]}>
                                  <Text style={[styles.flMiniBadgeTxt, { color: isDark ? '#FDCB02' : '#854D0E' }]}>
                                    Verified
                                  </Text>
                                </View>
                              ) : sl.level ? (
                                <View style={[styles.flMiniBadge, { backgroundColor: subtleBg }]}>
                                  <Text style={[styles.flMiniBadgeTxt, { color: secondaryText }]}>
                                    {sl.level}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={[styles.flMeta, { color: secondaryText }]} numberOfLines={1}>
                              ★ {sl.rating} ({sl.reviews}) · {sl.type} · {sl.location}
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          disabled={isInvited}
                          style={[
                            styles.flSendBtn,
                            isInvited && {
                              backgroundColor: isDark ? colors.surfaceMuted : '#F1F5F9',
                              borderWidth: 1,
                              borderColor: cardBorder,
                            },
                            Platform.OS === 'web' ? ({ cursor: isInvited ? 'default' : 'pointer' } as any) : null,
                          ]}
                          onPress={() => handleSendInviteLocal(sl)}
                        >
                          <Text style={[styles.flSendBtnTxt, isInvited && { color: secondaryText }]}>
                            {isInvited ? '✓ Invitation sent' : 'Send invitation'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {Array.isArray(sl.tags) && sl.tags.length > 0 && (
                        <View style={styles.flTagsRow}>
                          {sl.tags.map((tag: string) => (
                            <View
                              key={`${sl.id}_${tag}`}
                              style={[styles.flTagPill, { backgroundColor: subtleBg, borderColor: hairline }]}
                            >
                              <Text style={[styles.flTagTxt, { color: secondaryText }]}>{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}

                      <View style={[styles.flFooter, { borderTopColor: hairline }]}>
                        <Text style={[styles.flPrice, { color: primaryText }]}>{sl.price}</Text>
                        {sl.responsive ? (
                          <Text style={[styles.flResponsiveTxt, { color: isDark ? '#4ADE80' : '#15803D' }]}>
                            ● Usually responds quickly
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.jobsEmptyBox}>
              <Text style={styles.jobsEmptyIcon}>📬</Text>
              <Text style={[styles.jobsEmptyTitle, { color: primaryText }]}>No offers yet</Text>
              <Text style={[styles.jobsEmptySub, { color: secondaryText }]}>
                Providers are reviewing your job request. Invite matching specialists to receive quotes faster.
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.jobsEmptyBtn, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
                onPress={() => setActiveTab('invite')}
              >
                <Text style={styles.jobsEmptyBtnTxt}>Browse matching providers</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

// Upwork-style All Jobs view aligned with Buyer Orders typography, pill search & underline tabs
const AllJobsLocal = ({ setActiveView, onNavigateToInvite, colors, isDark }: any) => {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const [jobs] = useState<any[]>(MOCK_ALL_JOBS_TESTING);
  const [filterTab, setFilterTab] = useState<'all' | 'open' | 'one_time' | 'ongoing'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const hairline = isDark ? colors.border : '#EFEFEF';
  const cardBg = isDark ? colors.surface : '#FFFFFF';
  const cardBorder = isDark ? colors.border : '#E5E7EB';
  const subtleBg = isDark ? colors.surfaceMuted : '#F4F4F5';
  const activeUnderline = isDark ? '#FDCB02' : '#18181B';

  const openCount = jobs.filter((j) => (j.status || 'open') === 'open').length;
  const oneTimeCount = jobs.filter((j) => (j.jobType || '').toLowerCase() === 'one-time').length;
  const ongoingCount = jobs.filter((j) => (j.jobType || '').toLowerCase() === 'ongoing').length;

  const tabs: { key: 'all' | 'open' | 'one_time' | 'ongoing'; label: string }[] = [
    { key: 'all', label: `All (${jobs.length})` },
    { key: 'open', label: `Open (${openCount})` },
    { key: 'one_time', label: `One-time (${oneTimeCount})` },
    { key: 'ongoing', label: `Ongoing (${ongoingCount})` },
  ];

  const q = searchQuery.trim().toLowerCase();
  const filteredJobs = jobs.filter((job) => {
    if (filterTab === 'open' && (job.status || 'open') !== 'open') return false;
    if (filterTab === 'one_time' && (job.jobType || '').toLowerCase() !== 'one-time') return false;
    if (filterTab === 'ongoing' && (job.jobType || '').toLowerCase() !== 'ongoing') return false;
    if (!q) return true;
    return (
      String(job.title || '').toLowerCase().includes(q) ||
      String(job.category || '').toLowerCase().includes(q) ||
      String(job.location || '').toLowerCase().includes(q) ||
      String(job.jobType || '').toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView
      style={styles.flexScroll}
      contentContainerStyle={styles.scrollSettings}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.innerBackBtn, { borderBottomColor: hairline }, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
        onPress={() => setActiveView('menu')}
      >
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Menu</Text>
      </TouchableOpacity>

      {/* Header Row matching Buyer Orders */}
      <View style={[styles.jobsHeaderRow, isWide && styles.jobsHeaderRowWide]}>
        <View style={{ flex: 1, minWidth: 220 }}>
          <Text style={[styles.jobsPageTitle, isWide && styles.jobsPageTitleWide, { color: primaryText }]}>
            All Jobs
          </Text>
          <Text style={[styles.jobsPageSub, { color: secondaryText }]}>
            Manage your posted job briefs, track quotes, and invite local providers.
          </Text>
        </View>

        <View style={[styles.jobsHeaderControls, !isWide && { width: '100%' }]}>
          <View
            style={[
              styles.jobsSearchPill,
              {
                backgroundColor: subtleBg,
                borderColor: isDark ? colors.borderStrong : '#E4E4E7',
              },
              !isWide && { flex: 1, minWidth: 0 },
            ]}
          >
            <Text style={styles.jobsSearchIcon}>🔍</Text>
            <TextInput
              style={[styles.jobsSearchInput, { color: primaryText }]}
              placeholder="Search jobs"
              placeholderTextColor={colors.textMuted || '#95979D'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSearchQuery('')}
                style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null}
              >
                <Text style={{ fontSize: 12, color: secondaryText, paddingHorizontal: 4 }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.createNewBtnLocal, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
            onPress={() => router.push('/post-brief')}
          >
            <Text style={styles.createNewBtnTxtLocal}>+ Post a Job</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Underline Filter Tabs */}
      <View style={[styles.jobsTabsBar, { borderBottomColor: hairline }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.jobsTabsScroll}>
          {tabs.map((tab) => {
            const active = filterTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.75}
                style={[
                  styles.jobsTabBtn,
                  active && { borderBottomColor: activeUnderline },
                  Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                ]}
                onPress={() => setFilterTab(tab.key)}
              >
                <Text
                  style={[
                    styles.jobsTabTxt,
                    { color: active ? primaryText : secondaryText },
                    active && styles.jobsTabTxtActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Responsive Job Cards */}
      {filteredJobs.length === 0 ? (
        <View style={styles.jobsEmptyBox}>
          <Text style={styles.jobsEmptyIcon}>📋</Text>
          <Text style={[styles.jobsEmptyTitle, { color: primaryText }]}>No jobs found</Text>
          <Text style={[styles.jobsEmptySub, { color: secondaryText }]}>
            {q || filterTab !== 'all'
              ? 'No posted jobs match your current search or filter.'
              : 'Post a job brief to get free quotes from verified local providers.'}
          </Text>
          {q || filterTab !== 'all' ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.jobsEmptyOutlineBtn,
                { borderColor: cardBorder, backgroundColor: cardBg },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
              onPress={() => {
                setSearchQuery('');
                setFilterTab('all');
              }}
            >
              <Text style={[styles.jobsEmptyOutlineTxt, { color: primaryText }]}>Clear filters</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.jobsEmptyBtn, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
              onPress={() => router.push('/post-brief')}
            >
              <Text style={styles.jobsEmptyBtnTxt}>+ Post a Job</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.jobsCardsStack}>
          {filteredJobs.map((job: any) => {
            const isHovered = Platform.OS === 'web' && hoveredId === job.id;
            const offersCount = Number(job.offersCount) || 0;
            const hoverProps =
              Platform.OS === 'web'
                ? ({
                    onMouseEnter: () => setHoveredId(job.id),
                    onMouseLeave: () => setHoveredId((prev) => (prev === job.id ? null : prev)),
                  } as any)
                : {};

            return (
              <View
                key={job.id}
                style={[
                  styles.jobCard,
                  {
                    backgroundColor: cardBg,
                    borderColor: isHovered ? (isDark ? '#FDCB02' : '#D4D4D8') : cardBorder,
                  },
                  !isDark && styles.softCardShadow,
                  Platform.OS === 'web'
                    ? ({
                        transition: 'border-color 150ms ease, box-shadow 150ms ease',
                      } as any)
                    : null,
                ]}
                {...hoverProps}
              >
                <View style={styles.jobCardTopRow}>
                  <View style={styles.jobCardBadges}>
                    <View
                      style={[
                        styles.jobStatusPill,
                        {
                          backgroundColor: isDark ? 'rgba(34, 197, 94, 0.14)' : '#ECFDF5',
                          borderColor: isDark ? 'rgba(34, 197, 94, 0.32)' : '#BBF7D0',
                        },
                      ]}
                    >
                      <Text style={[styles.jobStatusPillTxt, { color: isDark ? '#4ADE80' : '#15803D' }]}>
                        OPEN FOR QUOTES
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.jobTypePill,
                        { backgroundColor: subtleBg, borderColor: hairline },
                      ]}
                    >
                      <Text style={[styles.jobTypePillTxt, { color: secondaryText }]}>
                        {job.jobType || 'One-time'}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.jobPostedDate, { color: colors.textMuted || secondaryText }]}>
                    Posted {formatShortDate(job.created_at)}
                  </Text>
                </View>

                <Text style={[styles.jobCardTitle, { color: primaryText }]}>{job.title}</Text>

                {(job.category || job.location) && (
                  <Text style={[styles.jobCardSubMeta, { color: secondaryText }]} numberOfLines={1}>
                    {[job.category, job.location].filter(Boolean).join(' · ')}
                  </Text>
                )}

                <View style={[styles.jobCardFooter, { borderTopColor: hairline }]}>
                  <View style={styles.jobMetaGrid}>
                    <View style={styles.jobMetaCell}>
                      <Text style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}>
                        Budget
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {formatJobBudget(job)}
                      </Text>
                    </View>

                    <View style={styles.jobMetaCell}>
                      <Text style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}>
                        Timeline
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {job?.budgetPrefs?.date || 'Flexible'}
                      </Text>
                    </View>

                    <View style={styles.jobMetaCell}>
                      <Text style={[styles.jobMetaLabel, { color: colors.textMuted || secondaryText }]}>
                        Offers
                      </Text>
                      <Text style={[styles.jobMetaValue, { color: primaryText }]}>
                        {offersCount} {offersCount === 1 ? 'offer' : 'offers'}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.jobInviteBtn,
                      {
                        backgroundColor: isHovered ? '#FDCB02' : 'transparent',
                        borderColor: isHovered ? '#FDCB02' : isDark ? colors.borderStrong : '#18181B',
                      },
                      Platform.OS === 'web'
                        ? ({
                            cursor: 'pointer',
                            transition: 'background-color 140ms ease, border-color 140ms ease',
                          } as any)
                        : null,
                    ]}
                    onPress={() => onNavigateToInvite(job)}
                  >
                    <Text
                      style={[
                        styles.jobInviteBtnTxt,
                        { color: isHovered ? '#18181B' : primaryText },
                      ]}
                    >
                      Invite providers →
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const BuyerProfileLocal = (props: any) => {
  const {
    avatarUrl,
    uploadingAvatar,
    handlePickBuyerAvatar,
    buyerName,
    setBuyerName,
    buyerLangs,
    setShowBuyerLangDropdown,
    buyerCountry,
    setShowBuyerCountryDropdown,
    isSavingBuyerProfile,
    handleSaveBuyerProfile,
    setActiveView,
    colors,
    isDark,
  } = props;
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';
  const hairline = isDark ? colors.border : '#EFEFEF';

  return (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={[styles.innerBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('menu')}>
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Menu</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Profile</Text>
      <View style={{ maxWidth: 600, marginTop: 14 }}>
        {/* Profile Photo Upload */}
        <View style={styles.buyerAvatarRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={uploadingAvatar}
            onPress={handlePickBuyerAvatar}
            style={[
              styles.buyerAvatarCircle,
              {
                backgroundColor: colors.brandSoft,
                borderColor: colors.brand,
              },
              Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
            ]}
          >
            {uploadingAvatar ? (
              <ActivityIndicator size="small" color="#18181B" />
            ) : avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.buyerAvatarImg} />
            ) : (
              <Text style={{ fontSize: 28 }}>📷</Text>
            )}
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={uploadingAvatar}
              onPress={handlePickBuyerAvatar}
              style={[
                styles.buyerAvatarBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.borderStrong,
                },
                Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
              ]}
            >
              <Text style={[styles.buyerAvatarBtnTxt, { color: primaryText }]}>
                {uploadingAvatar ? 'Uploading...' : avatarUrl ? 'Change photo' : 'Upload photo'}
              </Text>
            </TouchableOpacity>
            <Text style={[styles.buyerAvatarHint, { color: secondaryText }]}>
              JPG or PNG · Max 5 MB. Saved automatically.
            </Text>
          </View>
        </View>

        <View style={styles.formRow}>
          <Text style={[styles.formLabel, { color: primaryText }]}>Display Name</Text>
          <TextInput
            style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
            value={buyerName}
            onChangeText={setBuyerName}
            placeholder="What should we call you?"
            placeholderTextColor="#95979D"
          />
        </View>
        <View style={styles.formRow}>
          <Text style={[styles.formLabel, { color: primaryText }]}>Spoken Languages</Text>
          <TouchableOpacity
            style={[
              styles.formInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
            ]}
            onPress={() => setShowBuyerLangDropdown(true)}
          >
            <Text style={{ color: buyerLangs ? primaryText : '#95979D', fontSize: 14 }}>
              {buyerLangs || 'Select a language'}
            </Text>
            <Text style={{ color: '#95979D', fontSize: 12 }}>▼</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.formRow}>
          <Text style={[styles.formLabel, { color: primaryText }]}>Country</Text>
          <TouchableOpacity
            style={[
              styles.formInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
            ]}
            onPress={() => setShowBuyerCountryDropdown(true)}
          >
            <Text style={{ color: buyerCountry ? primaryText : '#95979D', fontSize: 14 }}>
              {buyerCountry || 'Select a country'}
            </Text>
            <Text style={{ color: '#95979D', fontSize: 12 }}>▼</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 10 }}>
          <TouchableOpacity
            style={[
              styles.yellowBtnCentered,
              { marginTop: 0 },
              Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
            ]}
            onPress={handleSaveBuyerProfile}
            disabled={isSavingBuyerProfile}
          >
            {isSavingBuyerProfile ? (
              <ActivityIndicator color="#18181B" />
            ) : (
              <Text style={styles.yellowBtnTxt}>Save Profile</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const SellerServicesLocal = (props: any) => {
  const {
    myServices,
    serviceStatusTab,
    setServiceStatusTab,
    acceptingOrders,
    togglingCustomOrder,
    handleToggleCustomOrders,
    setServiceToDelete,
    setDeleteModalVisible,
    setActiveView,
  } = props;
  const filteredServices = myServices.filter(
    (item: any) => (item.status ? item.status.replace(/_/g, ' ') : 'ACTIVE').toUpperCase() === serviceStatusTab
  );

  const renderHeader = () => (
    <View style={styles.gigsHeaderBox}>
      <View style={styles.gigsTopRow}>
        <Text style={styles.eMainTitle}>My Services</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, marginRight: 6, fontWeight: '600', color: '#222325' }}>
              Accept Custom Orders
            </Text>
            <Switch
              disabled={togglingCustomOrder}
              value={acceptingOrders}
              onValueChange={handleToggleCustomOrders}
              trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
              thumbColor={'#18181B'}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          <TouchableOpacity style={styles.createGigBtnCompact} onPress={() => router.push('/(tabs)/explore')}>
            <Text style={styles.createGigBtnTxtCompact}>+ CREATE NEW SERVICE</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 10, borderBottomWidth: 1, borderColor: '#EFEFEF' }}
      >
        {SERVICE_STATUS_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.gigTab, serviceStatusTab === tab && styles.gigTabActive]}
            onPress={() => setServiceStatusTab(tab)}
          >
            <Text style={[styles.gigTabTxt, serviceStatusTab === tab && styles.gigTabTxtActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => {
    const imgs = parseJsonArray(item.image_urls);
    const isActive = serviceStatusTab === 'ACTIVE';
    return (
      <View style={styles.gigCard}>
        <View style={styles.gigCardTop}>
          {imgs.length > 0 ? (
            <Image source={{ uri: imgs[0] }} style={styles.gigThumb} />
          ) : (
            <View style={styles.gigThumbPlaceholder} />
          )}
          <View style={styles.gigTitleBox}>
            <Text style={styles.gigTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.gigPrice}>Starting at MYR {item.price_lite}</Text>
          </View>
        </View>
        <View style={styles.gigFooterRow}>
          {isActive ? (
            <View style={styles.gigStatsCompact}>
              <View style={[styles.gigStatItemCompact, { paddingLeft: 0 }]}>
                <Text style={styles.gigStatValCompact}>{item.impressions || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>IMPRESSIONS</Text>
              </View>
              <View style={styles.gigStatItemCompact}>
                <Text style={styles.gigStatValCompact}>{item.clicks || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>CLICKS</Text>
              </View>
              <View style={styles.gigStatItemCompact}>
                <Text style={styles.gigStatValCompact}>{item.orders_count || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>ORDERS</Text>
              </View>
              <View style={[styles.gigStatItemCompact, { borderRightWidth: 0, paddingRight: 0 }]}>
                <Text style={styles.gigStatValCompact}>{item.cancellations || 0}</Text>
                <Text style={styles.gigStatLabelCompact}>CANCELLATIONS</Text>
              </View>
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <View style={styles.gigActionCompact}>
            <TouchableOpacity
              style={styles.gigDeleteBtnCompact}
              onPress={() => {
                setServiceToDelete(item.id);
                setDeleteModalVisible(true);
              }}
            >
              <Text style={styles.gigDeleteBtnTextCompact}>🗑 Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.gigEditBtnCompact}
              onPress={() => router.push({ pathname: '/edit-service', params: { id: item.id } })}
            >
              <Text style={styles.gigEditBtnTextCompact}>✏️ Edit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      <FlatList
        style={styles.flexScroll}
        data={filteredServices}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 32, marginBottom: 10 }}>⚡️</Text>
            <Text style={styles.emptyTitle}>Ready to start offering services?</Text>
            <Text style={styles.emptySub}>Create your first service listing and connect with local customers.</Text>
          </View>
        )}
      />
    </View>
  );
};

const SellerEarningsLocal = (props: any) => {
  const { metrics, receivedOrders, setPayoutModalVisible, setActiveView } = props;
  const renderHeader = () => (
    <View style={styles.earningsDashboard}>
      <Text style={styles.eMainTitle}>Earnings Dashboard</Text>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Available funds</Text>
        <Text style={styles.eCardSub}>Balance available for withdrawal</Text>
        <Text style={styles.eAmount}>MYR {metrics.available.toFixed(2)}</Text>
        <TouchableOpacity style={styles.eActionBtn} onPress={() => setPayoutModalVisible(true)}>
          <Text style={styles.eActionBtnTxt}>Withdraw funds</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Future payments</Text>
        <Text style={styles.eCardSub}>Payments being cleared (7-day holding)</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.clearing.toFixed(2)}</Text>
        <View style={styles.eDivider} />
        <Text style={styles.eCardSub}>Payments for active orders</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.active.toFixed(2)}</Text>
      </View>
      <View style={styles.eCard}>
        <Text style={styles.eCardHeader}>Earnings &amp; expenses</Text>
        <Text style={styles.eCardSub}>Earnings to date</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.toDate.toFixed(2)}</Text>
        <Text style={styles.eHintTxt}>Your earnings since joining.</Text>
        <View style={styles.eDivider} />
        <Text style={styles.eCardSub}>Expenses to date (As a Buyer)</Text>
        <Text style={styles.eAmountMini}>MYR {metrics.expenses.toFixed(2)}</Text>
        <Text style={styles.eHintTxt}>Money you spent on purchases.</Text>
      </View>
      <Text style={styles.sectionTitle}>Completed Transactions</Text>
    </View>
  );

  const renderItem = ({ item }: { item: any }) => {
    const isCompleted = item.status === 'completed';
    if (!isCompleted) return null;
    const netAmt = Number(item.seller_net_payout) || Number(item.price_paid) || Number(item.service?.price_lite) || 0;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.transactionRow}
        onPress={() => router.push({ pathname: '/order-detail', params: { id: item.id } })}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.trxTitle} numberOfLines={1}>
            Order: {item.service?.title || 'Custom Service'}
          </Text>
          <Text style={styles.trxMeta}>{formatDate(item.updated_at || item.created_at)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.trxAmount, { color: '#15803D' }]}>+MYR {netAmt.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.flexScroll}>
      <TouchableOpacity style={styles.innerBackBtn} onPress={() => setActiveView('menu')}>
        <Text style={styles.innerBackTxt}>← Back to Menu</Text>
      </TouchableOpacity>
      <FlatList
        style={styles.flexScroll}
        data={receivedOrders.filter((o: any) => o.status === 'completed')}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No completed transactions yet.</Text>
          </View>
        )}
      />
    </View>
  );
};

export function AccountHubScreen({ routeMode = 'profile' }: { routeMode?: AccountHubRouteMode }) {
  const { colors, isDark, setThemeMode } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktopSplit = useIsDesktopWebSplit();
  const isWorkspaceDesktop = isDesktopSplit && routeMode === 'workspace';
  const isProfileDesktop = isDesktopSplit && routeMode === 'profile';

  const isCompactPhone = width > 0 && width < 390;
  const isWide = width >= 768;
  const toggleTrackHeight = isCompactPhone ? 30 : isWide ? 34 : 32;
  const { openView, t } = useLocalSearchParams<{ openView?: string; t?: string }>();

  const storeViewKey = routeMode === 'workspace' ? 'workspaceActiveView' : 'activeView';

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savedTotalCount, setSavedTotalCount] = useState(0);

  const loadSavedCounts = useCallback(async () => {
    try {
      const [provIds, pkgIds] = await Promise.all([
        fetchSavedProviderIds(),
        fetchSavedPackageIds(),
      ]);
      setSavedTotalCount(provIds.size + pkgIds.size);
    } catch {
      setSavedTotalCount(0);
    }
  }, []);

  const [role, _setRole] = useState<'buyer' | 'seller'>(g.CatDoesStore.role || 'buyer');
  const setRole = useCallback((val: 'buyer' | 'seller') => {
    g.CatDoesStore.setRole(val);
    _setRole(val);
  }, []);

  const [activeView, _setActiveView] = useState<string>(g.CatDoesStore[storeViewKey] || 'menu');
  const setActiveView = useCallback(
    (val: string) => {
      g.CatDoesStore[storeViewKey] = val;
      _setActiveView(val);
    },
    [storeViewKey]
  );

  // Navigate to a view, hopping across the split sidebar tabs on desktop when needed
  const navigateToView = useCallback(
    (targetView: string) => {
      const normalized = targetView === 'billing' ? 'billing_payments' : targetView;
      if (isProfileDesktop && WORKSPACE_VIEWS.has(normalized)) {
        router.push({
          pathname: '/(tabs)/workspace' as any,
          params: { openView: normalized, t: String(Date.now()) },
        });
        return;
      }
      if (isWorkspaceDesktop && PROFILE_VIEWS.has(normalized)) {
        router.push({
          pathname: '/(tabs)/two',
          params: { openView: normalized, t: String(Date.now()) },
        });
        return;
      }
      setActiveView(normalized);
    },
    [isProfileDesktop, isWorkspaceDesktop, setActiveView]
  );

  const lastHandledParamRef = useRef<string>('');

  // Keep role synced across mounted Buyer/Provider & Profile tabs, and reset mismatched desktop sub-views
  useEffect(() => {
    const unsubscribeRole = g.CatDoesStore.subscribe((nextRole: 'buyer' | 'seller') => {
      _setRole(nextRole);
      if (isDesktopSplit) {
        const curView = g.CatDoesStore[storeViewKey] || 'menu';
        if (!isViewAllowedForDesktop(routeMode, nextRole, curView)) {
          g.CatDoesStore[storeViewKey] = 'menu';
          _setActiveView('menu');
        }
      }
    });
    return unsubscribeRole;
  }, [isDesktopSplit, routeMode, storeViewKey]);

  // Reset to menu on desktop if a cross-tab or opposite-role view remains open after resize/role change
  useEffect(() => {
    if (!isDesktopSplit || activeView === 'menu') return;
    if (!isViewAllowedForDesktop(routeMode, role, activeView)) {
      setActiveView('menu');
    }
  }, [isDesktopSplit, routeMode, role, activeView, setActiveView]);

  useEffect(() => {
    g.CatDoesStore.viewListeners = g.CatDoesStore.viewListeners || [];
    const listener = (v: string) => {
      if (!v) return;
      const normalized = v === 'billing' ? 'billing_payments' : v;
      if (isDesktopSplit) {
        const curRole: 'buyer' | 'seller' = g.CatDoesStore.role || 'buyer';
        if (!isViewAllowedForDesktop(routeMode, curRole, normalized)) return;
      }
      _setActiveView(normalized);
    };
    g.CatDoesStore.viewListeners.push(listener);
    return () => {
      g.CatDoesStore.viewListeners = g.CatDoesStore.viewListeners.filter((x: any) => x !== listener);
    };
  }, [isDesktopSplit, routeMode]);

  const [serviceStatusTab, _setServiceStatusTab] = useState(g.CatDoesStore.serviceStatusTab || 'ACTIVE');
  const setServiceStatusTab = (val: string) => {
    g.CatDoesStore.serviceStatusTab = val;
    _setServiceStatusTab(val);
  };

  const navigation = useNavigation();

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authFeedback, setAuthFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [isAdminStaff, setIsAdminStaff] = useState(false);
  const authEmailRef = useRef<any>(null);
  const authPasswordRef = useRef<any>(null);

  const unlockWebInput = (el: any) => {
    if (Platform.OS === 'web' && typeof el?.removeAttribute === 'function') {
      el.removeAttribute('readonly');
    }
  };

  // Block aggressive browser password-manager autofill on Web until the user clicks/focuses the field
  useEffect(() => {
    if (Platform.OS !== 'web' || loading || user) return;
    const applyAntiAutofill = (el: any, fieldName: string, autoCompleteVal: string) => {
      if (!el || typeof el.setAttribute !== 'function') return;
      el.setAttribute('name', fieldName);
      el.setAttribute('autocomplete', autoCompleteVal);
      el.setAttribute('readonly', 'readonly');
      el.setAttribute('data-lpignore', 'true');
      el.setAttribute('data-1p-ignore', 'true');
      el.setAttribute('data-form-type', 'other');
    };
    const raf = requestAnimationFrame(() => {
      applyAntiAutofill(authEmailRef.current, 'five_min_hub_email_entry', 'off');
      applyAntiAutofill(authPasswordRef.current, 'five_min_hub_pass_entry', 'new-password');
    });
    return () => cancelAnimationFrame(raf);
  }, [loading, user]);

  useFocusEffect(
    useCallback(() => {
      const latestRole: 'buyer' | 'seller' = g.CatDoesStore.role || 'buyer';
      _setRole(latestRole);
      if (g.CatDoesStore.serviceStatusTab) _setServiceStatusTab(g.CatDoesStore.serviceStatusTab);
      loadSavedCounts();

      if (openView) {
        const normalized = openView === 'billing' ? 'billing_payments' : String(openView);
        const sig = `${routeMode}::${isDesktopSplit ? 'd' : 'm'}::${normalized}::${t || ''}`;

        // Forward legacy/cross-tab openView params on desktop
        if (isProfileDesktop && WORKSPACE_VIEWS.has(normalized)) {
          if (lastHandledParamRef.current !== sig) {
            lastHandledParamRef.current = sig;
            router.replace({
              pathname: '/(tabs)/workspace' as any,
              params: { openView: normalized, t: t || String(Date.now()) },
            });
          }
          return;
        }
        if (isWorkspaceDesktop && PROFILE_VIEWS.has(normalized)) {
          if (lastHandledParamRef.current !== sig) {
            lastHandledParamRef.current = sig;
            router.replace({
              pathname: '/(tabs)/two',
              params: { openView: normalized, t: t || String(Date.now()) },
            });
          }
          return;
        }

        if (lastHandledParamRef.current !== sig) {
          lastHandledParamRef.current = sig;
          if (SELLER_WORKSPACE_VIEWS.has(normalized)) {
            setRole('seller');
          } else if (BUYER_WORKSPACE_VIEWS.has(normalized) || normalized === 'buyer_profile') {
            setRole('buyer');
          }
          setActiveView(normalized);
          return;
        }
      }

      const stored = g.CatDoesStore[storeViewKey] || 'menu';
      if (!isDesktopSplit || isViewAllowedForDesktop(routeMode, latestRole, stored)) {
        _setActiveView(stored);
      } else {
        g.CatDoesStore[storeViewKey] = 'menu';
        _setActiveView('menu');
      }
    }, [
      openView,
      t,
      routeMode,
      isDesktopSplit,
      isProfileDesktop,
      isWorkspaceDesktop,
      storeViewKey,
      loadSavedCounts,
      setActiveView,
      setRole,
    ])
  );

  useEffect(() => {
    const unsubscribe = (navigation as any).addListener('tabPress', () => {
      setActiveView('menu');
    });
    return unsubscribe;
  }, [navigation, setActiveView]);

  const [myServices, setMyServices] = useState<any[]>([]);
  const [receivedOrders, setReceivedOrders] = useState<any[]>([]);
  const [, setBoughtOrders] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({ available: 0, clearing: 0, active: 0, toDate: 0, expenses: 0 });
  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [togglingCustomOrder, setTogglingCustomOrder] = useState(false);
  const [selectedJobToInvite, setSelectedJobToInvite] = useState<any>(null);
  const [buyerName, setBuyerName] = useState('');
  const [buyerLangs, setBuyerLanguages] = useState('English');
  const [buyerCountry, setBuyerCountry] = useState('Malaysia');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isSavingBuyerProfile, setIsSavingBuyerProfile] = useState(false);
  const [showBuyerCountryDropdown, setShowBuyerCountryDropdown] = useState(false);
  const [showBuyerLangDropdown, setShowBuyerLangDropdown] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [tfaEnabled, setTfaEnabled] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editField, setEditField] = useState<'name' | 'email' | 'visibility' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isSavingInfo, setIsSavingInfo] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isSavingNotifs, setIsSavingNotifs] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    inbox_email: true,
    inbox_push: true,
    order_msg_email: true,
    order_msg_push: true,
    order_upd_email: true,
    order_upd_push: true,
    rating_email: true,
    rating_push: true,
    buyer_email: true,
    buyer_push: true,
    account_push: true,
    gig_push: true,
    other_email: true,
    realtime: true,
    sound: true,
  });
  const [billingTab, setBillingTab] = useState(BILLING_TABS[0]);
  const [billingSearch, setBillingSearch] = useState('');
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [billingFilterDate, setBillingFilterDate] = useState('Date range');
  const [billingFilterDoc, setBillingFilterDoc] = useState('Document');
  const [billingFilterCurrency, setBillingFilterCurrency] = useState('Currency');
  const [filterModal, setFilterModal] = useState<{ visible: boolean; type: 'Date range' | 'Document' | 'Currency' }>({
    visible: false,
    type: 'Date range',
  });
  const [dateRangeFrom, setDateRangeFrom] = useState('');
  const [dateRangeTo, setDateRangeTo] = useState('');
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [activeDateInput, setActiveDateInput] = useState<'from' | 'to' | null>(null);
  const [calDate, setCalDate] = useState(new Date(2026, 11, 1));
  const [billName, setBillName] = useState('');
  const [billCompany, setBillCompany] = useState('');
  const [billCountry, setBillCountry] = useState('Malaysia');
  const [billState, setBillState] = useState('');
  const [billAddress, setBillAddress] = useState('');
  const [billCity, setBillCity] = useState('');
  const [billZip, setBillZip] = useState('');
  const [billTax, setBillTax] = useState('');
  const [billEmailInvoices, setBillEmailInvoices] = useState(false);
  const [isSavingBillInfo, setIsSavingBillInfo] = useState(false);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [addPaymentModalVisible, setAddPaymentModalVisible] = useState(false);
  const [selectedPaymentType, setSelectedPaymentType] = useState<string | null>(null);
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<any[]>([]);

  const [subInvoices, setSubInvoices] = useState<any[]>([]);
  const [cancelSubModalVisible, setCancelSubModalVisible] = useState(false);
  const [cancellingSub, setCancellingSub] = useState(false);

  const [globalAlert, setGlobalAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    isSuccess: boolean;
  }>({ visible: false, title: '', message: '', isSuccess: false });

  const showCustomAlert = (title: string, message: string, isSuccess = false) => {
    setGlobalAlert({ visible: true, title, message, isSuccess });
  };

  const loadSubscriptionReceipts = useCallback(async (uid: string, profData: any) => {
    let localList: any[] = [];
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(`5min_sub_invoices_${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {}
    }

    if (localList.length === 0 && profData?.is_subscribed) {
      const planType = profData.subscription_plan === 'yearly' ? 'yearly' : 'monthly';
      const amt = planType === 'yearly' ? 468 : 49;
      localList = [
        {
          id: `INV-PRO-${String(uid).slice(0, 6).toUpperCase()}`,
          date: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          type: 'Subscription Receipt',
          service:
            planType === 'yearly'
              ? '5minute Pro Plan Subscription (Yearly · 365 Days)'
              : '5minute Pro Plan Subscription (Monthly · 30 Days)',
          order: `SUB-${planType.toUpperCase()}`,
          currency: 'MYR',
          total: amt.toFixed(2),
          isSubscriptionInvoice: true,
        },
      ];
    }

    setSubInvoices(localList);
  }, []);

  const fetchCoreData = async () => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setUser(null);
        setProfile(null);
        setIsAdminStaff(false);
        setSavedTotalCount(0);
        setLoading(false);
        return;
      }
      setUser(session.user);
      const currentUserId = session.user.id;

      const userEmailLower = session.user.email?.toLowerCase() || '';
      if (userEmailLower === 'cosmoseedssg@gmail.com') {
        setIsAdminStaff(true);
      } else {
        const { data: roleData } = await supabase.from('admin_roles').select('role').eq('email', userEmailLower).maybeSingle();
        setIsAdminStaff(!!roleData?.role);
      }

      const { data: pData } = await supabase.from('profiles').select('*').eq('id', currentUserId).maybeSingle();
      if (pData) {
        setProfile(pData);
        setAcceptingOrders(pData.accepting_custom_orders !== false);
        const dName = pData.display_name || pData.full_name || '';
        setBillName(dName);
        setBuyerName(dName);
        if (pData.speak_language) setBuyerLanguages(pData.speak_language);
        if (pData.country) {
          const baseCountry = pData.country.split('·')[0].trim();
          setBillCountry(baseCountry || 'Malaysia');
          setBuyerCountry(baseCountry || 'Malaysia');
        }
        await loadSubscriptionReceipts(currentUserId, pData);
      }

      const { data: rawOrders, error } = await supabase
        .from('orders')
        .select(`*, service:services(title, image_urls, price_lite)`)
        .or(`seller_id.eq.${currentUserId},buyer_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (!error && rawOrders) {
        const profileIds = new Set<string>();
        rawOrders.forEach((o: any) => {
          if (o.buyer_id) profileIds.add(o.buyer_id);
          if (o.seller_id) profileIds.add(o.seller_id);
        });

        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, display_name, avatar_url')
          .in('id', Array.from(profileIds));

        const profileMap: Record<string, any> = {};
        if (profilesData) {
          profilesData.forEach((p: any) => {
            profileMap[p.id] = p;
          });
        }

        const enrichedOrders = rawOrders.map((o: any) => ({
          ...o,
          buyer: profileMap[o.buyer_id] || null,
          seller: profileMap[o.seller_id] || null,
        }));

        const bOrders = enrichedOrders.filter((o: any) => o.buyer_id === currentUserId);
        const rOrders = enrichedOrders.filter((o: any) => o.seller_id === currentUserId);
        setBoughtOrders(bOrders);
        setReceivedOrders(rOrders);

        let activeAmt = 0,
          clearingAmt = 0,
          availableAmt = 0,
          totalEarnedAmt = 0,
          expensesAmt = 0;
        const now = new Date().getTime();

        rOrders.forEach((o: any) => {
          const netPrice =
            Number(o.seller_net_payout) || Number(o.base_amount) || Number(o.price_paid) || Number(o.service?.price_lite) || 0;
          const orderStatus = (o.status || '').toLowerCase();

          if (orderStatus === 'in_progress' || orderStatus === 'pending' || orderStatus === 'delivered') {
            activeAmt += netPrice;
          } else if (orderStatus === 'completed') {
            totalEarnedAmt += netPrice;
            const completedDate = new Date(o.updated_at || o.created_at).getTime();
            const daysPassed = (now - completedDate) / (1000 * 3600 * 24);

            if (daysPassed < 7) {
              clearingAmt += netPrice;
            } else {
              availableAmt += netPrice;
            }
          }
        });

        bOrders.forEach((o: any) => {
          const price = Number(o.price_paid) || Number(o.service?.price_lite) || 0;
          if ((o.status || '').toLowerCase() === 'completed') {
            expensesAmt += price;
          }
        });

        setMetrics({ available: availableAmt, clearing: clearingAmt, active: activeAmt, toDate: totalEarnedAmt, expenses: expensesAmt });
      }

      const { data: svcs } = await supabase
        .from('services')
        .select('*')
        .eq('seller_id', currentUserId)
        .order('created_at', { ascending: false });
      setMyServices(svcs || []);

      await loadSavedCounts();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCoreData();
    const unsubSaved = subscribeSavedChanges(() => {
      loadSavedCounts();
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchCoreData();
      else {
        setUser(null);
        setProfile(null);
        setIsAdminStaff(false);
        setSavedTotalCount(0);
        setAuthEmail('');
        setAuthPassword('');
      }
    });
    return () => {
      unsubSaved();
      subscription.unsubscribe();
    };
  }, [loadSavedCounts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCoreData();
  }, []);

  const handleConfirmCancelSubscription = async () => {
    if (!user?.id) return;
    setCancelSubModalVisible(false);
    setCancellingSub(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_subscribed: false,
          license_verified: false,
          subscription_plan: 'free',
          subscription_expires_at: null,
        })
        .eq('id', user.id);

      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({
            is_subscribed: false,
            license_verified: false,
          })
          .eq('id', user.id);
        if (fallbackErr) throw fallbackErr;
      }

      try {
        await supabase
          .from('active_ads')
          .update({ is_active: false, is_subscribed: false })
          .eq('seller_id', user.id);
      } catch {}

      if (g.CatDoesStore) {
        delete g.CatDoesStore[PROFILE_CACHE_KEY];
        delete g.CatDoesStore[ADS_CACHE_KEY];
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(PROFILE_CACHE_KEY);
          window.localStorage.removeItem(ADS_CACHE_KEY);
        } catch {}
      }

      setProfile((prev: any) => ({
        ...(prev || {}),
        is_subscribed: false,
        license_verified: false,
        subscription_plan: 'free',
        subscription_expires_at: null,
      }));

      showCustomAlert(
        'Subscription Cancelled',
        'Your Pro subscription has been cancelled and your account has reverted to the Free Plan.',
        true
      );
    } catch (err: any) {
      showCustomAlert('Cancel Failed', err.message);
    } finally {
      setCancellingSub(false);
    }
  };

  // Pick, compress & save Buyer avatar photo directly to Supabase Storage (`avatars`) and `profiles.avatar_url`
  const handlePickBuyerAvatar = async () => {
    if (!user?.id || uploadingAvatar) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        showCustomAlert('File Too Large', 'Profile photo must be under 5 MB.');
        return;
      }

      setUploadingAvatar(true);
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const fileName = `buyer_avatar_${user.id}_${uniqueSuffix}.jpg`;
      const blob = await optimizeAvatarAsset(asset, 480);

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
      if (uploadError) throw uploadError;

      const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(fileName);
      const publicUrl = pubData?.publicUrl;
      if (!publicUrl) throw new Error('Could not retrieve uploaded photo URL.');

      const { error: dbError } = await supabase
        .from('profiles')
        .upsert({ id: user.id, avatar_url: publicUrl });
      if (dbError) throw dbError;

      setProfile((prev: any) => ({ ...(prev || { id: user.id }), avatar_url: publicUrl }));

      // Keep provider profile cache in sync if it belongs to the same user
      if (g.CatDoesStore?.[PROFILE_CACHE_KEY]?.id === user.id) {
        g.CatDoesStore[PROFILE_CACHE_KEY] = {
          ...g.CatDoesStore[PROFILE_CACHE_KEY],
          avatar_url: publicUrl,
        };
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.id === user.id) {
              window.localStorage.setItem(
                PROFILE_CACHE_KEY,
                JSON.stringify({ ...parsed, avatar_url: publicUrl })
              );
            }
          }
        } catch {}
      }

      showCustomAlert('Success', 'Profile photo updated!', true);
    } catch (err: any) {
      showCustomAlert('Upload Failed', err?.message || 'Could not upload photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveBuyerProfile = async () => {
    Keyboard.dismiss();
    setIsSavingBuyerProfile(true);
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: buyerName,
        full_name: buyerName,
        speak_language: buyerLangs,
        country: buyerCountry,
      });
      if (error) throw error;
      setProfile({ ...profile, display_name: buyerName, full_name: buyerName, speak_language: buyerLangs, country: buyerCountry });
      showCustomAlert('Success', 'Profile updated.', true);
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsSavingBuyerProfile(false);
    }
  };

  const handleSelectRole = (nextRole: 'buyer' | 'seller') => {
    if (nextRole === role) return;
    setRole(nextRole);
    setActiveView('menu');
  };

  const openEditModal = (f: 'name' | 'email' | 'visibility', val: string) => {
    setEditField(f);
    setEditValue(val);
    setEditModalVisible(true);
  };

  const isDeactivated = profile?.account_status === 'deactivated';

  const confirmStatusChange = async () => {
    setIsUpdatingStatus(true);
    const nextStatus = isDeactivated ? 'active' : 'deactivated';
    try {
      await supabase.from('profiles').upsert({ id: user.id, account_status: nextStatus });
      setProfile({ ...profile, account_status: nextStatus });
      setStatusModalVisible(false);
      showCustomAlert('Success', `Account ${nextStatus}.`, true);
    } catch (e: any) {
      showCustomAlert('Error', e.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const savePersonalInfo = async () => {
    if (!editField || (!editValue.trim() && editField !== 'visibility')) return;
    setIsSavingInfo(true);
    try {
      if (editField === 'name') {
        await supabase.from('profiles').upsert({ id: user.id, full_name: editValue, display_name: editValue });
        setProfile({ ...profile, full_name: editValue, display_name: editValue });
      } else if (editField === 'email') {
        await supabase.auth.updateUser({ email: editValue });
        showCustomAlert('Verification Sent', 'Please check your new email inbox.', true);
      } else if (editField === 'visibility') {
        await supabase.from('profiles').upsert({ id: user.id, visibility: editValue });
        setProfile({ ...profile, visibility: editValue });
      }
      setEditModalVisible(false);
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    Keyboard.dismiss();
    if (!currentPassword || !newPassword || !confirmPassword) return showCustomAlert('Error', 'Please fill in all password fields.');
    if (newPassword !== confirmPassword) return showCustomAlert('Error', 'New passwords do not match.');
    if (!validatePassword(newPassword)) return showCustomAlert('Weak Password', '8+ chars, upper, lower, numbers required.');
    setIsUpdatingPassword(true);
    try {
      await supabase.auth.updateUser({ password: newPassword });
      showCustomAlert('Success', 'Password updated.', true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: any) {
      showCustomAlert('Update Failed', e.message);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleToggleCustomOrders = async (v: boolean) => {
    setAcceptingOrders(v);
    setTogglingCustomOrder(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        const { error } = await supabase
          .from('profiles')
          .upsert({ id: session.user.id, accepting_custom_orders: v });
        if (error) throw error;
        setProfile((prev: any) =>
          prev ? { ...prev, accepting_custom_orders: v } : prev
        );
      }
    } catch (err) {
      setAcceptingOrders(!v);
    } finally {
      setTogglingCustomOrder(false);
    }
  };

  const confirmDelete = async () => {
    if (!serviceToDelete) return;
    setLoading(true);
    setDeleteModalVisible(false);
    try {
      await supabase.from('services').delete().eq('id', serviceToDelete);
      fetchCoreData();
    } catch (err: any) {
      showCustomAlert('Delete Error', err.message);
      setLoading(false);
    } finally {
      setServiceToDelete(null);
    }
  };

  const changeMonthClick = (offset: number) => {
    setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + offset, 1));
  };

  const hairline = isDark ? colors.border : '#EFEFEF';
  const primaryText = isDark ? colors.text : '#18181B';
  const secondaryText = isDark ? colors.textSecondary : '#5E5E5E';

  const isSubscribed = !!profile?.is_subscribed;
  const planTierLabel = profile?.subscription_plan === 'yearly' ? 'Yearly Pro' : 'Monthly Pro';
  const planPriceText = profile?.subscription_plan === 'yearly' ? 'MYR 468.00 / yr' : 'MYR 49.00 / mo';

  let daysRemaining = 0;
  let expiresDateText = '';
  if (isSubscribed) {
    if (profile?.subscription_expires_at) {
      const expMs = new Date(profile.subscription_expires_at).getTime();
      daysRemaining = Math.max(0, Math.ceil((expMs - Date.now()) / (1000 * 60 * 60 * 24)));
      expiresDateText = new Date(expMs).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } else {
      daysRemaining = 30;
      expiresDateText = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }

  const adminCompactButton = isAdminStaff ? (
    <TouchableOpacity
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Open Admin Control Panel"
      style={[
        styles.adminCompactBtn,
        {
          height: toggleTrackHeight,
          borderRadius: toggleTrackHeight / 2,
          paddingHorizontal: isCompactPhone ? 10 : isWide ? 13 : 11,
          borderColor: isDark ? 'rgba(253, 203, 2, 0.55)' : '#27272A',
        },
        Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
      ]}
      onPress={() => router.push('/admin')}
    >
      <Text
        style={[
          styles.adminCompactBtnTxt,
          { fontSize: isCompactPhone ? 10.5 : isWide ? 11.5 : 11 },
        ]}
        numberOfLines={1}
      >
        {isWide ? '🛡️ Admin Panel' : '🛡️ Admin'}
      </Text>
    </TouchableOpacity>
  ) : null;

  const showRoleToggleInProfileHeader = !isProfileDesktop;
  const showHeaderRightCol = isProfileDesktop
    ? !!profile?.is_subscribed || isAdminStaff
    : isWide || !isAdminStaff || !!profile?.is_subscribed;

  const renderBillingPayments = () => {
    const allInvoices = [...subInvoices, ...MOCK_INVOICES];

    const handleDownloadSelectedPDF = () => {
      if (selectedInvoices.length === 0) return;
      const firstInvoice = allInvoices.find((i) => i.id === selectedInvoices[0]);
      if (firstInvoice) {
        triggerPDFDownload(
          `Invoice_${firstInvoice.id}.pdf`,
          firstInvoice,
          profile?.display_name || profile?.full_name || 'Customer'
        );
        showCustomAlert('PDF Downloaded', 'Successfully generated PDF.', true);
        setSelectedInvoices([]);
      }
    };
    const handleDownloadSinglePDF = (id: string) => {
      const inv = allInvoices.find((i) => i.id === id);
      if (inv) {
        triggerPDFDownload(`Invoice_${id}.pdf`, inv, profile?.display_name || profile?.full_name || 'Customer');
        showCustomAlert('PDF Downloaded', `Invoice ${id} generated.`, true);
      }
    };
    const handleDownloadReport = () => {
      showCustomAlert('Export', 'CSV Export triggered.', true);
    };
    const handleSelectAllInvoices = () => {
      if (selectedInvoices.length === allInvoices.length) setSelectedInvoices([]);
      else setSelectedInvoices(allInvoices.map((inv) => inv.id));
    };
    const handleSelectInvoice = (id: string) => {
      if (selectedInvoices.includes(id)) setSelectedInvoices(selectedInvoices.filter((i) => i !== id));
      else setSelectedInvoices([...selectedInvoices, id]);
    };

    const filteredInvoices = allInvoices.filter((inv) => {
      const q = billingSearch.toLowerCase();
      const matchSearch =
        !q ||
        inv.id.toLowerCase().includes(q) ||
        inv.order.toLowerCase().includes(q) ||
        String(inv.service || '').toLowerCase().includes(q);
      const matchDoc =
        billingFilterDoc === 'Document' ||
        billingFilterDoc === 'All Documents' ||
        inv.type.toLowerCase().includes(billingFilterDoc.toLowerCase());
      const matchCurrency =
        billingFilterCurrency === 'Currency' ||
        billingFilterCurrency === 'All Currencies' ||
        inv.currency === billingFilterCurrency;
      let matchDate = true;
      if (billingFilterDate !== 'Date range') {
        if (billingFilterDate === 'Dec 2026') matchDate = inv.date.includes('/12/2026');
      }
      return matchSearch && matchDoc && matchCurrency && matchDate;
    });

    return (
      <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={[styles.billingBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('menu')}>
          <Text style={[styles.billingBackTxt, { color: primaryText }]}>← Back to Menu</Text>
        </TouchableOpacity>
        <Text style={[styles.billingMainTitle, { color: primaryText }]}>Billing and payments</Text>

        <View style={[styles.billingTabsWrapper, { borderBottomColor: hairline }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.billingTabsContainer}>
            {BILLING_TABS.map((tab: string) => (
              <TouchableOpacity
                key={tab}
                style={[styles.billingTab, billingTab === tab && styles.billingTabActive]}
                onPress={() => setBillingTab(tab)}
              >
                <Text style={[styles.billingTabTxt, billingTab === tab && { color: primaryText }]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {billingTab === 'Billing history' && (
          <View style={styles.billingContent}>
            <View style={styles.billingFiltersRow}>
              <View style={styles.billingDropdownGrp}>
                <TouchableOpacity
                  style={[styles.billingFilterBtn, billingFilterDate !== 'Date range' && { borderColor: '#222325' }]}
                  onPress={() => setFilterModal({ visible: true, type: 'Date range' })}
                >
                  <Text style={styles.billingFilterBtnTxt}>{billingFilterDate} ⌄</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.billingFilterBtn, billingFilterDoc !== 'Document' && { borderColor: '#222325' }]}
                  onPress={() => setFilterModal({ visible: true, type: 'Document' })}
                >
                  <Text style={styles.billingFilterBtnTxt}>{billingFilterDoc} ⌄</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.billingSearchBox}>
                <Text style={styles.billingSearchIcon}>🔍</Text>
                <TextInput
                  style={styles.billingSearchInput}
                  placeholder="Search by invoice, plan or order"
                  placeholderTextColor="#94A3B8"
                  value={billingSearch}
                  onChangeText={setBillingSearch}
                />
              </View>
            </View>
            <View style={styles.billingResultsRow}>
              <Text style={[styles.billingResultsTxt, { color: secondaryText }]}>
                Showing results 1-{filteredInvoices.length} of {filteredInvoices.length}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
                {selectedInvoices.length > 0 && (
                  <>
                    <Text style={{ fontSize: 13, color: secondaryText, fontWeight: '600' }}>
                      Selected ({selectedInvoices.length})
                    </Text>
                    <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadSelectedPDF}>
                      <Text style={{ color: '#E11D48', marginRight: 6, fontWeight: '700' }}>📄</Text>
                      <Text style={[styles.billingDownloadTxt, { color: primaryText }]}>Download selected</Text>
                    </TouchableOpacity>
                  </>
                )}
                <TouchableOpacity style={styles.billingDownloadBtn} onPress={handleDownloadReport}>
                  <Text style={{ color: primaryText, marginRight: 6, fontWeight: '700' }}>📄</Text>
                  <Text style={[styles.billingDownloadTxt, { color: primaryText }]}>Download report</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ width: '100%', marginBottom: 20 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
                <View style={styles.tableContainer}>
                  <View style={styles.tableHeader}>
                    <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                      <CustomCheckbox
                        value={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                        onValueChange={handleSelectAllInvoices}
                      />
                    </View>
                    <Text style={[styles.tableColHeader, { width: 100 }]}>Date</Text>
                    <Text style={[styles.tableColHeader, { width: 180 }]}>Document</Text>
                    <Text style={[styles.tableColHeader, { width: 250 }]}>Service</Text>
                    <Text style={[styles.tableColHeader, { width: 150 }]}>Order</Text>
                    <Text style={[styles.tableColHeader, { width: 80 }]}>Currency</Text>
                    <Text style={[styles.tableColHeader, { width: 80 }]}>Total</Text>
                    <Text style={[styles.tableColHeader, { width: 60, textAlign: 'center' }]}>PDF</Text>
                  </View>
                  {filteredInvoices.map((inv: any) => {
                    const isSelected = selectedInvoices.includes(inv.id);
                    const totalVal = inv.isSubscriptionInvoice
                      ? parseFloat(inv.total).toFixed(2)
                      : (parseFloat(inv.total) + 15.0).toFixed(2);
                    return (
                      <View key={inv.id} style={[styles.tableRow, isSelected && styles.tableRowSelected]}>
                        <View style={[styles.tableColCheck, { alignItems: 'center' }]}>
                          <CustomCheckbox value={isSelected} onValueChange={() => handleSelectInvoice(inv.id)} />
                        </View>
                        <Text style={[styles.tableColTxt, { width: 100 }]}>{inv.date}</Text>
                        <View style={{ width: 180 }}>
                          <Text style={styles.tableColTxt}>{inv.type}</Text>
                          <Text style={styles.tableColTxtSub}>{inv.id}</Text>
                        </View>
                        <Text style={[styles.tableColTxt, { width: 250 }]}>{inv.service}</Text>
                        <TouchableOpacity
                          style={{ width: 150 }}
                          onPress={() => showCustomAlert('Order Link', `Viewing details for ${inv.order}`)}
                        >
                          <Text style={styles.tableLinkTxt}>{inv.order}</Text>
                        </TouchableOpacity>
                        <Text style={[styles.tableColTxtBold, { width: 80 }]}>{inv.currency}</Text>
                        <Text style={[styles.tableColTxtBold, { width: 80 }]}>{totalVal}</Text>
                        <TouchableOpacity style={{ width: 60, alignItems: 'center' }} onPress={() => handleDownloadSinglePDF(inv.id)}>
                          <Text style={{ fontSize: 16, color: '#64748B' }}>↓</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          </View>
        )}

        {billingTab === 'Billing info' && (
          <View style={styles.billingContent}>
            <View style={{ maxWidth: 600 }}>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Full name</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billName}
                  onChangeText={setBillName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Company name</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billCompany}
                  onChangeText={setBillCompany}
                  placeholder="Optional"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Country</Text>
                <TouchableOpacity
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    },
                  ]}
                  onPress={() => setShowCountryDropdown(true)}
                >
                  <Text style={{ color: billCountry ? primaryText : '#95979D', fontSize: 14 }}>
                    {billCountry || 'Select a country'}
                  </Text>
                  <Text style={{ color: '#95979D', fontSize: 12 }}>▼</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>State/Region</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billState}
                  onChangeText={setBillState}
                  placeholder="e.g. Johor / Selangor"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Address</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billAddress}
                  onChangeText={setBillAddress}
                  placeholder="Street or POB"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>City</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billCity}
                  onChangeText={setBillCity}
                  placeholder="e.g. Johor Bahru"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Postal code</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billZip}
                  onChangeText={setBillZip}
                  placeholder="Enter postal code"
                  placeholderTextColor="#95979D"
                />
              </View>
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: primaryText }]}>Tax ID / SSM / ACRA No.</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  value={billTax}
                  onChangeText={setBillTax}
                  placeholder="Optional"
                  placeholderTextColor="#95979D"
                />
              </View>

              <View style={{ marginTop: 20 }}>
                <Text style={[styles.formLabel, { fontSize: 15, color: primaryText }]}>Invoices</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 30 }}>
                  <CustomCheckbox value={billEmailInvoices} onValueChange={setBillEmailInvoices} />
                  <Text style={{ fontSize: 13, color: secondaryText, marginLeft: 10 }}>
                    I want to get invoices via email as well.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.yellowBtnCentered}
                onPress={() => {
                  setIsSavingBillInfo(true);
                  setTimeout(() => {
                    setIsSavingBillInfo(false);
                    showCustomAlert('Success', 'Billing info updated', true);
                  }, 600);
                }}
                disabled={isSavingBillInfo}
              >
                {isSavingBillInfo ? (
                  <ActivityIndicator color="#18181B" />
                ) : (
                  <Text style={styles.yellowBtnTxt}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {billingTab === 'Balances' && (
          <View style={styles.billingContent}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 25 }}>
              <View style={{ flex: 1, minWidth: 320 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: primaryText, marginBottom: 15 }}>
                  5minute Balance
                </Text>
                <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <Text style={styles.balanceLabel}>Earnings ⓘ</Text>
                    <TouchableOpacity onPress={() => navigateToView('seller_earnings')}>
                      <Text style={styles.balanceLink}>Your Earnings Page</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.balanceAmt, { color: primaryText }]}>
                    MYR {metrics?.available?.toFixed(2) || '0.00'}
                  </Text>
                  <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>Available for withdrawal or purchases.</Text>
                  <View style={[styles.secDivider, { marginVertical: 25, backgroundColor: hairline }]} />
                  <Text style={[styles.balanceLabel, { marginBottom: 12 }]}>From canceled orders ⓘ</Text>
                  <Text style={[styles.balanceAmt, { fontSize: 24, marginBottom: 10, color: primaryText }]}>MYR 0.00</Text>
                </View>
              </View>

              <View style={{ flex: 1, minWidth: 320 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: primaryText, marginBottom: 15 }}>
                  5minute Credits
                </Text>
                <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.balanceLabel, { marginBottom: 20 }]}>Credits ⓘ</Text>
                  <Text style={[styles.balanceAmt, { color: primaryText }]}>MYR 0.00</Text>
                  <Text style={[styles.balanceDesc, { marginBottom: 30 }]}>Use for purchases.</Text>
                  <View style={[styles.secDivider, { marginVertical: 25, backgroundColor: hairline }]} />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: primaryText, marginBottom: 12 }}>
                    Like to earn some credits?
                  </Text>
                  <Text style={[styles.balanceDesc, { marginBottom: 20 }]}>
                    Refer people you know and everyone benefits!
                  </Text>
                  <TouchableOpacity
                    style={styles.yellowBtnCentered}
                    onPress={() => showCustomAlert('Referral', 'Share your 5minute link via WhatsApp to earn credits!')}
                  >
                    <Text style={styles.yellowBtnTxt}>Earn 5minute Credits</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}

        {billingTab === 'Payment methods' && (
          <View style={styles.billingContent}>
            {savedPaymentMethods.map((pm: any, idx: number) => (
              <View key={idx} style={[styles.savedPaymentRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={styles.savedPaymentIcon}>{pm.type === 'card' ? '💳' : '🅿️'}</Text>
                <Text style={[styles.savedPaymentTitle, { color: primaryText }]}>
                  {pm.type === 'card' ? 'Credit or debit card' : 'PayPal'}
                </Text>
                <Text style={styles.savedPaymentStatus}>● Connected</Text>
              </View>
            ))}
            <TouchableOpacity
              style={[styles.addPaymentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setAddPaymentModalVisible(true)}
            >
              <Text style={[styles.addPaymentPlus, { color: primaryText }]}>+</Text>
              <Text style={[styles.addPaymentTxt, { color: primaryText }]}>Add a payment method</Text>
            </TouchableOpacity>
          </View>
        )}

        {billingTab === 'Ongoing payments' && (
          <View style={styles.billingContent}>
            <View style={[styles.ongoingTableWrapper, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View style={{ minWidth: 820 }}>
                  <View style={styles.ongoingTableHeader}>
                    <Text style={[styles.tableColHeader, { flex: 2 }]}>Service</Text>
                    <Text style={[styles.tableColHeader, { flex: 1 }]}>Status</Text>
                    <Text style={[styles.tableColHeader, { flex: 1 }]}>Price</Text>
                    <Text style={[styles.tableColHeader, { flex: 1.2 }]}>Days Remaining</Text>
                    <Text style={[styles.tableColHeader, { flex: 1.1 }]}>Expires On</Text>
                    <Text style={[styles.tableColHeader, { flex: 1.2, textAlign: 'right' }]}>Subscription</Text>
                  </View>

                  {isSubscribed ? (
                    <View style={styles.ongoingSubRow}>
                      <View style={{ flex: 2, paddingRight: 10 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#222325' }}>
                          👑 5minute {planTierLabel}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#62646A', marginTop: 2 }}>
                          WhatsApp Direct, Past Work Gallery &amp; License Verification
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={[styles.subStateBadge, { backgroundColor: '#DCFCE7', alignSelf: 'flex-start' }]}>
                          <Text style={[styles.subStateBadgeTxt, { color: '#15803D' }]}>ACTIVE</Text>
                        </View>
                      </View>
                      <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#222325' }}>
                        {planPriceText}
                      </Text>
                      <Text style={{ flex: 1.2, fontSize: 13, fontWeight: '700', color: '#15803D' }}>
                        {daysRemaining} days left
                      </Text>
                      <Text style={{ flex: 1.1, fontSize: 13, color: '#62646A' }}>
                        {expiresDateText}
                      </Text>
                      <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                        <TouchableOpacity
                          style={styles.cancelSubPillBtn}
                          disabled={cancellingSub}
                          onPress={() => setCancelSubModalVisible(true)}
                        >
                          {cancellingSub ? (
                            <ActivityIndicator size="small" color="#E11D48" />
                          ) : (
                            <Text style={styles.cancelSubPillTxt}>Cancel Subscribe</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.ongoingEmptyState}>
                      <Text style={[styles.ongoingEmptyTitle, { color: primaryText }]}>
                        You don&apos;t have any ongoing payments (Free Plan)
                      </Text>
                      <TouchableOpacity
                        style={[styles.subscribeGoBtn, { marginTop: 12 }]}
                        onPress={() => router.push('/upgrade-pro')}
                      >
                        <Text style={styles.subscribeGoTxt}>Subscribe in Pro Subscription →</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderAccountSettingsMenu = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={[styles.innerBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('menu')}>
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Menu</Text>
      </TouchableOpacity>
      <View style={styles.acctHeaderBlock}>
        <Text style={[styles.acctMainTitle, { color: primaryText }]}>Account Settings</Text>
        <Text style={[styles.acctSubtext, { color: secondaryText }]}>
          Manage your appearance, personal information, security, and notifications.
        </Text>
      </View>

      {/* Appearance / Light & Dark Mode Card inside Account Settings */}
      <View
        style={[
          styles.acctCard,
          {
            backgroundColor: colors.surface,
            borderColor: isDark ? colors.brandBorder : colors.border,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 22 }}>{isDark ? '🌙' : '☀️'}</Text>
            <Text style={[styles.acctCardTitle, { color: primaryText, marginBottom: 0 }]}>
              Appearance (Light / Dark Mode)
            </Text>
          </View>
          <ThemeToggleButton compact />
        </View>
        <Text style={[styles.acctCardDesc, { color: secondaryText, marginBottom: 14 }]}>
          Choose how 5minute looks across all screens. Changes apply immediately everywhere.
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.themeChoiceBtn,
              {
                backgroundColor: !isDark ? colors.brand : colors.surfaceMuted,
                borderColor: !isDark ? '#18181B' : colors.borderStrong,
              },
            ]}
            onPress={() => setThemeMode('light')}
          >
            <Text style={[styles.themeChoiceTxt, { color: !isDark ? '#18181B' : primaryText }]}>
              ☀️ Light Mode
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.themeChoiceBtn,
              {
                backgroundColor: isDark ? colors.brand : colors.surfaceMuted,
                borderColor: isDark ? colors.brand : colors.borderStrong,
              },
            ]}
            onPress={() => setThemeMode('dark')}
          >
            <Text style={[styles.themeChoiceTxt, { color: isDark ? '#18181B' : primaryText }]}>
              🌙 Dark Mode
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.acctGrid}>
        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setActiveView('personal_info')}
        >
          <Text style={styles.acctCardIcon}>👤</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Personal info</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Provide personal details and how we can reach you.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setActiveView('account_security')}
        >
          <Text style={styles.acctCardIcon}>🔒</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Account security</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Manage your password, login methods, and account status.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.acctCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setActiveView('notifications')}
        >
          <Text style={styles.acctCardIcon}>🔔</Text>
          <Text style={[styles.acctCardTitle, { color: primaryText }]}>Notifications</Text>
          <Text style={[styles.acctCardDesc, { color: secondaryText }]}>
            Decide how you&apos;d like to stay updated on your 5minute activity.
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderPersonalInfo = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={[styles.innerBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('account_settings')}>
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Personal info</Text>
      <View style={styles.piContainer}>
        <View style={styles.piList}>
          {[
            { label: 'Full name', value: profile?.full_name || '', field: 'name' as const },
            { label: 'Display name', value: profile?.display_name || '', field: 'name' as const },
            { label: 'Email address', value: user?.email || '', field: 'email' as const },
            { label: 'Visibility', value: profile?.visibility || 'Online', field: 'visibility' as const },
          ].map((item) => (
            <View key={item.label} style={[styles.piRow, { borderBottomColor: hairline }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.piLabel, { color: primaryText }]}>{item.label}</Text>
                <Text style={[styles.piValue, { color: secondaryText }]}>{item.value || 'Not set'}</Text>
              </View>
              <TouchableOpacity onPress={() => openEditModal(item.field, item.value)}>
                <Text style={[styles.piActionText, { color: isDark ? colors.brand : '#18181B' }]}>
                  {item.field === 'visibility' ? 'Change' : 'Edit'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
        <View style={[styles.piInfoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.piInfoIconBox}>
            <Text style={styles.piInfoIcon}>🛡️</Text>
          </View>
          <Text style={[styles.piInfoTitle, { color: primaryText }]}>Which details can be edited?</Text>
          <Text style={[styles.piInfoDesc, { color: secondaryText }]}>
            Contact info and display names can be edited. Personal identities require verification.
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderAccountSecurity = () => (
    <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={[styles.innerBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('account_settings')}>
        <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
      </TouchableOpacity>
      <Text style={[styles.acctMainTitle, { color: primaryText }]}>Account security</Text>
      <View style={styles.secContainer}>
        <View style={[styles.secBlock, { borderBottomWidth: 1, borderColor: hairline }]}>
          <Text style={styles.secSectionTitle}>PASSWORD</Text>
          <View style={[styles.formRow, { marginTop: 20, flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Current password</Text>
            <View style={[styles.secInputWrapper, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}>
              <TextInput
                style={[styles.secInputInner, { color: primaryText }]}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrentPassword}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                <Text>{showCurrentPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.formRow, { flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>New password</Text>
            <View style={[styles.secInputWrapper, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}>
              <TextInput
                style={[styles.secInputInner, { color: primaryText }]}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNewPassword(!showNewPassword)}>
                <Text>{showNewPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.formRow, { flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Confirm password</Text>
            <View style={[styles.secInputWrapper, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}>
              <TextInput
                style={[styles.secInputInner, { color: primaryText }]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Text>{showConfirmPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.secHint}>At least 8 characters long, must contain uppercase, lowercase and a number.</Text>
          <TouchableOpacity
            style={[styles.secYellowBtn, { alignSelf: 'flex-end', marginTop: 15 }]}
            onPress={handleChangePassword}
            disabled={isUpdatingPassword}
          >
            {isUpdatingPassword ? (
              <ActivityIndicator color="#18181B" />
            ) : (
              <Text style={styles.secYellowBtnTxt}>Change password</Text>
            )}
          </TouchableOpacity>
        </View>
        <View style={[styles.secBlock, { borderBottomWidth: 1, borderColor: hairline }]}>
          <Text style={styles.secSectionTitle}>ACCOUNT ACCESS</Text>
          <View style={[styles.secRowTextBtn, { marginTop: 20 }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Two-factor authentication</Text>
            <Text style={[styles.secDescText, { color: secondaryText }]}>
              Adds an extra layer of security to your 5minute account.
            </Text>
            <Switch
              value={tfaEnabled}
              onValueChange={setTfaEnabled}
              trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
              thumbColor={'#18181B'}
            />
          </View>
        </View>
        <View style={[styles.secBlock, { borderBottomWidth: 0 }]}>
          <Text style={styles.secSectionTitle}>ACCOUNT STATUS</Text>
          <View style={[styles.secRowTextBtn, { marginTop: 20, alignItems: 'flex-start' }]}>
            <Text style={[styles.secLabel, { color: primaryText }]}>Visibility &amp; status</Text>
            <View style={{ flex: 1, marginRight: 20 }}>
              <View
                style={[
                  styles.statusTagLocalReadOnly,
                  {
                    alignSelf: 'flex-start',
                    marginBottom: 6,
                    paddingVertical: 4,
                    backgroundColor: isDeactivated ? '#FFE4E6' : '#FEF9C3',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusTagTxtLocalReadOnly,
                    { fontSize: 10, color: isDeactivated ? '#E11D48' : '#854D0E' },
                  ]}
                >
                  {isDeactivated ? 'ACCOUNT DEACTIVATED' : 'ACCOUNT ACTIVE'}
                </Text>
              </View>
              <Text style={[styles.secDescText, { color: secondaryText }]}>
                {isDeactivated
                  ? 'Your services are hidden and you cannot accept new orders.'
                  : 'Your profile and services are public. Toggle below to change.'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setStatusModalVisible(true)}>
              <Text style={[styles.piActionText, isDeactivated ? { color: '#15803D' } : { color: '#E11D48' }]}>
                {isDeactivated ? 'Reactivate' : 'Deactivate'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderNotifications = () => {
    const handleSaveNotifs = () => {
      Keyboard.dismiss();
      setIsSavingNotifs(true);
      setTimeout(() => {
        setIsSavingNotifs(false);
        showCustomAlert('Success', 'Preferences updated.', true);
      }, 600);
    };
    const Check = ({ field }: { field: keyof typeof notifPrefs }) => (
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.customCheckbox, notifPrefs[field] && styles.customCheckboxChecked]}
        onPress={() => setNotifPrefs({ ...notifPrefs, [field]: !notifPrefs[field] })}
      >
        {notifPrefs[field] && <Text style={styles.customCheckmark}>✓</Text>}
      </TouchableOpacity>
    );
    return (
      <ScrollView style={styles.flexScroll} contentContainerStyle={styles.scrollSettings} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={[styles.innerBackBtn, { borderBottomColor: hairline }]} onPress={() => setActiveView('account_settings')}>
          <Text style={[styles.innerBackTxt, { color: primaryText }]}>← Back to Account Settings</Text>
        </TouchableOpacity>
        <Text style={[styles.acctMainTitle, { color: primaryText }]}>Notifications</Text>
        <Text style={[styles.notifSubDesc, { color: secondaryText }]}>
          Choose how you receive updates. Preferences are synced across your devices.
        </Text>
        <View style={[styles.notifHeaderRow, { borderColor: colors.borderStrong }]}>
          <Text style={[styles.notifHeaderTxt, styles.notifLabelCol, { color: primaryText }]}>TYPE</Text>
          <Text style={[styles.notifHeaderTxt, styles.notifCheckCol, { color: primaryText }]}>EMAIL</Text>
          <Text style={[styles.notifHeaderTxt, styles.notifCheckCol, { color: primaryText }]}>PUSH</Text>
        </View>
        {[
          { key: 'inbox', label: 'New inbox messages' },
          { key: 'order_msg', label: 'Order messages' },
          { key: 'order_upd', label: 'Order updates' },
          { key: 'rating', label: 'Order ratings' },
          { key: 'buyer', label: 'Job leads (if provider)' },
          { key: 'gig', label: 'Service performance (if provider)' },
        ].map((item) => (
          <View key={item.key} style={[styles.notifRow, { borderColor: hairline }]}>
            <View style={styles.notifLabelCol}>
              <Text style={[styles.notifLabelTxt, { color: primaryText }]}>{item.label}</Text>
            </View>
            <View style={styles.notifCheckCol}>
              <Check field={`${item.key}_email` as any} />
            </View>
            <View style={styles.notifCheckCol}>
              <Check field={`${item.key}_push` as any} />
            </View>
          </View>
        ))}
        <View style={[styles.notifRealtimeRow, { borderColor: hairline }]}>
          <View style={{ flex: 1, marginRight: 20 }}>
            <Text style={[styles.notifLabelTxt, { color: primaryText }]}>Real-time updates</Text>
            <Text style={{ fontSize: 12, color: secondaryText, marginTop: 4 }}>
              Enable sound and dynamic visual alerts in app.
            </Text>
          </View>
          <Switch
            value={notifPrefs.realtime}
            onValueChange={(v) => setNotifPrefs({ ...notifPrefs, realtime: v, sound: v })}
            trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
            thumbColor={'#18181B'}
          />
        </View>
        <TouchableOpacity style={styles.notifUpdateBtn} onPress={handleSaveNotifs} disabled={isSavingNotifs}>
          {isSavingNotifs ? (
            <ActivityIndicator color="#18181B" />
          ) : (
            <Text style={styles.notifUpdateBtnTxt}>Save preferences</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    );
  };

  // Sign In handler aligned with app/auth.tsx role-based post-auth redirect
  const handleAuth = async () => {
    setAuthFeedback(null);
    const cleanEmail = authEmail.trim();
    if (!cleanEmail || !authPassword) {
      setAuthFeedback({ type: 'error', text: '⚠️ Please enter both email address and password.' });
      return;
    }

    Keyboard.dismiss();
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: authPassword,
      });
      if (error) {
        setAuthFeedback({ type: 'error', text: `❌ ${error.message}` });
        return;
      }

      if (data?.user) {
        let activeUser = data.user;
        try {
          const { data: freshRes } = await supabase.auth.getUser();
          if (freshRes?.user?.id === data.user.id) {
            activeUser = freshRes.user;
          }
        } catch {}

        const meta = activeUser.user_metadata || {};
        const rawRole = String(meta.signup_role || '').toLowerCase();
        const isProvider = rawRole === 'seller' || rawRole === 'provider';
        setRole(isProvider ? 'seller' : 'buyer');

        setAuthEmail('');
        setAuthPassword('');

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

          if (!hasExplicitDone && (hasExplicitPending || !hasFilledLegacyProfile)) {
            router.replace('/become-seller?onboarding=1' as any);
            return;
          }
        }

        if (Platform.OS === 'web') {
          router.replace('/(tabs)/search' as any);
        }
      }
    } catch (err: any) {
      setAuthFeedback({ type: 'error', text: `❌ ${err.message || 'Network error'}` });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    setUser(null);
    setProfile(null);
    setIsAdminStaff(false);
    setSavedTotalCount(0);
    setAuthFeedback(null);
    setAuthEmail('');
    setAuthPassword('');
    setActiveView('menu');
    g.CatDoesStore.activeView = 'menu';
    g.CatDoesStore.workspaceActiveView = 'menu';
    setRole('buyer');
    delete g.CatDoesStore[PROFILE_CACHE_KEY];
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PROFILE_CACHE_KEY);
      } catch {}
      router.replace('/' as any);
    }
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color="#FDCB02" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex1}>
          <ScrollView
            contentContainerStyle={[styles.loginContainer, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.loginInner, isDesktopSplit && { maxWidth: 420, alignSelf: 'center', width: '100%' }]}>
              <View style={styles.brandBox}>
                <View style={styles.brandBadge}>
                  <Text style={styles.brandEmoji}>⚡️</Text>
                </View>
                <Text style={[styles.brandTitle, { color: primaryText }]}>5minute.</Text>
                <Text style={[styles.brandSub, { color: secondaryText }]}>
                  Sign in to your account
                </Text>
              </View>

              {authFeedback && (
                <View
                  style={{
                    backgroundColor: authFeedback.type === 'success' ? '#ECFDF5' : '#FFF1F2',
                    borderColor: authFeedback.type === 'success' ? '#10B981' : '#F43F5E',
                    borderWidth: 1,
                    borderRadius: 10,
                    padding: 14,
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      color: authFeedback.type === 'success' ? '#065F46' : '#BE123C',
                      fontSize: 13,
                      fontWeight: '600',
                      lineHeight: 19,
                    }}
                  >
                    {authFeedback.text}
                  </Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: secondaryText }]}>Email Address</Text>
                <TextInput
                  ref={authEmailRef}
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  placeholder="you@example.com"
                  placeholderTextColor="#95979D"
                  value={authEmail}
                  onChangeText={(val) => {
                    setAuthEmail(val);
                    if (authFeedback) setAuthFeedback(null);
                  }}
                  onFocus={() => unlockWebInput(authEmailRef.current)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  {...(Platform.OS === 'web'
                    ? ({ onPointerDown: () => unlockWebInput(authEmailRef.current) } as any)
                    : {})}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: secondaryText }]}>Password</Text>
                <TextInput
                  ref={authPasswordRef}
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: primaryText }]}
                  placeholder="••••••••"
                  placeholderTextColor="#95979D"
                  value={authPassword}
                  onChangeText={(val) => {
                    setAuthPassword(val);
                    if (authFeedback) setAuthFeedback(null);
                  }}
                  onFocus={() => unlockWebInput(authPasswordRef.current)}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="none"
                  importantForAutofill="no"
                  returnKeyType="go"
                  onSubmitEditing={handleAuth}
                  {...(Platform.OS === 'web'
                    ? ({ onPointerDown: () => unlockWebInput(authPasswordRef.current) } as any)
                    : {})}
                />
              </View>
              <TouchableOpacity
                style={[styles.primaryBtn, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
                onPress={handleAuth}
                disabled={authLoading}
              >
                {authLoading ? (
                  <ActivityIndicator color="#18181B" />
                ) : (
                  <Text style={styles.primaryBtnTxt}>Sign In</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.surfaceMuted },
                  Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                ]}
                onPress={() => {
                  setAuthFeedback(null);
                  router.push('/auth?mode=signup' as any);
                }}
                disabled={authLoading}
              >
                <Text style={[styles.secondaryBtnTxt, { color: secondaryText }]}>
                  Don&apos;t have an account? Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
      <View
        style={[
          styles.container,
          isDesktopSplit && styles.containerDesktop,
          { backgroundColor: isDark ? colors.bg : '#FFFFFF' },
        ]}
      >
        {/* Header: Desktop dynamic Buyer/Provider header vs Profile/Unified header */}
        {isWorkspaceDesktop && activeView === 'all_jobs' ? (
          <View style={{ height: 10 }} />
        ) : isWorkspaceDesktop ? (
          <View
            style={[
              styles.workspaceHeaderWrap,
              {
                backgroundColor: isDark ? colors.bg : '#FFFFFF',
                borderBottomColor: hairline,
              },
            ]}
          >
            <View style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
              <Text style={[styles.workspaceTitle, { color: primaryText }]}>
                {role === 'buyer' ? 'Buyer' : 'Provider'}
              </Text>
              <Text style={[styles.workspaceSub, { color: secondaryText }]}>
                {role === 'buyer'
                  ? 'Post jobs, compare providers, and manage your saved listings.'
                  : 'Manage your services, job leads, earnings, and promotions.'}
              </Text>
            </View>
            <RoleSegmentedToggle
              role={role}
              onSelectRole={handleSelectRole}
              isDark={isDark}
              isCompactPhone={false}
              isWide={true}
            />
          </View>
        ) : (
          <View
            style={[
              styles.profileHeaderWrap,
              {
                backgroundColor: isDark ? colors.surface : '#FFFFFF',
                borderBottomColor: hairline,
              },
              isProfileDesktop && { backgroundColor: isDark ? colors.bg : '#FFFFFF', paddingTop: 26, paddingBottom: 20 },
            ]}
          >
            <View style={styles.profileHeaderRow}>
              <TouchableOpacity
                activeOpacity={role === 'buyer' ? 0.78 : 1}
                disabled={role !== 'buyer' || uploadingAvatar}
                accessibilityRole={role === 'buyer' ? 'button' : 'image'}
                accessibilityLabel={role === 'buyer' ? 'Upload profile photo' : 'Profile avatar'}
                onPress={role === 'buyer' ? handlePickBuyerAvatar : undefined}
                style={[
                  styles.avatarWrap,
                  isCompactPhone && { marginRight: 10 },
                  role === 'buyer' && Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
                ]}
              >
                <View
                  style={[
                    styles.avatarPlaceholder,
                    isCompactPhone && { width: 48, height: 48, borderRadius: 24 },
                    { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                  ]}
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator size="small" color="#18181B" />
                  ) : profile?.avatar_url ? (
                    <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
                  ) : (
                    <Text style={{ fontSize: isCompactPhone ? 20 : 24 }}>⚡️</Text>
                  )}
                </View>
                <View style={[styles.onlineStatusDot, { borderColor: isDark ? colors.surface : '#FFFFFF' }]} />
              </TouchableOpacity>

              <View style={[styles.headerIdentityCol, !showHeaderRightCol && { paddingRight: 0 }]}>
                <Text
                  style={[
                    styles.userName,
                    isCompactPhone && { fontSize: 17 },
                    { color: primaryText },
                  ]}
                  numberOfLines={1}
                >
                  {profile?.display_name || profile?.full_name || user?.email?.split('@')[0]}
                </Text>
                <Text
                  style={[
                    styles.userEmail,
                    isCompactPhone && { fontSize: 12 },
                    { color: secondaryText },
                  ]}
                  numberOfLines={1}
                >
                  {user?.email}
                </Text>
              </View>

              {showHeaderRightCol && (
                <View style={styles.headerRightCol}>
                  {profile?.is_subscribed && (
                    <View
                      style={[
                        styles.proTagHeader,
                        isCompactPhone && { paddingHorizontal: 9, paddingVertical: 3 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.proTagHeaderTxt,
                          isCompactPhone && { fontSize: 10 },
                        ]}
                        numberOfLines={1}
                      >
                        👑 PRO
                      </Text>
                    </View>
                  )}

                  {(isWide || !isAdminStaff) && (showRoleToggleInProfileHeader || (isWide && isAdminStaff)) && (
                    <View style={styles.headerRightBottomRow}>
                      {isWide && adminCompactButton}
                      {showRoleToggleInProfileHeader && (
                        <RoleSegmentedToggle
                          role={role}
                          onSelectRole={handleSelectRole}
                          isDark={isDark}
                          isCompactPhone={isCompactPhone}
                          isWide={isWide}
                        />
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* On narrow/phone screens, keep Admin pill + Buyer/Provider toggle side by side below identity so email stays readable */}
            {!isWide && isAdminStaff && showRoleToggleInProfileHeader && (
              <View style={styles.mobileHeaderActionRow}>
                {adminCompactButton}
                <RoleSegmentedToggle
                  role={role}
                  onSelectRole={handleSelectRole}
                  isDark={isDark}
                  isCompactPhone={isCompactPhone}
                  isWide={isWide}
                />
              </View>
            )}
          </View>
        )}

        <View style={{ flex: 1, width: '100%' }}>
          {activeView === 'menu' && (
            <ScrollView
              style={styles.flexScroll}
              contentContainerStyle={styles.scrollSettings}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" />}
            >
              {/* 1. Desktop Role Tab (Buyer / Provider): business tools only (no duplicate My Orders) */}
              {isWorkspaceDesktop &&
                (role === 'buyer' ? (
                  <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline, marginTop: 8 }]}>
                    <MenuItem colors={colors} icon="📝" title="Post a Job" onPress={() => router.push('/post-brief')} />
                    <MenuItem colors={colors} icon="📋" title="All Jobs" onPress={() => setActiveView('all_jobs')} />
                    <MenuItem
                      colors={colors}
                      icon="❤️"
                      title="Saved"
                      badgeText={savedTotalCount > 0 ? String(savedTotalCount) : ''}
                      onPress={() => router.push('/saved')}
                      isLast
                    />
                  </View>
                ) : (
                  <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline, marginTop: 8 }]}>
                    <MenuItem
                      colors={colors}
                      icon="👑"
                      title="Pro Subscription"
                      badgeText={profile?.is_subscribed ? 'ACTIVE' : 'UNLOCK WA'}
                      onPress={() => router.push('/upgrade-pro')}
                    />
                    <MenuItem
                      colors={colors}
                      icon="📢"
                      title="My Ads Manager"
                      badgeText="BANNERS & BOOST"
                      onPress={() => router.push('/my-ads')}
                    />
                    <MenuItem
                      colors={colors}
                      icon="📌"
                      title="Job Board (Leads)"
                      onPress={() => setActiveView('seller_job_board')}
                    />
                    <MenuItem
                      colors={colors}
                      icon="⚡️"
                      title="Manage Services"
                      onPress={() => setActiveView('seller_services')}
                    />
                    <MenuItem
                      colors={colors}
                      icon="💰"
                      title="Earnings"
                      onPress={() => setActiveView('seller_earnings')}
                      isLast
                    />
                  </View>
                ))}

              {/* 2. Desktop Profile Tab: Role-specific Profile entry + Settings + Sign out */}
              {isProfileDesktop && (
                <>
                  <Text style={[styles.groupHeading, { color: primaryText }]}>Profile</Text>
                  <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                    {role === 'buyer' ? (
                      <MenuItem
                        colors={colors}
                        icon="👤"
                        title="Profile"
                        onPress={() => setActiveView('buyer_profile')}
                        isLast
                      />
                    ) : (
                      <MenuItem
                        colors={colors}
                        icon="🪪"
                        title="Provider Profile"
                        onPress={() => router.push('/become-seller')}
                        isLast
                      />
                    )}
                  </View>

                  <Text style={[styles.groupHeading, { color: primaryText }]}>Settings</Text>
                  <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                    <MenuItem
                      colors={colors}
                      icon="⚙️"
                      title="Account settings"
                      badgeText={isDark ? 'DARK' : 'LIGHT'}
                      onPress={() => setActiveView('account_settings')}
                    />
                    <MenuItem
                      colors={colors}
                      icon="💳"
                      title="Billing and payments"
                      onPress={() => setActiveView('billing_payments')}
                      isLast
                    />
                  </View>

                  <View style={[styles.menuSectionWrapper, { borderBottomWidth: 0, marginTop: 6 }]}>
                    <MenuItem colors={colors} icon="🚪" title="Sign out" onPress={handleSignOut} isLast />
                  </View>
                </>
              )}

              {/* 3. Mobile / Tablet / Native: Unified grouped menu (removed duplicate My Orders) */}
              {!isDesktopSplit && (
                <>
                  {role === 'buyer' ? (
                    <>
                      <Text style={[styles.groupHeading, { color: primaryText }]}>Buyer</Text>
                      <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                        <MenuItem colors={colors} icon="📝" title="Post a Job" onPress={() => router.push('/post-brief')} />
                        <MenuItem colors={colors} icon="📋" title="All Jobs" onPress={() => setActiveView('all_jobs')} />
                        <MenuItem
                          colors={colors}
                          icon="❤️"
                          title="Saved"
                          badgeText={savedTotalCount > 0 ? String(savedTotalCount) : ''}
                          onPress={() => router.push('/saved')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="👤"
                          title="Profile"
                          onPress={() => setActiveView('buyer_profile')}
                          isLast
                        />
                      </View>

                      <Text style={[styles.groupHeading, { color: primaryText }]}>Settings</Text>
                      <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                        <MenuItem
                          colors={colors}
                          icon="⚙️"
                          title="Account settings"
                          badgeText={isDark ? 'DARK' : 'LIGHT'}
                          onPress={() => setActiveView('account_settings')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="💳"
                          title="Billing and payments"
                          onPress={() => setActiveView('billing_payments')}
                          isLast
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.groupHeading, { color: primaryText }]}>Provider</Text>
                      <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                        <MenuItem
                          colors={colors}
                          icon="👑"
                          title="Pro Subscription"
                          badgeText={profile?.is_subscribed ? 'ACTIVE' : 'UNLOCK WA'}
                          onPress={() => router.push('/upgrade-pro')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="📢"
                          title="My Ads Manager"
                          badgeText="BANNERS & BOOST"
                          onPress={() => router.push('/my-ads')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="📌"
                          title="Job Board (Leads)"
                          onPress={() => setActiveView('seller_job_board')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="🪪"
                          title="Provider Profile"
                          onPress={() => router.push('/become-seller')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="⚡️"
                          title="Manage Services"
                          onPress={() => setActiveView('seller_services')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="💰"
                          title="Earnings"
                          onPress={() => setActiveView('seller_earnings')}
                          isLast
                        />
                      </View>

                      <Text style={[styles.groupHeading, { color: primaryText }]}>Settings</Text>
                      <View style={[styles.menuSectionWrapper, { borderBottomColor: hairline }]}>
                        <MenuItem
                          colors={colors}
                          icon="⚙️"
                          title="Account settings"
                          badgeText={isDark ? 'DARK' : 'LIGHT'}
                          onPress={() => setActiveView('account_settings')}
                        />
                        <MenuItem
                          colors={colors}
                          icon="💳"
                          title="Billing and payments"
                          onPress={() => setActiveView('billing_payments')}
                          isLast
                        />
                      </View>
                    </>
                  )}

                  <View style={[styles.menuSectionWrapper, { borderBottomWidth: 0, marginTop: 6 }]}>
                    <MenuItem colors={colors} icon="🚪" title="Sign out" onPress={handleSignOut} isLast />
                  </View>
                </>
              )}
            </ScrollView>
          )}

          {activeView === 'seller_job_board' && (
            <SellerJobBoard myServices={myServices} setActiveView={setActiveView} showCustomAlert={showCustomAlert} />
          )}
          {activeView === 'all_jobs' && (
            <AllJobsLocal
              setActiveView={setActiveView}
              showCustomAlert={showCustomAlert}
              colors={colors}
              isDark={isDark}
              onNavigateToInvite={(job: any) => {
                setSelectedJobToInvite(job);
                setActiveView('invite_sellers');
              }}
            />
          )}
          {activeView === 'invite_sellers' && (
            <InviteSellersLocal
              jobData={selectedJobToInvite}
              setActiveView={setActiveView}
              showCustomAlert={showCustomAlert}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'buyer_profile' && (
            <BuyerProfileLocal
              avatarUrl={profile?.avatar_url || ''}
              uploadingAvatar={uploadingAvatar}
              handlePickBuyerAvatar={handlePickBuyerAvatar}
              buyerName={buyerName}
              setBuyerName={setBuyerName}
              buyerLangs={buyerLangs}
              setShowBuyerLangDropdown={setShowBuyerLangDropdown}
              buyerCountry={buyerCountry}
              setShowBuyerCountryDropdown={setShowBuyerCountryDropdown}
              isSavingBuyerProfile={isSavingBuyerProfile}
              handleSaveBuyerProfile={handleSaveBuyerProfile}
              setActiveView={setActiveView}
              colors={colors}
              isDark={isDark}
            />
          )}
          {activeView === 'seller_services' && (
            <SellerServicesLocal
              myServices={myServices}
              serviceStatusTab={serviceStatusTab}
              setServiceStatusTab={setServiceStatusTab}
              acceptingOrders={acceptingOrders}
              togglingCustomOrder={togglingCustomOrder}
              handleToggleCustomOrders={handleToggleCustomOrders}
              setServiceToDelete={setServiceToDelete}
              setDeleteModalVisible={setDeleteModalVisible}
              setActiveView={setActiveView}
            />
          )}
          {activeView === 'seller_earnings' && (
            <SellerEarningsLocal
              metrics={metrics}
              receivedOrders={receivedOrders}
              setPayoutModalVisible={setPayoutModalVisible}
              setActiveView={setActiveView}
            />
          )}

          {activeView === 'billing_payments' && renderBillingPayments()}
          {activeView === 'account_settings' && renderAccountSettingsMenu()}
          {activeView === 'personal_info' && renderPersonalInfo()}
          {activeView === 'account_security' && renderAccountSecurity()}
          {activeView === 'notifications' && renderNotifications()}
        </View>

        {/* CANCEL SUBSCRIPTION CONFIRMATION MODAL */}
        <Modal visible={cancelSubModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxWidth: 420 }]}>
              <Text style={[styles.modalTitle, { color: '#E11D48' }]}>Cancel Pro Subscription?</Text>
              <Text style={styles.modalDesc}>
                You still have {daysRemaining} days remaining. Confirming will immediately revert your account to the Free Plan:
              </Text>
              <View style={styles.cancelImpactBox}>
                <Text style={styles.cancelImpactTxt}>• WhatsApp Direct &amp; phone number will be hidden</Text>
                <Text style={styles.cancelImpactTxt}>• Past Work Photos &amp; Social/Video links will be hidden</Text>
                <Text style={styles.cancelImpactTxt}>• License Verification badge will be removed</Text>
                <Text style={[styles.cancelImpactTxt, { fontWeight: '600', color: '#222325' }]}>
                  • Your basic profile, Service Packages &amp; In-App Chat stay active
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#F1F5F9', marginTop: 0 }]}
                  onPress={() => setCancelSubModalVisible(false)}
                >
                  <Text style={{ fontWeight: '600', color: '#222325' }}>Keep Pro</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#E11D48', marginTop: 0 }]}
                  onPress={handleConfirmCancelSubscription}
                >
                  <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Confirm Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={globalAlert.visible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { alignItems: 'center', maxWidth: 400 }]}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>{globalAlert.isSuccess ? '✅' : '⚠️'}</Text>
              <Text style={[styles.modalTitle, { textAlign: 'center', color: globalAlert.isSuccess ? '#18181B' : '#E11D48' }]}>
                {globalAlert.title}
              </Text>
              <Text style={[styles.modalDesc, { textAlign: 'center' }]}>{globalAlert.message}</Text>
              <TouchableOpacity
                style={[
                  styles.modalCancelBtn,
                  { width: '100%', backgroundColor: globalAlert.isSuccess ? '#FDCB02' : '#F1F5F9', marginTop: 10 },
                ]}
                onPress={() => setGlobalAlert({ ...globalAlert, visible: false })}
              >
                <Text style={{ fontWeight: '700', color: globalAlert.isSuccess ? '#18181B' : '#334155' }}>
                  OK, Got it
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={showBuyerCountryDropdown} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={{ backgroundColor: '#F8FAFC', padding: 15, borderBottomWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', textAlign: 'center' }}>Select Country</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_COUNTRIES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBuyerCountry(opt);
                      setShowBuyerCountryDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowBuyerCountryDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={showBuyerLangDropdown} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={{ backgroundColor: '#F8FAFC', padding: 15, borderBottomWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', textAlign: 'center' }}>Select Language</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_LANGUAGES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBuyerLanguages(opt);
                      setShowBuyerLangDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowBuyerLangDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={showCountryDropdown} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden', width: 350 }]}>
              <View style={{ backgroundColor: '#F8FAFC', padding: 15, borderBottomWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', textAlign: 'center' }}>Select Country</Text>
              </View>
              <ScrollView style={{ maxHeight: 350 }}>
                {STANDARD_COUNTRIES.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillCountry(opt);
                      setShowCountryDropdown(false);
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setShowCountryDropdown(false)}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={filterModal.visible && filterModal.type === 'Date range'} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 24, overflow: 'visible', width: 350 }]}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#222325', marginBottom: 20 }}>Date range</Text>
              <TouchableOpacity style={styles.dateMonthSelector} onPress={() => setShowMonthDropdown(!showMonthDropdown)}>
                <Text style={{ color: '#222325', fontSize: 14 }}>
                  {monthNames[calDate.getMonth()]} {calDate.getFullYear()}
                </Text>
                <Text style={{ color: '#94A3B8' }}>{showMonthDropdown ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {showMonthDropdown && (
                <View style={styles.dateMonthDropdownList}>
                  <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                    {['Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'].map((m, idx) => (
                      <TouchableOpacity
                        key={m}
                        style={styles.dateMonthOptionBtn}
                        onPress={() => {
                          setCalDate(new Date(2026, 5 + idx, 1));
                          setShowMonthDropdown(false);
                        }}
                      >
                        <Text style={styles.dateMonthOptionTxt}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={styles.calWrapper}>
                <View style={styles.calHeaderRow}>
                  <TouchableOpacity onPress={() => changeMonthClick(-1)}>
                    <Text style={styles.calArrow}>〈</Text>
                  </TouchableOpacity>
                  <Text style={styles.calMonthTxt}>
                    {monthNames[calDate.getMonth()]} {calDate.getFullYear()}
                  </Text>
                  <TouchableOpacity onPress={() => changeMonthClick(1)}>
                    <Text style={styles.calArrow}>〉</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.calDaysHeader}>
                  {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((d) => (
                    <Text key={d} style={styles.calDayLabel}>
                      {d}
                    </Text>
                  ))}
                </View>
                <View style={styles.calGrid}>
                  {generateCalendarGrid(calDate).map((d: any, i: number) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.calCell}
                      disabled={!d.current}
                      onPress={() => {
                        if (d.current) {
                          if (activeDateInput === 'from') setDateRangeFrom(d.dateStr);
                          else if (activeDateInput === 'to') setDateRangeTo(d.dateStr);
                          setActiveDateInput(null);
                        }
                      }}
                    >
                      <View
                        style={[
                          styles.calDayCircle,
                          (activeDateInput === 'from' && dateRangeFrom === d.dateStr) ||
                          (activeDateInput === 'to' && dateRangeTo === d.dateStr)
                            ? styles.calDayCircleActive
                            : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calDayTxt,
                            !d.current && styles.calDayTxtDisabled,
                            ((activeDateInput === 'from' && dateRangeFrom === d.dateStr) ||
                              (activeDateInput === 'to' && dateRangeTo === d.dateStr)) && { color: '#18181B' },
                          ]}
                        >
                          {d.day}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, marginBottom: 25 }}>
                <TouchableOpacity style={{ flex: 1, marginRight: 10 }} onPress={() => setActiveDateInput('from')}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 }}>From</Text>
                  <View style={[styles.dateRangeInput, activeDateInput === 'from' && { borderColor: '#FDCB02' }]}>
                    <Text style={{ color: dateRangeFrom ? '#111' : '#94A3B8' }}>{dateRangeFrom || 'Date'}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1, marginLeft: 10 }} onPress={() => setActiveDateInput('to')}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 }}>To</Text>
                  <View style={[styles.dateRangeInput, activeDateInput === 'to' && { borderColor: '#FDCB02' }]}>
                    <Text style={{ color: dateRangeTo ? '#111' : '#94A3B8' }}>{dateRangeTo || 'Date'}</Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.dateApplyBtn, { backgroundColor: '#F1F5F9' }]}
                  onPress={() => {
                    setFilterModal({ ...filterModal, visible: false });
                    setShowMonthDropdown(false);
                    setDateRangeFrom('');
                    setDateRangeTo('');
                    setBillingFilterDate('Date range');
                  }}
                >
                  <Text style={[styles.dateApplyBtnTxt, { color: '#64748B' }]}>Clear</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.dateApplyBtn, !dateRangeFrom && !dateRangeTo && { opacity: 0.5 }]}
                  disabled={!dateRangeFrom && !dateRangeTo}
                  onPress={() => {
                    setBillingFilterDate(`${dateRangeFrom} - ${dateRangeTo}`);
                    setFilterModal({ ...filterModal, visible: false });
                    setShowMonthDropdown(false);
                    setActiveDateInput(null);
                  }}
                >
                  <Text style={styles.dateApplyBtnTxt}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={filterModal.visible && filterModal.type !== 'Date range'} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden' }]}>
              <View style={{ backgroundColor: '#F8FAFC', padding: 15, borderBottomWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#222325', textAlign: 'center' }}>
                  Select {filterModal.type}
                </Text>
              </View>
              {filterModal.type === 'Document' &&
                ['All Documents', 'Invoice', 'Subscription Receipt', 'Ads Boost Receipt'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillingFilterDoc(opt);
                      setFilterModal({ visible: false, type: 'Document' });
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              {filterModal.type === 'Currency' &&
                ['All Currencies', 'MYR', 'SGD'].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.filterOptionBtn}
                    onPress={() => {
                      setBillingFilterCurrency(opt);
                      setFilterModal({ visible: false, type: 'Currency' });
                    }}
                  >
                    <Text style={styles.filterOptionTxt}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              <TouchableOpacity
                style={[styles.filterOptionBtn, { backgroundColor: '#F1F5F9' }]}
                onPress={() => setFilterModal({ visible: false, type: 'Date range' })}
              >
                <Text style={[styles.filterOptionTxt, { color: '#64748B', textAlign: 'center' }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={addPaymentModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.paymentMethodModalContent}>
              <View style={styles.paymentModalHeader}>
                <Text style={styles.paymentModalTitle}>Add payment method</Text>
                <TouchableOpacity
                  onPress={() => {
                    setAddPaymentModalVisible(false);
                    setSelectedPaymentType(null);
                  }}
                >
                  <Text style={styles.paymentModalCloseBtn}>✕</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.paymentTypeRow, selectedPaymentType === 'card' && styles.paymentTypeRowSelected]}
                onPress={() => setSelectedPaymentType('card')}
              >
                <View style={[styles.radioCircle, selectedPaymentType === 'card' && styles.radioCircleChecked]}>
                  {selectedPaymentType === 'card' && <View style={styles.radioInnerCircle} />}
                </View>
                <Text style={styles.paymentTypeIcon}>💳</Text>
                <Text style={styles.paymentTypeLabel}>Credit or debit card</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.paymentTypeRow, selectedPaymentType === 'paypal' && styles.paymentTypeRowSelected]}
                onPress={() => setSelectedPaymentType('paypal')}
              >
                <View style={[styles.radioCircle, selectedPaymentType === 'paypal' && styles.radioCircleChecked]}>
                  {selectedPaymentType === 'paypal' && <View style={styles.radioInnerCircle} />}
                </View>
                <Text style={styles.paymentTypeIcon}>🅿️</Text>
                <Text style={styles.paymentTypeLabel}>PayPal</Text>
              </TouchableOpacity>
              <View style={styles.paymentModalFooter}>
                <TouchableOpacity
                  style={[styles.paymentSaveBtn, !selectedPaymentType && styles.paymentSaveBtnDisabled]}
                  disabled={!selectedPaymentType}
                  onPress={() => {
                    if (selectedPaymentType) {
                      setSavedPaymentMethods([...savedPaymentMethods, { type: selectedPaymentType }]);
                      setAddPaymentModalVisible(false);
                      setSelectedPaymentType(null);
                      showCustomAlert('Success', 'Payment method added successfully.', true);
                    }
                  }}
                >
                  <Text style={[styles.paymentSaveBtnTxt, !selectedPaymentType && styles.paymentSaveBtnTxtDisabled]}>
                    Save
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={editModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editField === 'name' ? 'Edit Full Name' : editField === 'email' ? 'Edit Email Address' : 'Edit Visibility'}
              </Text>
              {editField === 'visibility' ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 15 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#111' }}>
                    {editValue === 'Online' ? '🟢 Online' : '⚪ Offline'}
                  </Text>
                  <Switch
                    value={editValue === 'Online'}
                    onValueChange={(val) => setEditValue(val ? 'Online' : 'Offline')}
                    trackColor={{ false: '#E4E5E7', true: '#FDCB02' }}
                    thumbColor={'#18181B'}
                  />
                </View>
              ) : (
                <TextInput
                  style={[styles.input, { marginBottom: 20, marginTop: 10 }]}
                  value={editValue}
                  onChangeText={setEditValue}
                  autoCapitalize={editField === 'email' ? 'none' : 'words'}
                  keyboardType={editField === 'email' ? 'email-address' : 'default'}
                />
              )}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#F1F5F9' }]}
                  onPress={() => setEditModalVisible(false)}
                >
                  <Text style={{ fontWeight: '600', color: '#64748B' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#FDCB02' }]}
                  onPress={savePersonalInfo}
                  disabled={isSavingInfo}
                >
                  <Text style={{ fontWeight: '700', color: '#18181B' }}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={statusModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, !isDeactivated ? { color: '#E11D48' } : { color: '#18181B' }]}>
                {isDeactivated ? '🔄 Reactivate Account' : '⚠️ Deactivate Account'}
              </Text>
              <Text style={styles.modalDesc}>
                {isDeactivated
                  ? 'Are you sure you want to reactivate your account and make your services public again?'
                  : 'Are you sure you want to deactivate your account? Your profile and services will be hidden.'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#F1F5F9' }]}
                  onPress={() => setStatusModalVisible(false)}
                >
                  <Text style={{ fontWeight: '600', color: '#64748B' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: isDeactivated ? '#FDCB02' : '#FFE4E6' }]}
                  onPress={confirmStatusChange}
                  disabled={isUpdatingStatus}
                >
                  <Text style={{ fontWeight: '700', color: isDeactivated ? '#18181B' : '#E11D48' }}>
                    {isDeactivated ? 'Reactivate' : 'Deactivate'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={deleteModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={[styles.modalTitle, { color: '#E11D48' }]}>⚠️ Delete Service</Text>
              <Text style={styles.modalDesc}>Are you sure you want to permanently delete this service?</Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#F1F5F9' }]}
                  onPress={() => setDeleteModalVisible(false)}
                >
                  <Text style={{ fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { flex: 1, backgroundColor: '#FFE4E6' }]}
                  onPress={confirmDelete}
                >
                  <Text style={{ color: '#E11D48', fontWeight: '700' }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={payoutModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Setup Payout Method</Text>
              <Text style={styles.modalDesc}>Choose where you want to withdraw your earnings.</Text>
              <TouchableOpacity
                style={styles.modalOptionBtn}
                onPress={() => {
                  setPayoutModalVisible(false);
                  showCustomAlert('Integration', 'Local Bank Transfer (DuitNow / GIRO) setup will be integrated here.');
                }}
              >
                <Text style={styles.modalOptionEmoji}>🏦</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalOptionTitle}>Bank Account</Text>
                  <Text style={styles.modalOptionSub}>Direct transfer (2-3 business days)</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalOptionBtn}
                onPress={() => {
                  setPayoutModalVisible(false);
                  showCustomAlert('Integration', 'PayPal API integration will be added here.');
                }}
              >
                <Text style={styles.modalOptionEmoji}>🅿️</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalOptionTitle}>PayPal Account</Text>
                  <Text style={styles.modalOptionSub}>Instant transfer via PayPal</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setPayoutModalVisible(false)}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

export default function ProfileScreen() {
  return <AccountHubScreen routeMode="profile" />;
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  flexScroll: { flex: 1, width: '100%' },
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 20 },
  containerDesktop: { paddingHorizontal: 36, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },

  // Desktop Role Header
  workspaceHeaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    gap: 16,
  },
  workspaceTitle: {
    fontFamily: FONT_SANS,
    fontSize: 32,
    fontWeight: '500',
    letterSpacing: -0.9,
    lineHeight: 38,
  },
  workspaceSub: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
    marginTop: 4,
  },

  acctMainTitle: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500', letterSpacing: -0.6, color: '#18181B', marginBottom: 4 },
  acctHeaderBlock: { marginBottom: 20 },
  acctSubtext: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', lineHeight: 20 },
  acctGrid: { marginTop: 10 },
  acctCardDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', lineHeight: 20 },
  themeChoiceBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  themeChoiceTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600' },

  // Buyer Profile Avatar Upload
  buyerAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  buyerAvatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  buyerAvatarImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  buyerAvatarBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  buyerAvatarBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
  },
  buyerAvatarHint: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    marginTop: 6,
  },

  formRow: { marginBottom: 20 },
  formLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B', marginBottom: 8 },
  formInput: { fontFamily: FONT_SANS, borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, padding: 12, fontSize: 14, color: '#18181B', backgroundColor: '#FFF' },
  yellowBtnCentered: { backgroundColor: '#FDCB02', paddingVertical: 13, paddingHorizontal: 24, borderRadius: 999, marginTop: 10, alignSelf: 'flex-start' },
  yellowBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 14, fontWeight: '600' },
  innerBackBtn: { paddingVertical: 14, marginBottom: 18, borderBottomWidth: 1, borderColor: '#EFEFEF' },
  innerBackTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B' },

  softCardShadow: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#FFF', borderRadius: 16, padding: 24 },
  filterOptionBtn: { padding: 16, borderBottomWidth: 1, borderColor: '#EFEFEF', backgroundColor: '#FFF' },
  filterOptionTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500', color: '#18181B' },

  // Ongoing Payments Subscription Row & Cancel Controls inside Billing
  subStateBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  subStateBadgeTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  cancelSubPillBtn: {
    backgroundColor: '#FFF1F2',
    borderColor: '#F43F5E',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  cancelSubPillTxt: {
    fontFamily: FONT_SANS,
    color: '#E11D48',
    fontSize: 12,
    fontWeight: '600',
  },
  subscribeGoBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  subscribeGoTxt: {
    fontFamily: FONT_SANS,
    color: '#18181B',
    fontSize: 14,
    fontWeight: '600',
  },
  ongoingSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
    backgroundColor: '#FFFDF5',
  },
  cancelImpactBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 6,
    marginBottom: 16,
  },
  cancelImpactTxt: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },

  // Grouped Menu & Profile Header Styles
  profileHeaderWrap: {
    paddingTop: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
    marginRight: 14,
    flexShrink: 0,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  onlineStatusDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#22C55E',
    borderWidth: 2,
  },
  headerIdentityCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  userName: {
    fontFamily: FONT_SANS,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  userEmail: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '400',
    marginTop: 2,
  },
  headerRightCol: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },
  headerRightBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobileHeaderActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  proTagHeader: {
    backgroundColor: '#18181B',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FDCB02',
  },
  proTagHeaderTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11,
    fontWeight: '700',
    color: '#FDCB02',
    letterSpacing: 0.3,
  },
  adminCompactBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  adminCompactBtnTxt: {
    fontFamily: FONT_SANS,
    fontWeight: '600',
    color: '#FDCB02',
    letterSpacing: 0.1,
  },
  // Left-Right Segmented Pill Toggle (Buyer | Provider)
  roleToggleTrack: {
    overflow: 'hidden',
    flexShrink: 0,
  },
  roleToggleInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  roleToggleOption: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    flexShrink: 0,
  },
  roleToggleTxt: {
    fontFamily: FONT_SANS,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  roleToggleTxtActive: {
    fontWeight: '600',
  },

  groupHeading: {
    fontFamily: FONT_SANS,
    fontSize: 20,
    fontWeight: '500',
    letterSpacing: -0.4,
    marginTop: 20,
    marginBottom: 6,
  },
  menuSectionWrapper: {
    borderBottomWidth: 1,
    paddingBottom: 4,
    marginBottom: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuIcon: {
    fontSize: 17,
    marginRight: 14,
    width: 24,
    textAlign: 'center',
  },
  menuTitle: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  menuBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 10,
  },
  menuBadgeTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  menuChevron: {
    fontSize: 18,
    fontWeight: '500',
  },
  scrollSettings: {
    flexGrow: 1,
    paddingBottom: 130,
  },

  customCheckbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: '#DADBDD', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
  customCheckboxChecked: { backgroundColor: '#FDCB02', borderColor: '#FDCB02' },
  customCheckmark: { color: '#18181B', fontSize: 12, fontWeight: '700' },

  // Upwork-Style All Jobs
  jobsHeaderRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 22,
  },
  jobsHeaderRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 18,
  },
  jobsPageTitle: {
    fontFamily: FONT_SANS,
    fontSize: 24,
    fontWeight: '500',
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  jobsPageTitleWide: {
    fontSize: 30,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  jobsPageSub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    marginTop: 4,
  },
  jobsHeaderControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  jobsSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 40,
    minWidth: 210,
  },
  jobsSearchIcon: {
    fontSize: 13,
    marginRight: 8,
    opacity: 0.7,
  },
  jobsSearchInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    fontSize: 13.5,
    height: '100%',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  createNewBtnLocal: {
    backgroundColor: '#FDCB02',
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  createNewBtnTxtLocal: {
    fontFamily: FONT_SANS,
    color: '#18181B',
    fontSize: 13.5,
    fontWeight: '600',
  },
  jobsTabsBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 20,
  },
  jobsTabsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  jobsTabBtn: {
    paddingVertical: 12,
    marginRight: 26,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  jobsTabTxt: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '400',
  },
  jobsTabTxtActive: {
    fontWeight: '600',
  },
  jobsCardsStack: {
    gap: 14,
  },
  jobCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
  },
  jobCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  jobCardBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  jobStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  jobStatusPillTxt: {
    fontFamily: FONT_SANS,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  jobTypePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  jobTypePillTxt: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '500',
  },
  jobPostedDate: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '400',
  },
  jobCardTitle: {
    fontFamily: FONT_SANS,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.25,
    lineHeight: 24,
  },
  jobCardSubMeta: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '400',
    marginTop: 4,
  },
  jobCardFooter: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },
  jobMetaGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 24,
  },
  jobMetaCell: {
    minWidth: 72,
  },
  jobMetaLabel: {
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: '400',
    marginBottom: 2,
  },
  jobMetaValue: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  jobInviteBtn: {
    borderWidth: 1.25,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobInviteBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
  },
  jobsEmptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 20,
  },
  jobsEmptyIcon: {
    fontSize: 38,
    marginBottom: 12,
  },
  jobsEmptyTitle: {
    fontFamily: FONT_SANS,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
    marginBottom: 6,
    textAlign: 'center',
  },
  jobsEmptySub: {
    fontFamily: FONT_SANS,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 380,
    marginBottom: 18,
  },
  jobsEmptyBtn: {
    backgroundColor: '#FDCB02',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  jobsEmptyBtnTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#18181B',
  },
  jobsEmptyOutlineBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  jobsEmptyOutlineTxt: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '600',
  },

  // Upwork-Style Responsive Invite Providers
  inviteLayout: {
    flexDirection: 'column',
    gap: 24,
  },
  inviteLayoutSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
  },
  inviteSummaryCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
  },
  inviteSummaryCardSplit: {
    width: 310,
    flexShrink: 0,
  },
  inviteSummaryTitle: {
    fontFamily: FONT_SANS,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.35,
    lineHeight: 26,
  },
  inviteSummaryCat: {
    fontFamily: FONT_SANS,
    fontSize: 13,
    fontWeight: '400',
    marginTop: 6,
  },
  inviteSummaryDivider: {
    height: 1,
    width: '100%',
    marginVertical: 18,
  },
  inviteMetaList: {
    gap: 14,
  },
  inviteMetaItem: {
    gap: 2,
  },
  inviteMetaLabel: {
    fontFamily: FONT_SANS,
    fontSize: 12,
    fontWeight: '400',
  },
  inviteMetaVal: {
    fontFamily: FONT_SANS,
    fontSize: 15,
    fontWeight: '600',
  },
  inviteMainCol: {
    flex: 1,
    minWidth: 0,
  },
  inviteCountHint: {
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    fontWeight: '400',
    marginBottom: 14,
  },
  inviteCardsStack: {
    gap: 14,
  },
  statusTagLocalReadOnly: { paddingHorizontal: 8, borderRadius: 4 },
  statusTagTxtLocalReadOnly: { fontWeight: '700' },

  flCard: { borderRadius: 14, padding: 20, borderWidth: 1 },
  flHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  flIdentity: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 200, gap: 14 },
  flLogo: { width: 48, height: 48, borderRadius: 10 },
  flNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  flName: { fontFamily: FONT_SANS, fontSize: 15.5, fontWeight: '600', letterSpacing: -0.2 },
  flMiniBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999 },
  flMiniBadgeTxt: { fontFamily: FONT_SANS, fontSize: 10.5, fontWeight: '600' },
  flMeta: { fontFamily: FONT_SANS, fontSize: 12.5, fontWeight: '400', marginTop: 3 },
  flSendBtn: { backgroundColor: '#FDCB02', paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999, flexShrink: 0 },
  flSendBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 13, fontWeight: '600' },
  flTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  flTagPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  flTagTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '400' },
  flFooter: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  flPrice: { fontFamily: FONT_SANS, fontSize: 13.5, fontWeight: '600' },
  flResponsiveTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500' },

  loginContainer: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40, backgroundColor: '#FFF' },
  loginInner: { width: '100%' },
  brandBox: { alignItems: 'center', marginBottom: 36 },
  brandBadge: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#FDCB02', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  brandEmoji: { fontSize: 32 },
  brandTitle: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '700', color: '#18181B', marginBottom: 6, letterSpacing: -0.9 },
  brandSub: { fontFamily: FONT_SANS, fontSize: 15, color: '#5E5E5E', fontWeight: '400' },
  inputGroup: { marginBottom: 18 },
  inputLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B', marginBottom: 8 },
  primaryBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 10 },
  primaryBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontWeight: '600', fontSize: 15 },
  secondaryBtn: { paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 10, backgroundColor: '#F5F5F5' },
  secondaryBtnTxt: { fontFamily: FONT_SANS, color: '#5E5E5E', fontWeight: '500', fontSize: 14 },

  acctCard: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', marginBottom: 14 },
  acctCardIcon: { fontSize: 22, marginBottom: 10 },
  acctCardTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', color: '#18181B', marginBottom: 5 },

  piContainer: { flexDirection: 'column', marginTop: 10 },
  piList: { width: '100%' },
  piRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EFEFEF', paddingVertical: 18 },
  piLabel: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  piValue: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E' },
  piActionText: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B', textDecorationLine: 'underline' },
  piInfoCard: { backgroundColor: '#F7F7F7', padding: 20, borderRadius: 12, marginTop: 24, borderWidth: 1, borderColor: '#E4E5E7' },
  piInfoIconBox: { marginBottom: 10 },
  piInfoIcon: { fontSize: 22 },
  piInfoTitle: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B', marginBottom: 6 },
  piInfoDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', lineHeight: 20 },

  modalTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', color: '#18181B', marginBottom: 8 },
  modalDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', marginBottom: 20, lineHeight: 20 },
  modalCancelBtn: { paddingVertical: 13, alignItems: 'center', borderRadius: 999, backgroundColor: '#F5F5F5', marginTop: 10 },
  modalCancelTxt: { fontFamily: FONT_SANS, fontWeight: '600', color: '#5E5E5E' },
  modalOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 14, borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, marginBottom: 10 },
  modalOptionEmoji: { fontSize: 24, marginRight: 12 },
  modalOptionTitle: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  modalOptionSub: { fontFamily: FONT_SANS, fontSize: 12, color: '#5E5E5E', marginTop: 2 },
  input: { fontFamily: FONT_SANS, backgroundColor: '#fff', borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, padding: 12, fontSize: 14, color: '#18181B' },

  emptyState: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 20 },
  emptyTitle: { fontFamily: FONT_SANS, fontSize: 16, fontWeight: '600', color: '#18181B', marginBottom: 6, textAlign: 'center' },
  emptySub: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', textAlign: 'center', lineHeight: 20 },

  gigsHeaderBox: { marginBottom: 16 },
  gigsTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  gigTab: { paddingBottom: 10, marginRight: 24 },
  gigTabActive: { borderBottomWidth: 2, borderBottomColor: '#FDCB02' },
  gigTabTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500', color: '#95979D' },
  gigTabTxtActive: { color: '#18181B', fontWeight: '600' },
  createGigBtnCompact: { backgroundColor: '#FDCB02', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, alignItems: 'center', marginTop: 4 },
  createGigBtnTxtCompact: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 11, fontWeight: '700' },
  gigCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', marginBottom: 12 },
  gigCardTop: { flexDirection: 'row', marginBottom: 12 },
  gigThumb: { width: 64, height: 48, borderRadius: 8, marginRight: 12, backgroundColor: '#F5F5F5' },
  gigThumbPlaceholder: { width: 64, height: 48, borderRadius: 8, marginRight: 12, backgroundColor: '#E4E5E7' },
  gigTitleBox: { flex: 1, justifyContent: 'center' },
  gigTitle: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  gigPrice: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', color: '#5E5E5E' },
  gigFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderColor: '#EFEFEF' },
  gigStatsCompact: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  gigStatItemCompact: { alignItems: 'center', paddingHorizontal: 6, borderRightWidth: 1, borderColor: '#EFEFEF' },
  gigStatValCompact: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '700', color: '#18181B' },
  gigStatLabelCompact: { fontFamily: FONT_SANS, fontSize: 8.5, fontWeight: '600', color: '#95979D', marginTop: 2 },
  gigActionCompact: { flexDirection: 'row', gap: 6 },
  gigEditBtnCompact: { backgroundColor: '#F5F5F5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  gigEditBtnTextCompact: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#18181B' },
  gigDeleteBtnCompact: { backgroundColor: '#FFF1F2', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  gigDeleteBtnTextCompact: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#E11D48' },

  earningsDashboard: { marginBottom: 10 },
  eMainTitle: { fontFamily: FONT_SANS, fontSize: 24, fontWeight: '500', letterSpacing: -0.6, color: '#18181B', marginBottom: 18 },
  eCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', marginBottom: 14 },
  eCardHeader: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600', color: '#18181B', marginBottom: 12 },
  eCardSub: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '400', color: '#5E5E5E', marginBottom: 6 },
  eAmount: { fontFamily: FONT_SANS, fontSize: 32, fontWeight: '600', letterSpacing: -0.8, color: '#18181B', marginBottom: 18 },
  eAmountMini: { fontFamily: FONT_SANS, fontSize: 22, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  eHintTxt: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D', marginBottom: 12 },
  eDivider: { height: 1, backgroundColor: '#EFEFEF', marginVertical: 14 },
  eActionBtn: { backgroundColor: '#FDCB02', paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  eActionBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 14, fontWeight: '600' },
  sectionTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', color: '#18181B', marginBottom: 14, marginTop: 10 },
  transactionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', marginBottom: 8 },
  trxTitle: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B', marginBottom: 4 },
  trxMeta: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D', fontWeight: '400' },
  trxAmount: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '600' },

  secSectionTitle: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '600', color: '#5E5E5E', marginBottom: 15, letterSpacing: 0.5 },
  secContainer: { marginTop: 10 },
  secBlock: { paddingVertical: 24 },
  secDivider: { height: 1, backgroundColor: '#EFEFEF' },
  secLabel: { fontFamily: FONT_SANS, flex: 1, fontSize: 14, fontWeight: '500', color: '#18181B' },
  secInputWrapper: { flex: 2, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, backgroundColor: '#FFF' },
  secInputInner: {
    fontFamily: FONT_SANS,
    flex: 1,
    padding: 10,
    fontSize: 14,
    color: '#18181B',
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  secHint: { fontFamily: FONT_SANS, fontSize: 12, color: '#95979D', marginTop: 8, lineHeight: 16 },
  secYellowBtn: { backgroundColor: '#FDCB02', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999 },
  secYellowBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 13, fontWeight: '600' },
  secRowTextBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secDescText: { fontFamily: FONT_SANS, flex: 1, fontSize: 13.5, color: '#5E5E5E', lineHeight: 20, marginRight: 20 },

  notifSubDesc: { fontFamily: FONT_SANS, fontSize: 14, color: '#5E5E5E', lineHeight: 20, marginBottom: 20 },
  notifHeaderRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#DADBDD', paddingBottom: 14, marginBottom: 4 },
  notifHeaderTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#18181B', letterSpacing: 0.4 },
  notifRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#EFEFEF', paddingVertical: 16 },
  notifLabelCol: { flex: 3 },
  notifLabelTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B' },
  notifCheckCol: { flex: 1, alignItems: 'center' },
  notifRealtimeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#EFEFEF', paddingVertical: 16 },
  notifUpdateBtn: { backgroundColor: '#FDCB02', paddingVertical: 13, paddingHorizontal: 24, borderRadius: 999, marginTop: 14, alignSelf: 'flex-start' },
  notifUpdateBtnTxt: { fontFamily: FONT_SANS, color: '#18181B', fontSize: 14, fontWeight: '600' },

  billingBackBtn: { paddingVertical: 15, marginBottom: 15, borderBottomWidth: 1 },
  billingBackTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  billingMainTitle: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '500', letterSpacing: -0.7, color: '#18181B', marginBottom: 20 },
  billingTabsWrapper: { borderBottomWidth: 1, borderBottomColor: '#EFEFEF', marginBottom: 24 },
  billingTabsContainer: { flexDirection: 'row' },
  billingTab: { paddingVertical: 14, marginRight: 28, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  billingTabActive: { borderBottomColor: '#FDCB02' },
  billingTabTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#95979D' },
  billingContent: { width: '100%' },
  billingFiltersRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 15 },
  billingDropdownGrp: { flexDirection: 'row', gap: 12 },
  billingFilterBtn: { borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: '#FFF' },
  billingFilterBtnTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  billingSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4E5E7',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFF',
    minWidth: 240,
  },
  billingSearchIcon: { fontSize: 14, marginRight: 8 },
  billingSearchInput: {
    fontFamily: FONT_SANS,
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
    color: '#18181B',
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  billingResultsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  billingResultsTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#5E5E5E', fontWeight: '400' },
  billingDownloadBtn: { flexDirection: 'row', alignItems: 'center' },
  billingDownloadTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  tableScroll: { backgroundColor: '#FFF' },
  tableContainer: { minWidth: 1000, flexDirection: 'column' },
  tableHeader: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 15, backgroundColor: '#FAFAFA', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E4E5E7' },
  tableColHeader: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#18181B' },
  tableRow: { flexDirection: 'row', paddingVertical: 18, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: '#EFEFEF', alignItems: 'center' },
  tableRowSelected: { backgroundColor: '#FEFCE8' },
  tableColCheck: { width: 50 },
  tableColTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#5E5E5E' },
  tableColTxtSub: { fontFamily: FONT_SANS, fontSize: 11, color: '#95979D', marginTop: 4 },
  tableColTxtBold: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },
  tableLinkTxt: { fontFamily: FONT_SANS, fontSize: 13, color: '#5E5E5E', textDecorationLine: 'underline', fontWeight: '500' },

  balanceCard: { backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E4E5E7', padding: 24, minHeight: 200 },
  balanceLabel: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '500', color: '#5E5E5E', marginBottom: 10 },
  balanceAmt: { fontFamily: FONT_SANS, fontSize: 28, fontWeight: '600', color: '#18181B', marginBottom: 5 },
  balanceDesc: { fontFamily: FONT_SANS, fontSize: 13, color: '#5E5E5E' },
  balanceLink: { fontFamily: FONT_SANS, fontSize: 13, color: '#2563EB', fontWeight: '600' },
  savedPaymentRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, marginBottom: 10, maxWidth: 600 },
  savedPaymentIcon: { fontSize: 20, marginRight: 12 },
  savedPaymentTitle: { fontFamily: FONT_SANS, flex: 1, fontSize: 14, fontWeight: '500', color: '#18181B' },
  savedPaymentStatus: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '600', color: '#15803D' },
  addPaymentCard: { flexDirection: 'row', alignItems: 'center', padding: 18, borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, backgroundColor: '#FFF', maxWidth: 600 },
  addPaymentPlus: { fontSize: 20, color: '#18181B', fontWeight: '600', marginRight: 14, marginTop: -2 },
  addPaymentTxt: { fontFamily: FONT_SANS, fontSize: 15, fontWeight: '500', color: '#18181B' },
  ongoingTableWrapper: { borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, backgroundColor: '#FFF', overflow: 'hidden' },
  ongoingTableHeader: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 20, backgroundColor: '#FAFAFA', borderBottomWidth: 1, borderBottomColor: '#E4E5E7' },
  ongoingEmptyState: { paddingVertical: 70, alignItems: 'center', justifyContent: 'center' },
  ongoingEmptyTitle: { fontFamily: FONT_SANS, fontSize: 17, fontWeight: '600', color: '#18181B', marginBottom: 12 },

  dateMonthSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, padding: 12, marginBottom: 10 },
  dateMonthDropdownList: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, marginBottom: 10 },
  dateMonthOptionBtn: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#EFEFEF' },
  dateMonthOptionTxt: { fontFamily: FONT_SANS, fontSize: 14, color: '#18181B' },
  calWrapper: { borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 8, padding: 12 },
  calHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calArrow: { fontSize: 16, fontWeight: '600', color: '#18181B', paddingHorizontal: 8 },
  calMonthTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  calDaysHeader: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  calDayLabel: { fontFamily: FONT_SANS, fontSize: 11, fontWeight: '600', color: '#95979D', width: 32, textAlign: 'center' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.28%', alignItems: 'center', paddingVertical: 4 },
  calDayCircle: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  calDayCircleActive: { backgroundColor: '#FDCB02' },
  calDayTxt: { fontFamily: FONT_SANS, fontSize: 12, fontWeight: '500', color: '#18181B' },
  calDayTxtDisabled: { color: '#CBD5E1' },
  dateRangeInput: { borderWidth: 1, borderColor: '#DADBDD', borderRadius: 8, padding: 10 },
  dateApplyBtn: { backgroundColor: '#FDCB02', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999 },
  dateApplyBtnTxt: { fontFamily: FONT_SANS, fontSize: 13, fontWeight: '600', color: '#18181B' },

  paymentMethodModalContent: { width: '100%', maxWidth: 420, backgroundColor: '#FFF', borderRadius: 16, padding: 24 },
  paymentModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  paymentModalTitle: { fontFamily: FONT_SANS, fontSize: 18, fontWeight: '600', color: '#18181B' },
  paymentModalCloseBtn: { fontSize: 18, color: '#5E5E5E', padding: 4 },
  paymentTypeRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderWidth: 1, borderColor: '#E4E5E7', borderRadius: 12, marginBottom: 12 },
  paymentTypeRowSelected: { borderColor: '#FDCB02', backgroundColor: '#FEFCE8' },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#DADBDD', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  radioCircleChecked: { borderColor: '#18181B' },
  radioInnerCircle: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FDCB02' },
  paymentTypeIcon: { fontSize: 20, marginRight: 10 },
  paymentTypeLabel: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '500', color: '#18181B' },
  paymentModalFooter: { marginTop: 10 },
  paymentSaveBtn: { backgroundColor: '#FDCB02', paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  paymentSaveBtnDisabled: { backgroundColor: '#F1F5F9' },
  paymentSaveBtnTxt: { fontFamily: FONT_SANS, fontSize: 14, fontWeight: '600', color: '#18181B' },
  paymentSaveBtnTxtDisabled: { color: '#94A3B8' },
});