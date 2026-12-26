// app/admin.tsx (10-to-7 Simple English Navigation + Sub-Tab Grouping + Settings > Home Video Upload & Preview + Granular Role Permissions + Legacy Tab Routing Compatibility + Synced Labels & Web Modal Layering)
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AdminChatTab from '../components/admin/AdminChatTab';
import AdminMonetizationTab from '../components/admin/AdminMonetizationTab';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminReportsTab from '../components/admin/AdminReportsTab';
import AdminRolesTab from '../components/admin/AdminRolesTab';
import AdminServicesTab from '../components/admin/AdminServicesTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme';
import { parsePortfolioBuckets, RejectedPhotoItem, serializePortfolioBuckets } from './become-seller';

type TopTabKey =
  | 'overview'
  | 'approvals'
  | 'pro_ads'
  | 'orders_bills'
  | 'users_services'
  | 'help_reports'
  | 'settings';

type UsersSubTab = 'users' | 'services';
type HelpSubTab = 'chat' | 'reports';
type SettingsSubTab = 'prices' | 'app_icon' | 'home_video' | 'roles';

// Granular permissions kept intact so grouped tabs never expose unauthorized sub-tabs
const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: ['overview', 'approvals', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'app_icon', 'roles'],
  manager: ['overview', 'approvals', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'app_icon', 'roles'],
  super_admin: ['approvals', 'services', 'users', 'chat'],
  operations_manager: ['overview', 'approvals', 'reports', 'orders', 'chat'],
  accountant: ['overview', 'monetization', 'reports', 'orders'],
};

const TOP_TABS: { key: TopTabKey; label: string; requiredAny: string[] }[] = [
  { key: 'overview', label: 'Overview', requiredAny: ['overview'] },
  { key: 'approvals', label: 'Approvals', requiredAny: ['approvals'] },
  { key: 'pro_ads', label: 'Pro & Ads', requiredAny: ['monetization'] },
  { key: 'orders_bills', label: 'Orders & Bills', requiredAny: ['orders'] },
  { key: 'users_services', label: 'Users & Services', requiredAny: ['users', 'services'] },
  { key: 'help_reports', label: 'Help & Reports', requiredAny: ['chat', 'reports'] },
  { key: 'settings', label: 'Settings', requiredAny: ['monetization', 'app_icon', 'roles'] },
];

const WORK_REJECT_REASONS = [
  'Blurry, dark, or low-resolution photo',
  'Photo contains third-party watermarks or stock images',
  'Work shown does not match your selected service category',
  'Contains phone numbers, QR codes, or external promotional banners',
  'Inappropriate or unrelated image',
];

const LICENSE_REJECT_REASONS = [
  'License photo is blurry or registration number is unreadable',
  'Business registration / trade license has expired',
  'Company or owner name does not match your 5minute profile',
  'Uploaded document is not an official SSM / ACRA / trade license',
  'Incomplete document (missing official stamp or key details)',
];

const APP_ICON_CACHE_KEY = '5min_custom_app_icon_v1';
const HERO_VIDEO_CACHE_KEY = '5min_home_hero_video_v1';
const HERO_POSTER_CACHE_KEY = '5min_home_hero_poster_v1';
const SITE_ASSETS_BUCKET = 'site-assets';

const parseAdminLinks = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((s) => String(s || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) return arr.map((s) => String(s || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
};

const detectPlatformLabel = (url: string): string => {
  const lower = url.toLowerCase();
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'Instagram';
  if (lower.includes('tiktok.com')) return 'TikTok';
  return 'Website';
};

const optimizeSquareIconAsset = async (asset: ImagePicker.ImagePickerAsset): Promise<Blob> => {
  if (Platform.OS === 'web') {
    const webFile = (asset as any).file as File | undefined;
    let objectUrl: string | null = null;
    try {
      const srcUri = webFile ? (objectUrl = URL.createObjectURL(webFile)) : asset.uri;
      const pngBlob: Blob | null = await new Promise((resolve) => {
        const img = new (window as any).Image();
        img.onload = () => {
          try {
            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);

            const minSide = Math.min(img.width || size, img.height || size);
            const sx = Math.max(0, Math.floor(((img.width || size) - minSide) / 2));
            const sy = Math.max(0, Math.floor(((img.height || size) - minSide) / 2));
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            canvas.toBlob((b) => resolve(b), 'image/png', 0.92);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = srcUri;
      });
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (pngBlob && pngBlob.size > 0) return pngBlob;
      if (webFile && webFile.size > 0) return webFile;
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (webFile && webFile.size > 0) return webFile;
    }
  }
  const fallbackRes = await fetch(asset.uri);
  return await fallbackRes.blob();
};

const applyWebAppIconImmediately = (iconUrl: string) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !iconUrl) return;
  try {
    localStorage.setItem(APP_ICON_CACHE_KEY, iconUrl);

    const setLinkTag = (relVal: string, sizes?: string) => {
      let link = document.querySelector(`link[rel="${relVal}"]`) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = relVal;
        if (sizes) link.setAttribute('sizes', sizes);
        document.head.appendChild(link);
      }
      link.href = iconUrl;
    };

    setLinkTag('apple-touch-icon', '180x180');
    setLinkTag('icon', '512x512');
    setLinkTag('shortcut icon');

    const manifestObj = {
      name: '5minute.',
      short_name: '5minute.',
      start_url: '/',
      display: 'standalone',
      background_color: '#FFFFFF',
      theme_color: '#FDCB02',
      icons: [
        { src: iconUrl, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: iconUrl, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    };
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    let manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = manifestUrl;
  } catch {}
};

// Combine active rejected + provider-dismissed archived rejected records for permanent Admin inspection
const getAllAdminRejectedEntries = (prov: any): RejectedPhotoItem[] => {
  const b = parsePortfolioBuckets(prov);
  return [...b.rejected, ...b.archivedRejected];
};

export default function AdminDashboardScreen() {
  const { colors, isDark } = useTheme();

  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [adminRole, setAdminRole] = useState<string>('owner');
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<TopTabKey>('overview');
  const [usersSubTab, setUsersSubTab] = useState<UsersSubTab>('users');
  const [helpSubTab, setHelpSubTab] = useState<HelpSubTab>('chat');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('prices');

  const [banner, setBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const [approvalCategory, setApprovalCategory] = useState<'work' | 'license'>('work');
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  const [selectedPhotoMap, setSelectedPhotoMap] = useState<Record<string, number[]>>({});
  const [processingApprovalKey, setProcessingApprovalKey] = useState<string | null>(null);

  const [lightboxState, setLightboxState] = useState<{
    visible: boolean;
    images: string[];
    index: number;
    caption: string;
  }>({
    visible: false,
    images: [],
    index: 0,
    caption: '',
  });

  const [rejectModal, setRejectModal] = useState<{
    visible: boolean;
    targetType: 'work' | 'license';
    provider: any | null;
    sourceList: string[];
    selectedIndices: number[];
    selectedReasons: string[];
    customNote: string;
  }>({
    visible: false,
    targetType: 'work',
    provider: null,
    sourceList: [],
    selectedIndices: [],
    selectedReasons: [],
    customNote: '',
  });

  const [appIconUrl, setAppIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [savingIcon, setSavingIcon] = useState(false);

  // Home Hero Video & Poster states
  const [homeVideoUrl, setHomeVideoUrl] = useState('');
  const [homePosterUrl, setHomePosterUrl] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [savingHomeVideo, setSavingHomeVideo] = useState(false);
  const [videoPreviewError, setVideoPreviewError] = useState(false);

  useEffect(() => {
    setVideoPreviewError(false);
  }, [homeVideoUrl]);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const fetchAllAdminData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const email = session?.user?.email?.toLowerCase() || '';
      if (!session || !email) {
        setAuthorized(false);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      setAdminUserId(session.user.id);

      let resolvedRole: string | null = email === 'cosmoseedssg@gmail.com' ? 'owner' : null;
      const { data: roleRow } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('email', email)
        .maybeSingle();

      if (roleRow?.role && email !== 'cosmoseedssg@gmail.com') {
        resolvedRole = roleRow.role;
      }

      if (!resolvedRole) {
        setAuthorized(false);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      setAuthorized(true);
      setAdminRole(resolvedRole);

      const perms = ROLE_PERMISSIONS[resolvedRole] || ['overview'];
      const allowedTopKeys = TOP_TABS.filter((t) =>
        t.requiredAny.some((p) => perms.includes(p))
      ).map((t) => t.key);
      setActiveTab((prev) =>
        allowedTopKeys.includes(prev) ? prev : allowedTopKeys[0] || 'overview'
      );

      const [profilesRes, servicesRes, ordersRes, settingsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, service:services(title, price_lite, category_name)')
          .order('created_at', { ascending: false }),
        supabase
          .from('platform_settings')
          .select('key, value')
          .in('key', ['app_icon_url', 'home_hero_video_url', 'home_hero_poster_url']),
      ]);

      const profileList = profilesRes.data || [];
      const profileMap: Record<string, string> = {};
      profileList.forEach((p: any) => {
        profileMap[p.id] = p.display_name || p.full_name || 'User';
      });

      setUsers(profileList);
      setServices(
        (servicesRes.data || []).map((s: any) => ({
          ...s,
          seller_name: profileMap[s.seller_id] || 'Unknown Provider',
        }))
      );
      setOrders(
        (ordersRes.data || []).map((o: any) => ({
          ...o,
          buyer_name: profileMap[o.buyer_id] || 'Buyer',
          seller_name: profileMap[o.seller_id] || 'Provider',
        }))
      );

      if (!settingsRes.error && Array.isArray(settingsRes.data)) {
        const sMap: Record<string, string> = {};
        settingsRes.data.forEach((row: any) => {
          if (row?.key) sMap[row.key] = row.value || '';
        });

        if (sMap.app_icon_url) {
          setAppIconUrl(sMap.app_icon_url);
        } else if (Platform.OS === 'web') {
          const cached = localStorage.getItem(APP_ICON_CACHE_KEY);
          if (cached) setAppIconUrl(cached);
        }

        if (Object.prototype.hasOwnProperty.call(sMap, 'home_hero_video_url')) {
          setHomeVideoUrl(sMap.home_hero_video_url);
        } else if (Platform.OS === 'web') {
          setHomeVideoUrl(localStorage.getItem(HERO_VIDEO_CACHE_KEY) || '');
        }

        if (Object.prototype.hasOwnProperty.call(sMap, 'home_hero_poster_url')) {
          setHomePosterUrl(sMap.home_hero_poster_url);
        } else if (Platform.OS === 'web') {
          setHomePosterUrl(localStorage.getItem(HERO_POSTER_CACHE_KEY) || '');
        }
      } else if (Platform.OS === 'web') {
        const cachedIcon = localStorage.getItem(APP_ICON_CACHE_KEY);
        if (cachedIcon) setAppIconUrl(cachedIcon);
        setHomeVideoUrl(localStorage.getItem(HERO_VIDEO_CACHE_KEY) || '');
        setHomePosterUrl(localStorage.getItem(HERO_POSTER_CACHE_KEY) || '');
      }
    } catch (err: any) {
      showBanner('error', `Load error: ${err.message}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllAdminData();
  }, [fetchAllAdminData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAllAdminData(true);
  }, [fetchAllAdminData]);

  const rolePerms = ROLE_PERMISSIONS[adminRole] || [];
  const hasPerm = (perm: string) => rolePerms.includes(perm);

  // Supports both new 7-tab keys and legacy granular keys (e.g. from AdminOverviewTab shortcuts)
  const handleSwitchTab = (target: string) => {
    if (target === 'overview' && hasPerm('overview')) {
      setActiveTab('overview');
    } else if (target === 'approvals' && hasPerm('approvals')) {
      setActiveTab('approvals');
    } else if ((target === 'monetization' || target === 'pro_ads') && hasPerm('monetization')) {
      setActiveTab('pro_ads');
    } else if ((target === 'orders' || target === 'orders_bills') && hasPerm('orders')) {
      setActiveTab('orders_bills');
    } else if (target === 'users' && hasPerm('users')) {
      setUsersSubTab('users');
      setActiveTab('users_services');
    } else if (target === 'services' && hasPerm('services')) {
      setUsersSubTab('services');
      setActiveTab('users_services');
    } else if (target === 'users_services' && (hasPerm('users') || hasPerm('services'))) {
      setActiveTab('users_services');
    } else if (target === 'chat' && hasPerm('chat')) {
      setHelpSubTab('chat');
      setActiveTab('help_reports');
    } else if (target === 'reports' && hasPerm('reports')) {
      setHelpSubTab('reports');
      setActiveTab('help_reports');
    } else if (target === 'help_reports' && (hasPerm('chat') || hasPerm('reports'))) {
      setActiveTab('help_reports');
    } else if (target === 'prices' && hasPerm('monetization')) {
      setSettingsSubTab('prices');
      setActiveTab('settings');
    } else if (target === 'app_icon' && hasPerm('app_icon')) {
      setSettingsSubTab('app_icon');
      setActiveTab('settings');
    } else if (target === 'home_video' && hasPerm('app_icon')) {
      setSettingsSubTab('home_video');
      setActiveTab('settings');
    } else if (target === 'roles' && hasPerm('roles')) {
      setSettingsSubTab('roles');
      setActiveTab('settings');
    } else if (
      target === 'settings' &&
      (hasPerm('monetization') || hasPerm('app_icon') || hasPerm('roles'))
    ) {
      setActiveTab('settings');
    }
  };

  const notifyProviderInInbox = async (providerId: string, messageText: string) => {
    if (!adminUserId || adminUserId === providerId) return;
    try {
      const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .eq('buyer_id', adminUserId)
        .eq('seller_id', providerId)
        .limit(1)
        .maybeSingle();

      let convoId = existing?.id;
      if (!convoId) {
        const { data: created } = await supabase
          .from('conversations')
          .insert([
            {
              job_title: '5minute Admin Verification Notice',
              buyer_id: adminUserId,
              seller_id: providerId,
              last_message: messageText,
            },
          ])
          .select('id')
          .single();
        convoId = created?.id;
      }

      if (convoId) {
        await supabase.from('messages').insert([
          {
            conversation_id: convoId,
            sender_id: adminUserId,
            text: messageText,
          },
        ]);
        await supabase
          .from('conversations')
          .update({ last_message: messageText, updated_at: new Date().toISOString() })
          .eq('id', convoId);
      }
    } catch {}
  };

  // Persist per-photo state including permanent archivedRejected audit history
  const saveProviderWorkBuckets = async (
    providerId: string,
    nextApproved: string[],
    nextPending: string[],
    nextRejected: RejectedPhotoItem[],
    nextArchivedRejected: RejectedPhotoItem[],
    rejectSummaryText: string | null
  ) => {
    const serializedPortfolio = serializePortfolioBuckets(
      nextApproved,
      nextPending,
      nextRejected,
      nextArchivedRejected
    );
    const isVerifiedNow = nextApproved.length > 0;

    const { error } = await supabase
      .from('profiles')
      .update({
        portfolio_images: serializedPortfolio,
        portfolio_verified: isVerifiedNow,
        portfolio_reject_reason: rejectSummaryText,
      })
      .eq('id', providerId);

    if (error) {
      const { error: fbErr } = await supabase
        .from('profiles')
        .update({
          portfolio_images: serializedPortfolio,
          portfolio_verified: isVerifiedNow,
        })
        .eq('id', providerId);
      if (fbErr) throw fbErr;
    }

    setUsers((prev) =>
      prev.map((p) =>
        p.id === providerId
          ? {
              ...p,
              portfolio_images: serializedPortfolio,
              portfolio_verified: isVerifiedNow,
              portfolio_reject_reason: rejectSummaryText,
            }
          : p
      )
    );
  };

  const togglePhotoIndex = (providerId: string, idx: number) => {
    setSelectedPhotoMap((prev) => {
      const current = prev[providerId] || [];
      const exists = current.includes(idx);
      const next = exists
        ? current.filter((i) => i !== idx)
        : [...current, idx].sort((a, b) => a - b);
      return { ...prev, [providerId]: next };
    });
  };

  const toggleAllPhotosForProvider = (providerId: string, totalCount: number) => {
    setSelectedPhotoMap((prev) => {
      const current = prev[providerId] || [];
      if (current.length === totalCount) {
        return { ...prev, [providerId]: [] };
      }
      return {
        ...prev,
        [providerId]: Array.from({ length: totalCount }, (_, i) => i),
      };
    });
  };

  const handleApproveWorkPhotos = async (provider: any, activeList: string[]) => {
    if (activeList.length === 0) return;
    const buckets = parsePortfolioBuckets(provider);
    const chosenIndices = selectedPhotoMap[provider.id] || [];

    const toApproveUrls =
      chosenIndices.length > 0
        ? activeList.filter((_, idx) => chosenIndices.includes(idx))
        : activeList;

    const remainingPendingUrls =
      chosenIndices.length > 0
        ? activeList.filter((_, idx) => !chosenIndices.includes(idx))
        : [];

    const nextApproved = Array.from(new Set([...buckets.approved, ...toApproveUrls]));

    setProcessingApprovalKey(`${provider.id}_work`);
    try {
      await saveProviderWorkBuckets(
        provider.id,
        nextApproved,
        remainingPendingUrls,
        buckets.rejected,
        buckets.archivedRejected,
        buckets.rejected.length > 0 ? provider.portfolio_reject_reason : null
      );

      setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));
      showBanner(
        'success',
        remainingPendingUrls.length > 0
          ? `✓ Approved ${toApproveUrls.length} Portfolio (Photo) item(s). ${remainingPendingUrls.length} kept in Pending Review.`
          : `✓ Approved ${toApproveUrls.length} Portfolio (Photo) item(s) for ${provider.display_name || 'Provider'}.`
      );
    } catch (err: any) {
      showBanner('error', `Approval failed: ${err.message}`);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  const handleReApproveRejectedWork = async (provider: any) => {
    const buckets = parsePortfolioBuckets(provider);
    const allRejected = [...buckets.rejected, ...buckets.archivedRejected];
    if (allRejected.length === 0) return;

    const chosenIndices = selectedPhotoMap[provider.id] || [];
    const toRestore =
      chosenIndices.length > 0
        ? allRejected.filter((_, idx) => chosenIndices.includes(idx))
        : allRejected;

    const restoreUrlSet = new Set(toRestore.map((r) => r.url));
    const stillActiveRejected = buckets.rejected.filter((r) => !restoreUrlSet.has(r.url));
    const stillArchivedRejected = buckets.archivedRejected.filter((r) => !restoreUrlSet.has(r.url));

    const nextApproved = Array.from(
      new Set([...buckets.approved, ...toRestore.map((r) => r.url)])
    );

    setProcessingApprovalKey(`${provider.id}_work`);
    try {
      await saveProviderWorkBuckets(
        provider.id,
        nextApproved,
        buckets.pending,
        stillActiveRejected,
        stillArchivedRejected,
        stillActiveRejected.length > 0 ? stillActiveRejected[0].reason : null
      );

      setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));
      showBanner('success', `✓ Re-approved ${toRestore.length} Portfolio (Photo) item(s) and moved to Approved.`);
    } catch (err: any) {
      showBanner('error', `Re-approve failed: ${err.message}`);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  const openRejectDialog = (
    provider: any,
    targetType: 'work' | 'license',
    sourceList: string[] = []
  ) => {
    const chosenIndices = selectedPhotoMap[provider.id] || [];
    const indicesToReject =
      targetType === 'work'
        ? chosenIndices.length > 0
          ? chosenIndices
          : Array.from({ length: sourceList.length }, (_, i) => i)
        : [0];

    setRejectModal({
      visible: true,
      targetType,
      provider,
      sourceList,
      selectedIndices: indicesToReject,
      selectedReasons: [],
      customNote: '',
    });
  };

  const toggleRejectReason = (reason: string) => {
    setRejectModal((prev) => {
      const exists = prev.selectedReasons.includes(reason);
      return {
        ...prev,
        selectedReasons: exists
          ? prev.selectedReasons.filter((r) => r !== reason)
          : [...prev.selectedReasons, reason],
      };
    });
  };

  const confirmRejectSubmission = async () => {
    const { provider, targetType, sourceList, selectedIndices, selectedReasons, customNote } =
      rejectModal;
    if (!provider) return;

    const parts = [...selectedReasons];
    if (customNote.trim()) parts.push(customNote.trim());
    if (parts.length === 0) {
      showBanner('error', 'Please select at least one rejection reason.');
      return;
    }

    const baseReasonText = parts.join(' · ');
    setRejectModal((prev) => ({ ...prev, visible: false }));
    setProcessingApprovalKey(`${provider.id}_${targetType}`);

    try {
      if (targetType === 'work') {
        const buckets = parsePortfolioBuckets(provider);
        const rejectSet = new Set(selectedIndices);

        const newlyRejectedUrls = sourceList.filter((_, idx) => rejectSet.has(idx));
        const newlyRejectedSet = new Set(newlyRejectedUrls);

        const newRejectedEntries: RejectedPhotoItem[] = newlyRejectedUrls.map((u) => ({
          url: u,
          reason: baseReasonText,
          dismissed: false,
        }));

        const nextRejected = [
          ...buckets.rejected.filter((r) => !newlyRejectedSet.has(r.url)),
          ...newRejectedEntries,
        ];
        const nextArchived = buckets.archivedRejected.filter(
          (r) => !newlyRejectedSet.has(r.url)
        );
        const nextPending = buckets.pending.filter((u) => !newlyRejectedSet.has(u));
        const nextApproved = buckets.approved.filter((u) => !newlyRejectedSet.has(u));

        const summaryMsg = `${newlyRejectedUrls.length} photo(s) rejected: ${baseReasonText}`;

        await saveProviderWorkBuckets(
          provider.id,
          nextApproved,
          nextPending,
          nextRejected,
          nextArchived,
          summaryMsg
        );

        setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));

        await notifyProviderInInbox(
          provider.id,
          `⚠️ ${newlyRejectedUrls.length} of your Portfolio (Photo) item(s) was not approved. Reason: ${baseReasonText}. Please upload clear, valid photos in Service Provider Profile.`
        );
        showBanner(
          'success',
          `Moved ${newlyRejectedUrls.length} Portfolio (Photo) item(s) to Rejected & notified provider.`
        );
      } else {
        const { error } = await supabase
          .from('profiles')
          .update({
            license_verified: false,
            license_reject_reason: baseReasonText,
          })
          .eq('id', provider.id);

        if (error) {
          const { error: fbErr } = await supabase
            .from('profiles')
            .update({ license_verified: false })
            .eq('id', provider.id);
          if (fbErr) throw fbErr;
        }

        setUsers((prev) =>
          prev.map((p) =>
            p.id === provider.id
              ? { ...p, license_verified: false, license_reject_reason: baseReasonText }
              : p
          )
        );

        await notifyProviderInInbox(
          provider.id,
          `⚠️ Your Business License verification was not approved. Reason: ${baseReasonText}. Please re-upload a clear document in Service Provider Profile.`
        );
        showBanner('success', 'Rejected Business License & notified provider.');
      }
    } catch (err: any) {
      showBanner('error', err.message);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  // Unsubscribed providers cannot be verified
  const handleApproveLicense = async (provider: any) => {
    if (!provider.is_subscribed) {
      showBanner('error', 'Cannot verify: Provider must subscribe to a Pro Plan first.');
      return;
    }
    setProcessingApprovalKey(`${provider.id}_license`);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          license_verified: true,
          license_reject_reason: null,
        })
        .eq('id', provider.id);

      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({ license_verified: true })
          .eq('id', provider.id);
        if (fallbackErr) throw fallbackErr;
      }

      setUsers((prev) =>
        prev.map((p) =>
          p.id === provider.id
            ? { ...p, license_verified: true, license_reject_reason: null }
            : p
        )
      );
      showBanner('success', `✓ Approved Business License for ${provider.display_name || 'Provider'}.`);
    } catch (err: any) {
      showBanner('error', `Approval failed: ${err.message}`);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  const handlePickHomeScreenIcon = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      setUploadingIcon(true);
      try {
        const asset = result.assets[0];
        const fileName = `app_homescreen_icon_${Date.now()}.png`;
        const blob = await optimizeSquareIconAsset(asset);

        const { error: upErr } = await supabase.storage
          .from('avatars')
          .upload(fileName, blob, { contentType: 'image/png', upsert: true });
        if (upErr) throw upErr;

        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        if (data?.publicUrl) {
          setAppIconUrl(data.publicUrl);
          showBanner('success', 'Logo uploaded! Tap "Save Logo" below to apply.');
        }
      } catch (err: any) {
        showBanner('error', `Logo upload failed: ${err.message}`);
      } finally {
        setUploadingIcon(false);
      }
    }
  };

  const handleSaveHomeScreenIcon = async () => {
    const cleanUrl = appIconUrl.trim();
    if (!cleanUrl) {
      showBanner('error', 'Please upload a square logo or paste an image URL first.');
      return;
    }

    setSavingIcon(true);
    try {
      applyWebAppIconImmediately(cleanUrl);

      const { error } = await supabase.from('platform_settings').upsert({
        key: 'app_icon_url',
        value: cleanUrl,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        showBanner('success', 'Applied locally! Run platform_settings SQL to sync across all devices.');
      } else {
        showBanner('success', 'App Logo saved! Re-add to Home Screen on your phone to see it.');
      }
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
      setSavingIcon(false);
    }
  };

  // Upload raw binary file/blob directly to Supabase Storage public bucket `site-assets`
  const uploadToSiteAssets = async (
    fileBody: Blob | File,
    filePrefix: string,
    ext: string,
    contentType: string
  ): Promise<string> => {
    const filePath = `hero/${filePrefix}_${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from(SITE_ASSETS_BUCKET)
      .upload(filePath, fileBody, {
        contentType,
        upsert: true,
        cacheControl: '3600',
      });
    if (error) throw error;
    const { data } = supabase.storage.from(SITE_ASSETS_BUCKET).getPublicUrl(filePath);
    if (!data?.publicUrl) throw new Error('Could not retrieve public URL.');
    return data.publicUrl;
  };

  const handlePickHomeVideo = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/mp4,video/webm';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;

        const maxBytes = 50 * 1024 * 1024;
        if (file.size > maxBytes) {
          showBanner('error', 'Video is larger than 50 MB. Please compress it under 12 MB first.');
          return;
        }

        const isWebm = file.type === 'video/webm' || file.name.toLowerCase().endsWith('.webm');
        const ext = isWebm ? 'webm' : 'mp4';
        const mime = isWebm ? 'video/webm' : 'video/mp4';

        setUploadingVideo(true);
        try {
          const publicUrl = await uploadToSiteAssets(file, 'home_hero', ext, mime);
          setHomeVideoUrl(publicUrl);
          setVideoPreviewError(false);
          const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
          showBanner(
            'success',
            file.size > 15 * 1024 * 1024
              ? `Video uploaded (${sizeMb} MB — consider compressing under 12 MB). Tap "Save Home Video" to apply.`
              : `Video uploaded (${sizeMb} MB)! Tap "Save Home Video" below to apply.`
          );
        } catch (err: any) {
          showBanner(
            'error',
            `Upload failed (${err.message}). Make sure the public "${SITE_ASSETS_BUCKET}" bucket exists in Supabase Storage.`
          );
        } finally {
          setUploadingVideo(false);
        }
      };
      input.click();
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setUploadingVideo(true);
      try {
        const asset = result.assets[0];
        const res = await fetch(asset.uri);
        const blob = await res.blob();
        const isWebm = (asset.mimeType || '').includes('webm');
        const publicUrl = await uploadToSiteAssets(
          blob,
          'home_hero',
          isWebm ? 'webm' : 'mp4',
          isWebm ? 'video/webm' : 'video/mp4'
        );
        setHomeVideoUrl(publicUrl);
        showBanner('success', 'Video uploaded! Tap "Save Home Video" below to apply.');
      } catch (err: any) {
        showBanner('error', `Video upload failed: ${err.message}`);
      } finally {
        setUploadingVideo(false);
      }
    }
  };

  const handlePickHomePoster = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setUploadingPoster(true);
      try {
        const asset = result.assets[0];
        const webFile = Platform.OS === 'web' ? ((asset as any).file as File | undefined) : undefined;
        let body: Blob | File;
        let mime = asset.mimeType || 'image/jpeg';
        if (webFile && webFile.size > 0) {
          body = webFile;
          if (webFile.type) mime = webFile.type;
        } else {
          const res = await fetch(asset.uri);
          body = await res.blob();
          if (body.type) mime = body.type;
        }
        const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
        const publicUrl = await uploadToSiteAssets(body, 'home_hero_poster', ext, mime);
        setHomePosterUrl(publicUrl);
        showBanner('success', 'Poster uploaded! Tap "Save Home Video" below to apply.');
      } catch (err: any) {
        showBanner('error', `Poster upload failed: ${err.message}`);
      } finally {
        setUploadingPoster(false);
      }
    }
  };

  const handleSaveHomeVideo = async (overrideVideo?: string, overridePoster?: string) => {
    const cleanVideo = (overrideVideo !== undefined ? overrideVideo : homeVideoUrl).trim();
    const cleanPoster = (overridePoster !== undefined ? overridePoster : homePosterUrl).trim();

    setSavingHomeVideo(true);
    try {
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        if (cleanVideo) localStorage.setItem(HERO_VIDEO_CACHE_KEY, cleanVideo);
        else localStorage.removeItem(HERO_VIDEO_CACHE_KEY);
        if (cleanPoster) localStorage.setItem(HERO_POSTER_CACHE_KEY, cleanPoster);
        else localStorage.removeItem(HERO_POSTER_CACHE_KEY);
      }

      const nowIso = new Date().toISOString();
      const { error } = await supabase.from('platform_settings').upsert([
        { key: 'home_hero_video_url', value: cleanVideo, updated_at: nowIso },
        { key: 'home_hero_poster_url', value: cleanPoster, updated_at: nowIso },
      ]);

      setHomeVideoUrl(cleanVideo);
      setHomePosterUrl(cleanPoster);
      setVideoPreviewError(false);

      if (error) {
        showBanner('error', `Database save failed: ${error.message}`);
      } else if (!cleanVideo && !cleanPoster) {
        showBanner('success', 'Cleared! Home banner reverted to default dark gradient.');
      } else {
        showBanner('success', 'Home Video saved! Refresh the Home page to verify.');
      }
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
      setSavingHomeVideo(false);
    }
  };

  const handleClearHomeVideo = () => {
    handleSaveHomeVideo('', '');
  };

  const openLightboxGallery = (imgs: string[], startIndex = 0, caption = '') => {
    if (!imgs || imgs.length === 0) return;
    setLightboxState({
      visible: true,
      images: imgs,
      index: startIndex,
      caption,
    });
  };

  const hairline = isDark ? colors.border : '#EFEFEF';
  const primaryText = isDark ? colors.text : '#222325';
  const secondaryText = isDark ? colors.textSecondary : '#62646A';

  // Reusable pill sub-tab bar matching AdminMonetizationTab & AdminOrdersTab
  const renderSubTabBar = <T extends string>(
    items: { key: T; label: string; count?: number }[],
    current: T,
    onSelect: (key: T) => void
  ) => {
    if (items.length <= 1) return null;
    return (
      <View
        style={[
          styles.subTabBarWrap,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        <View style={styles.subTabBarInner}>
          {items.map((item) => {
            const active = item.key === current;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.8}
                style={[
                  styles.subTabPill,
                  {
                    backgroundColor: active
                      ? isDark
                        ? '#FDCB02'
                        : '#18181B'
                      : isDark
                      ? '#27272A'
                      : '#F1F5F9',
                  },
                ]}
                onPress={() => onSelect(item.key)}
              >
                <Text
                  style={[
                    styles.subTabPillTxt,
                    {
                      color: active
                        ? isDark
                          ? '#18181B'
                          : '#FDCB02'
                        : isDark
                        ? '#D4D4D8'
                        : '#475569',
                    },
                    active && { fontWeight: '800' },
                  ]}
                >
                  {item.label}
                </Text>
                {typeof item.count === 'number' && (
                  <Text
                    style={[
                      styles.subTabPillCount,
                      {
                        color: active
                          ? isDark
                            ? '#3F3F46'
                            : '#A1A1AA'
                          : '#94A3B8',
                      },
                    ]}
                  >
                    {item.count}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  if (authorized === false) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: isDark ? colors.bg : '#FFFFFF' }]}>
        <Text style={{ fontSize: 44, marginBottom: 12 }}>🚫</Text>
        <Text style={{ fontSize: 18, fontWeight: '800', color: primaryText, marginBottom: 8 }}>
          Access Restricted
        </Text>
        <Text style={{ fontSize: 13, color: secondaryText, marginBottom: 24, textAlign: 'center' }}>
          Your email is not assigned to any Admin role. Ask the Owner or Manager to grant access.
        </Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.backHomeTxt}>Back to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const allowedTopTabs = TOP_TABS.filter((t) => t.requiredAny.some((p) => hasPerm(p)));
  const isOwner = adminRole === 'owner';
  const canDeleteServices = adminRole === 'owner' || adminRole === 'manager';

  // Permitted sub-tabs inside the 3 grouped tabs
  const allowedUsersSubTabs: { key: UsersSubTab; label: string; count: number }[] = [
    ...(hasPerm('users') ? [{ key: 'users' as UsersSubTab, label: 'Users', count: users.length }] : []),
    ...(hasPerm('services')
      ? [{ key: 'services' as UsersSubTab, label: 'Services', count: services.length }]
      : []),
  ];
  const effectiveUsersSubTab: UsersSubTab = allowedUsersSubTabs.some((t) => t.key === usersSubTab)
    ? usersSubTab
    : allowedUsersSubTabs[0]?.key || 'users';

  const allowedHelpSubTabs: { key: HelpSubTab; label: string }[] = [
    ...(hasPerm('chat') ? [{ key: 'chat' as HelpSubTab, label: 'Chat' }] : []),
    ...(hasPerm('reports') ? [{ key: 'reports' as HelpSubTab, label: 'Reports' }] : []),
  ];
  const effectiveHelpSubTab: HelpSubTab = allowedHelpSubTabs.some((t) => t.key === helpSubTab)
    ? helpSubTab
    : allowedHelpSubTabs[0]?.key || 'chat';

  const allowedSettingsSubTabs: { key: SettingsSubTab; label: string }[] = [
    ...(hasPerm('monetization') ? [{ key: 'prices' as SettingsSubTab, label: 'Prices' }] : []),
    ...(hasPerm('app_icon') ? [{ key: 'app_icon' as SettingsSubTab, label: 'App Logo' }] : []),
    ...(hasPerm('app_icon') ? [{ key: 'home_video' as SettingsSubTab, label: 'Home Video' }] : []),
    ...(hasPerm('roles') ? [{ key: 'roles' as SettingsSubTab, label: 'Team' }] : []),
  ];
  const effectiveSettingsSubTab: SettingsSubTab = allowedSettingsSubTabs.some(
    (t) => t.key === settingsSubTab
  )
    ? settingsSubTab
    : allowedSettingsSubTabs[0]?.key || 'prices';

  const workPendingUsers = users.filter((p) => parsePortfolioBuckets(p).pending.length > 0);
  const workApprovedUsers = users.filter((p) => parsePortfolioBuckets(p).approved.length > 0);
  const workRejectedUsers = users.filter((p) => getAllAdminRejectedEntries(p).length > 0);

  const licensePendingUsers = users.filter((p) => {
    const hasLic = !!(p.license_doc_url || p.certifications);
    return hasLic && !p.license_verified && !p.license_reject_reason;
  });
  const licenseApprovedUsers = users.filter((p) => {
    const hasLic = !!(p.license_doc_url || p.certifications);
    return hasLic && !!p.license_verified;
  });
  const licenseRejectedUsers = users.filter((p) => {
    const hasLic = !!(p.license_doc_url || p.certifications);
    return hasLic && !p.license_verified && !!p.license_reject_reason;
  });

  const totalPendingCount = workPendingUsers.length + licensePendingUsers.length;

  const filteredCategoryList = users.filter((p) => {
    if (approvalCategory === 'work') {
      const b = parsePortfolioBuckets(p);
      const allRej = [...b.rejected, ...b.archivedRejected];
      if (approvalFilter === 'pending') return b.pending.length > 0;
      if (approvalFilter === 'approved') return b.approved.length > 0;
      if (approvalFilter === 'rejected') return allRej.length > 0;
      return b.pending.length > 0 || b.approved.length > 0 || allRej.length > 0;
    } else {
      const hasLic = !!(p.license_doc_url || p.certifications);
      if (!hasLic) return false;
      if (approvalFilter === 'pending') return !p.license_verified && !p.license_reject_reason;
      if (approvalFilter === 'approved') return !!p.license_verified;
      if (approvalFilter === 'rejected') return !p.license_verified && !!p.license_reject_reason;
      return true;
    }
  });

  const activeReasonOptions =
    rejectModal.targetType === 'work' ? WORK_REJECT_REASONS : LICENSE_REJECT_REASONS;

  const cleanPreviewVideo = homeVideoUrl.trim();
  const cleanPreviewPoster = homePosterUrl.trim();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: hairline,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.replace('/(tabs)/two')} style={styles.headerBtn}>
          <Text style={[styles.headerBackTxt, { color: primaryText }]}>← Profile</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: primaryText }]}>Control Panel</Text>
          <View
            style={[
              styles.rolePill,
              { backgroundColor: isDark ? '#27272A' : '#F1F2F4' },
            ]}
          >
            <Text style={[styles.rolePillTxt, { color: isDark ? '#FDCB02' : '#404145' }]}>
              {adminRole.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => fetchAllAdminData()}
          style={[
            styles.refreshBtn,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.refreshTxt, { color: primaryText }]}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {banner && (
        <View
          style={[
            styles.banner,
            banner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}
        >
          <Text
            style={[
              styles.bannerTxt,
              { color: banner.type === 'success' ? '#065F46' : '#BE123C' },
            ]}
          >
            {banner.text}
          </Text>
        </View>
      )}

      {/* 7-Tab Top Navigation Bar */}
      <View
        style={[
          styles.tabBarWrapper,
          { backgroundColor: isDark ? colors.surface : '#FFFFFF', borderBottomColor: hairline },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.tabBarScroll}
        >
          {allowedTopTabs.map((tab) => {
            const isActive = activeTab === tab.key;
            const labelText =
              tab.key === 'approvals' && totalPendingCount > 0
                ? `${tab.label} (${totalPendingCount})`
                : tab.label;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabItem,
                  isActive && {
                    borderBottomColor: isDark ? '#FDCB02' : '#222325',
                    borderBottomWidth: 2.5,
                  },
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[
                    styles.tabTxt,
                    { color: isActive ? primaryText : colors.textMuted },
                    isActive && { fontWeight: '700' },
                  ]}
                >
                  {labelText}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FDCB02" />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* 1. Overview */}
          {activeTab === 'overview' && hasPerm('overview') && (
            <AdminOverviewTab
              users={users}
              services={services}
              orders={orders}
              onSwitchTab={handleSwitchTab}
              canDownload={isOwner}
              showBanner={showBanner}
            />
          )}

          {/* 2. Approvals */}
          {activeTab === 'approvals' && hasPerm('approvals') && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.adminScrollBody}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" />
              }
            >
              <View style={styles.centeredContent}>
                <View
                  style={[
                    styles.fiverrSegmentShell,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.fiverrSegmentTab,
                      approvalCategory === 'work' && {
                        backgroundColor: isDark ? '#27272C' : '#F1F2F4',
                      },
                    ]}
                    onPress={() => {
                      setApprovalCategory('work');
                      setSelectedPhotoMap({});
                    }}
                  >
                    <Text
                      style={[
                        styles.fiverrSegmentTxt,
                        { color: approvalCategory === 'work' ? primaryText : secondaryText },
                        approvalCategory === 'work' && { fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      Portfolio (Photo) ({workPendingUsers.length})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[
                      styles.fiverrSegmentTab,
                      approvalCategory === 'license' && {
                        backgroundColor: isDark ? '#27272C' : '#F1F2F4',
                      },
                    ]}
                    onPress={() => {
                      setApprovalCategory('license');
                      setSelectedPhotoMap({});
                    }}
                  >
                    <Text
                      style={[
                        styles.fiverrSegmentTxt,
                        { color: approvalCategory === 'license' ? primaryText : secondaryText },
                        approvalCategory === 'license' && { fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      Business License ({licensePendingUsers.length})
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.subPillsWrap}>
                  {[
                    {
                      id: 'pending',
                      label: `To Check (${
                        approvalCategory === 'work'
                          ? workPendingUsers.length
                          : licensePendingUsers.length
                      })`,
                    },
                    {
                      id: 'approved',
                      label: `Approved (${
                        approvalCategory === 'work'
                          ? workApprovedUsers.length
                          : licenseApprovedUsers.length
                      })`,
                    },
                    {
                      id: 'rejected',
                      label: `Rejected (${
                        approvalCategory === 'work'
                          ? workRejectedUsers.length
                          : licenseRejectedUsers.length
                      })`,
                    },
                    { id: 'all', label: 'All' },
                  ].map((pill) => {
                    const active = approvalFilter === pill.id;
                    return (
                      <TouchableOpacity
                        key={pill.id}
                        activeOpacity={0.8}
                        style={[
                          styles.filterPill,
                          {
                            backgroundColor: active
                              ? isDark
                                ? '#FDCB02'
                                : '#222325'
                              : colors.surface,
                            borderColor: active
                              ? isDark
                                ? '#FDCB02'
                                : '#222325'
                              : colors.border,
                          },
                        ]}
                        onPress={() => {
                          setApprovalFilter(pill.id as any);
                          setSelectedPhotoMap({});
                        }}
                      >
                        <Text
                          style={[
                            styles.filterPillTxt,
                            {
                              color: active
                                ? isDark
                                  ? '#18181B'
                                  : '#FFFFFF'
                                : secondaryText,
                            },
                            active && { fontWeight: '700' },
                          ]}
                        >
                          {pill.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {filteredCategoryList.length === 0 ? (
                  <View
                    style={[
                      styles.emptyStateCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={{ fontSize: 32, marginBottom: 8 }}>✓</Text>
                    <Text style={[styles.emptyStateTitle, { color: primaryText }]}>
                      No {approvalCategory === 'work' ? 'Portfolio (Photo) submissions' : 'business licenses'} here
                    </Text>
                    <Text style={[styles.emptyStateSub, { color: secondaryText }]}>
                      {approvalCategory === 'work'
                        ? 'Uploaded Portfolio (Photo) items and past rejection logs will appear here.'
                        : 'Uploaded SSM / ACRA / trade licenses will appear here.'}
                    </Text>
                  </View>
                ) : (
                  filteredCategoryList.map((prov) => {
                    const pName = prov.display_name || prov.full_name || 'Service Provider';

                    if (approvalCategory === 'work') {
                      const buckets = parsePortfolioBuckets(prov);
                      const allRejected = [...buckets.rejected, ...buckets.archivedRejected];
                      const providerVideoLinks = parseAdminLinks(prov.intro_video);
                      const providerSocialLinks = parseAdminLinks(prov.portfolio_website);

                      const activePhotoList: string[] =
                        approvalFilter === 'rejected'
                          ? allRejected.map((r) => r.url)
                          : approvalFilter === 'approved'
                          ? buckets.approved
                          : approvalFilter === 'pending'
                          ? buckets.pending
                          : Array.from(
                              new Set([
                                ...buckets.pending,
                                ...buckets.approved,
                                ...allRejected.map((r) => r.url),
                              ])
                            );

                      const chosenIndices = selectedPhotoMap[prov.id] || [];
                      const hasChosenAnyPhoto = chosenIndices.length > 0;
                      const allPhotosChosen =
                        activePhotoList.length > 0 &&
                        chosenIndices.length === activePhotoList.length;

                      const isRejectedView = approvalFilter === 'rejected';
                      const isApprovedView = approvalFilter === 'approved';

                      return (
                        <View
                          key={`${prov.id}_work_${approvalFilter}`}
                          style={[
                            styles.approvalCard,
                            { backgroundColor: colors.surface, borderColor: colors.border },
                            !isDark && styles.cardShadowLight,
                          ]}
                        >
                          <View style={[styles.provHeaderRow, { borderBottomColor: hairline }]}>
                            {prov.avatar_url ? (
                              <Image source={{ uri: prov.avatar_url }} style={styles.provAvatar} />
                            ) : (
                              <View
                                style={[
                                  styles.provAvatarFallback,
                                  { backgroundColor: colors.brandSoft },
                                ]}
                              >
                                <Text style={{ fontWeight: '800', color: '#18181B' }}>
                                  {pName.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                            )}

                            <View style={{ flex: 1 }}>
                              <Text style={[styles.provName, { color: primaryText }]}>{pName}</Text>
                              <Text style={[styles.provMeta, { color: secondaryText }]}>
                                {[prov.primary_category, prov.sub_category].filter(Boolean).join(' › ') ||
                                  'Local Provider'}{' '}
                                · {prov.service_state || 'Malaysia'}
                              </Text>
                            </View>

                            <View
                              style={[
                                styles.statusTag,
                                {
                                  backgroundColor: isRejectedView
                                    ? colors.dangerSoft
                                    : isApprovedView
                                    ? colors.successSoft
                                    : isDark
                                    ? '#27272C'
                                    : '#F1F2F4',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusTagTxt,
                                  {
                                    color: isRejectedView
                                      ? colors.danger
                                      : isApprovedView
                                      ? colors.success
                                      : isDark
                                      ? '#A1A1AA'
                                      : '#404145',
                                  },
                                ]}
                              >
                                {isRejectedView
                                  ? 'REJECTED LOG'
                                  : isApprovedView
                                  ? 'APPROVED'
                                  : 'In review'}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.subReviewHeader}>
                            <TouchableOpacity
                              style={styles.selectPhotosRow}
                              onPress={() =>
                                toggleAllPhotosForProvider(prov.id, activePhotoList.length)
                              }
                            >
                              <View
                                style={[
                                  styles.checkSquare,
                                  { borderColor: allPhotosChosen ? '#18181B' : colors.borderStrong },
                                  allPhotosChosen && { backgroundColor: '#FDCB02' },
                                ]}
                              >
                                {allPhotosChosen && (
                                  <Text style={[styles.checkSquareMark, { color: '#18181B' }]}>✓</Text>
                                )}
                              </View>
                              <Text style={[styles.subReviewTitle, { color: primaryText }]}>
                                Portfolio (Photo) ({chosenIndices.length}/{activePhotoList.length} selected)
                              </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              onPress={() =>
                                router.push({ pathname: '/public-profile', params: { id: prov.id } })
                              }
                            >
                              <Text style={[styles.linkActionTxt, { color: primaryText }]}>
                                View Profile
                              </Text>
                            </TouchableOpacity>
                          </View>

                          {isRejectedView && allRejected.length > 0 && (
                            <View
                              style={[
                                styles.rejectNoteBox,
                                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                              ]}
                            >
                              {allRejected.map((rItem, rIdx) => (
                                <Text
                                  key={`rej_reason_${rIdx}`}
                                  style={[styles.rejectNoteTxt, { color: colors.danger }]}
                                >
                                  - Photo #{rIdx + 1}: {rItem.reason}
                                  {rItem.dismissed ? ' (Cleared from provider view)' : ''}
                                </Text>
                              ))}
                            </View>
                          )}

                          <View style={styles.workGrid}>
                            {activePhotoList.map((imgUrl, idx) => {
                              const isSelected = chosenIndices.includes(idx);
                              const rejRecord = isRejectedView ? allRejected[idx] : null;
                              return (
                                <TouchableOpacity
                                  key={`${prov.id}_w_${idx}_${imgUrl.slice(-10)}`}
                                  activeOpacity={0.85}
                                  style={[
                                    styles.workThumbBox,
                                    {
                                      borderColor: isSelected
                                        ? '#E11D48'
                                        : isRejectedView
                                        ? colors.danger
                                        : colors.border,
                                      borderWidth: isSelected ? 2.5 : 1,
                                    },
                                  ]}
                                  onPress={() => togglePhotoIndex(prov.id, idx)}
                                >
                                  <Image source={{ uri: imgUrl }} style={styles.workThumbImg} />

                                  <View
                                    style={[
                                      styles.photoCornerCheck,
                                      isSelected && styles.photoCornerCheckActive,
                                    ]}
                                  >
                                    <Text style={styles.photoCornerCheckTxt}>
                                      {isSelected ? '✓' : `#${idx + 1}`}
                                    </Text>
                                  </View>

                                  {rejRecord?.dismissed && (
                                    <View style={styles.archivedMiniTag}>
                                      <Text style={styles.archivedMiniTagTxt}>CLEARED</Text>
                                    </View>
                                  )}

                                  <TouchableOpacity
                                    style={styles.photoZoomBtn}
                                    onPress={(e) => {
                                      e.stopPropagation?.();
                                      openLightboxGallery(
                                        activePhotoList,
                                        idx,
                                        `${pName} · Portfolio (Photo) #${idx + 1} of ${activePhotoList.length}`
                                      );
                                    }}
                                  >
                                    <Text style={styles.photoZoomTxt}>🔍</Text>
                                  </TouchableOpacity>
                                </TouchableOpacity>
                              );
                            })}
                          </View>

                          {/* Portfolio (Video) & Social & Website Links Quick Reference */}
                          {(providerVideoLinks.length > 0 || providerSocialLinks.length > 0) && (
                            <View
                              style={[
                                styles.extraLinksAuditBox,
                                {
                                  backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                                  borderColor: hairline,
                                },
                              ]}
                            >
                              {providerVideoLinks.length > 0 && (
                                <View style={styles.extraLinksRow}>
                                  <Text style={[styles.extraLinksLabel, { color: secondaryText }]}>
                                    Portfolio (Video):
                                  </Text>
                                  <View style={styles.extraLinksChips}>
                                    {providerVideoLinks.map((vUrl, vIdx) => (
                                      <TouchableOpacity
                                        key={`vid_${vIdx}`}
                                        style={[
                                          styles.auditLinkPill,
                                          { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                                        ]}
                                        onPress={() => Linking.openURL(vUrl)}
                                      >
                                        <Text style={[styles.auditLinkPillTxt, { color: primaryText }]}>
                                          ▶ Video #{vIdx + 1} ↗
                                        </Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                </View>
                              )}

                              {providerSocialLinks.length > 0 && (
                                <View style={styles.extraLinksRow}>
                                  <Text style={[styles.extraLinksLabel, { color: secondaryText }]}>
                                    Social & Website Links:
                                  </Text>
                                  <View style={styles.extraLinksChips}>
                                    {providerSocialLinks.map((sUrl, sIdx) => (
                                      <TouchableOpacity
                                        key={`soc_${sIdx}`}
                                        style={[
                                          styles.auditLinkPill,
                                          { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                                        ]}
                                        onPress={() => Linking.openURL(sUrl)}
                                      >
                                        <Text style={[styles.auditLinkPillTxt, { color: primaryText }]}>
                                          🔗 {detectPlatformLabel(sUrl)} ↗
                                        </Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                </View>
                              )}
                            </View>
                          )}

                          {isRejectedView ? (
                            <View style={styles.decisionRow}>
                              <TouchableOpacity
                                style={styles.approveBtn}
                                disabled={processingApprovalKey === `${prov.id}_work`}
                                onPress={() => handleReApproveRejectedWork(prov)}
                              >
                                <Text style={styles.approveBtnTxt}>
                                  {hasChosenAnyPhoto
                                    ? `✓ Re-Approve Selected (${chosenIndices.length})`
                                    : `✓ Re-Approve All (${activePhotoList.length})`}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <View style={styles.decisionRow}>
                              {!isApprovedView && (
                                <TouchableOpacity
                                  style={styles.approveBtn}
                                  disabled={processingApprovalKey === `${prov.id}_work`}
                                  onPress={() => handleApproveWorkPhotos(prov, activePhotoList)}
                                >
                                  <Text style={styles.approveBtnTxt}>
                                    {hasChosenAnyPhoto
                                      ? `✓ Approve Selected (${chosenIndices.length})`
                                      : `✓ Approve All (${activePhotoList.length})`}
                                  </Text>
                                </TouchableOpacity>
                              )}

                              <TouchableOpacity
                                style={[
                                  styles.rejectBtn,
                                  { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                                ]}
                                disabled={processingApprovalKey === `${prov.id}_work`}
                                onPress={() => openRejectDialog(prov, 'work', activePhotoList)}
                              >
                                <Text style={[styles.rejectBtnTxt, { color: colors.danger }]}>
                                  {hasChosenAnyPhoto
                                    ? `✕ Reject Selected (${chosenIndices.length})`
                                    : `✕ Reject All (${activePhotoList.length})`}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      );
                    }

                    const isProvSubscribed = !!prov.is_subscribed;
                    return (
                      <View
                        key={`${prov.id}_license_card`}
                        style={[
                          styles.approvalCard,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                          !isDark && styles.cardShadowLight,
                        ]}
                      >
                        <View style={[styles.provHeaderRow, { borderBottomColor: hairline }]}>
                          {prov.avatar_url ? (
                            <Image source={{ uri: prov.avatar_url }} style={styles.provAvatar} />
                          ) : (
                            <View
                              style={[
                                styles.provAvatarFallback,
                                { backgroundColor: colors.brandSoft },
                              ]}
                            >
                              <Text style={{ fontWeight: '800', color: '#18181B' }}>
                                {pName.charAt(0).toUpperCase()}
                              </Text>
                            </View>
                          )}
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.provName, { color: primaryText }]}>{pName}</Text>
                            <Text style={[styles.provMeta, { color: secondaryText }]}>
                              {[prov.primary_category, prov.sub_category].filter(Boolean).join(' › ') ||
                                'Local Provider'}{' '}
                              · {prov.service_state || 'Malaysia'}
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            {!isProvSubscribed && (
                              <View style={[styles.statusTag, { backgroundColor: colors.dangerSoft }]}>
                                <Text style={[styles.statusTagTxt, { color: colors.danger }]}>
                                  FREE PLAN
                                </Text>
                              </View>
                            )}
                            <View
                              style={[
                                styles.statusTag,
                                {
                                  backgroundColor: prov.license_verified
                                    ? colors.successSoft
                                    : prov.license_reject_reason
                                    ? colors.dangerSoft
                                    : isDark
                                    ? '#27272C'
                                    : '#F1F2F4',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusTagTxt,
                                  {
                                    color: prov.license_verified
                                      ? colors.success
                                      : prov.license_reject_reason
                                      ? colors.danger
                                      : isDark
                                      ? '#A1A1AA'
                                      : '#404145',
                                  },
                                ]}
                              >
                                {prov.license_verified
                                  ? 'VERIFIED'
                                  : prov.license_reject_reason
                                  ? 'REJECTED'
                                  : 'In review'}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.subReviewHeader}>
                          <Text style={[styles.subReviewTitle, { color: primaryText }]}>
                            Business License & Registration
                          </Text>
                          <TouchableOpacity
                            onPress={() =>
                              router.push({ pathname: '/public-profile', params: { id: prov.id } })
                            }
                          >
                            <Text style={[styles.linkActionTxt, { color: primaryText }]}>
                              View Profile
                            </Text>
                          </TouchableOpacity>
                        </View>

                        {prov.license_type ? (
                          <Text style={[styles.licInfoTxt, { color: secondaryText }]}>
                            - Type: {prov.license_type}
                          </Text>
                        ) : null}
                        {prov.certifications ? (
                          <Text style={[styles.licInfoTxt, { color: secondaryText }]}>
                            - Registration No: {prov.certifications}
                          </Text>
                        ) : null}

                        {prov.license_reject_reason ? (
                          <View
                            style={[
                              styles.rejectNoteBox,
                              { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                            ]}
                          >
                            <Text style={[styles.rejectNoteTxt, { color: colors.danger }]}>
                              Rejected Reason: {prov.license_reject_reason}
                            </Text>
                          </View>
                        ) : null}

                        {prov.license_doc_url ? (
                          <TouchableOpacity
                            activeOpacity={0.9}
                            style={[styles.licImgPreviewBox, { borderColor: colors.borderStrong }]}
                            onPress={() =>
                              openLightboxGallery(
                                [prov.license_doc_url],
                                0,
                                `${pName} · ${prov.license_type || 'Business License'}`
                              )
                            }
                          >
                            <Image
                              source={{ uri: prov.license_doc_url }}
                              style={styles.licImgPreview}
                            />
                            <View style={styles.photoZoomBtn}>
                              <Text style={styles.photoZoomTxt}>🔍</Text>
                            </View>
                          </TouchableOpacity>
                        ) : null}

                        <View style={styles.decisionRow}>
                          <TouchableOpacity
                            style={[
                              styles.approveBtn,
                              !isProvSubscribed && { backgroundColor: '#94A3B8', opacity: 0.7 },
                            ]}
                            disabled={!isProvSubscribed || processingApprovalKey === `${prov.id}_license`}
                            onPress={() => handleApproveLicense(prov)}
                          >
                            <Text style={styles.approveBtnTxt}>
                              {isProvSubscribed ? '✓ Approve License' : '🔒 Requires Pro Plan'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.rejectBtn,
                              { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                            ]}
                            disabled={processingApprovalKey === `${prov.id}_license`}
                            onPress={() => openRejectDialog(prov, 'license')}
                          >
                            <Text style={[styles.rejectBtnTxt, { color: colors.danger }]}>
                              ✕ Reject License
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>
          )}

          {/* 3. Pro & Ads (Prices moved to Settings) */}
          {activeTab === 'pro_ads' && hasPerm('monetization') && (
            <AdminMonetizationTab
              mode="ads"
              canEditPricing={isOwner}
              showBanner={showBanner}
              onRefreshParent={fetchAllAdminData}
            />
          )}

          {/* 4. Orders & Bills */}
          {activeTab === 'orders_bills' && hasPerm('orders') && (
            <AdminOrdersTab orders={orders} />
          )}

          {/* 5. Users & Services */}
          {activeTab === 'users_services' && allowedUsersSubTabs.length > 0 && (
            <View style={{ flex: 1 }}>
              {renderSubTabBar(allowedUsersSubTabs, effectiveUsersSubTab, setUsersSubTab)}
              <View style={{ flex: 1 }}>
                {effectiveUsersSubTab === 'users' && hasPerm('users') && (
                  <AdminUsersTab
                    users={users}
                    onRefresh={fetchAllAdminData}
                    showBanner={showBanner}
                    canDeleteRecords={isOwner}
                  />
                )}
                {effectiveUsersSubTab === 'services' && hasPerm('services') && (
                  <AdminServicesTab
                    services={services}
                    onRefresh={fetchAllAdminData}
                    showBanner={showBanner}
                    canDeleteServices={canDeleteServices}
                  />
                )}
              </View>
            </View>
          )}

          {/* 6. Help & Reports */}
          {activeTab === 'help_reports' && allowedHelpSubTabs.length > 0 && (
            <View style={{ flex: 1 }}>
              {renderSubTabBar(allowedHelpSubTabs, effectiveHelpSubTab, setHelpSubTab)}
              <View style={{ flex: 1 }}>
                {effectiveHelpSubTab === 'chat' && hasPerm('chat') && (
                  <AdminChatTab users={users} showBanner={showBanner} />
                )}
                {effectiveHelpSubTab === 'reports' && hasPerm('reports') && (
                  <AdminReportsTab
                    orders={orders}
                    services={services}
                    canDownload={isOwner}
                    showBanner={showBanner}
                  />
                )}
              </View>
            </View>
          )}

          {/* 7. Settings (Prices | App Logo | Home Video | Team) */}
          {activeTab === 'settings' && allowedSettingsSubTabs.length > 0 && (
            <View style={{ flex: 1 }}>
              {renderSubTabBar(allowedSettingsSubTabs, effectiveSettingsSubTab, setSettingsSubTab)}
              <View style={{ flex: 1 }}>
                {effectiveSettingsSubTab === 'prices' && hasPerm('monetization') && (
                  <AdminMonetizationTab
                    mode="prices"
                    canEditPricing={isOwner}
                    showBanner={showBanner}
                    onRefreshParent={fetchAllAdminData}
                  />
                )}

                {effectiveSettingsSubTab === 'app_icon' && hasPerm('app_icon') && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.adminScrollBody}
                  >
                    <View style={styles.centeredContent}>
                      <View
                        style={[
                          styles.approvalCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            maxWidth: 720,
                            alignSelf: 'center',
                            width: '100%',
                          },
                          !isDark && styles.cardShadowLight,
                        ]}
                      >
                        <Text style={[styles.cardSectionTitle, { color: primaryText }]}>
                          App Logo (Home Screen)
                        </Text>
                        <Text style={[styles.cardSectionSub, { color: secondaryText }]}>
                          Upload a square logo (512×512 or 1024×1024 recommended). This icon appears on iPhone and Android Home Screens when users save the web app.
                        </Text>

                        <View
                          style={[
                            styles.phoneIconPreviewStage,
                            { backgroundColor: isDark ? colors.bg : '#F7F7F7', borderColor: hairline },
                          ]}
                        >
                          <View style={styles.iosSquircleIcon}>
                            {appIconUrl ? (
                              <Image source={{ uri: appIconUrl }} style={styles.iosSquircleImg} />
                            ) : (
                              <View style={styles.defaultYellowIcon}>
                                <Text style={styles.defaultIconFive}>5</Text>
                              </View>
                            )}
                          </View>
                          <Text style={[styles.iosIconLabel, { color: primaryText }]}>5minute.</Text>
                          <Text style={[styles.iosIconHint, { color: colors.textMuted }]}>
                            Home Screen Preview
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.uploadIconBtn,
                            { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                          ]}
                          onPress={handlePickHomeScreenIcon}
                          disabled={uploadingIcon}
                        >
                          {uploadingIcon ? (
                            <ActivityIndicator size="small" color="#FDCB02" />
                          ) : (
                            <Text style={[styles.uploadIconBtnTxt, { color: primaryText }]}>
                              📷 Upload Square Logo (PNG / JPG)
                            </Text>
                          )}
                        </TouchableOpacity>

                        <Text style={[styles.inputFieldLabel, { color: secondaryText }]}>
                          Or Paste Direct Image URL
                        </Text>
                        <TextInput
                          style={[
                            styles.textInputBox,
                            {
                              backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                              borderColor: colors.borderStrong,
                              color: primaryText,
                            },
                          ]}
                          placeholder="https://..."
                          placeholderTextColor={colors.textMuted}
                          value={appIconUrl}
                          onChangeText={setAppIconUrl}
                          autoCapitalize="none"
                        />

                        <TouchableOpacity
                          style={styles.saveBrandBtn}
                          onPress={handleSaveHomeScreenIcon}
                          disabled={savingIcon}
                        >
                          {savingIcon ? (
                            <ActivityIndicator color="#18181B" />
                          ) : (
                            <Text style={styles.saveBrandBtnTxt}>Save Logo</Text>
                          )}
                        </TouchableOpacity>

                        <View
                          style={[
                            styles.howToRefreshBox,
                            { backgroundColor: colors.surfaceMuted, borderColor: hairline },
                          ]}
                        >
                          <Text style={[styles.howToTitle, { color: primaryText }]}>
                            How to refresh the logo on your phone:
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            1. Delete the old &quot;5minute.&quot; icon from your Home Screen.
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            2. Open the site in Safari / Chrome and refresh once.
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            3. Tap Share → &quot;Add to Home Screen&quot; to add the new logo.
                          </Text>
                        </View>
                      </View>
                    </View>
                  </ScrollView>
                )}

                {effectiveSettingsSubTab === 'home_video' && hasPerm('app_icon') && (
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.adminScrollBody}
                  >
                    <View style={styles.centeredContent}>
                      <View
                        style={[
                          styles.approvalCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            maxWidth: 720,
                            alignSelf: 'center',
                            width: '100%',
                          },
                          !isDark && styles.cardShadowLight,
                        ]}
                      >
                        <Text style={[styles.cardSectionTitle, { color: primaryText }]}>
                          Home Hero Video
                        </Text>
                        <Text style={[styles.cardSectionSub, { color: secondaryText }]}>
                          Upload a 5–10s widescreen background video (16:9 MP4 / WebM, recommended under 12 MB). Keep the main subject on the right side so the left headline stays crisp.
                        </Text>

                        {/* 16:9 Live Preview Stage */}
                        <View
                          style={[
                            styles.videoPreviewStage,
                            { borderColor: hairline },
                          ]}
                        >
                          {Platform.OS === 'web' && cleanPreviewVideo && !videoPreviewError ? (
                            createElement('video' as any, {
                              key: cleanPreviewVideo,
                              src: cleanPreviewVideo,
                              poster: cleanPreviewPoster || undefined,
                              autoPlay: true,
                              muted: true,
                              loop: true,
                              playsInline: true,
                              controls: true,
                              onError: () => setVideoPreviewError(true),
                              style: {
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                                backgroundColor: '#121215',
                              },
                            })
                          ) : cleanPreviewPoster ? (
                            <Image
                              source={{ uri: cleanPreviewPoster }}
                              style={styles.videoPreviewImg}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={styles.videoPreviewEmpty}>
                              <Text style={{ fontSize: 34, marginBottom: 8 }}>
                                {videoPreviewError ? '⚠️' : '🎬'}
                              </Text>
                              <Text style={styles.videoPreviewEmptyTitle}>
                                {videoPreviewError
                                  ? 'Could not preview this video URL'
                                  : 'No Home Video Set'}
                              </Text>
                              <Text style={styles.videoPreviewEmptySub}>
                                {videoPreviewError
                                  ? 'Check that the link is a public .mp4 / .webm file.'
                                  : 'Home displays the default dark editorial gradient until a video or poster is saved.'}
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Background Video Section */}
                        <Text style={[styles.videoFieldTitle, { color: primaryText }]}>
                          1. Background Video (MP4 / WebM)
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.uploadIconBtn,
                            {
                              backgroundColor: colors.surfaceMuted,
                              borderColor: colors.borderStrong,
                              marginTop: 6,
                            },
                          ]}
                          onPress={handlePickHomeVideo}
                          disabled={uploadingVideo}
                        >
                          {uploadingVideo ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                              <ActivityIndicator size="small" color="#FDCB02" />
                              <Text style={[styles.uploadIconBtnTxt, { color: primaryText }]}>
                                Uploading video...
                              </Text>
                            </View>
                          ) : (
                            <Text style={[styles.uploadIconBtnTxt, { color: primaryText }]}>
                              🎬 Upload Video (MP4 / WebM)
                            </Text>
                          )}
                        </TouchableOpacity>

                        <Text style={[styles.inputFieldLabel, { color: secondaryText }]}>
                          Or Paste Direct Video URL
                        </Text>
                        <TextInput
                          style={[
                            styles.textInputBox,
                            {
                              backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                              borderColor: colors.borderStrong,
                              color: primaryText,
                            },
                          ]}
                          placeholder="https://.../site-assets/hero/home-hero.mp4"
                          placeholderTextColor={colors.textMuted}
                          value={homeVideoUrl}
                          onChangeText={setHomeVideoUrl}
                          autoCapitalize="none"
                        />

                        <View style={[styles.videoSectionDivider, { backgroundColor: hairline }]} />

                        {/* Poster / Fallback Image Section */}
                        <Text style={[styles.videoFieldTitle, { color: primaryText }]}>
                          2. Poster / Fallback Image (Optional · 16:9)
                        </Text>
                        <Text style={[styles.cardSectionSub, { color: secondaryText, marginBottom: 10, marginTop: 2 }]}>
                          Shown briefly before the video loads on Web, and used as the static banner on iOS / Android builds.
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.uploadIconBtn,
                            { backgroundColor: colors.surfaceMuted, borderColor: colors.borderStrong },
                          ]}
                          onPress={handlePickHomePoster}
                          disabled={uploadingPoster}
                        >
                          {uploadingPoster ? (
                            <ActivityIndicator size="small" color="#FDCB02" />
                          ) : (
                            <Text style={[styles.uploadIconBtnTxt, { color: primaryText }]}>
                              🖼️ Upload Poster Image (JPG / PNG / WebP)
                            </Text>
                          )}
                        </TouchableOpacity>

                        <Text style={[styles.inputFieldLabel, { color: secondaryText }]}>
                          Or Paste Direct Poster URL
                        </Text>
                        <TextInput
                          style={[
                            styles.textInputBox,
                            {
                              backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                              borderColor: colors.borderStrong,
                              color: primaryText,
                            },
                          ]}
                          placeholder="https://.../site-assets/hero/home-hero-poster.jpg"
                          placeholderTextColor={colors.textMuted}
                          value={homePosterUrl}
                          onChangeText={setHomePosterUrl}
                          autoCapitalize="none"
                        />

                        {/* Save & Reset Actions */}
                        <View style={styles.videoActionsRow}>
                          {(cleanPreviewVideo || cleanPreviewPoster) && (
                            <TouchableOpacity
                              style={[
                                styles.clearVideoBtn,
                                {
                                  backgroundColor: colors.surfaceMuted,
                                  borderColor: colors.borderStrong,
                                },
                              ]}
                              onPress={handleClearHomeVideo}
                              disabled={savingHomeVideo || uploadingVideo || uploadingPoster}
                            >
                              <Text style={[styles.clearVideoBtnTxt, { color: secondaryText }]}>
                                Clear / Reset
                              </Text>
                            </TouchableOpacity>
                          )}

                          <TouchableOpacity
                            style={[styles.saveBrandBtn, { flex: 1, marginTop: 0 }]}
                            onPress={() => handleSaveHomeVideo()}
                            disabled={savingHomeVideo || uploadingVideo || uploadingPoster}
                          >
                            {savingHomeVideo ? (
                              <ActivityIndicator color="#18181B" />
                            ) : (
                              <Text style={styles.saveBrandBtnTxt}>Save Home Video</Text>
                            )}
                          </TouchableOpacity>
                        </View>

                        <View
                          style={[
                            styles.howToRefreshBox,
                            { backgroundColor: colors.surfaceMuted, borderColor: hairline },
                          ]}
                        >
                          <Text style={[styles.howToTitle, { color: primaryText }]}>
                            Supabase Storage setup checklist:
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            1. Create a public bucket named &quot;{SITE_ASSETS_BUCKET}&quot; in Supabase Storage.
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            2. Allow video/mp4, video/webm, and image/* (or leave MIME types unrestricted).
                          </Text>
                          <Text style={[styles.howToStep, { color: secondaryText }]}>
                            3. Set File size limit to at least 20 MB; keep uploaded videos under 12 MB for fast autoplay.
                          </Text>
                        </View>
                      </View>
                    </View>
                  </ScrollView>
                )}

                {effectiveSettingsSubTab === 'roles' && hasPerm('roles') && (
                  <AdminRolesTab currentRole={adminRole} showBanner={showBanner} />
                )}
              </View>
            </View>
          )}
        </View>
      )}

      <Modal
        visible={rejectModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModal((prev) => ({ ...prev, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.rejectModalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.rejectModalTitle, { color: primaryText }]}>
              {rejectModal.targetType === 'work'
                ? `Reject ${rejectModal.selectedIndices.length} Selected Portfolio (Photo)`
                : 'Reject Business License'}
            </Text>
            <Text style={[styles.rejectModalSub, { color: secondaryText }]}>
              {rejectModal.targetType === 'work'
                ? `Selected photo(s): ${rejectModal.selectedIndices
                    .map((i) => `#${i + 1}`)
                    .join(', ')}. Choose the reason(s) to notify ${
                    rejectModal.provider?.display_name || 'the provider'
                  }:`
                : `Select the reason(s) so ${
                    rejectModal.provider?.display_name || 'the provider'
                  } knows what to fix and re-upload:`}
            </Text>

            <View style={{ gap: 8, marginBottom: 14 }}>
              {activeReasonOptions.map((reason) => {
                const checked = rejectModal.selectedReasons.includes(reason);
                return (
                  <TouchableOpacity
                    key={reason}
                    activeOpacity={0.75}
                    style={[
                      styles.reasonOptionRow,
                      {
                        backgroundColor: checked ? colors.dangerSoft : colors.surfaceMuted,
                        borderColor: checked ? colors.danger : colors.border,
                      },
                    ]}
                    onPress={() => toggleRejectReason(reason)}
                  >
                    <View
                      style={[
                        styles.checkSquare,
                        { borderColor: checked ? colors.danger : colors.borderStrong },
                        checked && { backgroundColor: colors.danger },
                      ]}
                    >
                      {checked && <Text style={styles.checkSquareMark}>✓</Text>}
                    </View>
                    <Text
                      style={[
                        styles.reasonOptionTxt,
                        { color: checked ? colors.danger : primaryText },
                      ]}
                    >
                      {reason}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.inputFieldLabel, { color: secondaryText }]}>
              Additional Note for Provider (Optional)
            </Text>
            <TextInput
              style={[
                styles.textInputBox,
                {
                  minHeight: 74,
                  textAlignVertical: 'top',
                  backgroundColor: isDark ? colors.surfaceElevated : '#F8FAFC',
                  borderColor: colors.borderStrong,
                  color: primaryText,
                },
              ]}
              multiline
              placeholder="Write extra instructions if needed..."
              placeholderTextColor={colors.textMuted}
              value={rejectModal.customNote}
              onChangeText={(txt) => setRejectModal((prev) => ({ ...prev, customNote: txt }))}
            />

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: colors.surfaceMuted }]}
                onPress={() => setRejectModal((prev) => ({ ...prev, visible: false }))}
              >
                <Text style={[styles.modalCancelTxt, { color: secondaryText }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmRejectBtn}
                onPress={confirmRejectSubmission}
              >
                <Text style={styles.modalConfirmRejectTxt}>Confirm Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={lightboxState.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxState((prev) => ({ ...prev, visible: false }))}
      >
        <View style={styles.lightboxOverlay}>
          <View style={styles.lightboxTopBar}>
            <Text style={styles.lightboxCaption} numberOfLines={1}>
              {lightboxState.caption}
            </Text>
            <TouchableOpacity
              style={styles.lightboxCloseBtn}
              onPress={() => setLightboxState((prev) => ({ ...prev, visible: false }))}
            >
              <Text style={styles.lightboxCloseTxt}>✕ Close</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.lightboxFrame}>
            {lightboxState.images[lightboxState.index] ? (
              <Image
                source={{ uri: lightboxState.images[lightboxState.index] }}
                style={styles.lightboxImg}
                resizeMode="contain"
              />
            ) : null}

            {lightboxState.images.length > 1 && (
              <>
                <TouchableOpacity
                  style={[styles.lightboxNavBtn, { left: 12 }]}
                  onPress={() =>
                    setLightboxState((prev) => ({
                      ...prev,
                      index: (prev.index - 1 + prev.images.length) % prev.images.length,
                    }))
                  }
                >
                  <Text style={styles.lightboxNavTxt}>‹</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.lightboxNavBtn, { right: 12 }]}
                  onPress={() =>
                    setLightboxState((prev) => ({
                      ...prev,
                      index: (prev.index + 1) % prev.images.length,
                    }))
                  }
                >
                  <Text style={styles.lightboxNavTxt}>›</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backHomeBtn: { backgroundColor: '#FDCB02', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12 },
  backHomeTxt: { fontSize: 14, fontWeight: '800', color: '#18181B' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  headerBtn: { paddingVertical: 6, minWidth: 68 },
  headerBackTxt: { fontSize: 15, fontWeight: '700' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  rolePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  rolePillTxt: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  refreshBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  refreshTxt: { fontSize: 12, fontWeight: '700' },

  banner: { padding: 12, borderBottomWidth: 1 },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  bannerError: { backgroundColor: '#FFF1F2', borderColor: '#F43F5E' },
  bannerTxt: { fontSize: 13, fontWeight: '700', textAlign: 'center' },

  tabBarWrapper: { borderBottomWidth: 1 },
  tabBarScroll: { paddingHorizontal: 16, gap: 22 },
  tabItem: {
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabTxt: { fontSize: 14, fontWeight: '500' },

  // Grouped Sub-Tab Bar (matches AdminMonetizationTab & AdminOrdersTab)
  subTabBarWrap: {
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  subTabBarInner: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  subTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  subTabPillTxt: { fontSize: 12, fontWeight: '700' },
  subTabPillCount: { fontSize: 10.5, fontWeight: '700', fontVariant: ['tabular-nums'] },

  adminScrollBody: { padding: 18, paddingBottom: 130, flexGrow: 1 },
  centeredContent: { width: '100%', maxWidth: 1120, alignSelf: 'center' },

  fiverrSegmentShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 460,
  },
  fiverrSegmentTab: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fiverrSegmentTxt: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },

  subPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  filterPillTxt: {
    fontSize: 13,
    fontWeight: '500',
  },

  emptyStateCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 42,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 5,
    textAlign: 'center',
  },
  emptyStateSub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },

  approvalCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  cardShadowLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  provHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  provAvatar: { width: 42, height: 42, borderRadius: 21 },
  provAvatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  provName: { fontSize: 16, fontWeight: '700' },
  provMeta: { fontSize: 12, marginTop: 2 },

  subReviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectPhotosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  subReviewTitle: { fontSize: 14, fontWeight: '700' },
  linkActionTxt: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  statusTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  statusTagTxt: { fontSize: 11, fontWeight: '600' },

  rejectNoteBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    gap: 4,
  },
  rejectNoteTxt: { fontSize: 12, fontWeight: '600', lineHeight: 17 },

  workGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  workThumbBox: {
    width: 112,
    height: 112,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  workThumbImg: { width: 112, height: 112, resizeMode: 'cover' },

  photoCornerCheck: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(24,24,27,0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  photoCornerCheckActive: {
    backgroundColor: '#E11D48',
  },
  photoCornerCheckTxt: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  archivedMiniTag: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(24,24,27,0.78)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  archivedMiniTagTxt: {
    color: '#E4E4E7',
    fontSize: 8,
    fontWeight: '800',
  },
  photoZoomBtn: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoZoomTxt: {
    fontSize: 13,
  },

  extraLinksAuditBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  extraLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  extraLinksLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  extraLinksChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  auditLinkPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  auditLinkPillTxt: {
    fontSize: 11.5,
    fontWeight: '600',
  },

  licInfoTxt: { fontSize: 13, lineHeight: 20, marginBottom: 2 },
  licImgPreviewBox: {
    marginTop: 8,
    marginBottom: 14,
    width: 260,
    height: 150,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  licImgPreview: { width: 260, height: 150, resizeMode: 'cover' },

  decisionRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  approveBtn: {
    flex: 1,
    backgroundColor: '#15803D',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  approveBtnTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  rejectBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  rejectBtnTxt: { fontSize: 13, fontWeight: '700' },

  cardSectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  cardSectionSub: { fontSize: 13, lineHeight: 19, marginBottom: 18 },
  phoneIconPreviewStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  iosSquircleIcon: {
    width: 84,
    height: 84,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
  iosSquircleImg: { width: 84, height: 84, resizeMode: 'cover' },
  defaultYellowIcon: {
    width: 84,
    height: 84,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
  },
  defaultIconFive: { fontSize: 44, fontWeight: '900', color: '#18181B' },
  iosIconLabel: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  iosIconHint: { fontSize: 11, marginTop: 2 },

  // Home Hero Video Upload Stage
  videoPreviewStage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#121215',
    marginBottom: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPreviewImg: {
    width: '100%',
    height: '100%',
  },
  videoPreviewEmpty: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPreviewEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  videoPreviewEmptySub: {
    fontSize: 12.5,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 380,
  },
  videoFieldTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  videoSectionDivider: {
    height: 1,
    width: '100%',
    marginVertical: 20,
  },
  videoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  clearVideoBtn: {
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  clearVideoBtnTxt: {
    fontSize: 14,
    fontWeight: '700',
  },

  uploadIconBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  uploadIconBtnTxt: { fontSize: 14, fontWeight: '700' },
  inputFieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  textInputBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    ...Platform.select({ web: { outlineStyle: 'none' as any }, default: {} }),
  },
  saveBrandBtn: {
    backgroundColor: '#FDCB02',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    ...Platform.select({ web: { cursor: 'pointer' as any }, default: {} }),
  },
  saveBrandBtnTxt: { fontSize: 15, fontWeight: '800', color: '#18181B' },
  howToRefreshBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  howToTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  howToStep: { fontSize: 12, lineHeight: 18 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    ...Platform.select({
      web: { position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999 },
      default: {},
    }),
  },
  rejectModalCard: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
  },
  rejectModalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  rejectModalSub: { fontSize: 13, lineHeight: 19, marginBottom: 16 },
  reasonOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  checkSquare: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkSquareMark: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  reasonOptionTxt: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  modalActionsRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelTxt: { fontSize: 14, fontWeight: '700' },
  modalConfirmRejectBtn: {
    flex: 1,
    backgroundColor: '#E11D48',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalConfirmRejectTxt: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...Platform.select({
      web: { position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999 },
      default: {},
    }),
  },
  lightboxTopBar: {
    position: 'absolute',
    top: 44,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 30,
    gap: 12,
  },
  lightboxCaption: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  lightboxCloseBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  lightboxCloseTxt: { fontSize: 13, fontWeight: '800', color: '#18181B' },
  lightboxFrame: {
    width: '100%',
    height: '76%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImg: { width: '100%', height: '100%' },
  lightboxNavBtn: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 25,
  },
  lightboxNavTxt: {
    fontSize: 24,
    fontWeight: '800',
    color: '#18181B',
    marginTop: -2,
  },
});