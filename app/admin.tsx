// app/admin.tsx (Per-Photo Selective Approve/Reject + Fiverr iOS UI/UX + 5级权限总控台 + Home Screen Logo)
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: ['overview', 'approvals', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'app_icon', 'roles'],
  manager: ['overview', 'approvals', 'monetization', 'reports', 'services', 'users', 'orders', 'chat', 'app_icon', 'roles'],
  super_admin: ['approvals', 'services', 'users', 'chat'],
  operations_manager: ['overview', 'approvals', 'reports', 'orders', 'chat'],
  accountant: ['overview', 'monetization', 'reports', 'orders'],
};

const ALL_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'monetization', label: 'Monetization' },
  { key: 'reports', label: 'Reports' },
  { key: 'services', label: 'Services' },
  { key: 'users', label: 'Users' },
  { key: 'orders', label: 'Orders & Invoices' },
  { key: 'chat', label: 'Support Chat' },
  { key: 'app_icon', label: 'Home Screen Logo' },
  { key: 'roles', label: 'Team & Roles' },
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

const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v || '').trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v || '').trim()).filter(Boolean);
    } catch {}
  }
  return str.split(',').map((s) => s.trim()).filter(Boolean);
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

export default function AdminDashboardScreen() {
  const { colors, isDark } = useTheme();

  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [adminRole, setAdminRole] = useState<string>('owner');
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  // Separated Approvals Category & Filters
  const [approvalCategory, setApprovalCategory] = useState<'work' | 'license'>('work');
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  // Per-provider selected photo indices: Record<providerId, number[]>
  const [selectedPhotoMap, setSelectedPhotoMap] = useState<Record<string, number[]>>({});
  // Per-provider selected license boolean: Record<providerId, boolean>
  const [selectedLicenseMap, setSelectedLicenseMap] = useState<Record<string, boolean>>({});
  const [processingApprovalKey, setProcessingApprovalKey] = useState<string | null>(null);

  // Lightbox Gallery Preview State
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

  // Reject Reason Modal State (supports rejecting selected indices or whole submission)
  const [rejectModal, setRejectModal] = useState<{
    visible: boolean;
    targetType: 'work' | 'license';
    provider: any | null;
    selectedIndices: number[];
    selectedReasons: string[];
    customNote: string;
  }>({
    visible: false,
    targetType: 'work',
    provider: null,
    selectedIndices: [],
    selectedReasons: [],
    customNote: '',
  });

  // Home Screen Logo Tab State
  const [appIconUrl, setAppIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [savingIcon, setSavingIcon] = useState(false);

  const showBanner = (type: 'error' | 'success', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const fetchAllAdminData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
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

      const allowed = ROLE_PERMISSIONS[resolvedRole] || ['overview'];
      setActiveTab((prev) => (allowed.includes(prev) ? prev : allowed[0]));

      const [profilesRes, servicesRes, ordersRes, iconRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, service:services(title, price_lite, category_name)')
          .order('created_at', { ascending: false }),
        supabase.from('platform_settings').select('value').eq('key', 'app_icon_url').maybeSingle(),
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

      if (!iconRes.error && iconRes.data?.value) {
        setAppIconUrl(iconRes.data.value);
      } else if (Platform.OS === 'web') {
        const cached = localStorage.getItem(APP_ICON_CACHE_KEY);
        if (cached) setAppIconUrl(cached);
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

  // Toggle individual photo selection inside a provider's Past Work gallery
  const togglePhotoIndex = (providerId: string, idx: number) => {
    setSelectedPhotoMap((prev) => {
      const current = prev[providerId] || [];
      const exists = current.includes(idx);
      const next = exists ? current.filter((i) => i !== idx) : [...current, idx].sort((a, b) => a - b);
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

  // Approve either Selected Photos (removing unselected) OR All Photos if none individually checked
  const handleApproveWorkPhotos = async (provider: any) => {
    const workImgs = parseJsonArray(provider.portfolio_images);
    if (workImgs.length === 0) return;

    const chosenIndices = selectedPhotoMap[provider.id] || [];
    const hasPartialSelection = chosenIndices.length > 0 && chosenIndices.length < workImgs.length;
    const approvedUrls =
      chosenIndices.length > 0
        ? workImgs.filter((_, idx) => chosenIndices.includes(idx))
        : workImgs;

    setProcessingApprovalKey(`${provider.id}_work`);
    try {
      const updates: Record<string, any> = {
        portfolio_images: approvedUrls,
        portfolio_verified: true,
        portfolio_reject_reason: null,
      };

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', provider.id);

      if (error) {
        const { error: fallbackErr } = await supabase
          .from('profiles')
          .update({ portfolio_images: approvedUrls, portfolio_verified: true })
          .eq('id', provider.id);
        if (fallbackErr) throw fallbackErr;
      }

      setUsers((prev) =>
        prev.map((p) =>
          p.id === provider.id
            ? {
                ...p,
                portfolio_images: approvedUrls,
                portfolio_verified: true,
                portfolio_reject_reason: null,
              }
            : p
        )
      );
      setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));

      showBanner(
        'success',
        hasPartialSelection
          ? `✓ Approved ${approvedUrls.length} selected photo(s) for ${provider.display_name || 'Provider'}.`
          : `✓ Approved all ${approvedUrls.length} Past Work photo(s) for ${provider.display_name || 'Provider'}.`
      );
    } catch (err: any) {
      showBanner('error', `Approval failed: ${err.message}`);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  // Approve Business License
  const handleApproveLicense = async (provider: any) => {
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
      setSelectedLicenseMap((prev) => ({ ...prev, [provider.id]: false }));
      showBanner('success', `✓ Approved Business License for ${provider.display_name || 'Provider'}.`);
    } catch (err: any) {
      showBanner('error', `Approval failed: ${err.message}`);
    } finally {
      setProcessingApprovalKey(null);
    }
  };

  // Open Reject Modal for selected photo(s) or license
  const openRejectDialog = (provider: any, targetType: 'work' | 'license') => {
    const workImgs = parseJsonArray(provider.portfolio_images);
    const chosenIndices = selectedPhotoMap[provider.id] || [];
    const indicesToReject =
      targetType === 'work'
        ? chosenIndices.length > 0
          ? chosenIndices
          : Array.from({ length: workImgs.length }, (_, i) => i)
        : [0];

    setRejectModal({
      visible: true,
      targetType,
      provider,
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
    const { provider, targetType, selectedIndices, selectedReasons, customNote } = rejectModal;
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
        const workImgs = parseJsonArray(provider.portfolio_images);
        const rejectSet = new Set(selectedIndices);
        const remainingGoodUrls = workImgs.filter((_, idx) => !rejectSet.has(idx));
        const rejectedCount = workImgs.length - remainingGoodUrls.length;
        const photoNumbersLabel = selectedIndices.map((i) => `#${i + 1}`).join(', ');

        if (remainingGoodUrls.length > 0) {
          // Partial rejection: keep & auto-approve good photos, remove only the rejected photo(s)
          const partialReason = `Photo ${photoNumbersLabel} removed: ${baseReasonText}`;
          const { error } = await supabase
            .from('profiles')
            .update({
              portfolio_images: remainingGoodUrls,
              portfolio_verified: true,
              portfolio_reject_reason: partialReason,
            })
            .eq('id', provider.id);

          if (error) {
            const { error: fbErr } = await supabase
              .from('profiles')
              .update({
                portfolio_images: remainingGoodUrls,
                portfolio_verified: true,
              })
              .eq('id', provider.id);
            if (fbErr) throw fbErr;
          }

          setUsers((prev) =>
            prev.map((p) =>
              p.id === provider.id
                ? {
                    ...p,
                    portfolio_images: remainingGoodUrls,
                    portfolio_verified: true,
                    portfolio_reject_reason: partialReason,
                  }
                : p
            )
          );
          setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));

          await notifyProviderInInbox(
            provider.id,
            `⚠️ ${rejectedCount} of your Past Work photo(s) (Photo ${photoNumbersLabel}) was rejected and removed. Reason: ${baseReasonText}. Your remaining ${remainingGoodUrls.length} photo(s) have been approved and published.`
          );
          showBanner(
            'success',
            `Rejected ${rejectedCount} photo(s) & approved the remaining ${remainingGoodUrls.length} photo(s).`
          );
        } else {
          // All photos rejected
          const fullReason = `All ${workImgs.length} photo(s) rejected: ${baseReasonText}`;
          const { error } = await supabase
            .from('profiles')
            .update({
              portfolio_verified: false,
              portfolio_reject_reason: fullReason,
            })
            .eq('id', provider.id);

          if (error) {
            throw new Error('Please run the SQL to add portfolio_reject_reason column first.');
          }

          setUsers((prev) =>
            prev.map((p) =>
              p.id === provider.id
                ? {
                    ...p,
                    portfolio_verified: false,
                    portfolio_reject_reason: fullReason,
                  }
                : p
            )
          );
          setSelectedPhotoMap((prev) => ({ ...prev, [provider.id]: [] }));

          await notifyProviderInInbox(
            provider.id,
            `⚠️ Your Past Work Photos were not approved. Reason: ${baseReasonText}. Please upload clear, valid work photos in Service Provider Profile.`
          );
          showBanner('success', 'Rejected Past Work photos & notified provider.');
        }
      } else {
        // Business License rejection
        const { error } = await supabase
          .from('profiles')
          .update({
            license_verified: false,
            license_reject_reason: baseReasonText,
          })
          .eq('id', provider.id);

        if (error) {
          throw new Error('Please run the SQL to add license_reject_reason column first.');
        }

        setUsers((prev) =>
          prev.map((p) =>
            p.id === provider.id
              ? { ...p, license_verified: false, license_reject_reason: baseReasonText }
              : p
          )
        );
        setSelectedLicenseMap((prev) => ({ ...prev, [provider.id]: false }));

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

  // Pick & Upload Home Screen Square Logo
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
          showBanner('success', 'Logo uploaded! Tap "Save & Apply Home Screen Logo" below.');
        }
      } catch (err: any) {
        showBanner('error', `Icon upload failed: ${err.message}`);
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
        showBanner('success', 'Home Screen Logo saved! Re-add to Home Screen on your phone to see it.');
      }
    } catch (err: any) {
      showBanner('error', `Save failed: ${err.message}`);
    } finally {
      setSavingIcon(false);
    }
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

  const allowedTabs = ALL_TABS.filter((t) => (ROLE_PERMISSIONS[adminRole] || []).includes(t.key));
  const isOwner = adminRole === 'owner';
  const canDeleteServices = adminRole === 'owner' || adminRole === 'manager';

  const workPendingUsers = users.filter((p) => {
    const hasWork = parseJsonArray(p.portfolio_images).length > 0;
    return hasWork && !p.portfolio_verified && !p.portfolio_reject_reason;
  });

  const licensePendingUsers = users.filter((p) => {
    const hasLic = !!(p.license_doc_url || p.certifications);
    return hasLic && !p.license_verified && !p.license_reject_reason;
  });

  const totalPendingCount = workPendingUsers.length + licensePendingUsers.length;

  const filteredCategoryList = users.filter((p) => {
    if (approvalCategory === 'work') {
      const hasWork = parseJsonArray(p.portfolio_images).length > 0;
      if (!hasWork) return false;
      if (approvalFilter === 'pending') return !p.portfolio_verified && !p.portfolio_reject_reason;
      if (approvalFilter === 'approved') return !!p.portfolio_verified;
      if (approvalFilter === 'rejected') return !p.portfolio_verified && !!p.portfolio_reject_reason;
      return true;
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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.bg : '#F7F7F7' }]}>
      {/* Fiverr iOS Clean White Header in Light Mode */}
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

      {/* Fiverr iOS Underline Primary Navigation Bar */}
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
          {allowedTabs.map((tab) => {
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
          {activeTab === 'overview' && (
            <AdminOverviewTab
              users={users}
              services={services}
              orders={orders}
              onSwitchTab={setActiveTab}
              canDownload={isOwner}
              showBanner={showBanner}
            />
          )}

          {/* SEPARATED APPROVALS TAB WITH PER-PHOTO CHECKBOX SELECTION */}
          {activeTab === 'approvals' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.adminScrollBody}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FDCB02" />
              }
            >
              {/* Fiverr iOS Pill Segmented Switcher */}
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
                  onPress={() => setApprovalCategory('work')}
                >
                  <Text
                    style={[
                      styles.fiverrSegmentTxt,
                      { color: approvalCategory === 'work' ? primaryText : secondaryText },
                      approvalCategory === 'work' && { fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    Past Work Photos ({workPendingUsers.length})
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
                  onPress={() => setApprovalCategory('license')}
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

              {/* Compact Non-Stretching Filter Pills */}
              <View style={styles.subPillsWrap}>
                {[
                  {
                    id: 'pending',
                    label: `Pending Review (${
                      approvalCategory === 'work'
                        ? workPendingUsers.length
                        : licensePendingUsers.length
                    })`,
                  },
                  { id: 'approved', label: 'Approved' },
                  { id: 'rejected', label: 'Rejected' },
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
                      onPress={() => setApprovalFilter(pill.id as any)}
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

              {/* Dedicated Category Cards */}
              {filteredCategoryList.length === 0 ? (
                <View
                  style={[
                    styles.emptyStateCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ fontSize: 32, marginBottom: 8 }}>✓</Text>
                  <Text style={[styles.emptyStateTitle, { color: primaryText }]}>
                    No {approvalCategory === 'work' ? 'past work photos' : 'business licenses'} in{' '}
                    {approvalFilter}
                  </Text>
                  <Text style={[styles.emptyStateSub, { color: secondaryText }]}>
                    {approvalCategory === 'work'
                      ? 'Uploaded work photos from service providers will appear here for review.'
                      : 'Uploaded SSM / ACRA / trade licenses will appear here for verification.'}
                  </Text>
                </View>
              ) : (
                filteredCategoryList.map((prov) => {
                  const pName = prov.display_name || prov.full_name || 'Service Provider';
                  const workImgs = parseJsonArray(prov.portfolio_images);
                  const chosenIndices = selectedPhotoMap[prov.id] || [];
                  const hasChosenAnyPhoto = chosenIndices.length > 0;
                  const allPhotosChosen =
                    workImgs.length > 0 && chosenIndices.length === workImgs.length;

                  if (approvalCategory === 'work') {
                    return (
                      <View
                        key={`${prov.id}_work_card`}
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
                                backgroundColor: prov.portfolio_verified
                                  ? colors.successSoft
                                  : prov.portfolio_reject_reason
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
                                  color: prov.portfolio_verified
                                    ? colors.success
                                    : prov.portfolio_reject_reason
                                    ? colors.danger
                                    : isDark
                                    ? '#A1A1AA'
                                    : '#404145',
                                },
                              ]}
                            >
                              {prov.portfolio_verified
                                ? 'APPROVED'
                                : prov.portfolio_reject_reason
                                ? 'REJECTED'
                                : 'In review'}
                            </Text>
                          </View>
                        </View>

                        {/* Per-Photo Select All & Profile Link */}
                        <View style={styles.subReviewHeader}>
                          <TouchableOpacity
                            style={styles.selectPhotosRow}
                            onPress={() => toggleAllPhotosForProvider(prov.id, workImgs.length)}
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
                              Select Photos ({chosenIndices.length}/{workImgs.length} selected)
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

                        <Text style={[styles.helperHintTxt, { color: secondaryText }]}>
                          Tap photo(s) to select specific ones to approve or reject · Tap 🔍 to zoom
                        </Text>

                        {prov.portfolio_reject_reason ? (
                          <View
                            style={[
                              styles.rejectNoteBox,
                              { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                            ]}
                          >
                            <Text style={[styles.rejectNoteTxt, { color: colors.danger }]}>
                              {prov.portfolio_reject_reason}
                            </Text>
                          </View>
                        ) : null}

                        {/* Interactive Selectable Photo Grid */}
                        <View style={styles.workGrid}>
                          {workImgs.map((imgUrl, idx) => {
                            const isSelected = chosenIndices.includes(idx);
                            return (
                              <TouchableOpacity
                                key={`${prov.id}_w_${idx}`}
                                activeOpacity={0.85}
                                style={[
                                  styles.workThumbBox,
                                  {
                                    borderColor: isSelected ? '#E11D48' : colors.border,
                                    borderWidth: isSelected ? 2.5 : 1,
                                  },
                                ]}
                                onPress={() => togglePhotoIndex(prov.id, idx)}
                              >
                                <Image source={{ uri: imgUrl }} style={styles.workThumbImg} />

                                {/* Top-Left Selection Checkbox */}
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

                                {/* Bottom-Right Zoom Button */}
                                <TouchableOpacity
                                  style={styles.photoZoomBtn}
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    openLightboxGallery(
                                      workImgs,
                                      idx,
                                      `${pName} · Photo #${idx + 1} of ${workImgs.length}`
                                    );
                                  }}
                                >
                                  <Text style={styles.photoZoomTxt}>🔍</Text>
                                </TouchableOpacity>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        {/* Dynamic Approve Selected / Reject Selected Buttons */}
                        <View style={styles.decisionRow}>
                          <TouchableOpacity
                            style={styles.approveBtn}
                            disabled={processingApprovalKey === `${prov.id}_work`}
                            onPress={() => handleApproveWorkPhotos(prov)}
                          >
                            <Text style={styles.approveBtnTxt}>
                              {hasChosenAnyPhoto
                                ? `✓ Approve Selected (${chosenIndices.length})`
                                : `✓ Approve All (${workImgs.length})`}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.rejectBtn,
                              { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                            ]}
                            disabled={processingApprovalKey === `${prov.id}_work`}
                            onPress={() => openRejectDialog(prov, 'work')}
                          >
                            <Text style={[styles.rejectBtnTxt, { color: colors.danger }]}>
                              {hasChosenAnyPhoto
                                ? `✕ Reject Selected (${chosenIndices.length})`
                                : `✕ Reject All (${workImgs.length})`}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  }

                  // Business License & Registration Card
                  const isLicChecked = !!selectedLicenseMap[prov.id];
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
                          • Type: {prov.license_type}
                        </Text>
                      ) : null}
                      {prov.certifications ? (
                        <Text style={[styles.licInfoTxt, { color: secondaryText }]}>
                          • Registration No: {prov.certifications}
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
                          activeOpacity={0.85}
                          style={[
                            styles.licImgPreviewBox,
                            {
                              borderColor: isLicChecked ? '#E11D48' : colors.borderStrong,
                              borderWidth: isLicChecked ? 2.5 : 1,
                            },
                          ]}
                          onPress={() =>
                            setSelectedLicenseMap((prev) => ({
                              ...prev,
                              [prov.id]: !prev[prov.id],
                            }))
                          }
                        >
                          <Image
                            source={{ uri: prov.license_doc_url }}
                            style={styles.licImgPreview}
                          />

                          <View
                            style={[
                              styles.photoCornerCheck,
                              isLicChecked && styles.photoCornerCheckActive,
                            ]}
                          >
                            <Text style={styles.photoCornerCheckTxt}>
                              {isLicChecked ? '✓ Selected' : 'Select'}
                            </Text>
                          </View>

                          <TouchableOpacity
                            style={styles.photoZoomBtn}
                            onPress={(e) => {
                              e.stopPropagation?.();
                              openLightboxGallery(
                                [prov.license_doc_url],
                                0,
                                `${pName} · ${prov.license_type || 'Business License'}`
                              );
                            }}
                          >
                            <Text style={styles.photoZoomTxt}>🔍</Text>
                          </TouchableOpacity>
                        </TouchableOpacity>
                      ) : null}

                      <View style={styles.decisionRow}>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          disabled={processingApprovalKey === `${prov.id}_license`}
                          onPress={() => handleApproveLicense(prov)}
                        >
                          <Text style={styles.approveBtnTxt}>✓ Approve License</Text>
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
            </ScrollView>
          )}

          {activeTab === 'monetization' && (
            <AdminMonetizationTab
              canEditPricing={isOwner}
              showBanner={showBanner}
              onRefreshParent={fetchAllAdminData}
            />
          )}

          {activeTab === 'reports' && (
            <AdminReportsTab
              orders={orders}
              services={services}
              canDownload={isOwner}
              showBanner={showBanner}
            />
          )}

          {activeTab === 'services' && (
            <AdminServicesTab
              services={services}
              onRefresh={fetchAllAdminData}
              showBanner={showBanner}
              canDeleteServices={canDeleteServices}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              onRefresh={fetchAllAdminData}
              showBanner={showBanner}
              canDeleteRecords={isOwner}
            />
          )}

          {activeTab === 'orders' && <AdminOrdersTab orders={orders} />}

          {activeTab === 'chat' && <AdminChatTab users={users} showBanner={showBanner} />}

          {/* HOME SCREEN LOGO MANAGER TAB */}
          {activeTab === 'app_icon' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.adminScrollBody}
            >
              <View
                style={[
                  styles.approvalCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  !isDark && styles.cardShadowLight,
                ]}
              >
                <Text style={[styles.cardSectionTitle, { color: primaryText }]}>
                  Add to Home Screen App Logo
                </Text>
                <Text style={[styles.cardSectionSub, { color: secondaryText }]}>
                  Upload a square icon (512×512 or 1024×1024 recommended). This logo appears on iPhone and Android Home Screens when users save the web app.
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
                    Home Screen Icon Preview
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
                  Or Paste Direct Square Logo URL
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
                    <Text style={styles.saveBrandBtnTxt}>Save & Apply Home Screen Logo</Text>
                  )}
                </TouchableOpacity>

                <View
                  style={[
                    styles.howToRefreshBox,
                    { backgroundColor: colors.surfaceMuted, borderColor: hairline },
                  ]}
                >
                  <Text style={[styles.howToTitle, { color: primaryText }]}>
                    How to refresh the icon on your phone:
                  </Text>
                  <Text style={[styles.howToStep, { color: secondaryText }]}>
                    1. Delete the existing "5minute." icon from your iPhone or Android Home Screen.
                  </Text>
                  <Text style={[styles.howToStep, { color: secondaryText }]}>
                    2. Open the website in Safari / Chrome and refresh once.
                  </Text>
                  <Text style={[styles.howToStep, { color: secondaryText }]}>
                    3. Tap Share → "Add to Home Screen" to install with the updated logo.
                  </Text>
                </View>
              </View>
            </ScrollView>
          )}

          {activeTab === 'roles' && <AdminRolesTab currentRole={adminRole} showBanner={showBanner} />}
        </View>
      )}

      {/* REJECTION REASON SELECTION MODAL */}
      <Modal visible={rejectModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.rejectModalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.rejectModalTitle, { color: primaryText }]}>
              {rejectModal.targetType === 'work'
                ? `Reject ${rejectModal.selectedIndices.length} Selected Photo(s)`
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

      {/* MULTI-PHOTO LIGHTBOX INSPECTION MODAL */}
      <Modal visible={lightboxState.visible} transparent animationType="fade">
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
  tabBarScroll: { paddingHorizontal: 16, gap: 20 },
  tabItem: {
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabTxt: { fontSize: 14, fontWeight: '500' },

  adminScrollBody: { padding: 18, paddingBottom: 130, flexGrow: 1 },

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
    marginBottom: 4,
  },
  selectPhotosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  subReviewTitle: { fontSize: 14, fontWeight: '700' },
  helperHintTxt: { fontSize: 12, marginBottom: 12 },
  linkActionTxt: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  statusTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  statusTagTxt: { fontSize: 11, fontWeight: '600' },

  rejectNoteBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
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

  licInfoTxt: { fontSize: 13, lineHeight: 20, marginBottom: 2 },
  licImgPreviewBox: {
    marginTop: 8,
    marginBottom: 14,
    width: 260,
    height: 150,
    borderRadius: 10,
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

  // Home Screen App Logo Manager Styles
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

  uploadIconBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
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

  // Reject Reason Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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

  // Multi-Photo Lightbox
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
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